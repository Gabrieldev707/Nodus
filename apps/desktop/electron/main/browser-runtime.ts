import { normalizeBrowserOrigin, type BrowserSession } from '@nodus/domain'
import type { BrowserPageSnapshot, BrowserRuntimeObserver, BrowserRuntimePort } from '@nodus/orchestration'
import { BrowserWindow, session as electronSession } from 'electron'
import { z } from 'zod'

import { agentBrowserWindowOptions, browserRequestAllowed } from './browser-security.js'

const pageSnapshotSchema = z.object({ url: z.string().max(8192), title: z.string().max(512), text: z.string().max(50_000), truncated: z.boolean() })
const readPageScript = `(() => {
  const text = document.body ? document.body.innerText : '';
  return { url: location.href, title: document.title.slice(0, 512), text: text.slice(0, 50000), truncated: text.length > 50000 };
})()`

export class ElectronBrowserRuntime implements BrowserRuntimePort {
  private readonly windows = new Map<string, BrowserWindow>()
  private readonly policies = new Map<string, readonly string[]>()

  managedProcesses(): readonly { sessionId: string; processId: number }[] {
    return [...this.windows.entries()].flatMap(([sessionId, window]) => {
      if (window.isDestroyed()) return []
      const processId = window.webContents.getOSProcessId()
      return processId > 0 ? [{ sessionId, processId }] : []
    })
  }

  async create(metadata: BrowserSession, origins: readonly string[], observer: BrowserRuntimeObserver): Promise<void> {
    if (this.windows.has(metadata.id)) throw new Error('Browser runtime already exists')
    if (!origins.length || origins.some((origin) => normalizeBrowserOrigin(origin) !== origin)) throw new Error('Invalid Browser origin policy')
    const allowedOrigins = [...origins]
    const options = agentBrowserWindowOptions(metadata.partition)
    const isolated = electronSession.fromPartition(metadata.partition, { cache: false })
    isolated.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
    isolated.setPermissionCheckHandler(() => false)
    isolated.setDevicePermissionHandler(() => false)
    isolated.setDisplayMediaRequestHandler((_request, callback) => callback({}))
    isolated.on('will-download', (event) => event.preventDefault())
    isolated.webRequest.onBeforeRequest({ urls: ['<all_urls>'] }, (details, callback) => {
      const allowed = browserRequestAllowed(details.url, allowedOrigins)
      callback({ cancel: !allowed })
      if (!allowed && details.resourceType === 'mainFrame') observer.blocked(details.url)
    })
    const window = new BrowserWindow(options)
    this.windows.set(metadata.id, window)
    this.policies.set(metadata.id, allowedOrigins)
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    window.webContents.on('will-navigate', (event) => {
      if (!browserRequestAllowed(event.url, allowedOrigins)) { event.preventDefault(); observer.blocked(event.url) }
    })
    window.webContents.on('will-redirect', (event) => {
      if (!browserRequestAllowed(event.url, allowedOrigins)) { event.preventDefault(); observer.blocked(event.url) }
    })
    window.webContents.on('will-frame-navigate', (event) => {
      if (!browserRequestAllowed(event.url, allowedOrigins)) { event.preventDefault(); observer.blocked(event.url) }
    })
    window.webContents.on('did-navigate', (_event, url) => observer.navigated(url))
    window.webContents.on('did-navigate-in-page', (_event, url, isMainFrame) => { if (isMainFrame) observer.navigated(url) })
    window.webContents.on('render-process-gone', () => { observer.failed('Browser renderer exited'); this.close(metadata.id) })
    window.on('closed', () => {
      // Retire the partition without retaining Core callbacks or reopening network access.
      isolated.webRequest.onBeforeRequest({ urls: ['<all_urls>'] }, (_details, callback) => callback({ cancel: true }))
      this.windows.delete(metadata.id); this.policies.delete(metadata.id); observer.closed()
      void isolated.clearStorageData().catch(() => undefined)
      void isolated.closeAllConnections().catch(() => undefined)
    })
  }

  async navigate(sessionId: string, url: string): Promise<void> {
    if (!browserRequestAllowed(url, this.policies.get(sessionId) ?? [])) throw new Error('Browser runtime origin denied')
    const window = this.requireWindow(sessionId)
    await window.loadURL(url)
    if (!window.isDestroyed()) window.show()
  }
  async reload(sessionId: string): Promise<void> {
    const window = this.requireWindow(sessionId)
    await this.navigate(sessionId, window.webContents.getURL())
  }
  async read(sessionId: string): Promise<BrowserPageSnapshot> {
    const window = this.requireWindow(sessionId)
    // Fixed code in an isolated JS world; web page scripts never receive Nodus authority.
    const value: unknown = await window.webContents.executeJavaScriptInIsolatedWorld(999, [{ code: readPageScript }])
    const parsed = pageSnapshotSchema.parse(value)
    if (!browserRequestAllowed(parsed.url, this.policies.get(sessionId) ?? [])) throw new Error('Browser snapshot origin denied')
    return parsed
  }
  close(sessionId: string): void {
    const window = this.windows.get(sessionId)
    if (window && !window.isDestroyed()) window.destroy()
    this.windows.delete(sessionId)
  }
  private requireWindow(id: string): BrowserWindow {
    const window = this.windows.get(id)
    if (!window || window.isDestroyed()) throw new Error('Browser runtime is not active')
    return window
  }
}

import { BrowserWindow, Menu, session } from 'electron'
import { closedProviderState, providerNavigationAllowed, providerPartition, providerSurfaces, type ProviderId, type ProviderSurfaceState } from '../shared/provider-surface-policy.js'

/** A real top-level provider page. No Nodus preload, page extraction or auth inference. */
export class ProviderSurfaceRuntime {
  private readonly windows = new Map<ProviderId, BrowserWindow>()
  private readonly states = new Map<ProviderId, ProviderSurfaceState>()
  private readonly configured = new Set<ProviderId>()
  snapshot(provider: ProviderId): ProviderSurfaceState { return { ...(this.states.get(provider) ?? closedProviderState(provider)) } }
  async open(provider: ProviderId): Promise<ProviderSurfaceState> {
    const existing = this.windows.get(provider)
    if (existing && !existing.isDestroyed()) {
      existing.show(); existing.focus()
      if (this.snapshot(provider).status === 'UNAVAILABLE') await this.loadHome(provider, existing)
      return this.snapshot(provider)
    }
    const isolated = session.fromPartition(providerPartition(provider))
    if (!this.configured.has(provider)) {
    isolated.setPermissionRequestHandler((_contents, _permission, done) => done(false))
    isolated.setPermissionCheckHandler(() => false)
    isolated.setDevicePermissionHandler(() => false)
    isolated.setDisplayMediaRequestHandler((_request, done) => done({}))
    isolated.on('will-download', event => event.preventDefault())
    this.configured.add(provider)
    }
    const window = new BrowserWindow({
      title: `${providerSurfaces[provider].label} · Nodus provider page`, width: 1100, height: 800, minWidth: 600, minHeight: 400, show: true,
      autoHideMenuBar: true,
      webPreferences: { partition: providerPartition(provider), sandbox: true, contextIsolation: true, nodeIntegration: false,
        nodeIntegrationInSubFrames: false, nodeIntegrationInWorker: false, webviewTag: false, webSecurity: true,
        allowRunningInsecureContent: false, plugins: false, navigateOnDragDrop: false },
    })
    this.windows.set(provider, window)
    this.states.set(provider, { ...closedProviderState(provider), status: 'LOADING' })
    const restrict = (event: { preventDefault(): void; url: string }) => {
      if (!providerNavigationAllowed(provider, event.url)) {
        event.preventDefault()
        this.states.set(provider, { ...this.snapshot(provider), restriction: 'Navigation outside the supported provider origins was blocked. Use your external browser for unsupported sign-in.' })
      }
    }
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    window.webContents.on('will-navigate', restrict)
    window.webContents.on('will-redirect', restrict)
    window.webContents.on('will-frame-navigate', restrict)
    window.webContents.on('did-start-loading', () => { this.states.set(provider, { ...this.snapshot(provider), status: 'LOADING' }) })
    window.webContents.on('did-finish-load', () => {
      if (providerNavigationAllowed(provider, window.webContents.getURL())) this.states.set(provider, { ...this.snapshot(provider), status: 'PAGE_OPEN' })
    })
    window.webContents.on('did-fail-load', (_event, _code, _description, _url, mainFrame) => {
      if (mainFrame) this.states.set(provider, { ...this.snapshot(provider), status: 'UNAVAILABLE' })
    })
    window.webContents.on('render-process-gone', () => { this.states.set(provider, { ...this.snapshot(provider), status: 'UNAVAILABLE' }); window.destroy() })
    window.webContents.on('context-menu', (_event, params) => {
      // Native Copy is explicit; selected text is never retained or sent to Nodus.
      if (params.selectionText) Menu.buildFromTemplate([{ role: 'copy' }]).popup({ window })
    })
    window.on('closed', () => {
      this.windows.delete(provider)
      if (this.snapshot(provider).status !== 'UNAVAILABLE') this.states.set(provider, closedProviderState(provider))
    })
    await this.loadHome(provider, window)
    return this.snapshot(provider)
  }
  private async loadHome(provider: ProviderId, window: BrowserWindow): Promise<void> {
    this.states.set(provider, { ...this.snapshot(provider), status: 'LOADING' })
    const timer = setTimeout(() => {
      if (!window.isDestroyed()) { window.webContents.stop(); this.states.set(provider, { ...this.snapshot(provider), status: 'UNAVAILABLE' }) }
    }, 30_000)
    try { await window.loadURL(providerSurfaces[provider].url) }
    catch { if (!window.isDestroyed()) this.states.set(provider, { ...this.snapshot(provider), status: 'UNAVAILABLE' }) }
    finally { clearTimeout(timer) }
  }
  close(provider: ProviderId): void { this.windows.get(provider)?.destroy(); this.states.set(provider, closedProviderState(provider)) }
  async reset(provider: ProviderId): Promise<ProviderSurfaceState> {
    this.close(provider)
    const isolated = session.fromPartition(providerPartition(provider))
    await isolated.closeAllConnections()
    await isolated.clearStorageData()
    await isolated.clearCache()
    this.states.set(provider, closedProviderState(provider))
    return this.snapshot(provider)
  }
  shutdown(): void { for (const provider of [...this.windows.keys()]) this.close(provider) }
}

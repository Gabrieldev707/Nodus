import { createCoreApplication, type CoreApplication } from '@nodus/core'
import { app, BrowserWindow, dialog, ipcMain, Notification, type IpcMainInvokeEvent } from 'electron'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { startEv3RuntimeFixture } from './ev3-runtime-fixture.js'

import {
  createMainWindowOptions,
  isAllowedNavigation,
  rejectWindowOpen,
} from './window-options.js'
import { registerCanvasIpc } from './canvas-ipc.js'
import { ensureCanvasFixture } from './canvas-fixture.js'
import { registerContextIpc } from './context-ipc.js'
import { registerBrowserIpc } from './browser-ipc.js'
import { ElectronBrowserRuntime } from './browser-runtime.js'
import { registerUsageIpc } from './usage-ipc.js'
import { registerAppearanceIpc } from './appearance-ipc.js'
import { themePalettes } from '../shared/theme-palette.js'
import { registerNavigationIpc } from './navigation-ipc.js'
import { registerCanvasStructureIpc } from './canvas-structure-ipc.js'
import { ContinuityCloseGate } from './continuity-close.js'

const currentDirectory = dirname(fileURLToPath(import.meta.url))
const preloadPath = join(currentDirectory, '..', 'preload', 'index.cjs')
const rendererPath = join(currentDirectory, '..', '..', 'dist', 'index.html')
const developmentUrl = process.env['VITE_DEV_SERVER_URL']
const applicationOrigin = developmentUrl ? new URL(developmentUrl).origin : 'file://'
let core: CoreApplication | null = null
let mainWindow: BrowserWindow | null = null
let shutdownComplete = false
let shutdownStarted = false
let disposeCanvasIpc: (() => void) | null = null
let disposeContextIpc: (() => void) | null = null
let disposeBrowserIpc: (() => void) | null = null
let disposeUsageIpc: (() => void) | null = null
let disposeAppearanceIpc: (() => void) | null = null
let disposeNavigationIpc: (() => void) | null = null
let disposeCanvasStructureIpc: (() => void) | null = null
let flushBeforeClose: (() => Promise<boolean>) | null = null

function requireCore(): CoreApplication {
  if (!core) throw new Error('Nodus Core is unavailable')
  return core
}

async function createMainWindow(): Promise<BrowserWindow> {
  const window = new BrowserWindow(createMainWindowOptions(preloadPath))
  mainWindow = window
  let allowClose = false
  const closeGate = new ContinuityCloseGate(id => window.webContents.send('nodus:continuity:flush', id))
  const requestClose = async () => { const ok = await closeGate.request(); if (!ok && !window.isDestroyed()) window.webContents.send('nodus:continuity:cancel'); return ok }
  flushBeforeClose = requestClose
  const trusted = (event: IpcMainInvokeEvent) => event.sender === window.webContents && event.senderFrame === window.webContents.mainFrame
  const acknowledge = (event: IpcMainInvokeEvent, id: unknown, ok: unknown) => {
    if (trusted(event) && typeof id === 'string' && typeof ok === 'boolean') closeGate.acknowledge(id, ok)
  }
  let markReady!: () => void
  const rendererReady = new Promise<void>(resolve => { markReady = resolve })
  const ready = (event: IpcMainInvokeEvent) => { if (trusted(event)) markReady() }
  ipcMain.on('nodus:continuity:ack', acknowledge)
  ipcMain.on('nodus:continuity:ready', ready)
  window.on('close', event => {
    if (allowClose || shutdownComplete) return
    event.preventDefault()
    void requestClose().then(ok => { if (ok && !window.isDestroyed()) { allowClose = true; window.close() } })
  })
  disposeNavigationIpc?.()
  disposeCanvasStructureIpc?.()
  disposeCanvasStructureIpc = registerCanvasStructureIpc(ipcMain, async (query, variables) => {
    const response = await requireCore().graphql.fetch('http://localhost/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) })
    const result = await response.json() as { data?: Record<string, string>; errors?: { message: string }[] }
    if (result.errors?.length || !result.data) throw new Error(result.errors?.[0]?.message ?? 'Canvas structure unavailable')
    return Object.values(result.data)[0]!
  }, event => { const incoming = event as IpcMainInvokeEvent; return incoming.sender === window.webContents && incoming.senderFrame === window.webContents.mainFrame })
  disposeNavigationIpc = registerNavigationIpc(ipcMain, async (query, variables) => {
    const response = await requireCore().graphql.fetch('http://localhost/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) })
    const result = await response.json() as { data?: Record<string, string>; errors?: { message: string }[] }
    if (result.errors?.length || !result.data) throw new Error(result.errors?.[0]?.message ?? 'Navigation unavailable')
    return Object.values(result.data)[0]!
  }, (event) => {
    const incoming = event as IpcMainInvokeEvent
    return incoming.sender === window.webContents && incoming.senderFrame === window.webContents.mainFrame
  })
  disposeAppearanceIpc?.()
  disposeAppearanceIpc = registerAppearanceIpc(ipcMain, (theme) => {
    if (window.isDestroyed()) return
    const palette = themePalettes[theme]
    window.setBackgroundColor(palette.background)
    if (process.platform === 'win32') window.setTitleBarOverlay({ color: palette.surface, symbolColor: palette.text })
  }, (event) => {
    const incoming = event as IpcMainInvokeEvent
    return incoming.sender === window.webContents && incoming.senderFrame === window.webContents.mainFrame
  })
  disposeUsageIpc?.()
  disposeUsageIpc = registerUsageIpc(ipcMain, requireCore().usageService, (event) =>
    (event as IpcMainInvokeEvent).sender === window.webContents,
  )
  disposeCanvasIpc?.()
  disposeCanvasIpc = registerCanvasIpc(ipcMain, {
    listProjects: () => requireCore().projectService.list(),
    openProject: async () => {
      const selected = await dialog.showOpenDialog(window, {
        title: 'Open project folder', properties: ['openDirectory', 'createDirectory'],
      })
      if (selected.canceled || !selected.filePaths[0]) return null
      const workspacePath = selected.filePaths[0]
      const existing = requireCore().projectService.list().find((project) => project.workspacePath === workspacePath)
      return existing ?? requireCore().projectService.create({ name: basename(workspacePath), workspacePath })
    },
    snapshot: (projectId) => requireCore().canvasService.snapshot(projectId),
    createNode: (input) => requireCore().canvasService.createNode(input),
    updateNodeGeometry: (input) => requireCore().canvasService.updateNodeGeometry(input),
    createConnection: (input) => requireCore().canvasService.createConnection(input),
  }, (event) => (event as IpcMainInvokeEvent).sender === window.webContents)
  disposeContextIpc?.()
  disposeContextIpc = registerContextIpc(ipcMain, requireCore().contextSurfaces, (event) =>
    (event as IpcMainInvokeEvent).sender === window.webContents,
    (input) => requireCore().contextHandoffs.create(input),
  )

  window.webContents.setWindowOpenHandler(rejectWindowOpen)
  disposeBrowserIpc?.()
  disposeBrowserIpc = registerBrowserIpc(ipcMain, requireCore().browserService, (event) =>
    (event as IpcMainInvokeEvent).sender === window.webContents,
  )
  window.webContents.on('will-navigate', (event, target) => {
    if (!isAllowedNavigation(target, applicationOrigin)) {
      event.preventDefault()
    }
  })

  window.once('closed', () => {
    if (mainWindow === window) {
      mainWindow = null
      flushBeforeClose = null
      ipcMain.removeListener('nodus:continuity:ack', acknowledge)
      ipcMain.removeListener('nodus:continuity:ready', ready)
      disposeNavigationIpc?.()
      disposeNavigationIpc = null
      disposeCanvasStructureIpc?.()
      disposeCanvasStructureIpc = null
      disposeAppearanceIpc?.()
      disposeAppearanceIpc = null
      disposeCanvasIpc?.()
      disposeCanvasIpc = null
      disposeContextIpc?.()
      disposeContextIpc = null
      disposeBrowserIpc?.()
      disposeBrowserIpc = null
      disposeUsageIpc?.()
      disposeUsageIpc = null
    }
  })

  if (developmentUrl) {
    await window.loadURL(developmentUrl)
  } else {
    await window.loadFile(rendererPath)
  }

  if (!window.isDestroyed()) {
    window.show()
  }

  if (process.env['NODUS_SMOKE_TEST'] === '1') {
    await rendererReady
    process.stdout.write(
      `${JSON.stringify({
        event: 'NODUS_DESKTOP_READY',
        title: window.getTitle(),
        visible: window.isVisible(),
        destroyed: window.isDestroyed(),
      })}\n`,
    )
    app.quit()
  }

  return window
}

app.whenReady().then(async () => {
  const databasePath = process.env['NODUS_DATA_PATH'] ?? join(app.getPath('userData'), 'nodus.sqlite')
  core = createCoreApplication({
    databasePath,
    browser: new ElectronBrowserRuntime(),
    notifications: {
      notify({ title, body }) {
        if (Notification.isSupported()) new Notification({ title, body }).show()
      },
    },
  })
  core.start()
  if (process.env['NODUS_CANVAS_FIXTURE'] === '1') {
    await ensureCanvasFixture(core, process.cwd())
    if (process.env['NODUS_EV3_PTY_NODE']) startEv3RuntimeFixture(core, app.isPackaged, process.cwd(), tmpdir(), process.env['NODUS_EV3_PTY_NODE'])
  }
  await createMainWindow()

  app.on('activate', () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      void createMainWindow()
    }
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('before-quit', (event) => {
  if (!shutdownComplete && core?.runtime.snapshot().state === 'STARTED') {
    event.preventDefault()
    if (shutdownStarted) return
    shutdownStarted = true
    void (async () => {
      if (mainWindow && !mainWindow.isDestroyed() && flushBeforeClose && !await flushBeforeClose()) { shutdownStarted = false; return }
      await core!.stop()
      // Appearance does not depend on Core. Keep it available until the window's
      // closed event: renderer layout effects may still invoke it during quit.
      disposeCanvasIpc?.()
      disposeCanvasIpc = null
      disposeContextIpc?.()
      disposeContextIpc = null
      shutdownComplete = true
      disposeBrowserIpc?.()
      disposeBrowserIpc = null
      disposeUsageIpc?.()
      disposeUsageIpc = null
      app.quit()
    })()
  }
})

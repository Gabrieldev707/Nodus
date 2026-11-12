import { NodusMcpService } from './mcp-service.js'
import { startupFailureMessage } from './startup-failure.js'
import { registerCanvasTrashIpc } from './canvas-trash-ipc.js'
import { registerMcpIpc } from './mcp-ipc.js'
import { randomUUID } from 'node:crypto'
import { ChatGPTAccount } from './chatgpt-account.js'
import {ConversationApiTransport} from './conversation-api-transport.js'
import {registerNativeConversationIpc} from './native-conversation-ipc.js'
import { registerArchiveIpc } from './archive-ipc.js'
import { registerFrontendClosureIpc } from './frontend-closure-ipc.js'
import { registerLibraryIpc } from './library-ipc.js'
import { BuilderRemoteService } from './builder-remote-service.js'
import { builderRemoteStorage } from './builder-remote-storage.js'
import { registerBuilderRemoteIpc } from './builder-remote-ipc.js'
import { GitHubService } from './github-service.js'
import { githubStorage, githubCliCredential } from './github-storage.js'
import { registerGitHubIpc } from './github-ipc.js'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { registerProviderFocusIpc } from './provider-focus-ipc.js'
import { ProviderFocusRuntime } from './provider-focus-runtime.js'
import { applyPendingProfileRestore, createCoreApplication, type CoreApplication } from '@nodus/core'
import { registerBackupIpc } from './backup-ipc.js'
import { productVersion } from '../shared/product-version.js'
import { app, BrowserWindow, dialog, ipcMain, Notification, shell, type IpcMainInvokeEvent } from 'electron'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { tmpdir } from 'node:os'
import { startEv3RuntimeFixture } from './ev3-runtime-fixture.js'
import { ensureEv12Fixture } from './ev12-fixture.js'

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
import { ProviderExternalRuntime } from './provider-external-runtime.js'
import { registerProviderSurfaceIpc } from './provider-surface-ipc.js'
import { registerUsageIpc } from './usage-ipc.js'
import { registerAppearanceIpc } from './appearance-ipc.js'
import { registerLocaleIpc } from './locale-ipc.js'
import { themePalettes } from '../shared/theme-palette.js'
import { registerNavigationIpc } from './navigation-ipc.js'
import { registerCanvasStructureIpc } from './canvas-structure-ipc.js'
import { ContinuityCloseGate } from './continuity-close.js'
import { readStoppedTerminalOutput } from './terminal-output-recovery.js'
import { registerTerminalIpc } from './terminal-ipc.js'
import { registerConversationIpc } from './conversation-ipc.js'
import { registerExecutionIpc } from './execution-ipc.js'
import { registerEnvironmentIpc } from './environment-ipc.js'
import { registerNotificationIpc } from './notification-ipc.js'
import { createNativeNotificationDelivery } from './notification-native.js'
import { registerEv12Ipc } from './ev12-ipc.js'

const currentDirectory = dirname(fileURLToPath(import.meta.url))
const preloadPath = join(currentDirectory, '..', 'preload', 'index.cjs')
const brandIconPath = join(currentDirectory, '..', '..', 'dist', 'brand', 'nodus-icon-light-256.png')
const rendererPath = join(currentDirectory, '..', '..', 'dist', 'index.html')
const developmentUrl = app.isPackaged ? undefined : process.env['VITE_DEV_SERVER_URL']
const applicationOrigin = developmentUrl ? new URL(developmentUrl).origin : pathToFileURL(rendererPath).href
let mcp:NodusMcpService|null=null
let disposeMcpIpc:(()=>void)|null=null
let mcpBarrier:{id:string;resolve:(ok:boolean)=>void;timer:ReturnType<typeof setTimeout>}|null=null
async function prepareMcpMutation():Promise<()=>void> {
  if(!mainWindow||mainWindow.isDestroyed()||mcpBarrier||shutdownStarted)throw Error('MCP_EDITOR_UNAVAILABLE')
  const owner=mainWindow.webContents,id=randomUUID()
  const ok=await new Promise<boolean>(resolve=>{const timer=setTimeout(()=>{if(mcpBarrier?.id===id){mcpBarrier=null;owner.send('nodus:mcp:mutation-finish',id);resolve(false)}},10000);mcpBarrier={id,resolve,timer};owner.send('nodus:mcp:mutation-prepare',id)})
  if(!ok)throw Error('MCP_EDITOR_FLUSH_FAILED')
  return()=>{if(!owner.isDestroyed())owner.send('nodus:mcp:mutation-finish',id)}
}
ipcMain.on('nodus:mcp:mutation-ack',(event,id:unknown,ok:unknown)=>{if(event.sender!==mainWindow?.webContents||event.senderFrame!==mainWindow?.webContents.mainFrame||mcpBarrier?.id!==id||typeof ok!=='boolean')return;const barrier=mcpBarrier;if(!barrier)return;mcpBarrier=null;clearTimeout(barrier.timer);barrier.resolve(ok)})
let core: CoreApplication | null = null
let mainWindow: BrowserWindow | null = null
let shutdownComplete = false
let shutdownStarted = false
const providerSurfaceRuntime = new ProviderExternalRuntime(url => shell.openExternal(url, { activate: true }))
const providerFocusRuntime = new ProviderFocusRuntime()
let disposeProviderFocusIpc: (() => void) | null = null
let disposeProviderSurfaceIpc: (() => void) | null = null

function ev12FixtureDialogPath(key: 'NODUS_EV12_EXPORT_PATH' | 'NODUS_EV12_IMPORT_PATH' | 'NODUS_EV12_WORKSPACE_PATH'): string | null {
  if (process.env['NODUS_EV12_FIXTURE'] !== '1') return null
  const configured = process.env[key]
  if (!configured) throw new Error(`Missing ${key} for synthetic EV12 fixture`)
  const absolute = resolve(configured)
  const local = relative(process.cwd(), absolute)
  if (!local || local.startsWith('..') || isAbsolute(local)) throw new Error(`${key} must remain inside the synthetic EV12 workspace`)
  return absolute
}
let disposeCanvasIpc: (() => void) | null = null
let disposeCanvasTrashIpc: (() => void) | null = null
let disposeContextIpc: (() => void) | null = null
let disposeBrowserIpc: (() => void) | null = null
let disposeUsageIpc: (() => void) | null = null
let disposeBackupIpc: (() => void) | null = null
let disposeAppearanceIpc: (() => void) | null = null
let disposeLocaleIpc: (() => void) | null = null
let disposeNavigationIpc: (() => void) | null = null
let disposeCanvasStructureIpc: (() => void) | null = null
let disposeTerminalIpc: (() => void) | null = null
let disposeArchiveIpc: (() => void) | null = null
let disposeLibraryIpc: (() => void) | null = null
let disposeBuilderRemoteIpc: (() => void) | null = null
let disposeGitHubIpc: (() => void) | null = null
let chatgptAccount: ChatGPTAccount | null = null
let disposeNativeConversationIpc: (() => void) | null = null
let disposeConversationIpc: (() => void) | null = null
let disposeExecutionIpc: (() => void) | null = null
let disposeEnvironmentIpc: (() => void) | null = null
let disposeNotificationIpc: (() => void) | null = null
let disposeEv12Ipc: (() => void) | null = null
let flushBeforeClose: (() => Promise<boolean>) | null = null

function requireCore(): CoreApplication {
  if (!core) throw new Error('Nodus Core is unavailable')
  return core
}

async function createMainWindow(): Promise<BrowserWindow> {
  const window = new BrowserWindow({ ...createMainWindowOptions(preloadPath), icon: brandIconPath })
  if (process.platform === 'darwin') app.dock?.setIcon(brandIconPath)
  mainWindow = window
  let allowClose = false
  const closeGate = new ContinuityCloseGate(id => window.webContents.send('nodus:continuity:flush', id))
  const requestClose = async () => { const ok = await closeGate.request(); if (!ok && !window.isDestroyed()) window.webContents.send('nodus:continuity:cancel'); return ok }
  flushBeforeClose = requestClose
  const trusted = (event: IpcMainInvokeEvent) => event.sender === window.webContents && event.senderFrame === window.webContents.mainFrame
  disposeLibraryIpc?.()
  ipcMain.removeHandler('nodus:frontend:tools'); ipcMain.removeHandler('nodus:frontend:relations'); ipcMain.removeHandler('nodus:frontend:source-handoff'); ipcMain.removeHandler('nodus:frontend:history')
  registerFrontendClosureIpc(ipcMain, requireCore(), event => trusted(event as IpcMainInvokeEvent))
  disposeLibraryIpc = registerLibraryIpc(ipcMain, requireCore().library, event => trusted(event as IpcMainInvokeEvent), requireCore().flows)
  disposeBuilderRemoteIpc?.()
  const builderRemote = new BuilderRemoteService({ ...builderRemoteStorage(app.getPath('userData')), fetch, validateProject: id => { if (!requireCore().repositories.projects.get(id)) throw new Error('Builder project not found') } })
  disposeBuilderRemoteIpc = registerBuilderRemoteIpc(ipcMain, builderRemote, event => trusted(event as IpcMainInvokeEvent))
  disposeGitHubIpc?.()
  const github = new GitHubService({ openExternal: url => shell.openExternal(url, { activate: true }), credentials: githubStorage(app.getPath('userData')), cliCredential: githubCliCredential, fetch,
    localProject: async id => {
      const project = requireCore().repositories.projects.get(id)
      if (!project) throw new Error('Project not found')
      const snapshot = await requireCore().environmentService.snapshot(id)
      const remotes: { name: string; url: string }[] = []
      let remotesAvailable = snapshot.git.available
      if (snapshot.git.available) {
        try {
          const result = await promisify(execFile)('git', ['-C', project.workspacePath, 'config', '--get-regexp', '^remote\\..*\\.url$'], { encoding: 'utf8', windowsHide: true, timeout: 10_000, maxBuffer: 64_000 })
          for (const line of result.stdout.split(/\r?\n/u)) { const match = /^remote\.(.+)\.url\s+(.+)$/u.exec(line); if (match) remotes.push({ name: match[1]!, url: match[2]! }) }
        } catch (error) { remotesAvailable = error instanceof Error && 'code' in error && error.code === 1 /* Git config exits 1 when no remote matches. */ }
      }
      return { branch: snapshot.git.branch, revision: snapshot.git.revision, remotes, remotesAvailable }
    }, createSource: input => requireCore().sources.create(input),
  })
  disposeGitHubIpc = registerGitHubIpc(ipcMain, github, event => trusted(event as IpcMainInvokeEvent))
  disposeProviderFocusIpc?.()
  disposeProviderFocusIpc = registerProviderFocusIpc(ipcMain, providerFocusRuntime, window, event => trusted(event as IpcMainInvokeEvent), (projectId, nodeId) => {
    const node = requireCore().repositories.nodes.get(nodeId)
    if (!node || node.projectId !== projectId || node.type !== 'CONVERSATION') throw new Error('Provider Conversation not found in project')
  })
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
  disposeMcpIpc?.()
  if(mcp)disposeMcpIpc=registerMcpIpc(ipcMain,mcp,event=>{const e=event as IpcMainInvokeEvent;return e.sender===window.webContents&&e.senderFrame===window.webContents.mainFrame})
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
  disposeLocaleIpc?.()
  disposeLocaleIpc = registerLocaleIpc(ipcMain, join(app.getPath('userData'), 'locale-preference.json'), event => trusted(event as IpcMainInvokeEvent))
  disposeCanvasTrashIpc?.()
  disposeCanvasTrashIpc = registerCanvasTrashIpc(ipcMain, requireCore().canvasTrash, event => trusted(event as IpcMainInvokeEvent))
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
  disposeUsageIpc = registerUsageIpc(ipcMain, { snapshot: () => requireCore().usageService.latest() }, (event) =>
    (event as IpcMainInvokeEvent).sender === window.webContents && (event as IpcMainInvokeEvent).senderFrame === window.webContents.mainFrame,
  )
  disposeBackupIpc?.()
  disposeBackupIpc = registerBackupIpc(ipcMain, () => requireCore().profileBackup, {
    destination: async () => { const selected = await dialog.showOpenDialog(window, { title: 'Choose where to save the Nodus backup', properties: ['openDirectory', 'createDirectory'] }); return selected.canceled ? null : selected.filePaths[0] ?? null },
    source: async () => { const selected = await dialog.showOpenDialog(window, { title: 'Choose a Nodus backup folder', properties: ['openDirectory'] }); return selected.canceled ? null : selected.filePaths[0] ?? null },
  }, () => { app.relaunch(); app.quit() }, event => {
    const incoming = event as IpcMainInvokeEvent
    return incoming.sender === window.webContents && incoming.senderFrame === window.webContents.mainFrame
  })
  disposeEnvironmentIpc?.()
  disposeEnvironmentIpc = registerEnvironmentIpc(ipcMain, requireCore().environmentService, event => {
    const incoming = event as IpcMainInvokeEvent
    return incoming.sender === window.webContents && incoming.senderFrame === window.webContents.mainFrame
  })
  disposeNotificationIpc?.()
  disposeNotificationIpc = registerNotificationIpc(ipcMain, requireCore().notificationService, event => {
    const incoming = event as IpcMainInvokeEvent
    return incoming.sender === window.webContents && incoming.senderFrame === window.webContents.mainFrame
  })
  disposeEv12Ipc?.()
  disposeEv12Ipc = registerEv12Ipc(ipcMain, { permissions: requireCore().permissionService, recovery: requireCore().recoveryService, bundles: requireCore().projectBundleService }, {
    exportPath: async projectId => {
      const fixturePath = ev12FixtureDialogPath('NODUS_EV12_EXPORT_PATH'); if (fixturePath) return fixturePath
      const project = requireCore().repositories.projects.get(projectId); if (!project) throw new Error('Project not found')
      const selected = await dialog.showSaveDialog(window, { title: 'Export Nodus project', defaultPath: `${project.name.replace(/[^A-Za-z0-9._-]+/gu, '-')}.nodus`, filters: [{ name: 'Nodus Project', extensions: ['nodus'] }] })
      return selected.canceled ? null : selected.filePath ?? null
    },
    importPath: async () => { const fixturePath = ev12FixtureDialogPath('NODUS_EV12_IMPORT_PATH'); if (fixturePath) return fixturePath; const selected = await dialog.showOpenDialog(window, { title: 'Choose Nodus project bundle', properties: ['openFile'], filters: [{ name: 'Nodus Project', extensions: ['nodus'] }] }); return selected.canceled ? null : selected.filePaths[0] ?? null },
    workspacePath: async () => { const fixturePath = ev12FixtureDialogPath('NODUS_EV12_WORKSPACE_PATH'); if (fixturePath) return fixturePath; const selected = await dialog.showOpenDialog(window, { title: 'Choose workspace for imported project', properties: ['openDirectory', 'createDirectory'] }); return selected.canceled ? null : selected.filePaths[0] ?? null },
  }, event => { const incoming = event as IpcMainInvokeEvent; return incoming.sender === window.webContents && incoming.senderFrame === window.webContents.mainFrame })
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
    deleteConnection: (input) => requireCore().canvasService.deleteConnection(input),
    updateConnection: (input) => requireCore().canvasService.updateConnection(input),
  }, (event) => (event as IpcMainInvokeEvent).sender === window.webContents)
  const terminalScope = (projectId: string, nodeId: string | null, sessionId?: string) => {
    const application = requireCore(); const project = application.repositories.projects.get(projectId); const node = nodeId ? application.repositories.nodes.get(nodeId) : null
    if (!project) throw new Error('Project not found')
    if (nodeId === null) { if (!sessionId) throw new Error('Shell session required'); application.execution.workspaceShell(projectId,sessionId) }
    else if (!node || node.projectId !== projectId || node.type !== 'TERMINAL') throw new Error('Terminal node not found in project')
    const session = sessionId ? application.repositories.terminals.get(sessionId) : null
    if (sessionId && (!session || session.projectId !== projectId || session.nodeId !== nodeId)) throw new Error('Terminal session not found for node')
    return { application, project, session }
  }
  disposeTerminalIpc?.()
  disposeTerminalIpc = registerTerminalIpc(ipcMain, {
    validate: (projectId,nodeId,sessionId) => { terminalScope(projectId,nodeId,sessionId) },
    snapshot: async (projectId, nodeId) => {
      const { application } = terminalScope(projectId, nodeId)
      const sessions = application.repositories.terminals.listByProject(projectId).filter(session => session.nodeId === nodeId)
      const session = sessions.at(-1) ?? null
      let scrollback = ''
      if (session && application.terminals.listLive().some(candidate => candidate.id === session.id)) scrollback = application.terminals.getScrollback(session.id)
      else if (session) scrollback = await readStoppedTerminalOutput(join(dirname(process.env['NODUS_DATA_PATH'] ?? join(app.getPath('userData'), 'nodus.sqlite')), 'terminal-logs'), session)
      return { session, scrollback, sequence: session && application.terminals.listLive().some(candidate=>candidate.id===session.id) ? application.terminals.getOutputSequence(session.id) : 0 }
    },
    start: async (projectId, nodeId, columns, rows) => {
      const { application, project } = terminalScope(projectId, nodeId)
      if (application.terminals.listLive().some(session => session.projectId === projectId && session.nodeId === nodeId)) throw new Error('Terminal node already has a live session')
      return application.terminalActions.start({ projectId, nodeId, cwd: project.workspacePath, columns, rows })
    },
    write: (projectId, nodeId, sessionId, data) => { const { application } = terminalScope(projectId, nodeId, sessionId); application.terminals.write(sessionId, data) },
    resize: (projectId, nodeId, sessionId, columns, rows) => { const { application } = terminalScope(projectId, nodeId, sessionId); application.terminals.resize(sessionId, columns, rows) },
    interrupt: async (projectId, nodeId, sessionId) => { const { application } = terminalScope(projectId, nodeId, sessionId); await application.terminalActions.interrupt(sessionId) },
    stop: async (projectId, nodeId, sessionId) => { const { application } = terminalScope(projectId, nodeId, sessionId); await application.terminalActions.stop(sessionId) },
    observe: (projectId, nodeId, sessionId) => { const { application } = terminalScope(projectId, nodeId, sessionId); return application.terminals.outputStream(sessionId) },
  }, event => { const incoming = event as IpcMainInvokeEvent; return incoming.sender === window.webContents && incoming.senderFrame === window.webContents.mainFrame })
  disposeNativeConversationIpc?.()
  disposeNativeConversationIpc=registerNativeConversationIpc(ipcMain,requireCore().nativeConversations,event=>{const incoming=event as IpcMainInvokeEvent;return incoming.sender===window.webContents&&incoming.senderFrame===window.webContents.mainFrame},chatgptAccount ?? undefined)
  disposeConversationIpc?.()
  disposeArchiveIpc?.()
  disposeArchiveIpc = registerArchiveIpc(ipcMain, requireCore().archive, event => (event as IpcMainInvokeEvent).sender === window.webContents && (event as IpcMainInvokeEvent).senderFrame === window.webContents.mainFrame)
  disposeConversationIpc = registerConversationIpc(ipcMain, {
    capture: (input) => requireCore().conversationNodes.capture(input),
    propose: input => requireCore().conversationNodes.propose(input),
    timeline: (projectId, nodeId) => requireCore().conversationNodes.timeline(projectId, nodeId),
  }, event => { const incoming = event as IpcMainInvokeEvent; return incoming.sender === window.webContents && incoming.senderFrame === window.webContents.mainFrame })
  disposeProviderSurfaceIpc?.()
  disposeProviderSurfaceIpc = registerProviderSurfaceIpc(ipcMain, providerSurfaceRuntime, event => trusted(event as IpcMainInvokeEvent))
  disposeExecutionIpc?.()
  disposeExecutionIpc = registerExecutionIpc(ipcMain, { ...requireCore().execution, workspaceShell: async (projectId,id) => {
    const application = requireCore(), value = application.execution.workspaceShell(projectId,id)
    const scrollback = value.scrollback ?? await readStoppedTerminalOutput(join(dirname(process.env['NODUS_DATA_PATH'] ?? join(app.getPath('userData'), 'nodus.sqlite')), 'terminal-logs'), value.session)
    return { ...value, scrollback }
  } }, event => { const incoming = event as IpcMainInvokeEvent; return incoming.sender === window.webContents && incoming.senderFrame === window.webContents.mainFrame })
  disposeContextIpc?.()
  disposeContextIpc = registerContextIpc(ipcMain, requireCore().contextSurfaces, (event) =>
    (event as IpcMainInvokeEvent).sender === window.webContents && (event as IpcMainInvokeEvent).senderFrame === window.webContents.mainFrame,
    (input) => requireCore().contextHandoffs.create(input),
    requireCore().contextHandoffs,
    async () => {
      const selected = await dialog.showOpenDialog(window, {
        title: 'Add image to Diagram', properties: ['openFile'],
        filters: [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif'] }],
      })
      return selected.canceled ? null : selected.filePaths[0] ?? null
    },
    requireCore().sources,
    {
      list: (projectId) => requireCore().repositories.handoffs.listByProject(projectId),
      snapshot: (projectId, handoffId) => {
        const handoff = requireCore().repositories.handoffs.get(handoffId)
        if (!handoff || handoff.projectId !== projectId) throw new Error('Handoff not found in project')
        return requireCore().handoffService.snapshot(handoffId)
      },
    },
  )

  window.webContents.setWindowOpenHandler(rejectWindowOpen)
  disposeBrowserIpc?.()
  disposeBrowserIpc = registerBrowserIpc(ipcMain, requireCore().browserActions, (event) =>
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
      disposeProviderSurfaceIpc?.()
      disposeProviderSurfaceIpc = null
      disposeBuilderRemoteIpc?.()
      disposeBuilderRemoteIpc = null
      disposeGitHubIpc?.()
      disposeGitHubIpc = null
      ipcMain.removeListener('nodus:continuity:ack', acknowledge)
      ipcMain.removeListener('nodus:continuity:ready', ready)
      disposeNavigationIpc?.()
      disposeNavigationIpc = null
      disposeCanvasStructureIpc?.()
      disposeCanvasStructureIpc = null
      disposeTerminalIpc?.()
      disposeTerminalIpc = null
      disposeArchiveIpc?.()
      disposeLibraryIpc?.()
      disposeLibraryIpc = null
      disposeProviderFocusIpc?.()
      disposeProviderFocusIpc = null
      disposeArchiveIpc = null
      chatgptAccount?.cancel()
      disposeNativeConversationIpc?.()
      disposeNativeConversationIpc=null
      disposeConversationIpc?.()
      disposeConversationIpc = null
      disposeExecutionIpc?.()
      disposeExecutionIpc = null
      disposeAppearanceIpc?.()
      disposeAppearanceIpc = null
      disposeLocaleIpc?.()
      disposeLocaleIpc = null
      disposeCanvasIpc?.()
      disposeCanvasIpc = null
      disposeCanvasTrashIpc?.(); disposeCanvasTrashIpc = null
      disposeContextIpc?.()
      disposeContextIpc = null
      disposeBrowserIpc?.()
      disposeBrowserIpc = null
      disposeUsageIpc?.()
      disposeUsageIpc = null
      disposeBackupIpc?.()
      disposeBackupIpc = null
      disposeEnvironmentIpc?.()
      disposeEnvironmentIpc = null
      disposeNotificationIpc?.()
      disposeNotificationIpc = null
      disposeEv12Ipc?.()
      disposeEv12Ipc = null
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

const ownsProfile = app.requestSingleInstanceLock()
if (!ownsProfile) app.quit()
app.on('second-instance', () => {
  if (!mainWindow || mainWindow.isDestroyed()) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show(); mainWindow.focus()
})

if (ownsProfile) app.whenReady().then(async () => {
  const databasePath = process.env['NODUS_DATA_PATH'] ?? join(app.getPath('userData'), 'nodus.sqlite')
  const syntheticEv12 = !app.isPackaged && process.env['NODUS_EV12_FIXTURE'] === '1'
  const nativeNotification = createNativeNotificationDelivery({
    supported: () => Notification.isSupported(),
    create: options => new Notification(options),
    reveal: () => {
      if (!mainWindow || mainWindow.isDestroyed()) return
      if (mainWindow.isMinimized()) mainWindow.restore()
      if (!mainWindow.isVisible()) mainWindow.show()
      mainWindow.focus()
    },
    open: (notificationId, deepLink) => {
      if (!mainWindow || mainWindow.isDestroyed()) return
      mainWindow.webContents.send('nodus:notifications:deep-link', { notificationId, deepLink })
    },
  })
  // A restore scheduled in the previous session swaps data in before the database is opened.
  const restore = await applyPendingProfileRestore(dirname(databasePath))
  if (restore.status === 'FAILED') console.error(`[nodus] Backup restore was not applied: ${restore.reason}`)
  chatgptAccount ??= new ChatGPTAccount({root:app.getPath('userData'),fetch:(input,init)=>fetch(input,init),openBrowser:url=>shell.openExternal(url),reveal:()=>{if(mainWindow&&!mainWindow.isDestroyed()){if(mainWindow.isMinimized())mainWindow.restore();mainWindow.show();mainWindow.focus()}}})
  core = createCoreApplication({
    databasePath,
    appVersion: productVersion,
    conversationApi:new ConversationApiTransport({root:app.getPath('userData'),fetch:(input,init)=>fetch(input,init),chatgpt:chatgptAccount}),
    browser: new ElectronBrowserRuntime(),
    notificationCapabilities: {
      nativeSupported: syntheticEv12 ? false : Notification.isSupported(), soundSupported: syntheticEv12 ? false : Notification.isSupported(),
      osDndObservable: false, conversationResponseSupported: false, localOnly: true,
    },
    notificationPresentation: {
      changed(record) { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('nodus:notifications:changed', record) },
      toast(value) { if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('nodus:notifications:toast', value) },
      native: syntheticEv12 ? () => undefined : nativeNotification,
    },
  })
  core.start()
  mcp=new NodusMcpService({core,home:join(app.getPath('userData'),'mcp'),nodeExecutable:join(currentDirectory,'..','..','mcp','node.exe'),helperScript:join(currentDirectory,'..','..','mcp','server.mjs'),changed:()=>{if(mainWindow&&!mainWindow.isDestroyed())mainWindow.webContents.send('nodus:mcp:changed')},beforeMutation:prepareMcpMutation,afterMutation:projectId=>{if(mainWindow&&!mainWindow.isDestroyed())mainWindow.webContents.send('nodus:mcp:project-changed',projectId)}})
  await mcp.initialize()
  if (!app.isPackaged && process.env['NODUS_CANVAS_FIXTURE'] === '1') {
    await ensureCanvasFixture(core, process.cwd())
    if (process.env['NODUS_EV3_PTY_NODE']) startEv3RuntimeFixture(core, app.isPackaged, process.cwd(), tmpdir(), process.env['NODUS_EV3_PTY_NODE'])
    if (process.env['NODUS_EV12_FIXTURE'] === '1') await ensureEv12Fixture(core, app.isPackaged, process.cwd(), tmpdir(), databasePath)
  }
  await createMainWindow()

  app.on('activate', () => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      void createMainWindow()
    }
  })
}).catch(async (error: unknown) => {
  // Never display raw database paths, SQL, credentials or provider diagnostics; stderr gets only the failure's kind.
  const kind = error instanceof Error ? `${error.name}${typeof (error as NodeJS.ErrnoException).code === 'string' ? ` ${(error as NodeJS.ErrnoException).code}` : ''}` : typeof error
  process.stderr.write(`[nodus] startup failed: ${kind}\n`)
  const failureOptions = { type: 'error' as const, title: 'Nodus', message: startupFailureMessage(error, app.getLocale()), buttons: [app.getLocale().startsWith('pt') ? 'Fechar' : 'Close'], noLink: true }
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show(); mainWindow.focus()
    await dialog.showMessageBox(mainWindow, failureOptions)
  } else await dialog.showMessageBox(failureOptions)
  try { await core?.stop() } catch { /* bounded startup failure */ }
  shutdownComplete = true
  app.quit()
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
      await mcp?.close()
      disposeMcpIpc?.();disposeMcpIpc=null
      await core!.stop()
      disposeProviderSurfaceIpc?.()
      disposeProviderSurfaceIpc = null
      // Appearance does not depend on Core. Keep it available until the window's
      // closed event: renderer layout effects may still invoke it during quit.
      disposeCanvasIpc?.()
      disposeCanvasIpc = null
      disposeCanvasTrashIpc?.(); disposeCanvasTrashIpc = null
      disposeContextIpc?.()
      disposeContextIpc = null
      disposeTerminalIpc?.()
      disposeTerminalIpc = null
      disposeArchiveIpc?.()
      disposeArchiveIpc = null
      chatgptAccount?.cancel()
      disposeNativeConversationIpc?.()
      disposeNativeConversationIpc=null
      disposeConversationIpc?.()
      disposeConversationIpc = null
      shutdownComplete = true
      disposeBrowserIpc?.()
      disposeBrowserIpc = null
      disposeUsageIpc?.()
      disposeUsageIpc = null
      disposeBackupIpc?.()
      disposeBackupIpc = null
      disposeEnvironmentIpc?.()
      disposeEnvironmentIpc = null
      disposeNotificationIpc?.()
      disposeNotificationIpc = null
      disposeEv12Ipc?.()
      disposeEv12Ipc = null
      app.quit()
    })()
  }
})

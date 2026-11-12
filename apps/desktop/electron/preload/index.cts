const { contextBridge, ipcRenderer } = require('electron') as typeof import('electron')

const runtime = Object.freeze({
  appName: 'Nodus' as const,
  platform: process.platform,
})
const navigation = Object.freeze({
  snapshot: () => ipcRenderer.invoke('nodus:navigation'),
  command: (input: unknown) => ipcRenderer.invoke('nodus:navigation', input),
  onFlush: (flush: () => Promise<void>, onCancel: () => void) => {
    const listener = (_event: unknown, id: unknown) => {
      if (typeof id !== 'string') return
      void Promise.resolve().then(flush).then(() => ipcRenderer.send('nodus:continuity:ack', id, true), () => ipcRenderer.send('nodus:continuity:ack', id, false))
    }
    ipcRenderer.on('nodus:continuity:flush', listener)
    const cancel = () => onCancel()
    ipcRenderer.on('nodus:continuity:cancel', cancel)
    ipcRenderer.send('nodus:continuity:ready')
    return () => { ipcRenderer.removeListener('nodus:continuity:flush', listener); ipcRenderer.removeListener('nodus:continuity:cancel', cancel) }
  },
})

const canvas = Object.freeze({
  listProjects: () => ipcRenderer.invoke('nodus:projects:list'),
  openProject: () => ipcRenderer.invoke('nodus:projects:open'),
  snapshot: (projectId: string) => ipcRenderer.invoke('nodus:canvas:snapshot', projectId),
  createNode: (input: unknown) => ipcRenderer.invoke('nodus:canvas:create-node', input),
  updateNodeGeometry: (input: unknown) => ipcRenderer.invoke('nodus:canvas:update-node-geometry', input),
  createConnection: (input: unknown) => ipcRenderer.invoke('nodus:canvas:create-connection', input),
  deleteConnection: (input: unknown) => ipcRenderer.invoke('nodus:canvas:delete-connection', input),
  updateConnection: (input: unknown) => ipcRenderer.invoke('nodus:canvas:update-connection', input),
})
const canvasStructure = Object.freeze({
  snapshot: (projectId: string) => ipcRenderer.invoke('nodus:canvas-structure:snapshot', projectId),
  commit: (input: unknown) => ipcRenderer.invoke('nodus:canvas-structure:commit', input),
  runtime: (projectId: string) => ipcRenderer.invoke('nodus:canvas-structure:runtime', projectId),
  stopNode: (input: unknown) => ipcRenderer.invoke('nodus:canvas-structure:stop', input),
})
const terminalAttachments = new Map<string, number>()
const canvasTrash = Object.freeze({
  list: (projectId: string) => ipcRenderer.invoke('nodus:canvas-trash:list', { projectId }),
  restore: (projectId: string, nodeId: string) => ipcRenderer.invoke('nodus:canvas-trash:restore', { projectId, nodeId }),
  purge: (projectId: string, nodeId: string, confirmation: 'DELETE') => ipcRenderer.invoke('nodus:canvas-trash:purge', { projectId, nodeId, confirmation }),
})
const terminal = Object.freeze({
  snapshot: (projectId: string, nodeId: string) => ipcRenderer.invoke('nodus:terminal:snapshot', { projectId, nodeId }),
  start: (input: unknown) => ipcRenderer.invoke('nodus:terminal:start', input),
  write: (input: unknown) => ipcRenderer.invoke('nodus:terminal:write', input),
  resize: (input: unknown) => ipcRenderer.invoke('nodus:terminal:resize', input),
  interrupt: (input: unknown) => ipcRenderer.invoke('nodus:terminal:interrupt', input),
  stop: (input: unknown) => ipcRenderer.invoke('nodus:terminal:stop', input),
  attach: (input: unknown) => {
    const key = JSON.stringify(input); const count = terminalAttachments.get(key) ?? 0
    terminalAttachments.set(key, count + 1)
    if (count) return Promise.resolve(true)
    return ipcRenderer.invoke('nodus:terminal:attach', input).catch((cause: unknown) => { terminalAttachments.delete(key); throw cause })
  },
  detach: (input: unknown) => {
    const key = JSON.stringify(input); const count = terminalAttachments.get(key) ?? 0
    if (count > 1) { terminalAttachments.set(key, count - 1); return Promise.resolve(true) }
    terminalAttachments.delete(key)
    return ipcRenderer.invoke('nodus:terminal:detach', input)
  },
  onOutput: (listener: (event: unknown) => void) => {
    const handler = (_event: unknown, value: unknown) => listener(value)
    ipcRenderer.on('nodus:terminal:output', handler)
    return () => ipcRenderer.removeListener('nodus:terminal:output', handler)
  },
})
const archive = Object.freeze({
  policy: () => ipcRenderer.invoke('nodus:archive:policy'),
  setPolicy: (input: unknown) => ipcRenderer.invoke('nodus:archive:set-policy', input),
  capture: (input: unknown) => ipcRenderer.invoke('nodus:archive:capture', input),
  list: (input: unknown) => ipcRenderer.invoke('nodus:archive:list', input),
  read: (input: unknown) => ipcRenderer.invoke('nodus:archive:read', input),
  pin: (input: unknown) => ipcRenderer.invoke('nodus:archive:pin', input),
  source: (input: unknown) => ipcRenderer.invoke('nodus:archive:source', input),
  handoff: (input: unknown) => ipcRenderer.invoke('nodus:archive:handoff', input),
  continuation: (input: unknown) => ipcRenderer.invoke('nodus:archive:continuation', input),
})
const library = Object.freeze({
  catalog: () => ipcRenderer.invoke('nodus:library:catalog'),
  favorite: (id: string, enabled: boolean) => ipcRenderer.invoke('nodus:library:favorite', { id, enabled }),
  saveDefinition: (input: unknown) => ipcRenderer.invoke('nodus:library:saveDefinition', input),
  duplicateDefinition: (id: string, version: number) => ipcRenderer.invoke('nodus:library:duplicateDefinition', { id, version }),
  deleteDefinition: (id: string) => ipcRenderer.invoke('nodus:library:deleteDefinition', { id }),
  paths: (projectId: string) => ipcRenderer.invoke('nodus:library:paths', { projectId }),
  drafts: (projectId: string) => ipcRenderer.invoke('nodus:library:drafts', { projectId }),
  propose: (input: unknown) => ipcRenderer.invoke('nodus:library:propose', input),
  apply: (projectId: string, draftId: string) => ipcRenderer.invoke('nodus:library:apply', { projectId, draftId }),
  editPath: (input: unknown) => ipcRenderer.invoke('nodus:library:editPath', input),
  savePath: (projectId: string, pathId: string, name: string) => ipcRenderer.invoke('nodus:library:savePath', { projectId, pathId, name }),
  discardDraft: (projectId: string, draftId: string) => ipcRenderer.invoke('nodus:library:discardDraft', { projectId, draftId }),
  recordResearch: (input: unknown) => ipcRenderer.invoke('nodus:library:recordResearch', input),
  flowState: (projectId: string, pathId: string) => ipcRenderer.invoke('nodus:library:flowState', { projectId, pathId }),
  flowRun: (projectId: string, pathId: string) => ipcRenderer.invoke('nodus:library:flowRun', { projectId, pathId }),
  flowPreview: (projectId: string, pathId: string, nodeId: string, profileId: string | null, locale: 'en' | 'pt-BR', purpose: 'ANALYZE' | 'IMPLEMENT') => ipcRenderer.invoke('nodus:library:flowPreview', { projectId, pathId, nodeId, profileId, locale, purpose }),
  flowStart: (projectId: string, pathId: string, nodeId: string, previewId: string) => ipcRenderer.invoke('nodus:library:flowStart', { projectId, pathId, nodeId, previewId }),
  flowApplyAnalysis: (projectId: string, pathId: string, nodeId: string) => ipcRenderer.invoke('nodus:library:flowApplyAnalysis', { projectId, pathId, nodeId }),
  flowApprove: (projectId: string, pathId: string, nodeId: string, locale: 'en' | 'pt-BR') => ipcRenderer.invoke('nodus:library:flowApprove', { projectId, pathId, nodeId, locale }),
  flowComplete: (projectId: string, pathId: string, nodeId: string, output: string) => ipcRenderer.invoke('nodus:library:flowComplete', { projectId, pathId, nodeId, output }),
  flowSkip: (projectId: string, pathId: string, nodeId: string) => ipcRenderer.invoke('nodus:library:flowSkip', { projectId, pathId, nodeId }),
  flowReopen: (projectId: string, pathId: string, nodeId: string) => ipcRenderer.invoke('nodus:library:flowReopen', { projectId, pathId, nodeId }),
  flowReset: (projectId: string, pathId: string) => ipcRenderer.invoke('nodus:library:flowReset', { projectId, pathId }),
})
const conversation = Object.freeze({ timeline: (projectId: string, nodeId: string) => ipcRenderer.invoke('nodus:conversation:timeline', { projectId, nodeId }), capture: (input: unknown) => ipcRenderer.invoke('nodus:conversation:capture', input),
  propose: (input: unknown) => ipcRenderer.invoke('nodus:conversation:propose', input),
  providerSnapshot: (provider: string) => ipcRenderer.invoke('nodus:provider-surface:snapshot', provider),
  openProvider: (provider: string) => ipcRenderer.invoke('nodus:provider-surface:open', provider),
})
const providerFocus = Object.freeze({
  confirmAuth: (input: unknown) => ipcRenderer.invoke('nodus:provider-focus:confirmAuth', input),
  snapshot: (input: unknown) => ipcRenderer.invoke('nodus:provider-focus:snapshot', input),
  connect: (input: unknown) => ipcRenderer.invoke('nodus:provider-focus:connect', input),
  open: (input: unknown) => ipcRenderer.invoke('nodus:provider-focus:open', input),
  bounds: (input: unknown) => ipcRenderer.invoke('nodus:provider-focus:bounds', input),
  release: (input: unknown) => ipcRenderer.invoke('nodus:provider-focus:release', input),
  disconnect: (input: unknown) => ipcRenderer.invoke('nodus:provider-focus:disconnect', input),
  reset: (input: unknown) => ipcRenderer.invoke('nodus:provider-focus:reset', input),
})
const builderRemote = Object.freeze({
  status: () => ipcRenderer.invoke('nodus:builder-remote:status'),
  configure: (input: unknown) => ipcRenderer.invoke('nodus:builder-remote:configure', input),
  credential: (input: unknown) => ipcRenderer.invoke('nodus:builder-remote:credential', input),
  disconnect: () => ipcRenderer.invoke('nodus:builder-remote:disconnect'),
  prepare: (input: unknown) => ipcRenderer.invoke('nodus:builder-remote:prepare', input),
  decide: (input: unknown) => ipcRenderer.invoke('nodus:builder-remote:decide', input),
})

const context = Object.freeze({
  viewFile: (projectId: string, nodeId: string, path: string) => ipcRenderer.invoke('nodus:context:view-file', { projectId, nodeId, path }),
  fileDiff: (projectId: string, nodeId: string, path: string) => ipcRenderer.invoke('nodus:context:file-diff', { projectId, nodeId, path }),
  createHandoff: (input: unknown) => ipcRenderer.invoke('nodus:context:create-handoff', input),
  previewHandoff: (input: unknown) => ipcRenderer.invoke('nodus:context:preview-handoff', input),
  confirmHandoff: (input: unknown) => ipcRenderer.invoke('nodus:context:confirm-handoff', input),
  filesSnapshot: (projectId: string, nodeId: string, directoryPath?: string) => ipcRenderer.invoke('nodus:context:files-snapshot', { projectId, nodeId, ...(directoryPath ? { directoryPath } : {}) }),
  setFileSelection: (input: unknown) => ipcRenderer.invoke('nodus:context:set-file-selection', input),
  getNote: (projectId: string, nodeId: string) => ipcRenderer.invoke('nodus:context:get-note', { projectId, nodeId }),
  saveNote: (input: unknown) => ipcRenderer.invoke('nodus:context:save-note', input),
  toggleChecklistItem: (input: unknown) => ipcRenderer.invoke('nodus:context:toggle-checklist-item', input),
    getDiagram: (projectId: string, nodeId: string) => ipcRenderer.invoke('nodus:context:get-diagram', { projectId, nodeId }),
    dependencyDiagram: (projectId: string, nodeId: string) => ipcRenderer.invoke('nodus:context:dependency-diagram', { projectId, nodeId }),
  saveDiagram: (input: unknown) => ipcRenderer.invoke('nodus:context:save-diagram', input),
  chooseDiagramImage: (projectId: string, nodeId: string) => ipcRenderer.invoke('nodus:context:choose-diagram-image', { projectId, nodeId }),
  diagramAssetData: (projectId: string, nodeId: string, artifactRef: string) => ipcRenderer.invoke('nodus:context:diagram-asset-data', { projectId, nodeId, artifactRef }),
  contextForNode: (projectId: string, nodeId: string, ordinal = 0) => ipcRenderer.invoke('nodus:context:for-node', { projectId, nodeId, ordinal }),
  listSources: (projectId: string) => ipcRenderer.invoke('nodus:context:list-sources', { projectId }),
  createSource: (input: unknown) => ipcRenderer.invoke('nodus:context:create-source', input),
  setSourceSelected: (projectId: string, sourceId: string, selected: boolean) => ipcRenderer.invoke('nodus:context:set-source-selected', { projectId, sourceId, selected }),
  removeSource: (projectId: string, sourceId: string) => ipcRenderer.invoke('nodus:context:remove-source', { projectId, sourceId }),
  inspectSource: (projectId: string, sourceId: string) => ipcRenderer.invoke('nodus:context:inspect-source', { projectId, sourceId }),
  compileSources: (projectId: string, sourceIds: readonly string[]) => ipcRenderer.invoke('nodus:context:compile-sources', { projectId, sourceIds }),
  listHandoffs: (projectId: string) => ipcRenderer.invoke('nodus:context:list-handoffs', { projectId }),
  handoffSnapshot: (projectId: string, handoffId: string) => ipcRenderer.invoke('nodus:context:handoff-snapshot', { projectId, handoffId }),
})

const browser = Object.freeze({
  snapshot: (projectId: string, nodeId: string) => ipcRenderer.invoke('nodus:browser:snapshot', { projectId, nodeId }),
  create: (input: unknown) => ipcRenderer.invoke('nodus:browser:create', input),
  navigate: (input: unknown) => ipcRenderer.invoke('nodus:browser:navigate', input),
  reload: (projectId: string, sessionId: string) => ipcRenderer.invoke('nodus:browser:reload', { projectId, sessionId }),
  observe: (input: unknown) => ipcRenderer.invoke('nodus:browser:observe', input),
  close: (projectId: string, sessionId: string) => ipcRenderer.invoke('nodus:browser:close', { projectId, sessionId }),
})
const nativeConversation=Object.freeze({
  chatgptStatus: (input: unknown) => ipcRenderer.invoke('nodus:chatgpt-account:status', input),
  chatgptSignIn: (input: unknown) => ipcRenderer.invoke('nodus:chatgpt-account:sign-in', input),
  chatgptCancel: (input: unknown) => ipcRenderer.invoke('nodus:chatgpt-account:cancel', input),
  chatgptSelect: (input: unknown) => ipcRenderer.invoke('nodus:chatgpt-account:select', input),snapshot:(projectId:string,nodeId:string)=>ipcRenderer.invoke('nodus:native-conversation:snapshot',{projectId,nodeId}),create:(input:unknown)=>ipcRenderer.invoke('nodus:native-conversation:create',input),configure:(input:unknown)=>ipcRenderer.invoke('nodus:native-conversation:configure',input),select:(input:unknown)=>ipcRenderer.invoke('nodus:native-conversation:select',input),draft:(input:unknown)=>ipcRenderer.invoke('nodus:native-conversation:draft',input),messages:(input:unknown)=>ipcRenderer.invoke('nodus:native-conversation:messages',input),send:(input:unknown)=>ipcRenderer.invoke('nodus:native-conversation:send',input),cancel:(input:unknown)=>ipcRenderer.invoke('nodus:native-conversation:cancel',input),source:(input:unknown)=>ipcRenderer.invoke('nodus:native-conversation:source',input)})
const usage = Object.freeze({ snapshot: () => ipcRenderer.invoke('nodus:usage:snapshot') })
const environment = Object.freeze({
  snapshot: (projectId: string) => ipcRenderer.invoke('nodus:environment:snapshot', { projectId }),
  activity: (projectId: string) => ipcRenderer.invoke('nodus:environment:activity', { projectId }),
  interrupt: (projectId: string, sessionId: string) => ipcRenderer.invoke('nodus:environment:interrupt', { projectId, sessionId }),
  stop: (projectId: string, sessionId: string) => ipcRenderer.invoke('nodus:environment:stop', { projectId, sessionId }),
  log: (projectId: string, sessionId: string) => ipcRenderer.invoke('nodus:environment:log', { projectId, sessionId }),
})
const notifications = Object.freeze({
  snapshot: (projectId: string | null = null) => ipcRenderer.invoke('nodus:notifications:snapshot', { projectId }),
  markRead: (notificationId: string) => ipcRenderer.invoke('nodus:notifications:mark-read', { notificationId }),
  markAllRead: (projectId: string | null = null) => ipcRenderer.invoke('nodus:notifications:mark-all-read', { projectId }),
  saveGlobal: (preferences: unknown) => ipcRenderer.invoke('nodus:notifications:save-global', { preferences }),
  saveProject: (projectId: string, preferences: unknown) => ipcRenderer.invoke('nodus:notifications:save-project', { projectId, preferences }),
  useGlobal: (projectId: string) => ipcRenderer.invoke('nodus:notifications:use-global', { projectId }),
  onChanged: (listener: () => void) => {
    const handler = () => listener(); ipcRenderer.on('nodus:notifications:changed', handler)
    return () => ipcRenderer.removeListener('nodus:notifications:changed', handler)
  },
  onToast: (listener: (value: unknown) => void) => {
    const handler = (_event: unknown, value: unknown) => listener(value); ipcRenderer.on('nodus:notifications:toast', handler)
    return () => ipcRenderer.removeListener('nodus:notifications:toast', handler)
  },
  onDeepLink: (listener: (value: unknown) => void) => {
    const handler = (_event: unknown, value: unknown) => listener(value); ipcRenderer.on('nodus:notifications:deep-link', handler)
    return () => ipcRenderer.removeListener('nodus:notifications:deep-link', handler)
  },
})
const execution = Object.freeze({
  catalog: () => ipcRenderer.invoke('nodus:execution:catalog'),
  profiles: (projectId: string) => ipcRenderer.invoke('nodus:execution:profiles', { projectId }),
  saveProfile: (input: unknown) => ipcRenderer.invoke('nodus:execution:save-profile', input),
  deleteProfile: (projectId: string, profileId: string) => ipcRenderer.invoke('nodus:execution:delete-profile', { projectId, profileId }),
  note: (projectId: string, noteId: string) => ipcRenderer.invoke('nodus:execution:note', { projectId, noteId }),
  configureNote: (input: unknown) => ipcRenderer.invoke('nodus:execution:configure-note', input),
  transitionItem: (input: unknown) => ipcRenderer.invoke('nodus:execution:transition-item', input),
  previewItem: (projectId: string, noteId: string, itemId: string) => ipcRenderer.invoke('nodus:execution:preview-item', { projectId, noteId, itemId }),
  executeItem: (projectId: string, noteId: string, itemId: string, previewId: string) => ipcRenderer.invoke('nodus:execution:execute-item', { projectId, noteId, itemId, previewId }),
  workspace: (projectId: string) => ipcRenderer.invoke('nodus:execution:workspace', { projectId }),
  updatePresentation: (input: unknown) => ipcRenderer.invoke('nodus:execution:update-presentation', input),
  selectSession: (projectId: string, id: string | null) => ipcRenderer.invoke('nodus:execution:select-session', { projectId, id }),
  agentTerminal: (projectId:string,agentId:string) => ipcRenderer.invoke('nodus:execution:agent-terminal',{projectId,agentId}),
  startAgentTerminal: (projectId:string,agentId:string,approvalId?:string) => ipcRenderer.invoke('nodus:execution:start-agent-terminal',{projectId,agentId,...(approvalId ? {approvalId} : {})}),
  cancelAgentTerminal: (projectId:string,agentId:string) => ipcRenderer.invoke('nodus:execution:cancel-agent-terminal',{projectId,agentId}),
  createShellSession: (projectId: string) => ipcRenderer.invoke('nodus:execution:create-shell-session', { projectId }),
  workspaceShell: (projectId: string, id: string) => ipcRenderer.invoke('nodus:execution:workspace-shell', { projectId, id }),
  prepareAgentTask: (input: unknown) => ipcRenderer.invoke('nodus:execution:prepare-agent-task', input),
  canvasApiProviders: (projectId: string) => ipcRenderer.invoke('nodus:execution:canvas-api-providers', { projectId }),
  bindCanvasAgent: (input: unknown) => ipcRenderer.invoke('nodus:execution:bind-canvas-agent', input),
  createAgentSession: (projectId: string, profileId: string) => ipcRenderer.invoke('nodus:execution:create-agent-session', { projectId, profileId }),
  listAgentSessions: (projectId: string) => ipcRenderer.invoke('nodus:execution:list-agent-sessions', { projectId }),
  agentSessionDetail: (projectId: string, sessionId: string) => ipcRenderer.invoke('nodus:execution:agent-session-detail', { projectId, sessionId }),
  previewRun: (input: unknown) => ipcRenderer.invoke('nodus:execution:preview-run', input),
  startRun: (projectId: string, previewId: string) => ipcRenderer.invoke('nodus:execution:start-run', { projectId, previewId }),
  runDetail: (projectId: string, runId: string) => ipcRenderer.invoke('nodus:execution:run-detail', { projectId, runId }),
  runDiff: (projectId: string, runId: string) => ipcRenderer.invoke('nodus:execution:run-diff', { projectId, runId }),
  formatRunResult: (projectId: string, runId: string) => ipcRenderer.invoke('nodus:execution:format-run-result', { projectId, runId }),
  addResultToConversation: (projectId: string, runId: string, nodeId: string) => ipcRenderer.invoke('nodus:execution:add-result', { projectId, runId, nodeId }),
})
const appearance = Object.freeze({ apply: (theme: unknown) => ipcRenderer.invoke('nodus:appearance:apply', theme), localePreference: () => ipcRenderer.invoke('nodus:locale:read'), saveLocalePreference: (value: unknown) => ipcRenderer.invoke('nodus:locale:save', value) })
const permissions = Object.freeze({
  snapshot: (projectId: string | null = null) => ipcRenderer.invoke('nodus:permissions:snapshot', { projectId }),
  resolve: (input: unknown) => ipcRenderer.invoke('nodus:permissions:resolve', input),
  saveRule: (input: unknown) => ipcRenderer.invoke('nodus:permissions:save-rule', input),
  removeRule: (id: string) => ipcRenderer.invoke('nodus:permissions:remove-rule', { id }),
})
const recovery = Object.freeze({ snapshot: () => ipcRenderer.invoke('nodus:recovery:snapshot') })
const bundle = Object.freeze({
  summary: (projectId: string) => ipcRenderer.invoke('nodus:bundle:summary', { projectId }),
  exportProject: (projectId: string) => ipcRenderer.invoke('nodus:bundle:export', { projectId }),
  previewImport: (authorityProjectId: string) => ipcRenderer.invoke('nodus:bundle:preview-import', { projectId: authorityProjectId }),
  importProject: (authorityProjectId: string, sourcePath: string) => ipcRenderer.invoke('nodus:bundle:import', { authorityProjectId, sourcePath }),
})
const backup = Object.freeze({
  state: () => ipcRenderer.invoke('nodus:backup:state'),
  create: () => ipcRenderer.invoke('nodus:backup:create'),
  previewRestore: () => ipcRenderer.invoke('nodus:backup:preview-restore'),
  scheduleRestore: () => ipcRenderer.invoke('nodus:backup:schedule-restore'),
  cancelRestore: () => ipcRenderer.invoke('nodus:backup:cancel-restore'),
  restart: () => ipcRenderer.invoke('nodus:backup:restart'),
})
const github = Object.freeze({
  open: (input: unknown) => ipcRenderer.invoke('nodus:github:open', input),
  status: () => ipcRenderer.invoke('nodus:github:status'), connect: () => ipcRenderer.invoke('nodus:github:connect'), cancel: () => ipcRenderer.invoke('nodus:github:cancel'), disconnect: () => ipcRenderer.invoke('nodus:github:disconnect'), refresh: () => ipcRenderer.invoke('nodus:github:refresh'),
  repositories: (input: unknown) => ipcRenderer.invoke('nodus:github:repositories', input), repository: (input: unknown) => ipcRenderer.invoke('nodus:github:repository', input), project: (input: unknown) => ipcRenderer.invoke('nodus:github:project', input), source: (input: unknown) => ipcRenderer.invoke('nodus:github:source', input),
  activity: (input: unknown) => ipcRenderer.invoke('nodus:github:activity', input), cancelActivity: () => ipcRenderer.invoke('nodus:github:cancelActivity'),
})
const frontend = Object.freeze({ history: (projectId:string) => ipcRenderer.invoke('nodus:frontend:history',{projectId}), tools: () => ipcRenderer.invoke('nodus:frontend:tools'), relations: (projectId:string,sourceId:string) => ipcRenderer.invoke('nodus:frontend:relations',{projectId,sourceId}), sourceHandoff: (projectId:string,sourceId:string,instruction:string) => ipcRenderer.invoke('nodus:frontend:source-handoff',{projectId,sourceId,instruction}) })
const mcp = Object.freeze({
 snapshot:()=>ipcRenderer.invoke('nodus:mcp:snapshot'),enable:(enabled:boolean)=>ipcRenderer.invoke('nodus:mcp:enable',enabled),save:(input:unknown)=>ipcRenderer.invoke('nodus:mcp:save',input),
 transition:(id:string,state:string)=>ipcRenderer.invoke('nodus:mcp:transition',{id,state}),configuration:(id:string)=>ipcRenderer.invoke('nodus:mcp:configuration',id),reviewTask:(id:string,approve:boolean)=>ipcRenderer.invoke('nodus:mcp:review-task',{id,approve}),
 onMutation:(prepare:(id:string)=>Promise<void>,release:(projectId:string|null)=>void)=>{
  const pending=new Set<string>(),begin=(_event:unknown,id:unknown)=>{if(typeof id!=='string')return;pending.add(id);void Promise.resolve().then(()=>prepare(id)).then(()=>{if(pending.has(id))ipcRenderer.send('nodus:mcp:mutation-ack',id,true);else release(null)},()=>{ipcRenderer.send('nodus:mcp:mutation-ack',id,false);release(null)})},end=(_event:unknown,id:unknown)=>{if(typeof id==='string')pending.delete(id);release(null)},changed=(_event:unknown,projectId:unknown)=>{if(typeof projectId==='string')release(projectId)}
  ipcRenderer.on('nodus:mcp:mutation-prepare',begin);ipcRenderer.on('nodus:mcp:mutation-finish',end);ipcRenderer.on('nodus:mcp:project-changed',changed)
  return()=>{pending.clear();ipcRenderer.removeListener('nodus:mcp:mutation-prepare',begin);ipcRenderer.removeListener('nodus:mcp:mutation-finish',end);ipcRenderer.removeListener('nodus:mcp:project-changed',changed);release(null)}
 }
})
contextBridge.exposeInMainWorld('nodus', Object.freeze({ mcp, frontend, github, runtime, builderRemote, providerFocus, library, archive, canvas, canvasStructure, canvasTrash, terminal, nativeConversation, conversation, context, browser, execution, usage, environment, notifications, permissions, recovery, bundle, backup, appearance, navigation }))

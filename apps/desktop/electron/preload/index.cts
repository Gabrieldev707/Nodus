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
})
const canvasStructure = Object.freeze({
  snapshot: (projectId: string) => ipcRenderer.invoke('nodus:canvas-structure:snapshot', projectId),
  commit: (input: unknown) => ipcRenderer.invoke('nodus:canvas-structure:commit', input),
  runtime: (projectId: string) => ipcRenderer.invoke('nodus:canvas-structure:runtime', projectId),
  stopNode: (input: unknown) => ipcRenderer.invoke('nodus:canvas-structure:stop', input),
})

const context = Object.freeze({
  createHandoff: (input: unknown) => ipcRenderer.invoke('nodus:context:create-handoff', input),
  filesSnapshot: (projectId: string, nodeId: string) => ipcRenderer.invoke('nodus:context:files-snapshot', { projectId, nodeId }),
  setFileSelection: (input: unknown) => ipcRenderer.invoke('nodus:context:set-file-selection', input),
  getNote: (projectId: string, nodeId: string) => ipcRenderer.invoke('nodus:context:get-note', { projectId, nodeId }),
  saveNote: (input: unknown) => ipcRenderer.invoke('nodus:context:save-note', input),
  toggleChecklistItem: (input: unknown) => ipcRenderer.invoke('nodus:context:toggle-checklist-item', input),
  getDiagram: (projectId: string, nodeId: string) => ipcRenderer.invoke('nodus:context:get-diagram', { projectId, nodeId }),
  saveDiagram: (input: unknown) => ipcRenderer.invoke('nodus:context:save-diagram', input),
  contextForNode: (projectId: string, nodeId: string, ordinal = 0) => ipcRenderer.invoke('nodus:context:for-node', { projectId, nodeId, ordinal }),
})

const browser = Object.freeze({
  snapshot: (projectId: string, nodeId: string) => ipcRenderer.invoke('nodus:browser:snapshot', { projectId, nodeId }),
  create: (input: unknown) => ipcRenderer.invoke('nodus:browser:create', input),
  navigate: (input: unknown) => ipcRenderer.invoke('nodus:browser:navigate', input),
  reload: (projectId: string, sessionId: string) => ipcRenderer.invoke('nodus:browser:reload', { projectId, sessionId }),
  observe: (input: unknown) => ipcRenderer.invoke('nodus:browser:observe', input),
  close: (projectId: string, sessionId: string) => ipcRenderer.invoke('nodus:browser:close', { projectId, sessionId }),
})
const usage = Object.freeze({ snapshot: () => ipcRenderer.invoke('nodus:usage:snapshot') })
const appearance = Object.freeze({ apply: (theme: unknown) => ipcRenderer.invoke('nodus:appearance:apply', theme) })
contextBridge.exposeInMainWorld('nodus', Object.freeze({ runtime, canvas, canvasStructure, context, browser, usage, appearance, navigation }))

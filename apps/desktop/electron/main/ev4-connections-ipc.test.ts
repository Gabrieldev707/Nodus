import { describe, expect, it, vi } from 'vitest'
import { registerCanvasIpc, canvasIpcChannels } from './canvas-ipc.js'
import { registerContextIpc, contextIpcChannels } from './context-ipc.js'

describe('EV4 validated transport', () => {
  it('rejects untrusted, malformed and extra confirmation bytes before invoking Core', () => {
    const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
    const ipc = { handle(channel: string, handler: (event: unknown, input?: unknown) => unknown) { handlers.set(channel, handler) }, removeHandler(channel: string) { handlers.delete(channel) } }
    const updateConnection = vi.fn(); const preview = vi.fn(); const confirm = vi.fn()
    const disposeCanvas = registerCanvasIpc(ipc, { listProjects: () => [], openProject: () => null, snapshot: vi.fn(), createNode: vi.fn(), updateNodeGeometry: vi.fn(), createConnection: vi.fn(), deleteConnection: vi.fn(), updateConnection }, event => event === 'trusted')
    const disposeContext = registerContextIpc(ipc, { filesSnapshot: () => [], setFileSelection: vi.fn(), getNote: () => null, saveNote: vi.fn(), toggleChecklistItem: vi.fn(), getDiagram: () => null, saveDiagram: vi.fn(), contextForNode: () => [] }, event => event === 'trusted', vi.fn(), { preview, confirm })
    const projectId = '9d74067e-3df0-44d2-b214-f9debf646c95'
    const id = '2539baf9-af3c-42b4-982d-ea64baa76440'
    const settings = { projectId, connectionId: id, routing: 'STEP', eligibleContextTypes: ['NOTE'] }
    const update = handlers.get(canvasIpcChannels.updateConnection)!
    expect(() => update('untrusted', settings)).toThrow(/Untrusted/)
    expect(() => update('trusted', { ...settings, eligibleContextTypes: ['EXECUTE'] })).toThrow(/Invalid/)
    update('trusted', settings)
    expect(updateConnection).toHaveBeenCalledExactlyOnceWith(settings)
    const previewInput = { projectId, nodeId: id, destinationNodeId: projectId, instruction: 'Review' }
    const previewHandler = handlers.get(contextIpcChannels.previewHandoff)!
    expect(() => previewHandler('untrusted', previewInput)).toThrow(/Untrusted/)
    previewHandler('trusted', previewInput)
    expect(preview).toHaveBeenCalledExactlyOnceWith(previewInput)
    const confirmation = { projectId, previewId: id }
    const confirmHandler = handlers.get(contextIpcChannels.confirmHandoff)!
    expect(() => confirmHandler('untrusted', confirmation)).toThrow(/Untrusted/)
    expect(() => confirmHandler('trusted', { ...confirmation, context: 'replacement bytes' })).toThrow(/Invalid/)
    confirmHandler('trusted', confirmation)
    expect(confirm).toHaveBeenCalledExactlyOnceWith(confirmation)
    disposeCanvas(); disposeContext()
    expect(handlers.size).toBe(0)
  })
})

import { describe, expect, it, vi } from 'vitest'

import { contextIpcChannels, registerContextIpc, type ContextIpcMain } from './context-ipc.js'

const projectId = '9d74067e-3df0-44d2-b214-f9debf646c95'
const nodeId = '2539baf9-af3c-42b4-982d-ea64baa76440'
const handoffId = '05be4589-746f-4e66-9cb3-eb7859a37d30'

describe('Gate 7 context IPC boundary', () => {
  it('allowlists narrow channels and validates trust and file-selection inputs', async () => {
    const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
    const ipcMain: ContextIpcMain = {
      handle(channel, handler) { handlers.set(channel, handler) },
      removeHandler(channel) { handlers.delete(channel) },
    }
    const setFileSelection = vi.fn(() => [])
    const importDiagramAsset = vi.fn(() => ({ artifactRef: `diagram-assets/${projectId}/${'a'.repeat(64)}.png`, mimeType: 'image/png' as const, byteLength: 8 }))
    const diagramAssetData = vi.fn(() => 'data:image/png;base64,ZmFrZQ==')
    const sources = {
      list: vi.fn(() => []), create: vi.fn((input) => ({ id: 'source', ...input })),
      setSelected: vi.fn(), remove: vi.fn(), inspect: vi.fn(), compile: vi.fn(() => ({ selections: [], excluded: [] })),
    }
    const history = { list: vi.fn(() => [{ id: handoffId, projectId }]), snapshot: vi.fn(() => ({ items: [], manifest: { items: [] } })) }
    const dispose = registerContextIpc(ipcMain, {
      filesSnapshot: async () => [], setFileSelection,
      getNote: () => null, saveNote: vi.fn(), toggleChecklistItem: vi.fn(),
      getDiagram: () => null, saveDiagram: vi.fn(), contextForNode: async () => [], importDiagramAsset, diagramAssetData,
    }, (event) => event === 'trusted', vi.fn(), undefined, async () => 'C:\\fixture\\image.png', sources, history)

    expect([...handlers.keys()].sort()).toEqual(Object.values(contextIpcChannels).sort())
    for (const [channel, handler] of handlers) {
      await expect(Promise.resolve().then(() => handler('untrusted', { projectId, nodeId })), channel).rejects.toThrow('Untrusted')
    }
    await expect(Promise.resolve().then(() => handlers.get(contextIpcChannels.dependencyDiagram)!('trusted', { projectId, nodeId, workspacePath: 'C:/outside' }))).rejects.toThrow('Invalid dependency diagram scope')
    const select = handlers.get(contextIpcChannels.setFileSelection)!
    await expect(Promise.resolve().then(() => select('untrusted', { projectId, nodeId, path: 'src/a.ts', selected: true })))
      .rejects.toThrow('Untrusted context IPC sender')
    await expect(Promise.resolve().then(() => select('trusted', { projectId, nodeId, path: '../secret', selected: true })))
      .rejects.toThrow('Invalid file selection input')
    await expect(Promise.resolve().then(() => select('trusted', { projectId, nodeId, path: 'src/a.ts', selected: true })))
      .resolves.toEqual([])
    expect(setFileSelection).toHaveBeenCalledOnce()

    await expect(Promise.resolve(handlers.get(contextIpcChannels.chooseDiagramImage)!('trusted', { projectId, nodeId }))).resolves.toMatchObject({ mimeType: 'image/png' })
    expect(importDiagramAsset).toHaveBeenCalledWith(projectId, nodeId, 'C:\\fixture\\image.png')
    await expect(Promise.resolve(handlers.get(contextIpcChannels.diagramAssetData)!('trusted', { projectId, nodeId, artifactRef: `diagram-assets/${projectId}/${'a'.repeat(64)}.png` }))).resolves.toContain('base64')
    await expect(Promise.resolve().then(() => handlers.get(contextIpcChannels.diagramAssetData)!('untrusted', {}))).rejects.toThrow('Untrusted context IPC sender')

    await expect(Promise.resolve(handlers.get(contextIpcChannels.listSources)!('trusted', { projectId }))).resolves.toEqual([])
    await expect(Promise.resolve().then(() => handlers.get(contextIpcChannels.createSource)!('trusted', { projectId, type: 'FILE', origin: 'workspace', locator: { path: '../escape' }, selected: true }))).rejects.toThrow('Invalid Source input')
    await expect(Promise.resolve(handlers.get(contextIpcChannels.compileSources)!('trusted', { projectId, sourceIds: [] }))).resolves.toEqual({ selections: [], excluded: [] })
    await expect(Promise.resolve().then(() => handlers.get(contextIpcChannels.removeSource)!('untrusted', { projectId, sourceId: nodeId }))).rejects.toThrow('Untrusted context IPC sender')
    await expect(Promise.resolve(handlers.get(contextIpcChannels.listHandoffs)!('trusted', { projectId }))).resolves.toEqual([{ id: handoffId, projectId }])
    await expect(Promise.resolve(handlers.get(contextIpcChannels.handoffSnapshot)!('trusted', { projectId, handoffId }))).resolves.toMatchObject({ items: [] })
    await expect(Promise.resolve().then(() => handlers.get(contextIpcChannels.handoffSnapshot)!('trusted', { projectId, handoffId: '../escape' }))).rejects.toThrow('Invalid Handoff scope')

    dispose()
    expect(handlers.size).toBe(0)
  })
})

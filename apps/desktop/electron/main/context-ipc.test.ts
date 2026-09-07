import { describe, expect, it, vi } from 'vitest'

import { contextIpcChannels, registerContextIpc, type ContextIpcMain } from './context-ipc.js'

const projectId = '9d74067e-3df0-44d2-b214-f9debf646c95'
const nodeId = '2539baf9-af3c-42b4-982d-ea64baa76440'

describe('Gate 7 context IPC boundary', () => {
  it('allowlists narrow channels and validates trust and file-selection inputs', async () => {
    const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
    const ipcMain: ContextIpcMain = {
      handle(channel, handler) { handlers.set(channel, handler) },
      removeHandler(channel) { handlers.delete(channel) },
    }
    const setFileSelection = vi.fn(() => [])
    const dispose = registerContextIpc(ipcMain, {
      filesSnapshot: async () => [], setFileSelection,
      getNote: () => null, saveNote: vi.fn(), toggleChecklistItem: vi.fn(),
      getDiagram: () => null, saveDiagram: vi.fn(), contextForNode: async () => [],
    }, (event) => event === 'trusted', vi.fn())

    expect([...handlers.keys()].sort()).toEqual(Object.values(contextIpcChannels).sort())
    const select = handlers.get(contextIpcChannels.setFileSelection)!
    await expect(Promise.resolve().then(() => select('untrusted', { projectId, nodeId, path: 'src/a.ts', selected: true })))
      .rejects.toThrow('Untrusted context IPC sender')
    await expect(Promise.resolve().then(() => select('trusted', { projectId, nodeId, path: '../secret', selected: true })))
      .rejects.toThrow('Invalid file selection input')
    await expect(Promise.resolve().then(() => select('trusted', { projectId, nodeId, path: 'src/a.ts', selected: true })))
      .resolves.toEqual([])
    expect(setFileSelection).toHaveBeenCalledOnce()

    dispose()
    expect(handlers.size).toBe(0)
  })
})

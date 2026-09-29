import type { Node } from '@nodus/domain'
import { describe, expect, it } from 'vitest'

import { canvasIpcChannels, registerCanvasIpc, type CanvasIpcMain } from './canvas-ipc.js'

describe('Canvas IPC boundary', () => {
  it('registers only narrow channels, validates input, and rejects untrusted senders', async () => {
    const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
    const ipcMain: CanvasIpcMain = {
      handle(channel, handler) { handlers.set(channel, handler) },
      removeHandler(channel) { handlers.delete(channel) },
    }
    const node: Node = {
      id: '2539baf9-af3c-42b4-982d-ea64baa76440', projectId: '9d74067e-3df0-44d2-b214-f9debf646c95',
      type: 'CONVERSATION', position: { x: 0, y: 0 }, size: { width: 280, height: 180 },
      configuration: {}, visualState: {}, createdAt: '2026-09-04T19:00:00.000Z', updatedAt: '2026-09-04T19:00:00.000Z',
    }
    const created: unknown[] = []; const deleted: unknown[] = []
    const dispose = registerCanvasIpc(ipcMain, {
      listProjects: () => [], openProject: async () => null,
      snapshot: () => ({ projectId: node.projectId, nodes: [], connections: [], runtime: [] }),
      createNode: (input) => { created.push(input); return node },
      updateNodeGeometry: () => node,
      createConnection: () => { throw new Error('unused') },
      deleteConnection: (input) => { deleted.push(input); return true },
    }, (event) => event === 'trusted')

    expect([...handlers.keys()].sort()).toEqual(Object.values(canvasIpcChannels).sort())
    const create = handlers.get(canvasIpcChannels.createNode)!
    await expect(Promise.resolve().then(() => create('untrusted', {
      projectId: node.projectId, type: 'CONVERSATION', position: { x: 0, y: 0 }, size: { width: 280, height: 180 },
    }))).rejects.toThrow('Untrusted Canvas IPC sender')
    await expect(Promise.resolve().then(() => create('trusted', {
      projectId: node.projectId, type: 'CONVERSATION', position: { x: 0, y: 0 }, size: { width: 100, height: 50 },
    }))).rejects.toThrow('Invalid Canvas node input')
    await expect(Promise.resolve().then(() => create('trusted', {
      projectId: node.projectId, type: 'CONVERSATION', position: { x: 0, y: 0 }, size: { width: 280, height: 180 },
    }))).resolves.toBe(node)
    expect(created).toHaveLength(1)

    const remove = handlers.get(canvasIpcChannels.deleteConnection)!
    await expect(Promise.resolve().then(() => remove('trusted', { projectId: node.projectId, connectionId: node.id, extra: true })))
      .rejects.toThrow('Invalid Canvas connection deletion')
    await expect(Promise.resolve(remove('trusted', { projectId: node.projectId, connectionId: node.id }))).resolves.toBe(true)
    expect(deleted).toEqual([{ projectId: node.projectId, connectionId: node.id }])

    dispose()
    expect(handlers.size).toBe(0)
  })
})

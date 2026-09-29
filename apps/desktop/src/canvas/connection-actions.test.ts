import { describe, expect, it, vi } from 'vitest'
import type { CanvasDocument } from '@nodus/domain'
import { CanvasEditor } from './editor-store.js'
import { canConnect, deleteConnection, handoffDestinations, reconcileConnectionTransition } from './connection-actions.js'

const document: CanvasDocument = { projectId: 'p', version: 0, updatedAt: '', structure: { nodes: ['a', 'b', 'c'].map(id => ({ id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 280, height: 180 }, frameId: null })), frames: [], preferences: { background: 'DOTS', intensity: .35, minimap: true, snap: false } } }
describe('EV4 connection interaction boundary', () => {
  it('rejects View, self, missing and existing destinations', () => {
    const editor = new CanvasEditor(document, [], [])
    expect(canConnect(editor, 'a', 'b')).toBe(false)
    editor.setMode('EDIT')
    expect(canConnect(editor, 'a', 'b')).toBe(true)
    expect(canConnect(editor, 'a', 'a')).toBe(false)
    expect(canConnect(editor, 'a', 'missing')).toBe(false)
    editor.addEdge({ id: 'ab', source: 'a', target: 'b', type: 'semantic' })
    expect(canConnect(editor, 'a', 'b')).toBe(false)
    expect(canConnect(editor, 'a', 'c')).toBe(true)
  })
  it('keeps selected connection and unrelated geometry stable on policy update', () => {
    const editor = new CanvasEditor(document, [], [{ id: 'ab', source: 'a', target: 'b', type: 'semantic' }])
    editor.selectInspector('ab'); const nodes = editor.store.getState().nodes
    editor.updateEdge({ id: 'ab', source: 'a', target: 'b', type: 'semantic', data: { state: 'RESULT', direction: 'FORWARD' } })
    expect(editor.store.getState().inspectorId).toBe('ab')
    expect(editor.store.getState().nodes[0]).toBe(nodes[0])
    expect(editor.store.getState().dirty).toBe(false)
    editor.store.setState({ connectMode: true, connectSource: 'a' }); editor.setMode('VIEW')
    expect(editor.store.getState().connectSource).toBeNull()
    expect(editor.store.getState().connectMode).toBe(false)
  })

  it('derives a newly created Handoff destination from the live editor edge', () => {
    const editor = new CanvasEditor(document, [], [])
    const connection = {
      id: 'ab', projectId: 'p', sourceNodeId: 'a', targetNodeId: 'b', direction: 'FORWARD' as const,
      contextPolicy: { explicit: true }, capabilities: ['HANDOFF'], lastHandoffId: null, state: 'IDLE' as const,
      createdAt: '2026-09-09T05:00:00.000Z', updatedAt: '2026-09-09T05:00:00.000Z',
    }
    editor.addEdge({ id: connection.id, source: 'a', target: 'b', type: 'semantic', data: { state: connection.state, direction: connection.direction, connection } })

    expect(handoffDestinations('a', editor.store.getState().nodes, editor.store.getState().edges)).toEqual([
      { id: 'b', type: 'NOTE' },
    ])
  })

  it('persists deletion before recording the reversible editor transition', async () => {
    const editor = new CanvasEditor(document, [], [{ id: 'ab', source: 'a', target: 'b', type: 'semantic' }]); editor.setMode('EDIT'); editor.selectInspector('ab')
    const remove = vi.fn(async () => true)
    await deleteConnection(editor, 'p', 'ab', { deleteConnection: remove })
    expect(remove).toHaveBeenCalledWith({ projectId: 'p', connectionId: 'ab' })
    expect(editor.store.getState().edges).toEqual([])
    expect(editor.store.getState().inspectorId).toBeNull()
    await editor.undo(); expect(editor.store.getState().edges).toHaveLength(1)
  })

  it('refuses connection deletion in View mode without calling persistence', async () => {
    const editor = new CanvasEditor(document, [], [{ id: 'ab', source: 'a', target: 'b', type: 'semantic' }])
    const remove = vi.fn(async () => true)
    await expect(deleteConnection(editor, 'p', 'ab', { deleteConnection: remove })).rejects.toThrow('Switch to Edit')
    expect(remove).not.toHaveBeenCalled(); expect(editor.store.getState().edges).toHaveLength(1)
  })

  it('reconciles undo and redo using authoritative persisted connection ids', async () => {
    const connection = { id: 'restored', projectId: 'p', sourceNodeId: 'a', targetNodeId: 'b', direction: 'FORWARD' as const, contextPolicy: { explicit: true }, capabilities: ['HANDOFF'], lastHandoffId: null, state: 'IDLE' as const, createdAt: '', updatedAt: '' }
    const createConnection = vi.fn(async () => connection); const deleteConnection = vi.fn(async () => true)
    const before = [{ id: 'old', source: 'a', target: 'b', type: 'semantic' as const }]
    expect(await reconcileConnectionTransition('p', before, [], { createConnection, deleteConnection })).toEqual([])
    expect(deleteConnection).toHaveBeenCalledWith({ projectId: 'p', connectionId: 'old' })
    const restored = await reconcileConnectionTransition('p', [], before, { createConnection, deleteConnection })
    expect(createConnection).toHaveBeenCalledWith({ projectId: 'p', sourceNodeId: 'a', targetNodeId: 'b' })
    expect(restored[0]).toMatchObject({ id: 'restored', source: 'a', target: 'b', data: { connection } })
  })
})

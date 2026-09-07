import { describe, expect, it } from 'vitest'
import type { CanvasDocument } from '@nodus/domain'
import { CanvasEditor } from './editor-store.js'
const document = (): CanvasDocument => ({ projectId: 'project', version: 0, updatedAt: '', structure: { nodes: [{ id: 'a', type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 280, height: 180 }, frameId: null }, { id: 'b', type: 'NOTE', position: { x: 500, y: 0 }, size: { width: 280, height: 180 }, frameId: null }], frames: [], preferences: { background: 'DOTS', intensity: .35, minimap: true, snap: false } } })
describe('EV3 granular editor state', () => {
  it('runtime ticks never notify structural subscribers or replace geometry', () => {
    const editor = new CanvasEditor(document(), [], [])
    let notifications = 0; editor.store.subscribe(() => notifications++)
    const before = editor.store.getState()
    editor.updateRuntime([{ nodeId: 'a', kind: 'TERMINAL', status: 'ACTIVE', canStop: true }])
    editor.updateRuntime([{ nodeId: 'a', kind: 'TERMINAL', status: 'STOPPED', canStop: false }])
    expect(notifications).toBe(0); expect(editor.store.getState()).toBe(before)
    expect(editor.runtime.getState()['a']?.status).toBe('STOPPED')
  })
  it('drag has one undo step, stable unrelated node data and stable edges', () => {
    const editor = new CanvasEditor(document(), [], [])
    editor.setMode('EDIT'); const before = editor.store.getState()
    editor.beginGesture()
    for (let x = 1; x <= 20; x++) editor.changes([{ id: 'a', type: 'position', position: { x, y: 0 }, dragging: true }])
    editor.finishGesture()
    expect(editor.store.getState().nodes[1]).toBe(before.nodes[1])
    expect(editor.store.getState().edges).toBe(before.edges)
    expect(editor.store.getState().nodes[0]!.data).toBe(before.nodes[0]!.data)
    editor.undo(); expect(editor.structure.nodes[0]!.position.x).toBe(0)
    expect(editor.store.getState().canUndo).toBe(false)
  })
  it('View denies structural gestures, selection stays separate and stale selection is pruned', () => {
    const editor = new CanvasEditor(document(), [], [], ['a', 'missing'])
    expect(editor.store.getState().selectedIds).toEqual(['a'])
    editor.changes([{ id: 'a', type: 'position', position: { x: 90, y: 0 } }]); editor.finishGesture()
    expect(editor.structure.nodes[0]!.position.x).toBe(0)
    editor.changes([{ id: 'b', type: 'select', selected: true }])
    expect(editor.store.getState().selectedIds).toEqual(['a', 'b'])
    expect(editor.store.getState().canUndo).toBe(false)
  })
})

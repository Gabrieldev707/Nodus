import { describe, expect, it } from 'vitest'
import type { CanvasDocument } from '@nodus/domain'
import { CanvasEditor } from './editor-store.js'
import { connectionCancelCommand } from './CanvasTools.js'
import { CommandRegistry } from '../navigation/command-registry.js'

const document: CanvasDocument = { projectId: 'p', version: 0, updatedAt: '', structure: { nodes: [], frames: [], preferences: { background: 'DOTS', intensity: .35, minimap: false, snap: false } } }
const escape = { key: 'Escape', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false }
describe('Canvas connection Escape ownership', () => {
  it.each([false, true])('cancels a toolbar-owned connection gesture (dragging=%s) without changing saved structure', async dragging => {
    const editor = new CanvasEditor(document, [], []); editor.setMode('EDIT')
    editor.store.setState({ connectMode: !dragging, connectDragging: dragging, connectSource: 'a', connectTarget: 'b' })
    const structure = editor.structure, edges = editor.store.getState().edges
    const registry = new CommandRegistry([connectionCancelCommand(editor)])
    const command = registry.shortcut(escape, false); expect(command?.id).toBe('canvas.cancel-connect')
    expect(await registry.execute(command!.id)).toBe(true)
    expect(editor.store.getState()).toMatchObject({ connectMode: false, connectDragging: false, connectSource: null, connectTarget: null, dirty: false })
    expect(editor.structure).toBe(structure); expect(editor.store.getState().edges).toBe(edges)
  })
  it('leaves idle Escape to its existing owner and does not steal editable input', () => {
    const editor = new CanvasEditor(document, [], []); editor.setMode('EDIT')
    const fallback = { id: 'focus.exit', title: 'Exit focus', scope: 'Canvas' as const, shortcut: 'escape', run: () => undefined }
    const registry = new CommandRegistry([connectionCancelCommand(editor), fallback])
    expect(registry.shortcut(escape, false)).toBe(fallback)
    editor.store.setState({ connectMode: true }); expect(registry.shortcut(escape, true)).toBeNull()
    editor.setMode('VIEW'); expect(registry.shortcut(escape, false)).toBe(fallback)
  })
})
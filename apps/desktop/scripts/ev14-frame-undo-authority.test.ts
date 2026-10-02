import { expect, test } from 'vitest'
import { CanvasEditor } from '../src/canvas/editor-store.js'
import type { CanvasDocument } from '@nodus/domain'
import { buildCanvasFixture } from './ev13-e-fixture.mjs'

test('one uninterrupted Frame drag is one history transaction and one Undo restores Frame and children', async () => {
  const fixture = buildCanvasFixture(24, 48)
  const document: CanvasDocument = { projectId: fixture.projectId, version: 0, updatedAt: '', structure: fixture.structure as CanvasDocument['structure'] }
  const editor = new CanvasEditor(document, [], [])
  editor.setMode('EDIT')
  const before = structuredClone(editor.structure)
  const frame = fixture.frameId
  editor.beginGesture()
  for (let step = 1; step <= 4; step++) {
    editor.changes([{ id: frame, type: 'position', position: { x: before.frames[0]!.position.x + step * 9.5, y: before.frames[0]!.position.y + step * 7 }, dragging: true }])
    if (step === 3) editor.flushGesture()
  }
  editor.finishGesture()
  expect(editor.history['past']).toHaveLength(1)
  expect(editor.structure.frames[0]!.position).toEqual({ x: before.frames[0]!.position.x + 38, y: before.frames[0]!.position.y + 28 })
  for (const child of before.nodes.filter(node => node.frameId === frame)) {
    const moved = editor.structure.nodes.find(node => node.id === child.id)!
    expect(moved.position).toEqual({ x: child.position.x + 38, y: child.position.y + 28 })
    expect(moved.frameId).toBe(frame)
  }
  await editor.undo()
  expect(editor.structure).toEqual(before)
  expect(editor.history['past']).toHaveLength(0)
  expect(editor.history['future']).toHaveLength(1)
  await editor.redo()
  expect(editor.structure.frames[0]!.position).toEqual({ x: before.frames[0]!.position.x + 38, y: before.frames[0]!.position.y + 28 })
  for (const child of before.nodes.filter(node => node.frameId === frame)) {
    const moved = editor.structure.nodes.find(node => node.id === child.id)!
    expect(moved.position).toEqual({ x: child.position.x + 38, y: child.position.y + 28 })
    expect(moved.frameId).toBe(frame)
  }
})

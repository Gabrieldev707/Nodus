import { describe, expect, it } from 'vitest'
import type { DiagramDocumentState } from './diagram-model.js'
import {
  alignDiagramSelection, commitDiagram, createDiagramElement, distributeDiagramSelection,
  duplicateDiagramSelection, groupDiagramSelection, initialDiagramHistory, moveDiagramElements,
  redoDiagram, reconcileDiagramSave, removeDiagramElements, resizeDiagramElement, rotateDiagramElement, undoDiagram,
} from './diagram-model.js'

const document = (): DiagramDocumentState => ({
  title: 'Architecture',
  elements: [
    createDiagramElement('a', 'RECTANGLE', 10, 20, 0),
    createDiagramElement('b', 'ELLIPSE', 250, 80, 1),
    createDiagramElement('c', 'TEXT', 510, 140, 2),
  ],
  edges: [{ id: 'r1', sourceId: 'a', targetId: 'b', label: 'calls', kind: 'ARROW', stroke: '#626975', strokeWidth: 1.5 }],
})

describe('Diagram structured operations', () => {
  it('adopts the normalized saved document without dropping the undo history', () => {
    const original = document(), submitted = { ...original, title: 'Saved architecture' }
    const history = commitDiagram(initialDiagramHistory(original), submitted)
    const normalized = { ...submitted, elements: submitted.elements.map(element => ({ ...element, asset: null })) }
    const reconciled = reconcileDiagramSave(history, submitted, normalized)
    expect(reconciled.present).toBe(normalized)
    expect(undoDiagram(reconciled).present).toEqual(original)
  })
  it('preserves edits made while a Diagram save is in flight', () => {
    const submitted = document(), latest = { ...submitted, title: 'New unsaved decision' }
    const history = commitDiagram(initialDiagramHistory(submitted), latest)
    expect(reconcileDiagramSave(history, submitted, { ...submitted, title: 'Saved title' })).toBe(history)
    expect(history.present.title).toBe('New unsaved decision')
  })
  it('moves, resizes and rotates explicit geometry without changing stable ids', () => {
    const moved = moveDiagramElements(document(), new Set(['a', 'b']), 15, -5)
    expect(moved.elements.map(item => item.id)).toEqual(['a', 'b', 'c'])
    expect(moved.elements[0]?.geometry).toMatchObject({ x: 25, y: 15 })
    const resized = resizeDiagramElement(moved, 'a', 220, 96)
    expect(resized.elements[0]?.geometry).toMatchObject({ width: 220, height: 96 })
    expect(rotateDiagramElement(resized, 'a', -30).elements[0]?.geometry?.rotation).toBe(330)
  })

  it('duplicates selected structure with new ids and remapped internal relationships', () => {
    let sequence = 0
    const result = duplicateDiagramSelection(document(), new Set(['a', 'b']), prefix => `${prefix}${++sequence}`)
    expect(result.ids).toEqual(new Set(['el1', 'el2']))
    expect(result.document.elements).toHaveLength(5)
    expect(result.document.edges[1]).toMatchObject({ id: 'rel3', sourceId: 'el1', targetId: 'el2', label: 'calls' })
  })

  it('duplicates a selected group with transitive descendants, parent links and internal relationships', () => {
    const grouped = groupDiagramSelection(document(), new Set(['a', 'b']), 'frame1')
    const frame2 = createDiagramElement('frame2', 'FRAME', 0, 0, -2)
    const nested = { ...grouped, elements: [frame2, ...grouped.elements.map(item => item.id === 'frame1' ? { ...item, parentId: 'frame2' } : item)] }
    let sequence = 0
    const result = duplicateDiagramSelection(nested, new Set(['frame2']), prefix => `${prefix}${++sequence}`)
    const copies = result.document.elements.slice(nested.elements.length)
    expect(copies).toHaveLength(4)
    const frame2Copy = copies.find(item => item.kind === 'FRAME' && item.parentId === null)
    const frame1Copy = copies.find(item => item.kind === 'FRAME' && item.parentId !== null)
    expect(frame1Copy?.parentId).toBe(frame2Copy?.id)
    expect(copies.filter(item => item.parentId === frame1Copy?.id)).toHaveLength(2)
    expect(result.document.edges.slice(nested.edges.length)).toHaveLength(1)
  })

  it('groups, aligns, distributes and deletes structural descendants and relationships', () => {
    const grouped = groupDiagramSelection(document(), new Set(['a', 'b']), 'frame1')
    expect(grouped.elements.find(item => item.id === 'a')?.parentId).toBe('frame1')
    expect(grouped.elements.find(item => item.id === 'frame1')?.kind).toBe('FRAME')
    const aligned = alignDiagramSelection(grouped, new Set(['a', 'b']), 'top')
    expect(aligned.elements.find(item => item.id === 'a')?.geometry?.y).toBe(aligned.elements.find(item => item.id === 'b')?.geometry?.y)
    const distributed = distributeDiagramSelection(document(), new Set(['a', 'b', 'c']), 'horizontal')
    expect(distributed.elements[1]?.geometry?.x).toBe(260)
    const removed = removeDiagramElements(grouped, new Set(['frame1']))
    expect(removed.elements.map(item => item.id)).toEqual(['c'])
    expect(removed.edges).toEqual([])
  })

  it('keeps a bounded single history and clears redo after a new structural operation', () => {
    const initial = initialDiagramHistory(document())
    const moved = commitDiagram(initial, moveDiagramElements(initial.present, new Set(['a']), 10, 0))
    expect(undoDiagram(moved).present.elements[0]?.geometry?.x).toBe(10)
    expect(redoDiagram(undoDiagram(moved)).present.elements[0]?.geometry?.x).toBe(20)
    const branched = commitDiagram(undoDiagram(moved), resizeDiagramElement(document(), 'a', 200, 100))
    expect(branched.future).toEqual([])
  })
})

import type { CanvasFrame, CanvasStructure } from '@nodus/domain'
import { NODE_MIN_SIZE } from '@nodus/domain/canvas-constants'

type Point = { x: number; y: number }
type Box = { id: string; position: Point; size: { width: number; height: number } }
export type Alignment = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom'
const all = (structure: CanvasStructure): Box[] => [...structure.frames, ...structure.nodes]
const roots = (structure: CanvasStructure, ids: readonly string[]) => {
  const selected = new Set(ids)
  return all(structure).filter(item => selected.has(item.id) && !structure.nodes.some(node => node.id === item.id && node.frameId && selected.has(node.frameId)))
}
export function moveItems(structure: CanvasStructure, ids: readonly string[], delta: Point): CanvasStructure {
  if (!delta.x && !delta.y) return structure
  const selected = new Set(ids)
  const move = <T extends Box>(item: T): T => ({ ...item, position: { x: item.position.x + delta.x, y: item.position.y + delta.y } })
  return containFrames({ ...structure, nodes: structure.nodes.map(node => selected.has(node.id) || (node.frameId && selected.has(node.frameId)) ? move(node) : node), frames: structure.frames.map(frame => selected.has(frame.id) ? move(frame) : frame) })
}
export function resizeItem(structure: CanvasStructure, id: string, size: Box['size']): CanvasStructure {
  return containFrames({ ...structure, nodes: structure.nodes.map(node => node.id === id ? { ...node, size: { width: Math.max(NODE_MIN_SIZE[node.type].width, size.width), height: Math.max(NODE_MIN_SIZE[node.type].height, size.height) } } : node), frames: structure.frames.map(frame => frame.id === id ? { ...frame, size: { width: Math.max(320, size.width), height: Math.max(220, size.height) } } : frame) })
}
export function bounds(items: readonly Box[]) {
  const x = Math.min(...items.map(item => item.position.x)); const y = Math.min(...items.map(item => item.position.y))
  return { x, y, width: Math.max(...items.map(item => item.position.x + item.size.width)) - x, height: Math.max(...items.map(item => item.position.y + item.size.height)) - y }
}
export function containFrames(structure: CanvasStructure): CanvasStructure {
  const frames = structure.frames.map(frame => {
    const children = structure.nodes.filter(node => node.frameId === frame.id)
    if (!children.length) return frame
    const area = bounds(children); const x = Math.min(frame.position.x, area.x - 32); const y = Math.min(frame.position.y, area.y - 48)
    const width = Math.max(frame.position.x + frame.size.width, area.x + area.width + 32) - x
    const height = Math.max(frame.position.y + frame.size.height, area.y + area.height + 32) - y
    return x === frame.position.x && y === frame.position.y && width === frame.size.width && height === frame.size.height ? frame : { ...frame, position: { x, y }, size: { width, height } }
  })
  return frames.every((frame, index) => frame === structure.frames[index]) ? structure : { ...structure, frames }
}
export function createFrame(structure: CanvasStructure, ids: readonly string[], id: string, title: string): CanvasStructure {
  if (structure.frames.some(frame => ids.includes(frame.id))) throw new Error('Frames cannot contain Frames')
  const selected = structure.nodes.filter(node => ids.includes(node.id))
  const area = selected.length ? bounds(selected) : { x: 100, y: 100, width: 560, height: 320 }
  const frame: CanvasFrame = { id, title, position: { x: area.x - 32, y: area.y - 48 }, size: { width: Math.max(320, area.width + 64), height: Math.max(220, area.height + 80) } }
  return assignFrame({ ...structure, frames: [...structure.frames, frame] }, ids, id)
}
export function assignFrame(structure: CanvasStructure, ids: readonly string[], frameId: string | null): CanvasStructure {
  if (structure.frames.some(frame => ids.includes(frame.id))) throw new Error('Frames cannot contain Frames')
  if (frameId && !structure.frames.some(frame => frame.id === frameId)) throw new Error('Frame not found')
  return containFrames({ ...structure, nodes: structure.nodes.map(node => ids.includes(node.id) && node.frameId !== frameId ? { ...node, frameId } : node) })
}
export function removeItems(structure: CanvasStructure, ids: readonly string[]): CanvasStructure {
  const removed = new Set(ids)
  return { ...structure, nodes: structure.nodes.filter(node => !removed.has(node.id)).map(node => node.frameId && removed.has(node.frameId) ? { ...node, frameId: null } : node), frames: structure.frames.filter(frame => !removed.has(frame.id)) }
}
export function alignItems(structure: CanvasStructure, ids: readonly string[], alignment: Alignment): CanvasStructure {
  const items = roots(structure, ids)
  if (items.length < 2) return structure
  const area = bounds(items)
  return items.reduce((result, item) => {
    const target = alignment === 'left' ? area.x : alignment === 'center' ? area.x + (area.width - item.size.width) / 2 : alignment === 'right' ? area.x + area.width - item.size.width : alignment === 'top' ? area.y : alignment === 'middle' ? area.y + (area.height - item.size.height) / 2 : area.y + area.height - item.size.height
    return moveItems(result, [item.id], ['left', 'center', 'right'].includes(alignment) ? { x: target - item.position.x, y: 0 } : { x: 0, y: target - item.position.y })
  }, structure)
}
export function distributeItems(structure: CanvasStructure, ids: readonly string[], axis: 'horizontal' | 'vertical'): CanvasStructure {
  const horizontal = axis === 'horizontal'; const coordinate = horizontal ? 'x' : 'y'; const dimension = horizontal ? 'width' : 'height'
  const items = roots(structure, ids).sort((a, b) => a.position[coordinate] - b.position[coordinate] || a.id.localeCompare(b.id))
  if (items.length < 3) return structure
  const first = items[0]!; const last = items.at(-1)!
  const gap = (last.position[coordinate] + last.size[dimension] - first.position[coordinate] - items.reduce((sum, item) => sum + item.size[dimension], 0)) / (items.length - 1)
  let cursor = first.position[coordinate]
  return items.reduce((result, item) => { const delta = cursor - item.position[coordinate]; cursor += item.size[dimension] + gap; return moveItems(result, [item.id], horizontal ? { x: delta, y: 0 } : { x: 0, y: delta }) }, structure)
}
export function snapPosition(structure: CanvasStructure, id: string, position: Point, zoom: number, excluded: readonly string[] = []) {
  const candidates = all(structure)
  const item = candidates.find(candidate => candidate.id === id)
  const guides: { x?: number; y?: number } = {}; const snapped = { ...position }
  if (!item) return { position, guides }
  const excludedIds = new Set(excluded)
  const frameChildIds = new Set(structure.nodes.filter(node => node.frameId === id).map(node => node.id))
  for (const axis of ['x', 'y'] as const) {
    const dimension = axis === 'x' ? 'width' : 'height'
    let distance = 6 / zoom
    for (const other of candidates) {
      if (other.id === id || excludedIds.has(other.id) || frameChildIds.has(other.id)) continue
      for (const offset of [0, .5, 1]) for (const targetOffset of [0, .5, 1]) {
        const guide = other.position[axis] + other.size[dimension] * targetOffset
        const delta = guide - (position[axis] + item.size[dimension] * offset)
        if (Math.abs(delta) < distance) { distance = Math.abs(delta); snapped[axis] = position[axis] + delta; guides[axis] = guide }
      }
    }
  }
  return { position: snapped, guides }
}

/** Structure only: content and runtime never enter this reversible history. */
export class StructuralHistory {
  private past: CanvasStructure[] = []
  private future: CanvasStructure[] = []
  constructor(public current: CanvasStructure, private readonly limit = 100) {}
  get canUndo() { return this.past.length > 0 }
  get canRedo() { return this.future.length > 0 }
  commit(next: CanvasStructure): boolean {
    if (next === this.current || JSON.stringify(next) === JSON.stringify(this.current)) return false
    this.past.push(this.current); if (this.past.length > this.limit) this.past.shift()
    this.current = next; this.future = []; return true
  }
  undo() { const previous = this.past.pop(); if (previous) { this.future.push(this.current); this.current = previous } return this.current }
  redo() { const next = this.future.pop(); if (next) { this.past.push(this.current); this.current = next } return this.current }
}

/** Find a deterministic free slot; existing geometry and semantic connections stay intact. */
export function vacantNodePosition(structure: CanvasStructure, origin: Point, size: Box["size"]): Point {
  const boxes = all(structure)
  const gap = 24
  const fits = (point: Point) => boxes.every(box => point.x + size.width + gap <= box.position.x || box.position.x + box.size.width + gap <= point.x || point.y + size.height + gap <= box.position.y || box.position.y + box.size.height + gap <= point.y)
  if (fits(origin)) return origin
  for (let ring = 1; ring <= boxes.length + 1; ring++) {
    for (let row = 0; row <= ring; row++) {
      const point = { x: origin.x + (ring - row) * (size.width + gap), y: origin.y + row * (size.height + gap) }
      if (fits(point)) return point
    }
  }
  return { x: Math.max(origin.x, ...boxes.map(box => box.position.x + box.size.width + gap)), y: origin.y }
}

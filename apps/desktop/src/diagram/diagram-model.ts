import { t } from '../i18n/i18n.js'
import type { DiagramAssetReference, DiagramEdge, DiagramElement, DiagramElementKind, DiagramGeometry } from '@nodus/domain'

export interface DiagramDocumentState {
  readonly title: string
  readonly elements: readonly DiagramElement[]
  readonly edges: readonly DiagramEdge[]
}

export interface DiagramHistory {
  readonly past: readonly DiagramDocumentState[]
  readonly present: DiagramDocumentState
  readonly future: readonly DiagramDocumentState[]
}

/** Adopt storage normalization only when no edit superseded the submitted document. */
export function reconcileDiagramSave(history: DiagramHistory, submitted: DiagramDocumentState, saved: DiagramDocumentState): DiagramHistory {
  return history.present === submitted ? { ...history, present: saved } : history
}

const shapeDefaults: Readonly<Record<DiagramElementKind, { width: number; height: number; label: string }>> = {
  CONCEPT: { width: 168, height: 80, label: 'Concept' },
  PROCESS: { width: 168, height: 80, label: 'Process' },
  DECISION: { width: 150, height: 110, label: 'Decision' },
  RESOURCE: { width: 168, height: 80, label: 'Resource' },
  RECTANGLE: { width: 168, height: 88, label: 'Rectangle' },
  ROUNDED_RECTANGLE: { width: 168, height: 88, label: 'Rounded rectangle' },
  ELLIPSE: { width: 160, height: 100, label: 'Ellipse' },
  DIAMOND: { width: 150, height: 112, label: 'Decision' },
  TEXT: { width: 180, height: 54, label: 'Text' },
  FREEHAND: { width: 1, height: 1, label: 'Freehand' },
  FRAME: { width: 420, height: 280, label: 'Frame' },
  IMAGE: { width: 240, height: 160, label: 'Image' },
}

export const soberDiagramStyle = Object.freeze({ fill: '#f4f5f7', stroke: '#626975', strokeWidth: 1.5, textColor: '#17191d' })

export function diagramId(prefix = 'd'): string {
  return `${prefix}_${crypto.randomUUID().replaceAll('-', '')}`
}

export function createDiagramElement(
  id: string,
  kind: DiagramElementKind,
  x: number,
  y: number,
  zIndex: number,
  asset: DiagramAssetReference | null = null,
): DiagramElement {
  const defaults = shapeDefaults[kind]
  return {
    id, kind, label: defaults.label,
    geometry: { x, y, width: defaults.width, height: defaults.height, rotation: 0 },
    style: { ...soberDiagramStyle }, parentId: null, zIndex,
    ...(kind === 'FREEHAND' ? { points: [{ x: 0, y: 0 }, { x: 1, y: 1 }] } : {}),
    ...(kind === 'IMAGE' ? { asset } : {}),
  }
}

export function initialDiagramHistory(present: DiagramDocumentState): DiagramHistory {
  return { past: [], present, future: [] }
}

export function commitDiagram(history: DiagramHistory, present: DiagramDocumentState): DiagramHistory {
  if (present === history.present || JSON.stringify(present) === JSON.stringify(history.present)) return history
  return { past: [...history.past.slice(-99), history.present], present, future: [] }
}

export function undoDiagram(history: DiagramHistory): DiagramHistory {
  const present = history.past.at(-1)
  return present ? { past: history.past.slice(0, -1), present, future: [history.present, ...history.future] } : history
}

export function redoDiagram(history: DiagramHistory): DiagramHistory {
  const present = history.future[0]
  return present ? { past: [...history.past, history.present], present, future: history.future.slice(1) } : history
}

export function updateDiagramElements(document: DiagramDocumentState, ids: ReadonlySet<string>, update: (element: DiagramElement) => DiagramElement): DiagramDocumentState {
  return { ...document, elements: document.elements.map(element => ids.has(element.id) ? update(element) : element) }
}

export function moveDiagramElements(document: DiagramDocumentState, ids: ReadonlySet<string>, dx: number, dy: number): DiagramDocumentState {
  return updateDiagramElements(document, ids, element => ({ ...element, geometry: { ...element.geometry!, x: element.geometry!.x + dx, y: element.geometry!.y + dy } }))
}

export function resizeDiagramElement(document: DiagramDocumentState, id: string, width: number, height: number): DiagramDocumentState {
  return updateDiagramElements(document, new Set([id]), element => ({ ...element, geometry: { ...element.geometry!, width: Math.max(12, width), height: Math.max(12, height) } }))
}

export function rotateDiagramElement(document: DiagramDocumentState, id: string, rotation: number): DiagramDocumentState {
  const normalized = ((rotation % 360) + 360) % 360
  return updateDiagramElements(document, new Set([id]), element => ({ ...element, geometry: { ...element.geometry!, rotation: normalized } }))
}

export function removeDiagramElements(document: DiagramDocumentState, selected: ReadonlySet<string>): DiagramDocumentState {
  const removed = new Set(selected)
  let changed = true
  while (changed) {
    changed = false
    for (const element of document.elements) if (element.parentId && removed.has(element.parentId) && !removed.has(element.id)) { removed.add(element.id); changed = true }
  }
  return {
    ...document,
    elements: document.elements.filter(element => !removed.has(element.id)),
    edges: document.edges.filter(edge => !removed.has(edge.sourceId) && !removed.has(edge.targetId)),
  }
}

export function duplicateDiagramSelection(document: DiagramDocumentState, selected: ReadonlySet<string>, createId: (prefix: string) => string): { document: DiagramDocumentState; ids: Set<string> } {
  const expanded = new Set(selected)
  let changed = true
  while (changed) {
    changed = false
    for (const element of document.elements) if (element.parentId && expanded.has(element.parentId) && !expanded.has(element.id)) { expanded.add(element.id); changed = true }
  }
  const source = document.elements.filter(element => expanded.has(element.id))
  const ids = new Map(source.map(element => [element.id, createId('el')]))
  const maxZ = Math.max(0, ...document.elements.map(element => element.zIndex ?? 0))
  const elements = source.map((element, index): DiagramElement => ({
    ...element, id: ids.get(element.id)!,
    geometry: { ...element.geometry!, x: element.geometry!.x + 24, y: element.geometry!.y + 24 },
    parentId: element.parentId && ids.has(element.parentId) ? ids.get(element.parentId)! : null,
    zIndex: maxZ + index + 1,
  }))
  const edges = document.edges.filter(edge => ids.has(edge.sourceId) && ids.has(edge.targetId)).map(edge => ({ ...edge, id: createId('rel'), sourceId: ids.get(edge.sourceId)!, targetId: ids.get(edge.targetId)! }))
  return { document: { ...document, elements: [...document.elements, ...elements], edges: [...document.edges, ...edges] }, ids: new Set(ids.values()) }
}

function selectionBounds(elements: readonly DiagramElement[]): DiagramGeometry | null {
  if (!elements.length) return null
  const left = Math.min(...elements.map(element => element.geometry!.x))
  const top = Math.min(...elements.map(element => element.geometry!.y))
  const right = Math.max(...elements.map(element => element.geometry!.x + element.geometry!.width))
  const bottom = Math.max(...elements.map(element => element.geometry!.y + element.geometry!.height))
  return { x: left, y: top, width: right - left, height: bottom - top, rotation: 0 }
}

export function groupDiagramSelection(document: DiagramDocumentState, selected: ReadonlySet<string>, frameId: string): DiagramDocumentState {
  const members = document.elements.filter(element => selected.has(element.id) && element.kind !== 'FRAME')
  const bounds = selectionBounds(members)
  if (!bounds || members.length < 2) return document
  const frame = createDiagramElement(frameId, 'FRAME', bounds.x - 28, bounds.y - 44, Math.min(...members.map(item => item.zIndex ?? 0)) - 1)
  const sizedFrame = { ...frame, label: t("enum.GROUP"), geometry: { ...frame.geometry!, width: bounds.width + 56, height: bounds.height + 72 } }
  return { ...document, elements: [sizedFrame, ...document.elements.map(element => selected.has(element.id) ? { ...element, parentId: frameId } : element)] }
}

export function alignDiagramSelection(document: DiagramDocumentState, selected: ReadonlySet<string>, alignment: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom'): DiagramDocumentState {
  const members = document.elements.filter(element => selected.has(element.id))
  const bounds = selectionBounds(members)
  if (!bounds || members.length < 2) return document
  return updateDiagramElements(document, selected, element => {
    const geometry = element.geometry!
    const x = alignment === 'left' ? bounds.x : alignment === 'center' ? bounds.x + (bounds.width - geometry.width) / 2 : alignment === 'right' ? bounds.x + bounds.width - geometry.width : geometry.x
    const y = alignment === 'top' ? bounds.y : alignment === 'middle' ? bounds.y + (bounds.height - geometry.height) / 2 : alignment === 'bottom' ? bounds.y + bounds.height - geometry.height : geometry.y
    return { ...element, geometry: { ...geometry, x, y } }
  })
}

export function distributeDiagramSelection(document: DiagramDocumentState, selected: ReadonlySet<string>, axis: 'horizontal' | 'vertical'): DiagramDocumentState {
  const members = document.elements.filter(element => selected.has(element.id)).sort((left, right) => axis === 'horizontal' ? left.geometry!.x - right.geometry!.x : left.geometry!.y - right.geometry!.y)
  if (members.length < 3) return document
  const start = axis === 'horizontal' ? members[0]!.geometry!.x : members[0]!.geometry!.y
  const end = axis === 'horizontal' ? members.at(-1)!.geometry!.x : members.at(-1)!.geometry!.y
  const positions = new Map(members.map((element, index) => [element.id, start + (end - start) * index / (members.length - 1)]))
  return updateDiagramElements(document, selected, element => ({ ...element, geometry: { ...element.geometry!, [axis === 'horizontal' ? 'x' : 'y']: positions.get(element.id)! } }))
}

export function reorderDiagramSelection(document: DiagramDocumentState, selected: ReadonlySet<string>, direction: 'front' | 'back'): DiagramDocumentState {
  const ordered = [...document.elements].sort((left, right) => (left.zIndex ?? 0) - (right.zIndex ?? 0))
  const moving = ordered.filter(element => selected.has(element.id)); const staying = ordered.filter(element => !selected.has(element.id))
  const result = direction === 'front' ? [...staying, ...moving] : [...moving, ...staying]
  return { ...document, elements: result.map((element, zIndex) => ({ ...element, zIndex })) }
}

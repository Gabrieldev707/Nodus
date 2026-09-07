import type { CanvasDocument, CanvasRuntimeItem, CanvasStructure } from '@nodus/domain'
import { applyNodeChanges, MarkerType, type Node as FlowNode, type NodeChange } from '@xyflow/react'
import { createStore } from 'zustand/vanilla'
import type { NodusFlowEdge, NodusFlowNode } from './canvas-model.js'
import { containFrames, moveItems, snapPosition, StructuralHistory } from './structure-commands.js'

export type FrameFlowNode = FlowNode<{ title: string }, 'frame'>
export type EditorNode = NodusFlowNode | FrameFlowNode
export interface EditorState {
  nodes: EditorNode[]; edges: NodusFlowEdge[]; selectedIds: string[]; mode: 'VIEW' | 'EDIT';
  preferences: CanvasStructure['preferences']; canUndo: boolean; canRedo: boolean;
  saving: boolean; dirty: boolean; error: string | null; guides: { x?: number; y?: number };
  inspectorId: string | null; structureRevision: number;
}
const samePoint = (a: { x: number; y: number }, b: { x: number; y: number }) => a.x === b.x && a.y === b.y
const sameIds = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id, index) => id === b[index])

/** Per-project instance. Geometry, selection and runtime have independent subscriptions. */
export class CanvasEditor {
  readonly store = createStore<EditorState>(() => ({ nodes: [], edges: [], selectedIds: [], mode: 'VIEW', preferences: { background: 'DOTS', intensity: .35, minimap: true, snap: true }, canUndo: false, canRedo: false, saving: false, dirty: false, error: null, guides: {}, inspectorId: null, structureRevision: 0 }))
  readonly runtime = createStore<Record<string, CanvasRuntimeItem>>(() => ({}))
  readonly history: StructuralHistory
  version: number
  zoom = 1
  private gesture: CanvasStructure | null = null
  private readonly metadata: Map<string, NodusFlowNode['data']>
  private edges: NodusFlowEdge[]
  onChanged: () => void = () => undefined
  onSelection: (ids: string[]) => void = () => undefined
  constructor(document: CanvasDocument, nodes: NodusFlowNode[], edges: NodusFlowEdge[], selectedIds: string[] = []) {
    this.version = document.version; this.history = new StructuralHistory(document.structure)
    this.metadata = new Map(nodes.map(node => [node.id, node.data]))
    this.edges = edges.map(edge => ({ ...edge, markerEnd: { type: MarkerType.ArrowClosed } }))
    this.store.setState({ selectedIds }); this.project(document.structure)
  }
  get structure() { return this.history.current }
  setMode = (mode: 'VIEW' | 'EDIT') => { if (this.gesture) this.finishGesture(); this.store.setState({ mode }) }
  selectInspector = (inspectorId: string | null) => this.store.setState({ inspectorId })
  private project(structure: CanvasStructure) {
    const previous = this.store.getState(); const byId = new Map(previous.nodes.map(node => [node.id, node]))
    const ids = new Set([...structure.nodes, ...structure.frames].map(item => item.id))
    const selection = previous.selectedIds.filter(id => ids.has(id)); const selected = new Set(selection)
    const mapped: EditorNode[] = [
      ...structure.frames.map(frame => ({ id: frame.id, type: 'frame' as const, position: frame.position, width: frame.size.width, height: frame.size.height, zIndex: -1, dragHandle: '.canvas-frame__title', data: { title: frame.title } })),
      ...structure.nodes.map(node => {
        let data = this.metadata.get(node.id)
        if (!data) { data = { title: node.type.charAt(0) + node.type.slice(1).toLowerCase(), nodeType: node.type, detail: node.type === 'TERMINAL' ? 'Local execution session' : node.type === 'NOTE' ? 'Markdown context' : 'Project context', operationalStatus: 'IDLE' }; this.metadata.set(node.id, data) }
        return { id: node.id, type: 'nodus' as const, position: node.position, width: node.size.width, height: node.size.height, data }
      }),
    ]
    const nodes = mapped.map(node => {
      const old = byId.get(node.id); const isSelected = selected.has(node.id)
      if (old && samePoint(old.position, node.position) && old.width === node.width && old.height === node.height && Boolean(old.selected) === isSelected && old.data.title === node.data.title) return old
      return { ...node, selected: isSelected, ...(old?.type === node.type ? { data: old.data.title === node.data.title ? old.data : node.data } : {}) } as EditorNode
    })
    const visibleEdges = this.edges.filter(edge => ids.has(edge.source) && ids.has(edge.target))
    const edges = visibleEdges.length === previous.edges.length && visibleEdges.every((edge, index) => edge === previous.edges[index]) ? previous.edges : visibleEdges
    this.store.setState({ nodes, edges, selectedIds: sameIds(selection, previous.selectedIds) ? previous.selectedIds : selection, preferences: structure.preferences, canUndo: this.history.canUndo, canRedo: this.history.canRedo, inspectorId: previous.inspectorId && ids.has(previous.inspectorId) ? previous.inspectorId : null, guides: {} })
    if (!sameIds(selection, previous.selectedIds)) this.onSelection(selection)
  }
  perform = (operation: (structure: CanvasStructure) => CanvasStructure) => {
    if (this.store.getState().mode !== 'EDIT') return
    this.finishGesture()
    this.commit(operation(this.structure))
  }
  configure = (patch: Partial<CanvasStructure['preferences']>) => { this.finishGesture(); this.commit({ ...this.structure, preferences: { ...this.structure.preferences, ...patch } }) }
  private commit(next: CanvasStructure) {
    next = containFrames(next)
    if (!this.history.commit(next)) return
    this.project(next); this.changed()
  }
  private changed() { this.store.setState(state => ({ dirty: true, structureRevision: state.structureRevision + 1 })); this.onChanged() }
  undo = () => { if (this.store.getState().mode !== 'EDIT') return; this.finishGesture(); if (this.history.canUndo) { this.project(this.history.undo()); this.changed() } }
  redo = () => { if (this.store.getState().mode !== 'EDIT') return; this.finishGesture(); if (this.history.canRedo) { this.project(this.history.redo()); this.changed() } }
  beginGesture = () => { if (this.store.getState().mode === 'EDIT') this.gesture ??= this.structure }
  changes = (changes: NodeChange<EditorNode>[]) => {
    const state = this.store.getState()
    const accepted = changes.filter(change => change.type === 'select' || change.type === 'dimensions' && !change.resizing || state.mode === 'EDIT' && ['position', 'dimensions'].includes(change.type))
    if (!accepted.length) return
    const activeGesture = state.mode === 'EDIT' && accepted.some(change => change.type === 'position' && change.dragging || change.type === 'dimensions' && change.resizing)
    // A checkpoint or command may finish the prior segment while the pointer remains down.
    if (activeGesture) this.beginGesture()
    let adjusted = accepted
    const resizing = new Set(accepted.filter(change => change.type === 'dimensions' && change.resizing).map(change => 'id' in change ? change.id : ''))
    const movingFrames = new Set(accepted.filter(change => change.type === 'position' && !resizing.has(change.id) && this.structure.frames.some(frame => frame.id === change.id)).map(change => 'id' in change ? change.id : ''))
    if (movingFrames.size) adjusted = accepted.filter(change => change.type !== 'position' || !this.structure.nodes.some(node => node.id === change.id && node.frameId && movingFrames.has(node.frameId)))
    let nodes = applyNodeChanges(adjusted, state.nodes)
    for (const id of movingFrames) {
      const before = state.nodes.find(node => node.id === id); const after = nodes.find(node => node.id === id)
      if (!before || !after) continue
      const delta = { x: after.position.x - before.position.x, y: after.position.y - before.position.y }
      const children = new Set(this.structure.nodes.filter(node => node.frameId === id).map(node => node.id))
      nodes = nodes.map(node => children.has(node.id) ? { ...node, position: { x: node.position.x + delta.x, y: node.position.y + delta.y } } : node)
    }
    const selectedIds = nodes.filter(node => node.selected).map(node => node.id)
    this.store.setState({ nodes, selectedIds: sameIds(selectedIds, state.selectedIds) ? state.selectedIds : selectedIds, ...(activeGesture ? { canUndo: true, canRedo: false } : {}) })
    if (!sameIds(selectedIds, state.selectedIds)) this.onSelection(selectedIds)
  }
  snap = (id: string) => {
    const state = this.store.getState(); if (!state.preferences.snap) return
    const node = state.nodes.find(node => node.id === id); if (!node) return
    const result = snapPosition(this.structure, id, node.position, this.zoom, state.selectedIds)
    this.store.setState({ guides: result.guides })
  }
  finishGesture = () => {
    if (!this.gesture || this.store.getState().mode !== 'EDIT') return
    const state = this.store.getState(); const byId = new Map(state.nodes.map(node => [node.id, node]))
    const geometry = <T extends { id: string; position: { x: number; y: number }; size: { width: number; height: number } }>(item: T): T => {
      const node = byId.get(item.id); if (!node) return item
      if (samePoint(item.position, node.position) && item.size.width === node.width && item.size.height === node.height) return item
      return { ...item, position: node.position, size: { width: node.width ?? item.size.width, height: node.height ?? item.size.height } }
    }
    let next = { ...this.gesture, nodes: this.gesture.nodes.map(geometry), frames: this.gesture.frames.map(geometry) }
    const first = state.selectedIds[0]
    if (first && state.preferences.snap) {
      const node = [...next.nodes, ...next.frames].find(item => item.id === first)
      if (node) { const result = snapPosition(next, first, node.position, this.zoom, state.selectedIds); next = moveItems(next, state.selectedIds, { x: result.position.x - node.position.x, y: result.position.y - node.position.y }) }
    }
    this.gesture = null; this.commit(next); this.store.setState({ guides: {}, canUndo: this.history.canUndo, canRedo: this.history.canRedo })
  }
  updateRuntime(items: CanvasRuntimeItem[]) {
    const old = this.runtime.getState(); const next: Record<string, CanvasRuntimeItem> = {}
    for (const item of items) { const prior = old[item.nodeId]; next[item.nodeId] = prior && prior.status === item.status && prior.kind === item.kind && prior.canStop === item.canStop ? prior : item }
    if (Object.keys(old).length !== Object.keys(next).length || Object.keys(next).some(id => old[id] !== next[id])) this.runtime.setState(next, true)
  }
  addEdge(edge: NodusFlowEdge) { this.edges = [...this.edges, { ...edge, markerEnd: { type: MarkerType.ArrowClosed } }]; this.project(this.structure) }
}

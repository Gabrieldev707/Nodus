import { t } from '../i18n/i18n.js'
import type { CanvasDocument, CanvasRuntimeItem, CanvasStructure } from '@nodus/domain'
import { applyNodeChanges, MarkerType, type Node as FlowNode, type NodeChange } from '@xyflow/react'
import { createStore } from 'zustand/vanilla'
import type { NodusFlowEdge, NodusFlowNode } from './canvas-model.js'
import { containFrames, moveItems, snapPosition } from './structure-commands.js'

export type FrameFlowNode = FlowNode<{ title: string }, 'frame'>
export type EditorNode = NodusFlowNode | FrameFlowNode
export interface EditorState {
  nodes: EditorNode[]; edges: NodusFlowEdge[]; selectedIds: string[]; mode: 'VIEW' | 'EDIT';
  preferences: CanvasStructure['preferences']; canUndo: boolean; canRedo: boolean;
  saving: boolean; dirty: boolean; error: string | null; guides: { x?: number; y?: number };
  inspectorId: string | null; inspectorPinned: boolean; connectMode: boolean; connectSource: string | null; connectTarget: string | null; connectDragging: boolean; structureRevision: number;
  focusedPathIds?: readonly string[]
}
const samePoint = (a: { x: number; y: number }, b: { x: number; y: number }) => a.x === b.x && a.y === b.y
const sameIds = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id, index) => id === b[index])
type EditorSnapshot = { readonly structure: CanvasStructure; readonly edges: readonly NodusFlowEdge[] }
class EditorHistory {
  private past: EditorSnapshot[] = []; private future: EditorSnapshot[] = []
  constructor(public current: EditorSnapshot, private readonly limit = 100) {}
  get canUndo() { return this.past.length > 0 }
  get canRedo() { return this.future.length > 0 }
  commit(next: EditorSnapshot) {
    if (next.structure === this.current.structure && next.edges === this.current.edges) return false
    this.past.push(this.current); if (this.past.length > this.limit) this.past.shift()
    this.current = next; this.future = []; return true
  }
  undo() { const previous = this.past.pop(); if (previous) { this.future.push(this.current); this.current = previous } return this.current }
  redo() { const next = this.future.pop(); if (next) { this.past.push(this.current); this.current = next } return this.current }
  replaceCurrent(next: EditorSnapshot) { this.current = next }
  forgetNode(id: string) {
    const without = (snapshot: EditorSnapshot): EditorSnapshot => ({ structure: { ...snapshot.structure, nodes: snapshot.structure.nodes.filter(node => node.id !== id) }, edges: snapshot.edges.filter(edge => edge.source !== id && edge.target !== id) })
    this.past = this.past.map(without); this.future = this.future.map(without); this.current = without(this.current)
  }
}

/** Per-project instance. Geometry, selection and runtime have independent subscriptions. */
export class CanvasEditor {
  readonly store = createStore<EditorState>(() => ({ nodes: [], edges: [], selectedIds: [], mode: 'VIEW', preferences: { background: 'DOTS', intensity: .35, minimap: true, snap: true }, canUndo: false, canRedo: false, saving: false, dirty: false, error: null, guides: {}, inspectorId: null, inspectorPinned: false, connectMode: false, connectSource: null, connectTarget: null, connectDragging: false, structureRevision: 0 }))
  readonly runtime = createStore<Record<string, CanvasRuntimeItem>>(() => ({}))
  readonly history: EditorHistory
  lastInspectorId: string | null = null
  version: number
  zoom = 1
  private gesture: CanvasStructure | null = null
  private readonly metadata: Map<string, NodusFlowNode['data']>
  private readonly projectId: string
  private historyPending = false
  onChanged: () => void = () => undefined
  onSelection: (ids: string[]) => void = () => undefined
  onConnectionTransition: (before: readonly NodusFlowEdge[], after: readonly NodusFlowEdge[]) => Promise<readonly NodusFlowEdge[]> = async (_before, after) => after
  runCommand: (id: string) => void = () => undefined
  constructor(document: CanvasDocument, nodes: NodusFlowNode[], edges: NodusFlowEdge[], selectedIds: string[] = []) {
    this.projectId = document.projectId
    this.version = document.version
    this.metadata = new Map(nodes.map(node => [node.id, node.data]))
    this.history = new EditorHistory({ structure: document.structure, edges: this.normalizeEdges(edges) })
    this.store.setState({ selectedIds }); this.project(this.history.current)
  }
  get structure() { return this.history.current.structure }
  forgetPurgedNode(id: string) { this.metadata.delete(id); this.history.forgetNode(id); this.project(this.history.current) }
  adoptPersisted(document: CanvasDocument, nodes: NodusFlowNode[], edges: NodusFlowEdge[]) {
    if (this.store.getState().dirty || this.store.getState().saving) throw new Error('Save current Canvas changes before receiving a Path')
    for (const node of nodes) this.metadata.set(node.id, node.data)
    const next = { structure: document.structure, edges: this.normalizeEdges(edges) }
    if (document.version === this.version && JSON.stringify(next.edges) === JSON.stringify(this.history.current.edges)) this.history.replaceCurrent(next)
    else this.history.commit(next)
    this.version = document.version
    this.project(this.history.current)
  }
  setMode = (mode: 'VIEW' | 'EDIT') => { if (this.gesture) this.finishGesture(); this.store.setState({ mode, connectMode: false, connectSource: null, connectTarget: null, connectDragging: false }) }
  beginConnection = (sourceId: string, explicitMode: boolean) => {
    if (this.store.getState().mode !== 'EDIT') return
    this.store.setState({ connectMode: explicitMode, connectSource: sourceId, connectTarget: null, connectDragging: true })
  }
  updateConnectionTarget = (targetId: string | null) => {
    if (!this.store.getState().connectDragging) return
    this.store.setState({ connectTarget: targetId })
  }
  clearConnection = () => this.store.setState({ connectMode: false, connectSource: null, connectTarget: null, connectDragging: false })
  selectInspector = (inspectorId: string | null) => { if (inspectorId) this.lastInspectorId = inspectorId; this.store.setState({ inspectorId }) }
  private normalizeEdges(edges: readonly NodusFlowEdge[]) { return edges.map(edge => ({ ...edge, markerEnd: { type: MarkerType.ArrowClosed } })) }
  private project(snapshot: EditorSnapshot) {
    const { structure } = snapshot
    const previous = this.store.getState(); const byId = new Map(previous.nodes.map(node => [node.id, node]))
    const ids = new Set([...structure.nodes, ...structure.frames].map(item => item.id))
    const selection = previous.selectedIds.filter(id => ids.has(id)); const selected = new Set(selection)
    const mapped: EditorNode[] = [
      ...structure.frames.map(frame => ({ id: frame.id, type: 'frame' as const, position: frame.position, width: frame.size.width, height: frame.size.height, zIndex: -1, dragHandle: '.canvas-frame__title', data: { title: frame.title } })),
      ...structure.nodes.map(node => {
        let data = this.metadata.get(node.id)
        if (!data) { data = { projectId: this.projectId, title: node.type.charAt(0) + node.type.slice(1).toLowerCase(), nodeType: node.type, configuration: {}, detail: node.type === 'TERMINAL' ? 'Local execution session' : node.type === 'NOTE' ? 'Markdown context' : 'Project context', operationalStatus: 'IDLE' }; this.metadata.set(node.id, data) }
        return { id: node.id, type: 'nodus' as const, position: node.position, width: node.size.width, height: node.size.height, data }
      }),
    ]
    const nodes = mapped.map(node => {
      const old = byId.get(node.id); const isSelected = selected.has(node.id)
      const sameData = old?.type === 'frame' && node.type === 'frame' ? old.data.title === node.data.title : old?.data === node.data
      if (old && samePoint(old.position, node.position) && old.width === node.width && old.height === node.height && Boolean(old.selected) === isSelected && sameData) return old
      return { ...node, selected: isSelected } as EditorNode
    })
    const visibleEdges = snapshot.edges.filter(edge => ids.has(edge.source) && ids.has(edge.target))
    const edges = visibleEdges.length === previous.edges.length && visibleEdges.every((edge, index) => edge === previous.edges[index]) ? previous.edges : visibleEdges
    this.store.setState({ nodes, edges, selectedIds: sameIds(selection, previous.selectedIds) ? previous.selectedIds : selection, preferences: structure.preferences, canUndo: !this.historyPending && this.history.canUndo, canRedo: !this.historyPending && this.history.canRedo, inspectorId: previous.inspectorId && (ids.has(previous.inspectorId) || edges.some(edge => edge.id === previous.inspectorId)) ? previous.inspectorId : null, guides: {} })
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
    if (!this.history.commit({ structure: next, edges: this.history.current.edges })) return
    this.project(this.history.current); this.changed()
  }
  private changed() { this.store.setState(state => ({ dirty: true, structureRevision: state.structureRevision + 1 })); this.onChanged() }
  undo = async () => { if (this.store.getState().mode !== 'EDIT' || this.historyPending) return; this.finishGesture(); if (this.history.canUndo) await this.navigateHistory('undo') }
  redo = async () => { if (this.store.getState().mode !== 'EDIT' || this.historyPending) return; this.finishGesture(); if (this.history.canRedo) await this.navigateHistory('redo') }
  private async navigateHistory(direction: 'undo' | 'redo') {
    const before = this.history.current; const after = direction === 'undo' ? this.history.undo() : this.history.redo()
    const structureChanged = before.structure !== after.structure
    const edgesChanged = before.edges !== after.edges
    if (edgesChanged) this.historyPending = true
    this.project(after)
    if (structureChanged) this.changed()
    if (!edgesChanged) return
    try {
      const reconciled = this.normalizeEdges(await this.onConnectionTransition(before.edges, after.edges))
      this.history.replaceCurrent({ structure: after.structure, edges: reconciled }); this.historyPending = false; this.project(this.history.current)
    } catch (cause) {
      if (direction === 'undo') this.history.redo(); else this.history.undo()
      this.historyPending = false; this.project(before)
      this.store.setState({ error: cause instanceof Error ? `Connection history failed: ${cause.message}` : t("ui.connection_history_failed_600e29") })
    }
  }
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
  // Session/autosave durability must not turn a held pointer into two history actions.
  // The drag-stop callback owns the transaction boundary and schedules its save.
  flushGesture = () => { if (!this.gesture) this.finishGesture() }
  updateRuntime(items: CanvasRuntimeItem[]) {
    const old = this.runtime.getState(); const next: Record<string, CanvasRuntimeItem> = {}
    for (const item of items) { const prior = old[item.nodeId]; next[item.nodeId] = prior && prior.status === item.status && prior.kind === item.kind && prior.canStop === item.canStop ? prior : item }
    if (Object.keys(old).length !== Object.keys(next).length || Object.keys(next).some(id => old[id] !== next[id])) this.runtime.setState(next, true)
  }
  addEdge(edge: NodusFlowEdge) { this.finishGesture(); this.history.commit({ structure: this.structure, edges: [...this.history.current.edges, ...this.normalizeEdges([edge])] }); this.project(this.history.current) }
  removeEdge(id: string) { this.finishGesture(); const edges = this.history.current.edges.filter(edge => edge.id !== id); if (edges.length === this.history.current.edges.length) return; this.history.commit({ structure: this.structure, edges }); this.project(this.history.current) }
  updateEdge(edge: NodusFlowEdge) { const edges = this.history.current.edges.map(prior => prior.id === edge.id ? { ...prior, ...edge } : prior); this.history.replaceCurrent({ structure: this.structure, edges }); this.project(this.history.current) }
}

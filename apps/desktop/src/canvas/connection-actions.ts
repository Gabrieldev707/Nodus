import type { Connection, CreateCanvasConnectionInput, DeleteCanvasConnectionInput, Node } from '@nodus/domain'
import type { CanvasEditor, EditorNode } from './editor-store.js'
import type { NodusFlowEdge } from './canvas-model.js'

interface ConnectionMutationApi {
  createConnection?(input: CreateCanvasConnectionInput): Promise<Connection>
  deleteConnection(input: DeleteCanvasConnectionInput): Promise<boolean>
}

const edgeFromConnection = (connection: Connection): NodusFlowEdge => ({
  id: connection.id, source: connection.sourceNodeId, target: connection.targetNodeId, type: 'semantic',
  data: { state: connection.state, direction: connection.direction, connection },
})

export function handoffDestinations(nodeId: string, nodes: readonly EditorNode[], edges: readonly NodusFlowEdge[]): Pick<Node, 'id' | 'type'>[] {
  const ids = new Set(edges.flatMap((edge) => {
    const connection = edge.data?.connection
    if (!connection?.capabilities.includes('HANDOFF') || connection.contextPolicy['explicit'] !== true) return []
    if (connection.sourceNodeId === nodeId && connection.direction !== 'REVERSE') return [connection.targetNodeId]
    if (connection.targetNodeId === nodeId && connection.direction !== 'FORWARD') return [connection.sourceNodeId]
    return []
  }))
  return nodes.flatMap((node) => node.type === 'nodus' && ids.has(node.id) ? [{ id: node.id, type: node.data.nodeType }] : [])
}

export function canConnect(editor: CanvasEditor, source: string, target: string) {
  const state = editor.store.getState()
  return state.mode === 'EDIT' && source !== target && [source, target].every(id => editor.structure.nodes.some(node => node.id === id)) && !state.edges.some(edge => edge.source === source && edge.target === target)
}

export async function saveConnection(editor: CanvasEditor, projectId: string, source: string, target: string, flush: () => Promise<void>) {
  if (!canConnect(editor, source, target)) throw new Error('Choose a different compatible destination in Edit mode.')
  await flush()
  if (!canConnect(editor, source, target)) throw new Error('The selected destination is no longer available.')
  const connection = await window.nodus!.canvas.createConnection({ projectId, sourceNodeId: source, targetNodeId: target })
  editor.addEdge({ id: connection.id, source, target, type: 'semantic', data: { state: connection.state, direction: connection.direction, connection } })
  editor.clearConnection()
  return connection
}

export async function deleteConnection(editor: CanvasEditor, projectId: string, edgeId: string, api: ConnectionMutationApi = window.nodus!.canvas) {
  if (editor.store.getState().mode !== 'EDIT') throw new Error('Switch to Edit before deleting a connection.')
  if (!editor.store.getState().edges.some(edge => edge.id === edgeId)) throw new Error('Connection is no longer available.')
  await api.deleteConnection({ projectId, connectionId: edgeId })
  editor.removeEdge(edgeId); editor.selectInspector(null)
}

export async function reconcileConnectionTransition(
  projectId: string,
  before: readonly NodusFlowEdge[],
  after: readonly NodusFlowEdge[],
  api: ConnectionMutationApi = window.nodus!.canvas,
): Promise<readonly NodusFlowEdge[]> {
  const target = [...after]
  const afterIds = new Set(after.map(edge => edge.id))
  for (const edge of before) if (!afterIds.has(edge.id)) await api.deleteConnection({ projectId, connectionId: edge.id })
  const beforeIds = new Set(before.map(edge => edge.id))
  for (let index = 0; index < target.length; index++) {
    const edge = target[index]!
    if (beforeIds.has(edge.id)) continue
    if (!api.createConnection) throw new Error('Connection creation is unavailable.')
    target[index] = edgeFromConnection(await api.createConnection({ projectId, sourceNodeId: edge.source, targetNodeId: edge.target }))
  }
  return target
}

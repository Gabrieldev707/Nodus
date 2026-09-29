import type { UpdateCanvasNodeGeometryInput } from '@nodus/domain'
import type { CanvasSnapshot } from '@nodus/orchestration'
import type { Edge, Node as FlowNode, ResizeParams } from '@xyflow/react'

export type OperationalStatus = 'IDLE' | 'RUNNING' | 'WAITING' | 'BLOCKED' | 'FAILED'

export interface NodusNodeData extends Record<string, unknown> {
  readonly projectId: string
  readonly title: string
  readonly nodeType: CanvasSnapshot['nodes'][number]['type']
  readonly configuration: Readonly<Record<string, unknown>>
  readonly operationalStatus: OperationalStatus
  readonly detail: string
  readonly onResizeEnd?: (id: string, parameters: ResizeParams) => void
}

export interface SemanticEdgeData extends Record<string, unknown> {
  readonly connection?: CanvasSnapshot['connections'][number]
  readonly state: CanvasSnapshot['connections'][number]['state']
  readonly direction: CanvasSnapshot['connections'][number]['direction']
}

export type NodusFlowNode = FlowNode<NodusNodeData, 'nodus'>
export type NodusFlowEdge = Edge<SemanticEdgeData, 'semantic'>

const details: Readonly<Record<NodusNodeData['nodeType'], string>> = {
  CONVERSATION: 'Explicit discussion context',
  TERMINAL: 'Local execution session',
  NOTE: 'Markdown context',
  DIAGRAM: 'Structured architecture',
  FILES: 'Workspace and Git',
  BROWSER: 'Isolated origin-scoped browser',
}

export function runtimeStatus(status: string | undefined): OperationalStatus {
  if (status === 'ACTIVE') return 'RUNNING'
  if (status === 'STARTING' || status === 'STOPPING' || status === 'CREATED') return 'WAITING'
  if (status === 'FAILED' || status === 'ORPHANED') return 'FAILED'
  if (status === 'BLOCKED') return 'BLOCKED'
  return 'IDLE'
}

export function projectCanvas(snapshot: CanvasSnapshot): {
  readonly nodes: NodusFlowNode[]
  readonly edges: NodusFlowEdge[]
} {
  const runtime = new Map(snapshot.runtime.map((item) => [item.nodeId, item.status]))
  return {
    nodes: snapshot.nodes.map((node) => ({
      id: node.id,
      type: 'nodus',
      position: node.position,
      width: node.size.width,
      height: node.size.height,
      data: {
        projectId: snapshot.projectId,
        title: typeof node.configuration['title'] === 'string' ? node.configuration['title'] : details[node.type],
        nodeType: node.type,
        configuration: node.configuration,
        operationalStatus: runtimeStatus(runtime.get(node.id) ?? String(node.visualState['status'] ?? 'IDLE')),
        detail: details[node.type],
      },
    })),
    edges: snapshot.connections.map((connection) => ({
      id: connection.id,
      source: connection.sourceNodeId,
      target: connection.targetNodeId,
      type: 'semantic',
      data: { state: connection.state, direction: connection.direction, connection },
    })),
  }
}

export function toGeometryInput(
  projectId: string,
  node: Pick<NodusFlowNode, 'id' | 'position' | 'width' | 'height'>,
): UpdateCanvasNodeGeometryInput {
  if (node.width === undefined || node.height === undefined) throw new Error(`Canvas node geometry is incomplete: ${node.id}`)
  return {
    projectId,
    nodeId: node.id,
    position: { x: node.position.x, y: node.position.y },
    size: { width: node.width, height: node.height },
  }
}

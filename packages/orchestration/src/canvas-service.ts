import { randomUUID } from 'node:crypto'
import { updateCanvasConnectionInputSchema, type UpdateCanvasConnectionInput } from '@nodus/domain'

import type {
  Connection,
  CreateCanvasConnectionInput,
  DeleteCanvasConnectionInput,
  CreateCanvasNodeInput,
  Node,
  Project,
  TerminalSession,
  BrowserSession,
  UpdateCanvasNodeGeometryInput,
} from '@nodus/domain'
import type { EventBus } from '@nodus/events'

export interface CanvasProjectStore { get(id: string): Project | null }
export interface CanvasNodeStore {
  insert(node: Node): void
  get(id: string): Node | null
  listByProject(projectId: string): Node[]
  updateGeometry(
    id: string,
    projectId: string,
    position: Node['position'],
    size: Node['size'],
    updatedAt: string,
  ): Node
}
export interface CanvasConnectionStore {
  updateSettings?(id: string, projectId: string, contextPolicy: Connection['contextPolicy'], updatedAt: string): Connection
  insert(connection: Connection): void
  remove(id: string, projectId: string): boolean
  get(id: string): Connection | null
  listByProject(projectId: string): Connection[]
}
export interface CanvasTerminalStore { listByProject(projectId: string): TerminalSession[] }

export interface CanvasRuntimeProjection {
  readonly nodeId: string
  readonly kind: 'TERMINAL' | 'BROWSER'
  readonly status: TerminalSession['status'] | BrowserSession['status']
}

export interface CanvasSnapshot {
  readonly projectId: string
  readonly nodes: readonly Node[]
  readonly connections: readonly Connection[]
  readonly runtime: readonly CanvasRuntimeProjection[]
}

const titles: Readonly<Record<Node['type'], string>> = {
  CONVERSATION: 'Conversation', TERMINAL: 'Terminal', NOTE: 'Note', DIAGRAM: 'Diagram', FILES: 'Files', BROWSER: 'Browser',
}

export class CanvasService {
  private readonly createId: () => string
  private readonly clock: () => string

  constructor(private readonly dependencies: {
    readonly projects: CanvasProjectStore
    readonly nodes: CanvasNodeStore
    readonly connections: CanvasConnectionStore
    readonly terminals: CanvasTerminalStore
    readonly browsers?: { listByProject(projectId: string): BrowserSession[] }
    readonly events: EventBus
    readonly createId?: () => string
    readonly persistNode?: (node: Node, created: boolean) => Node
    readonly clock?: () => string
  }) {
    this.createId = dependencies.createId ?? randomUUID
    this.clock = dependencies.clock ?? (() => new Date().toISOString())
  }

  snapshot(projectId: string): CanvasSnapshot {
    this.requireProject(projectId)
    const latestByNode = new Map<string, TerminalSession>()
    for (const session of this.dependencies.terminals.listByProject(projectId)) {
      if (session.nodeId) latestByNode.set(session.nodeId, session)
    }
    const latestBrowsers = new Map<string, BrowserSession>()
    for (const session of this.dependencies.browsers?.listByProject(projectId) ?? []) {
      if (session.nodeId) latestBrowsers.set(session.nodeId, session)
    }
    return {
      projectId,
      nodes: this.dependencies.nodes.listByProject(projectId),
      connections: this.dependencies.connections.listByProject(projectId),
      runtime: [...[...latestByNode.values()].map((session) => ({
        nodeId: session.nodeId!, kind: 'TERMINAL' as const, status: session.status,
      })), ...[...latestBrowsers.values()].map((session) => ({ nodeId: session.nodeId!, kind: 'BROWSER' as const, status: session.status }))],
    }
  }

  async createNode(input: CreateCanvasNodeInput): Promise<Node> {
    this.requireProject(input.projectId)
    const now = this.clock()
    const node: Node = {
      id: this.createId(), projectId: input.projectId, type: input.type,
      position: input.position, size: input.size,
      configuration: { title: titles[input.type] }, visualState: { status: 'IDLE' },
      createdAt: now, updatedAt: now,
    }
    if (this.dependencies.persistNode) this.dependencies.persistNode(node, true)
    else this.dependencies.nodes.insert(node)
    await this.dependencies.events.publish({
      type: 'NODE_CREATED', occurredAt: now, payload: { projectId: input.projectId, nodeId: node.id },
    })
    return node
  }

  async updateNodeGeometry(input: UpdateCanvasNodeGeometryInput): Promise<Node> {
    this.requireProject(input.projectId)
    const updatedAt = this.clock()
    const existing = this.dependencies.nodes.get(input.nodeId)
    if (!existing || existing.projectId !== input.projectId) throw new Error('Canvas node does not belong to project')
    const node = this.dependencies.persistNode ? this.dependencies.persistNode({ ...existing, position: input.position, size: input.size, updatedAt }, false) : this.dependencies.nodes.updateGeometry(
      input.nodeId, input.projectId, input.position, input.size, updatedAt,
    )
    await this.dependencies.events.publish({
      type: 'NODE_GEOMETRY_CHANGED', occurredAt: updatedAt,
      payload: { projectId: input.projectId, nodeId: input.nodeId },
    })
    return node
  }

  async createConnection(input: CreateCanvasConnectionInput): Promise<Connection> {
    this.requireProject(input.projectId)
    if (input.sourceNodeId === input.targetNodeId) throw new Error('A Canvas node cannot connect to itself')
    const source = this.dependencies.nodes.get(input.sourceNodeId)
    const target = this.dependencies.nodes.get(input.targetNodeId)
    if (!source || !target || source.projectId !== input.projectId || target.projectId !== input.projectId) {
      throw new Error('Canvas connection nodes must belong to the project')
    }
    const duplicate = this.dependencies.connections.listByProject(input.projectId).some((connection) =>
      connection.sourceNodeId === input.sourceNodeId && connection.targetNodeId === input.targetNodeId,
    )
    if (duplicate) throw new Error('Canvas connection already exists')
    const now = this.clock()
    const connection: Connection = {
      id: this.createId(), projectId: input.projectId,
      sourceNodeId: input.sourceNodeId, targetNodeId: input.targetNodeId,
      direction: 'FORWARD', contextPolicy: { explicit: true }, capabilities: ['HANDOFF'],
      lastHandoffId: null, state: 'IDLE', createdAt: now, updatedAt: now,
    }
    this.dependencies.connections.insert(connection)
    await this.dependencies.events.publish({
      type: 'CONNECTION_CREATED', occurredAt: now,
      payload: { projectId: input.projectId, connectionId: connection.id },
    })
    return connection
  }

  async deleteConnection(input: DeleteCanvasConnectionInput): Promise<boolean> {
    this.requireProject(input.projectId)
    const connection = this.dependencies.connections.get(input.connectionId)
    if (!connection || connection.projectId !== input.projectId) throw new Error('Canvas connection does not belong to project')
    if (!this.dependencies.connections.remove(input.connectionId, input.projectId)) throw new Error('Canvas connection does not belong to project')
    const occurredAt = this.clock()
    await this.dependencies.events.publish({
      type: 'CONNECTION_DELETED', occurredAt,
      payload: { projectId: input.projectId, connectionId: input.connectionId },
    })
    return true
  }

  async updateConnection(input: UpdateCanvasConnectionInput): Promise<Connection> {
    const value = updateCanvasConnectionInputSchema.parse(input)
    this.requireProject(value.projectId)
    const connection = this.dependencies.connections.get(value.connectionId)
    if (!connection || connection.projectId !== value.projectId) throw new Error('Canvas connection does not belong to project')
    for (const id of [connection.sourceNodeId, connection.targetNodeId]) {
      if (this.dependencies.nodes.get(id)?.projectId !== value.projectId) throw new Error('Canvas connection nodes must belong to project')
    }
    if (!this.dependencies.connections.updateSettings) throw new Error('Connection settings persistence unavailable')
    return this.dependencies.connections.updateSettings(connection.id, value.projectId, {
      ...connection.contextPolicy, explicit: true, routing: value.routing, eligibleContextTypes: value.eligibleContextTypes,
    }, this.clock())
  }

  private requireProject(projectId: string): void {
    if (!this.dependencies.projects.get(projectId)) throw new Error(`Project not found: ${projectId}`)
  }
}

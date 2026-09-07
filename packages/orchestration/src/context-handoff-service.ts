import { createSurfaceHandoffInputSchema, type Connection, type CreateSurfaceHandoffInput, type Node } from '@nodus/domain'

import type { ContextSurfaceService } from './context-surface-service.js'
import type { HandoffService } from './handoff-service.js'

/** Captures current persisted context. Never dispatches to an adapter or provider. */
export class ContextHandoffService {
  constructor(private readonly dependencies: {
    readonly nodes: { get(id: string): Node | null }
    readonly connections: { listByProject(projectId: string): Connection[] }
    readonly surfaces: ContextSurfaceService
    readonly handoffs: HandoffService
  }) {}

  async create(input: CreateSurfaceHandoffInput) {
    const value = createSurfaceHandoffInputSchema.parse(input)
    const source = this.dependencies.nodes.get(value.nodeId)
    const destination = this.dependencies.nodes.get(value.destinationNodeId)
    if (!source || !destination || source.projectId !== value.projectId || destination.projectId !== value.projectId) {
      throw new Error('Handoff nodes must belong to the project')
    }
    const connection = this.dependencies.connections.listByProject(value.projectId).find((candidate) =>
      candidate.capabilities.includes('HANDOFF') && candidate.contextPolicy['explicit'] === true && (
        (candidate.sourceNodeId === source.id && candidate.targetNodeId === destination.id && candidate.direction !== 'REVERSE') ||
        (candidate.targetNodeId === source.id && candidate.sourceNodeId === destination.id && candidate.direction !== 'FORWARD')
      ),
    )
    if (!connection) throw new Error('An explicit directed Handoff connection is required')
    const context = await this.dependencies.surfaces.contextForNode(value.projectId, source.id, 0)
    if (!context.length) throw new Error('Select or save context before creating a Handoff')
    return this.dependencies.handoffs.create({
      projectId: value.projectId, source: { kind: source.type, id: source.id },
      destination: { kind: destination.type, id: destination.id }, instruction: value.instruction, context,
    })
  }
}

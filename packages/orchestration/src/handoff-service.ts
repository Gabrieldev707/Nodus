import { createHash, randomUUID } from 'node:crypto'

import type { Handoff, HandoffContextItem } from '@nodus/domain'
import type { EventBus } from '@nodus/events'

import { ContextService, type ContextSelection, type ContextSnapshot } from './context-service.js'

export interface HandoffStore {
  insertWithContext(handoff: Handoff, items: readonly HandoffContextItem[]): void
  get(id: string): Handoff | null
  listContext(id: string): HandoffContextItem[]
  updateStatus(id: string, status: Handoff['status'], timestamp: string): Handoff
}

export interface CreateHandoffInput {
  readonly projectId: string
  readonly source: Handoff['source']
  readonly destination: Handoff['destination']
  readonly instruction: string
  readonly context: readonly ContextSelection[]
}

export class HandoffService {
  private readonly context: ContextService
  private readonly createId: () => string
  private readonly clock: () => string

  constructor(private readonly dependencies: {
    readonly handoffs: HandoffStore
    readonly events: EventBus
    readonly context?: ContextService
    readonly createId?: () => string
    readonly clock?: () => string
  }) {
    this.context = dependencies.context ?? new ContextService()
    this.createId = dependencies.createId ?? randomUUID
    this.clock = dependencies.clock ?? (() => new Date().toISOString())
  }

  async create(input: CreateHandoffInput): Promise<{ handoff: Handoff; snapshot: ContextSnapshot }> {
    const snapshot = this.context.compile(input.context)
    const id = this.createId()
    const createdAt = this.clock()
    const draft: Handoff = {
      id,
      projectId: input.projectId,
      source: input.source,
      destination: input.destination,
      instruction: input.instruction,
      status: 'DRAFT',
      createdAt,
      sentAt: null,
      metadata: {
        contextMetrics: snapshot.metrics,
        serializationSha256: createHash('sha256').update(snapshot.serialization).digest('hex'),
      },
    }
    const items: HandoffContextItem[] = snapshot.items.map((item) => ({
      id: this.createId(),
      handoffId: id,
      type: item.type,
      ordinal: item.ordinal,
      source: item.source,
      content: item.content,
      characters: item.characters,
      bytes: item.bytes,
      estimatedTokens: item.estimatedTokens,
      createdAt,
    }))
    this.dependencies.handoffs.insertWithContext(draft, items)
    const handoff = this.dependencies.handoffs.updateStatus(id, 'READY', createdAt)
    await this.dependencies.events.publish({
      type: 'HANDOFF_CREATED', occurredAt: createdAt, payload: { projectId: input.projectId, handoffId: id },
    })
    return { handoff, snapshot }
  }

  async markSent(id: string): Promise<Handoff> {
    const handoff = this.dependencies.handoffs.get(id)
    if (!handoff) throw new Error(`Handoff not found: ${id}`)
    const sentAt = this.clock()
    const sent = this.dependencies.handoffs.updateStatus(id, 'SENT', sentAt)
    await this.dependencies.events.publish({
      type: 'HANDOFF_SENT', occurredAt: sentAt, payload: { projectId: sent.projectId, handoffId: id },
    })
    return sent
  }

  snapshot(id: string): ContextSnapshot {
    const items = this.dependencies.handoffs.listContext(id)
    return this.context.compile(items.map((item) => ({
      id: item.id, type: item.type, ordinal: item.ordinal, included: true, source: item.source, content: item.content,
    })))
  }
}

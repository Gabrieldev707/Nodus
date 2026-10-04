import { createHash, randomUUID } from 'node:crypto'
import { confirmSurfaceHandoffInputSchema, createSurfaceHandoffInputSchema, type ConfirmSurfaceHandoffInput, type Connection, type CreateSurfaceHandoffInput, type Node } from '@nodus/domain'
import { ContextService, sanitizeContextSelections, type ContextSelection, type ContextSnapshot } from './context-service.js'
import { redactContextContent } from './source-service.js'

import type { ContextSurfaceService } from './context-surface-service.js'
import type { HandoffService } from './handoff-service.js'
import type { SourceService } from './source-service.js'

export interface SurfaceHandoffPreview {
  readonly previewId: string
  readonly projectId: string
  readonly connectionId: string
  readonly source: { readonly kind: string; readonly id: string }
  readonly destination: { readonly kind: string; readonly id: string }
  readonly instruction: string
  readonly snapshot: ContextSnapshot
  readonly excluded: readonly { readonly id: string; readonly type: string; readonly source: Readonly<Record<string, unknown>>; readonly reason: string }[]
  readonly warnings: readonly string[]
  readonly executorProfile: null
  readonly expiresAt: string
}

/** Captures current persisted context. Never dispatches to an adapter or provider. */
export class ContextHandoffService {
  private readonly previews = new Map<string, { preview: SurfaceHandoffPreview; input: CreateSurfaceHandoffInput; connectionFingerprint: string }>()
  constructor(private readonly dependencies: {
    readonly nodes: { get(id: string): Node | null }
    readonly connections: { listByProject(projectId: string): Connection[] }
    readonly surfaces: Pick<ContextSurfaceService, 'contextForNode'>
    readonly sources?: Pick<SourceService, 'compile'>
    readonly handoffs: HandoffService
    readonly now?: () => number
  }) {}

  private resolve(input: CreateSurfaceHandoffInput) {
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
    return { value, source, destination, connection }
  }

  async preview(input: CreateSurfaceHandoffInput): Promise<SurfaceHandoffPreview> {
    const { value, source, destination, connection } = this.resolve(input)
    const now = this.dependencies.now?.() ?? Date.now()
    for (const [id, entry] of this.previews) if (Date.parse(entry.preview.expiresAt) <= now) this.previews.delete(id)
    if (this.previews.size >= 100) this.previews.delete(this.previews.keys().next().value!)
    const sourceCompilation = value.sourceIds && this.dependencies.sources
      ? await this.dependencies.sources.compile(value.projectId, value.sourceIds)
      : null
    const context = sourceCompilation?.selections ?? await this.dependencies.surfaces.contextForNode(value.projectId, source.id, 0)
    const allowed = connection.contextPolicy.eligibleContextTypes
    const excluded = [...context.filter(item => !item.included || (allowed && !allowed.includes(item.type))).map(item => ({
      id: item.id, type: item.type, source: structuredClone(item.source), reason: item.included ? 'Excluded by connection eligibility' : 'Not selected',
    })), ...(sourceCompilation?.excluded.map(item => ({ id: item.sourceId, type: item.sourceType, source: { sourceId: item.sourceId }, reason: `${item.reasonCode}: ${item.message}` })) ?? [])]
    const selections: ContextSelection[] = context.map(item => ({ ...item,
      included: item.included && (!allowed || allowed.includes(item.type)),
      source: { ...item.source, sourceType: item.source['sourceType'] ?? item.type, capturedAt: item.source['capturedAt'] ?? new Date(now).toISOString(),
        sha256: createHash('sha256').update(item.content).digest('hex'), inclusionReason: item.source['inclusionReason'] ?? 'EXPLICIT_SAVED_SELECTION' },
    }))
    const preview: SurfaceHandoffPreview = {
      previewId: randomUUID(), projectId: value.projectId, connectionId: connection.id,
      source: { kind: source.type, id: source.id }, destination: { kind: destination.type, id: destination.id },
      instruction: redactContextContent(value.instruction).content, snapshot: new ContextService().compile(sanitizeContextSelections(selections)), excluded,
      warnings: ['Uses saved context only. Confirmation captures this snapshot without dispatch.', 'No executor profile is selected for this capture.'],
      executorProfile: null, expiresAt: new Date(now + 10 * 60_000).toISOString(),
    }
    this.previews.set(preview.previewId, { preview: structuredClone(preview), input: value, connectionFingerprint: JSON.stringify(connection) })
    return preview
  }

  async confirm(input: ConfirmSurfaceHandoffInput) {
    const value = confirmSurfaceHandoffInputSchema.parse(input)
    const entry = this.previews.get(value.previewId)
    if (!entry || entry.preview.projectId !== value.projectId) throw new Error('Handoff preview not found in project')
    if (Date.parse(entry.preview.expiresAt) <= (this.dependencies.now?.() ?? Date.now())) {
      this.previews.delete(value.previewId)
      throw new Error('Handoff preview expired; preview again')
    }
    const current = this.resolve(entry.input)
    if (JSON.stringify(current.connection) !== entry.connectionFingerprint || current.source.type !== entry.preview.source.kind || current.destination.type !== entry.preview.destination.kind) {
      throw new Error('Handoff connection changed; preview again')
    }
    if (!entry.preview.snapshot.items.length) throw new Error('Select or save eligible context before creating a Handoff')
    // Consume before the asynchronous event boundary to prevent concurrent confirmation replay.
    this.previews.delete(value.previewId)
    return this.dependencies.handoffs.create({
      projectId: value.projectId, connectionId: entry.preview.connectionId, source: entry.preview.source,
      destination: entry.preview.destination, instruction: entry.preview.instruction,
      context: entry.preview.snapshot.items.map(item => ({ ...item, included: true })),
    })
  }

  /** Legacy explicit capture API; new interactive surfaces use preview then confirm. */
  async create(input: CreateSurfaceHandoffInput) {
    const preview = await this.preview(input)
    return this.confirm({ projectId: preview.projectId, previewId: preview.previewId })
  }
}

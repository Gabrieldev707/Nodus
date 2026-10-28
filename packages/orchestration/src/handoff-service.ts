import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'

import type { Handoff, HandoffContextItem } from '@nodus/domain'
import type { EventBus } from '@nodus/events'

import { ContextService, sanitizeContextSelections, type ContextSelection, type ContextSnapshot } from './context-service.js'
import { redactContextContent } from './source-service.js'

export interface HandoffStore {
  insertWithContext(handoff: Handoff, items: readonly HandoffContextItem[], connection?: HandoffConnectionLink): void
  get(id: string): Handoff | null
  listContext(id: string): HandoffContextItem[]
  updateStatus(id: string, status: Handoff['status'], timestamp: string): Handoff
}

export interface HandoffConnectionLink {
  readonly connectionId: string
  readonly projectId: string
  readonly lastHandoffId: string
  readonly state: 'HANDOFF'
  readonly updatedAt: string
}

export interface CreateHandoffInput {
  readonly projectId: string
  readonly connectionId?: string
  readonly source: Handoff['source']
  readonly destination: Handoff['destination']
  readonly instruction: string
  readonly context: readonly ContextSelection[]
}

export class HandoffService {
  private readonly context: ContextService
  private readonly createId: () => string
  private readonly clock: () => string
  private readonly artifactThresholdBytes: number

  constructor(private readonly dependencies: {
    readonly handoffs: HandoffStore
    readonly events: EventBus
    readonly context?: ContextService
    readonly createId?: () => string
    readonly clock?: () => string
    readonly artifactsRoot?: string
    readonly artifactThresholdBytes?: number
  }) {
    this.context = dependencies.context ?? new ContextService()
    this.createId = dependencies.createId ?? randomUUID
    this.clock = dependencies.clock ?? (() => new Date().toISOString())
    this.artifactThresholdBytes = dependencies.artifactThresholdBytes ?? 256 * 1024
  }

  async create(input: CreateHandoffInput): Promise<{ handoff: Handoff; snapshot: ContextSnapshot }> {
    const id = this.createId()
    const createdAt = this.clock()
    const initial = this.context.compile(sanitizeContextSelections(input.context))
    const instruction = redactContextContent(input.instruction).content
    const persistedSelections: ContextSelection[] = []
    for (const item of initial.items) {
      const contentSha256 = createHash('sha256').update(item.content).digest('hex')
      let snapshotArtifact: string | null = null
      if (item.bytes > this.artifactThresholdBytes && this.dependencies.artifactsRoot) {
        snapshotArtifact = `context-snapshots/${input.projectId}/${id}/${contentSha256}.txt`
        const target = this.resolveArtifact(snapshotArtifact)
        await mkdir(resolve(target, '..'), { recursive: true })
        await writeFile(target, item.content, 'utf8')
      }
      persistedSelections.push({
        id: item.id, type: item.type, ordinal: item.ordinal, included: true,
        source: item.source, content: item.content, snapshotArtifact, contentSha256,
      })
    }
    const snapshot = this.context.compile(persistedSelections)
    const draft: Handoff = {
      id,
      projectId: input.projectId,
      source: input.source,
      destination: input.destination,
      instruction,
      status: 'DRAFT',
      createdAt,
      sentAt: null,
      metadata: {
        contextMetrics: snapshot.metrics,
        serializationSha256: createHash('sha256').update(snapshot.serialization).digest('hex'),
        instructionSha256: createHash('sha256').update(instruction).digest('hex'),
        instructionBytes: Buffer.byteLength(instruction, 'utf8'),
        contextManifest: snapshot.manifest,
      },
    }
    const items: HandoffContextItem[] = snapshot.items.map((item) => ({
      id: this.createId(),
      handoffId: id,
      type: item.type,
      ordinal: item.ordinal,
      source: item.source,
      content: item.snapshotArtifact ? '' : item.content,
      characters: item.characters,
      bytes: item.bytes,
      estimatedTokens: item.estimatedTokens,
      contentArtifact: item.snapshotArtifact ?? null,
      contentSha256: item.contentSha256 ?? createHash('sha256').update(item.content).digest('hex'),
      createdAt,
    }))
    let handoff: Handoff
    if (input.connectionId) {
      handoff = { ...draft, status: 'READY' }
      this.dependencies.handoffs.insertWithContext(handoff, items, {
        connectionId: input.connectionId,
        projectId: input.projectId,
        lastHandoffId: id,
        state: 'HANDOFF',
        updatedAt: createdAt,
      })
    } else {
      this.dependencies.handoffs.insertWithContext(draft, items)
      handoff = this.dependencies.handoffs.updateStatus(id, 'READY', createdAt)
    }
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

  async markFailed(id: string, reason: string): Promise<Handoff> {
    const handoff = this.dependencies.handoffs.get(id)
    if (!handoff) throw new Error(`Handoff not found: ${id}`)
    const occurredAt = this.clock()
    const failed = this.dependencies.handoffs.updateStatus(id, 'FAILED', occurredAt)
    await this.dependencies.events.publish({ type: 'HANDOFF_FAILED', occurredAt, payload: { projectId: failed.projectId, handoffId: id, reason } })
    return failed
  }

  snapshot(id: string): ContextSnapshot {
    const items = this.dependencies.handoffs.listContext(id)
    return this.context.compile(items.map((item) => {
      const content = item.contentArtifact ? readFileSync(this.resolveArtifact(item.contentArtifact), 'utf8') : item.content
      const digest = createHash('sha256').update(content).digest('hex')
      if (item.contentSha256 && digest !== item.contentSha256) throw new Error(`Context snapshot hash mismatch: ${item.id}`)
      return {
        id: item.id, type: item.type, ordinal: item.ordinal, included: true, source: item.source, content,
        snapshotArtifact: item.contentArtifact, contentSha256: item.contentSha256 ?? digest,
      }
    }))
  }

  private resolveArtifact(artifact: string): string {
    if (!this.dependencies.artifactsRoot || !/^context-snapshots\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/[a-f0-9]{64}\.txt$/u.test(artifact)) {
      throw new Error('Invalid Context snapshot artifact')
    }
    const root = resolve(this.dependencies.artifactsRoot)
    const target = resolve(root, ...artifact.split('/'))
    const comparableRoot = process.platform === 'win32' ? root.toLowerCase() : root
    const comparableTarget = process.platform === 'win32' ? target.toLowerCase() : target
    if (!comparableTarget.startsWith(`${comparableRoot}${sep}`)) throw new Error('Context snapshot artifact is outside artifact storage')
    return target
  }
}

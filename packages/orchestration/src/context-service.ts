import type { ContextItemType } from '@nodus/domain'
import { createHash } from 'node:crypto'
import { redactContextContent, redactMetadataValue } from './source-service.js'

export interface ContextSelection {
  readonly id: string
  readonly type: ContextItemType
  readonly ordinal: number
  readonly included: boolean
  readonly source: Readonly<Record<string, unknown>>
  readonly content: string
  readonly snapshotArtifact?: string | null
  readonly contentSha256?: string | null
}

/** Fresh captures only. Historical snapshots retain their original bytes and hashes. */
export function sanitizeContextSelections(selections: readonly ContextSelection[]): ContextSelection[] {
  return selections.map(item => {
    if (item.contentSha256 && item.contentSha256 !== createHash('sha256').update(item.content).digest('hex')) throw new Error(`Context content hash mismatch: ${item.id}`)
    const content = redactContextContent(item.content).content
    return { ...item, content, contentSha256: createHash('sha256').update(content).digest('hex'), source: redactMetadataValue(item.source).value as ContextSelection['source'] }
  })
}

export interface ContextMetricGroup {
  readonly itemCount: number
  readonly characters: number
  readonly bytes: number
  readonly estimatedTokens: number
}

export interface CompiledContextItem extends Omit<ContextSelection, 'included'> {
  readonly characters: number
  readonly bytes: number
  readonly estimatedTokens: number
}

export interface ContextSnapshot {
  readonly items: readonly CompiledContextItem[]
  readonly metrics: ContextMetricGroup & {
    readonly perType: Readonly<Partial<Record<ContextItemType, ContextMetricGroup>>>
  }
  readonly serialization: string
  readonly manifest: ContextManifest
}

export interface ContextManifestItem {
  readonly contextItemId: string
  readonly sourceId: string
  readonly sourceType: string
  readonly origin: string
  readonly pathOrUrl: string | null
  readonly capturedAt: string | null
  readonly characters: number
  readonly byteSize: number
  readonly estimatedTokens: number
  readonly sha256: string
  readonly selectedRange: Readonly<{ startLine: number; endLine: number }> | null
  readonly gitRevision: string | null
  readonly inclusionReason: string
  readonly snapshotArtifact: string | null
  readonly trust: string
}

export interface ContextManifest {
  readonly version: 1
  readonly items: readonly ContextManifestItem[]
  readonly itemCount: number
  readonly byteSize: number
  readonly estimatedTokens: number
  readonly serializationSha256: string
}

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue)
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => [key, stableValue(item)]))
  }
  return value
}

function deepFreeze<Value>(value: Value): Value {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child)
    Object.freeze(value)
  }
  return value
}

export class ContextService {
  private readonly estimateTokens: (text: string) => number

  constructor(options: Readonly<{ estimateTokens?: (text: string) => number }> = {}) {
    this.estimateTokens = options.estimateTokens ?? ((text) => Math.ceil(text.length / 4))
  }

  compile(selections: readonly ContextSelection[]): ContextSnapshot {
    const included = selections.filter((item) => item.included).sort((left, right) => left.ordinal - right.ordinal)
    const ordinals = new Set<number>()
    const identities = new Set<string>()
    let totalBytes = 0
    for (const item of included) {
      if (!Number.isSafeInteger(item.ordinal) || item.ordinal < 0) throw new Error('Invalid context ordinal')
      if (ordinals.has(item.ordinal)) throw new Error(`Duplicate context ordinal: ${item.ordinal}`)
      ordinals.add(item.ordinal)
      if (identities.has(item.id)) throw new Error(`Duplicate context identity: ${item.id}`)
      identities.add(item.id)
      const digest = createHash('sha256').update(item.content).digest('hex')
      if (item.contentSha256 && item.contentSha256 !== digest) throw new Error(`Context content hash mismatch: ${item.id}`)
      totalBytes += Buffer.byteLength(item.content, 'utf8')
      if (totalBytes > 10_000_000) throw new Error('Compiled context exceeds the 10 MB limit; select less context. No content was silently truncated.')
    }

    const items: CompiledContextItem[] = included.map(({ included: _included, ...item }) => {
      void _included
      return {
        ...item,
        source: stableValue(item.source) as Readonly<Record<string, unknown>>,
        characters: item.content.length,
        bytes: Buffer.byteLength(item.content, 'utf8'),
        estimatedTokens: this.estimateTokens(item.content),
      }
    })
    const perType: Partial<Record<ContextItemType, ContextMetricGroup>> = {}
    for (const item of items) {
      const prior = perType[item.type] ?? { itemCount: 0, characters: 0, bytes: 0, estimatedTokens: 0 }
      perType[item.type] = {
        itemCount: prior.itemCount + 1,
        characters: prior.characters + item.characters,
        bytes: prior.bytes + item.bytes,
        estimatedTokens: prior.estimatedTokens + item.estimatedTokens,
      }
    }
    const totals = items.reduce<ContextMetricGroup>((sum, item) => ({
      itemCount: sum.itemCount + 1,
      characters: sum.characters + item.characters,
      bytes: sum.bytes + item.bytes,
      estimatedTokens: sum.estimatedTokens + item.estimatedTokens,
    }), { itemCount: 0, characters: 0, bytes: 0, estimatedTokens: 0 })
    const serialization = items.map((item) =>
      `[${item.type}]\nsource=${JSON.stringify(item.source)}\n${item.content}`,
    ).join('\n\n')
    if (Buffer.byteLength(serialization, 'utf8') > 10_000_000) throw new Error('Serialized context exceeds the 10 MB limit, including provenance; select less context.')

    const text = (value: unknown, fallback: string | null = null) => typeof value === 'string' ? value : fallback
    const range = (value: unknown) => {
      if (!value || typeof value !== 'object') return null
      const candidate = value as { startLine?: unknown; endLine?: unknown }
      return Number.isInteger(candidate.startLine) && Number.isInteger(candidate.endLine)
        ? { startLine: candidate.startLine as number, endLine: candidate.endLine as number } : null
    }
    const manifestItems: ContextManifestItem[] = items.map((item) => ({
      contextItemId: text(item.source['contextItemId'], text(item.source['sourceId'], item.id))!,
      sourceId: text(item.source['sourceId'], item.id)!,
      sourceType: text(item.source['sourceType'], item.type)!,
      origin: text(item.source['origin'], 'unknown')!,
      pathOrUrl: text(item.source['pathOrUrl'], text(item.source['path'], text(item.source['url']))),
      capturedAt: text(item.source['capturedAt']),
      characters: item.characters,
      byteSize: item.bytes,
      estimatedTokens: item.estimatedTokens,
      sha256: item.contentSha256 ?? createHash('sha256').update(item.content).digest('hex'),
      selectedRange: range(item.source['selectedRange'] ?? item.source['range']),
      gitRevision: text(item.source['gitRevision'] ?? item.source['revision']),
      inclusionReason: text(item.source['inclusionReason'], 'EXPLICIT_SELECTION')!,
      snapshotArtifact: item.snapshotArtifact ?? null,
      trust: text(item.source['trust'], 'TRUSTED_LOCAL')!,
    }))
    const manifest: ContextManifest = {
      version: 1, items: manifestItems, itemCount: manifestItems.length,
      byteSize: totals.bytes, estimatedTokens: totals.estimatedTokens,
      serializationSha256: createHash('sha256').update(serialization).digest('hex'),
    }

    return deepFreeze({ items, metrics: { ...totals, perType }, serialization, manifest })
  }
}

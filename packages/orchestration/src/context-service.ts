import type { ContextItemType } from '@nodus/domain'

export interface ContextSelection {
  readonly id: string
  readonly type: ContextItemType
  readonly ordinal: number
  readonly included: boolean
  readonly source: Readonly<Record<string, unknown>>
  readonly content: string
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
    for (const item of included) {
      if (ordinals.has(item.ordinal)) throw new Error(`Duplicate context ordinal: ${item.ordinal}`)
      ordinals.add(item.ordinal)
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

    return deepFreeze({ items, metrics: { ...totals, perType }, serialization })
  }
}

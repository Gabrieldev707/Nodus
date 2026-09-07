import { describe, expect, it } from 'vitest'

import { ContextService } from './context-service.js'

describe('ContextService', () => {
  it('compiles only explicit inclusions in stable order with exact metrics', () => {
    const service = new ContextService({ estimateTokens: (text) => Math.ceil(text.length / 4) })
    const snapshot = service.compile([
      { id: 'third', type: 'NOTE', ordinal: 2, included: true, source: { noteId: 'n1' }, content: 'ação' },
      { id: 'excluded', type: 'FILE', ordinal: 1, included: false, source: { path: 'secret.txt' }, content: 'omit' },
      { id: 'first', type: 'USER_INSTRUCTION', ordinal: 0, included: true, source: { author: 'user' }, content: 'do it' },
    ])

    expect(snapshot.items.map((item) => item.id)).toEqual(['first', 'third'])
    expect(snapshot.metrics).toEqual({
      itemCount: 2,
      characters: 9,
      bytes: 11,
      estimatedTokens: 3,
      perType: {
        NOTE: { itemCount: 1, characters: 4, bytes: 6, estimatedTokens: 1 },
        USER_INSTRUCTION: { itemCount: 1, characters: 5, bytes: 5, estimatedTokens: 2 },
      },
    })
    expect(snapshot.serialization).toBe(
      '[USER_INSTRUCTION]\nsource={"author":"user"}\ndo it\n\n[NOTE]\nsource={"noteId":"n1"}\nação',
    )
  })

  it('returns a deeply immutable dispatch snapshot', () => {
    const snapshot = new ContextService().compile([
      { id: 'one', type: 'NOTE', ordinal: 0, included: true, source: { noteId: 'n1' }, content: 'fixed' },
    ])

    expect(Object.isFrozen(snapshot)).toBe(true)
    expect(Object.isFrozen(snapshot.items)).toBe(true)
    expect(Object.isFrozen(snapshot.items[0]?.source)).toBe(true)
    expect(() => { (snapshot.items as unknown as { content: string }[])[0]!.content = 'changed' }).toThrow()
  })

  it('rejects duplicate ordinals because ordering would be ambiguous', () => {
    expect(() => new ContextService().compile([
      { id: 'a', type: 'NOTE', ordinal: 0, included: true, source: {}, content: 'a' },
      { id: 'b', type: 'FILE', ordinal: 0, included: true, source: {}, content: 'b' },
    ])).toThrow(/ordinal/i)
  })
})

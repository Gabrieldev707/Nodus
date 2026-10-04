import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { ContextService, sanitizeContextSelections, type ContextSelection } from './context-service.js'

const item = (overrides: Partial<ContextSelection> = {}): ContextSelection => ({ id: 'one', type: 'NOTE', ordinal: 0, included: true, content: 'Safe context', source: { origin: 'note', noteId: 'n', version: 1 }, ...overrides })

describe('EV15-D compiler boundaries', () => {
  it('rejects invalid ordinals, duplicate identities, tampered content hashes and aggregate overflow', () => {
    const compiler = new ContextService()
    expect(() => compiler.compile([item({ ordinal: -1 })])).toThrow('ordinal')
    expect(() => compiler.compile([item(), item({ ordinal: 1 })])).toThrow('identity')
    expect(() => compiler.compile([item({ contentSha256: 'a'.repeat(64) })])).toThrow('hash mismatch')
    expect(() => compiler.compile([item({ content: 'x'.repeat(10_000_001) })])).toThrow('10 MB')
    expect(() => compiler.compile([item({ source: { provenance: 'x'.repeat(10_000_001) } })])).toThrow('including provenance')
  })
  it('retains distinct provenance for equal content, canonicalizes selection order and freezes metadata', () => {
    const compiler = new ContextService(), a = item(), b = item({ id: 'two', ordinal: 1, source: { origin: 'conversation', providerId: 'manual' } })
    const snapshot = compiler.compile([b, a])
    expect(snapshot.serialization).toBe(compiler.compile([a, b]).serialization)
    expect(snapshot.items).toHaveLength(2)
    expect(snapshot.manifest.items.map(value => value.origin)).toEqual(['note', 'conversation'])
    expect(snapshot.manifest.serializationSha256).toBe(createHash('sha256').update(snapshot.serialization).digest('hex'))
    expect(Object.isFrozen(snapshot.items[0]?.source)).toBe(true)
  })
  it('sanitizes fresh Notes and metadata idempotently without rewriting historical compilation', () => {
    const syntheticKey = ['sk', 'or', 'v1'].join('-') + '-' + 'test'.repeat(16)
    const raw = item({ content: `Context ${syntheticKey}`, source: { password: 'synthetic', origin: 'note' } })
    const fresh = sanitizeContextSelections([raw])
    expect(fresh[0]?.content).toBe('Context [REDACTED]')
    expect(fresh[0]?.source).toEqual({ password: '[REDACTED]', origin: 'note' })
    expect(sanitizeContextSelections(fresh)).toEqual(fresh)
    expect(new ContextService().compile([raw]).items[0]?.content).toBe(raw.content)
  })
})

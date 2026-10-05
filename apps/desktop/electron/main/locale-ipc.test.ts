import { expect, it } from 'vitest'
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { registerLocaleIpc } from './locale-ipc.js'

function fixture(file: string) {
  const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>(), trusted = {}
  const dispose = registerLocaleIpc({ handle: (key, handler) => handlers.set(key, handler), removeHandler: key => { handlers.delete(key) } }, file, e => e === trusted)
  return { handlers, trusted, dispose, read: () => handlers.get('nodus:locale:read')!(trusted), save: (value: unknown) => handlers.get('nodus:locale:save')!(trusted, value) }
}
it('retains a confirmed explicit language through a new owner and recovers corrupt records', () => {
  const folder = mkdtempSync(join(tmpdir(), 'nodus-g-locale-')), file = join(folder, 'locale.json'), one = fixture(file)
  expect(one.read()).toBe('system')
  one.save('pt-BR'); one.dispose()
  const two = fixture(file)
  expect(two.read()).toBe('pt-BR')
  expect(JSON.parse(readFileSync(file, 'utf8'))).toEqual({ version: 1, preference: 'pt-BR' })
  two.save('system'); expect(two.read()).toBe('system')
  for (const raw of ['{broken', '{"version":2,"preference":"en"}', '{"version":1,"preference":"fr"}']) { writeFileSync(file, raw); expect(two.read()).toBe('system') }
  two.dispose(); expect(two.handlers.size).toBe(0)
})
it('rejects untrusted callers and noncanonical settings without changing durable data', () => {
  const folder = mkdtempSync(join(tmpdir(), 'nodus-g-locale-')), file = join(folder, 'locale.json'), f = fixture(file)
  f.save('en'); const prior = readFileSync(file, 'utf8')
  expect(() => f.handlers.get('nodus:locale:read')!({})).toThrow('Untrusted')
  expect(() => f.handlers.get('nodus:locale:save')!({}, 'pt-BR')).toThrow('Untrusted')
  for (const value of ['Português', 'fr', '../file', { preference: 'en' }, undefined]) expect(() => f.save(value)).toThrow()
  expect(readFileSync(file, 'utf8')).toBe(prior); f.dispose()
})
it('reports storage failure without exposing paths or pretending a save succeeded', () => {
  const folder = mkdtempSync(join(tmpdir(), 'nodus-g-locale-')), f = fixture(join(folder, 'missing-parent', 'locale.json'))
  expect(() => f.save('pt-BR')).toThrow(/^Language preference could not be saved$/)
  expect(f.read()).toBe('system'); f.dispose()
})

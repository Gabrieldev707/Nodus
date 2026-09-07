import { expect, it } from 'vitest'
import { registerAppearanceIpc } from './appearance-ipc.js'

it('restricts window appearance to a trusted sender and three themes', () => {
  const handlers = new Map<string, (event: unknown, input: unknown) => unknown>()
  const applied: string[] = []
  const trusted = {}
  const dispose = registerAppearanceIpc({ handle: (name, fn) => { handlers.set(name, fn) }, removeHandler: (name) => { handlers.delete(name) } }, (theme) => { applied.push(theme) }, (event) => event === trusted)
  const apply = handlers.get('nodus:appearance:apply')!
  expect(() => apply({}, 'light')).toThrow('Untrusted')
  for (const invalid of [undefined, '#fff', 'dark', { theme: 'light' }, 'javascript:alert(1)']) expect(() => apply(trusted, invalid)).toThrow()
  expect(applied).toEqual([])
  for (const theme of ['light', 'graphite', 'true-black']) apply(trusted, theme)
  expect(applied).toEqual(['light', 'graphite', 'true-black'])
  expect([...handlers.keys()]).toEqual(['nodus:appearance:apply'])
  dispose()
  expect(handlers.size).toBe(0)
})

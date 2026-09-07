import { expect, it } from 'vitest'
import { registerNavigationIpc } from './navigation-ipc.js'

it('rejects untrusted callers and execution-shaped inputs before fixed GraphQL operations', async () => {
  const handlers = new Map<string, (event: unknown, input: unknown) => unknown>()
  const queries: string[] = []; const trusted = {}
  const dispose = registerNavigationIpc({ handle: (name, fn) => { handlers.set(name, fn) }, removeHandler: name => { handlers.delete(name) } }, async query => { queries.push(query); return '{}' }, event => event === trusted)
  const call = handlers.get('nodus:navigation')!
  await expect(call({}, undefined)).rejects.toThrow('Untrusted')
  for (const input of [{ type: 'SPAWN', command: 'bad' }, { type: 'PREFERENCES', patch: { collapsed: true, shell: 'bad' } }, { type: 'PREFERENCES', patch: { profile: { name: 'Local', avatar: 'https://example.com/private.png' } } }]) await expect(call(trusted, input)).rejects.toThrow()
  expect(queries).toEqual([])
  await call(trusted, undefined)
  await call(trusted, { type: 'PREFERENCES', patch: { collapsed: true } })
  expect(queries).toEqual(['{ navigationSnapshot }', 'mutation($input: String!) { navigationCommand(inputJson: $input) }'])
  dispose(); expect(handlers.size).toBe(0)
})

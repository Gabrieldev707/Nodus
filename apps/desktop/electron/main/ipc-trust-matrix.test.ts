import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import ts from 'typescript'

// Discover the real registration functions so new IPC families join this audit.
const registrations = readdirSync(import.meta.dirname).filter(name => name.endsWith('-ipc.ts')).flatMap(file => {
  const source = ts.createSourceFile(file, readFileSync(join(import.meta.dirname, file), 'utf8'), ts.ScriptTarget.Latest, true)
  return source.statements.filter(ts.isFunctionDeclaration).filter(statement => statement.name?.text.startsWith('register')).map(statement => ({ file, name: statement.name!.text, parameters: statement.parameters.map(parameter => parameter.name.getText(source)) }))
})
// These contracts intentionally accept an empty query with bounded defaults.
const emptyQueries = new Set(['nodus:archive:list', 'nodus:permissions:snapshot', 'nodus:github:open', 'nodus:github:repositories', 'nodus:notifications:snapshot', 'nodus:notifications:mark-all-read'])

describe('complete IPC trust boundary', () => {
  it.each(registrations)('$name rejects every untrusted invoke before reaching a service', async ({ file, name, parameters }) => {
    const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
    const ipc = { handle: (channel: string, handler: (event: unknown, input?: unknown) => unknown) => handlers.set(channel, handler), removeHandler: () => undefined }
    let registering = true, serviceCalls = 0
    const stub: unknown = new Proxy(() => { if (!registering) { serviceCalls++; throw Error('Service reached') } return stub }, { get: (_target, property) => property === 'then' ? undefined : stub })
    const args = parameters.map((parameter, index) => index === 0 ? ipc : /trusted/iu.test(parameter) ? (event: unknown) => event === 'trusted' : stub)
    const module = await import(/* @vite-ignore */ `./${file}`) as Record<string, (...args: never[]) => unknown>
    module[name]!(...args as never[])
    registering = false
    expect(handlers.size).toBeGreaterThan(0)
    for (const [channel, handler] of handlers) {
      await expect(Promise.resolve().then(() => handler('foreign-frame', { projectId: '10000000-0000-4000-8000-000000000001', path: '../outside' })), channel).rejects.toThrow(/untrusted/iu)
    }
    expect(serviceCalls).toBe(0)
    const acceptedMalformed: string[] = []
    for (const [channel, handler] of handlers) for (const input of [null, {}, 42, '../outside', { projectId: '../outside', path: 'C:/outside', unexpected: true }]) {
      if (input !== null && typeof input === 'object' && Object.keys(input).length === 0 && emptyQueries.has(channel) || input === null && channel === 'nodus:permissions:snapshot') continue
      const before = serviceCalls
      let refused = false
      try { await handler('trusted', input) } catch { refused = true }
      if (!refused || serviceCalls !== before) acceptedMalformed.push(channel)
    }
    expect(acceptedMalformed, 'Malformed trusted invokes must fail before service calls').toEqual([])
  })
})

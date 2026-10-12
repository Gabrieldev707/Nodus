import { EventEmitter } from 'node:events'
import type * as ChildProcessModule from 'node:child_process'
import { describe, expect, it, vi } from 'vitest'
const child = vi.hoisted(() => ({ current: null as unknown }))
vi.mock('node:child_process', async importOriginal => ({ ...(await importOriginal<typeof ChildProcessModule>()), spawn: () => child.current }))
import { CodexAdapter } from './codex-adapter.js'

describe('Codex UTF-8 transport', () => {
  it('preserves accents, arrows and emoji split across stdout/stderr chunks and flushes before completion', async () => {
    const proc = Object.assign(new EventEmitter(), { pid: 7, stdout: new EventEmitter(), stderr: new EventEmitter(), kill: vi.fn() })
    child.current = proc
    const adapter = new CodexAdapter({ resolveLaunch: async () => ({ file: 'test-only', argsPrefix: [] }) })
    const iterator = adapter.execute({ projectId: 'p', runId: 'r', cwd: '.', instruction: 'test', contextPath: 'context.txt' })[Symbol.asyncIterator]()
    await iterator.next()
    const expected = 'ação → revisão 🧭\n'
    const bytes = Buffer.from(expected)
    for (let i = 0; i < bytes.length; i++) {
      proc.stdout.emit('data', bytes.subarray(i, i + 1))
      proc.stderr.emit('data', bytes.subarray(i, i + 1))
    }
    proc.stdout.emit('end'); proc.stderr.emit('end'); proc.emit('close', 0, null)
    let output = '', completed = false
    for (;;) {
      const next = await iterator.next()
      if (next.done) break
      if (next.value.type === 'OUTPUT') output += next.value.data
      if (next.value.type === 'COMPLETED') { expect(next.value.exitCode).toBe(0); completed = true }
    }
    expect(output).toBe(Array.from(expected).map(c => c + c).join(''))
    expect(output).not.toContain('�')
    expect(completed).toBe(true)
    expect(proc.stdout.listenerCount('data')).toBe(0)
    expect(proc.stderr.listenerCount('end')).toBe(0)
  })
})

import { EventEmitter } from 'node:events'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { CodexAdapter, type CliProcess } from './codex-adapter.js'

class FakeCliProcess extends EventEmitter implements CliProcess {
  readonly pid = 81
  interrupted = false
  terminated = false
  onOutput(listener: (data: string) => void) { this.on('output', listener); return { dispose: () => this.off('output', listener) } }
  onExit(listener: (event: { exitCode: number | null; signal: string | null }) => void) { this.on('exit', listener); return { dispose: () => this.off('exit', listener) } }
  interrupt() { this.interrupted = true }
  terminate() { this.terminated = true }
}

describe('CodexAdapter', () => {
  it('detects the official CLI and maps its piped lifecycle to provider-neutral Run events', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nodus-codex-adapter-'))
    const process = new FakeCliProcess()
    let launched: { file: string; args: readonly string[]; cwd: string } | null = null
    const adapter = new CodexAdapter({
      detect: async () => ({ version: 'codex-cli 0.144.6' }),
      resolveLaunch: async () => ({ file: 'node', argsPrefix: ['codex.js'] }),
      processFactory: { spawn: (file, args, options) => { launched = { file, args, cwd: options.cwd }; return process } },
      clock: () => '2026-09-04T04:00:00.000Z',
    })

    expect(await adapter.detectAvailability()).toMatchObject({ available: true, version: 'codex-cli 0.144.6' })
    const events = adapter.execute({
      projectId: 'project-1', cwd: directory, runId: 'run-1', instruction: 'Inspect only.',
      contextPath: join(directory, 'context.txt'),
    })[Symbol.asyncIterator]()
    expect((await events.next()).value).toMatchObject({ type: 'DISPATCHED' })
    expect(launched).not.toBeNull()
    expect((launched! as { args: readonly string[] }).args.join(' ')).toContain('codex.js exec')
    expect((launched! as { args: readonly string[] }).args.join(' ')).toContain('Inspect only.')
    process.emit('output', '{"type":"item.completed"}\n')
    expect((await events.next()).value).toMatchObject({ type: 'OUTPUT', data: expect.stringContaining('item.completed') })
    process.emit('exit', { exitCode: 0, signal: null })
    expect((await events.next()).value).toMatchObject({ type: 'COMPLETED', exitCode: 0 })
  })

  it('keeps interruption and termination scoped to the adapter-owned process', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nodus-codex-control-'))
    const process = new FakeCliProcess()
    const adapter = new CodexAdapter({
      detect: async () => ({ version: 'test' }),
      resolveLaunch: async () => ({ file: 'node', argsPrefix: ['codex.js'] }),
      processFactory: { spawn: () => process },
    })
    const iterator = adapter.execute({
      projectId: 'project-1', cwd: directory, runId: 'run-2', instruction: 'Wait.', contextPath: 'context.txt',
    })[Symbol.asyncIterator]()
    await iterator.next()
    await adapter.interruptRun('run-2')
    await adapter.stopRun('run-2')
    expect(process.interrupted).toBe(true)
    expect(process.terminated).toBe(true)
    expect(adapter.getRunSession('run-2')).toBe('codex-81')
  })
})

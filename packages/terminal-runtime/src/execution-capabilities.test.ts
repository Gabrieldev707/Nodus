import { EventEmitter } from 'node:events'

import { describe, expect, it } from 'vitest'

import { ClaudeAdapter } from './claude-adapter.js'
import { CodexAdapter, type CliProcess } from './codex-adapter.js'
import { GeminiAdapter } from './gemini-adapter.js'
import { ProcessManager, type PtyProcess } from './process-manager.js'
import { ShellAdapter } from './shell-adapter.js'

class FakeProcess extends EventEmitter implements CliProcess {
  readonly pid = 88
  onOutput(listener: (data: string) => void) { this.on('output', listener); return { dispose: () => this.off('output', listener) } }
  onExit(listener: (event: { exitCode: number | null; signal: string | null }) => void) { this.on('exit', listener); return { dispose: () => this.off('exit', listener) } }
  interrupt() {}
  terminate() {}
}

const silentPty: PtyProcess = {
  pid: 7, process: 'fake', write() {}, resize() {}, kill() {}, pause() {}, resume() {},
  onData: () => ({ dispose() {} }), onExit: () => ({ dispose() {} }),
}

describe('EV8 normalized adapter capabilities', () => {
  it('exposes only capabilities actually implemented by Shell and Codex', () => {
    const shell = new ShellAdapter(new ProcessManager({ logRoot: 'logs', ptyFactory: { spawn: () => silentPty } }))
    expect(shell.getCapabilities()).toMatchObject({
      adapterId: 'shell', models: [], reasoningOptions: [], sandboxModes: [], permissionModes: [],
      supportsInteractiveInput: true, supportsModelSelection: false,
    })
    expect(new CodexAdapter().getCapabilities()).toMatchObject({
      adapterId: 'codex', models: [], reasoningOptions: ['low', 'medium', 'high'],
      sandboxModes: ['read-only', 'workspace-write'], permissionModes: ['deny', 'ask'],
      supportsResume: true, supportsModelSelection: true,
    })
  })

  it('maps only supported normalized configuration inside each provider adapter', async () => {
    const launches: Record<string, readonly string[]> = {}
    const make = (id: string) => {
      const process = new FakeProcess()
      return { process, factory: { spawn: (_file: string, args: readonly string[]) => { launches[id] = args; return process } } }
    }
    const codex = make('codex'); const claude = make('claude'); const gemini = make('gemini')
    const adapters = [
      new CodexAdapter({ resolveLaunch: async () => ({ file: 'codex', argsPrefix: [] }), processFactory: codex.factory }),
      new ClaudeAdapter({ processFactory: claude.factory, resolveLaunch: async () => ({ file: 'claude', argsPrefix: [] }) }),
      new GeminiAdapter({ processFactory: gemini.factory, resolveLaunch: async () => ({ file: 'gemini', argsPrefix: [] }) }),
    ]
    const configs = [
      { executorId: 'codex', model: 'explicit-model', reasoningMode: 'medium', sandboxMode: 'read-only', permissionMode: 'deny' },
      { executorId: 'claude', model: 'explicit-model', reasoningMode: 'high', sandboxMode: null, permissionMode: null },
      { executorId: 'gemini', model: 'explicit-model', reasoningMode: null, sandboxMode: 'sandbox', permissionMode: 'plan' },
    ] as const
    for (const [index, adapter] of adapters.entries()) {
      const iterator = adapter.execute({ projectId: 'p', cwd: '.', runId: `r-${index}`, instruction: 'work', contextPath: 'context.txt', config: configs[index]! })[Symbol.asyncIterator]()
      await iterator.next()
    }
    expect(launches['codex']).toEqual(expect.arrayContaining(['--model', 'explicit-model', '--sandbox', 'read-only', '--ask-for-approval', 'never']))
    expect(launches['codex']).toEqual(expect.arrayContaining(['--config', 'model_reasoning_effort="medium"']))
    expect(launches['codex']!.indexOf('--config')).toBeLessThan(launches['codex']!.indexOf('exec'))
    expect(launches['codex']!.indexOf('--ask-for-approval')).toBeLessThan(launches['codex']!.indexOf('exec'))
    expect(launches['claude']).toEqual(expect.arrayContaining(['--model', 'explicit-model', '--effort', 'high']))
    expect(launches['gemini']).toEqual(expect.arrayContaining(['--model', 'explicit-model', '--sandbox', '--approval-mode', 'plan']))
  })

  it('reports installed and absent executors without making Core startup depend on them', async () => {
    await expect(new ClaudeAdapter({ detect: async () => ({ version: '2.1.233' }) }).detectAvailability()).resolves.toMatchObject({ available: true, status: 'AVAILABLE', version: '2.1.233' })
    await expect(new GeminiAdapter({ detect: async () => { throw new Error('not installed') } }).detectAvailability()).resolves.toMatchObject({ available: false, status: 'UNAVAILABLE', reason: 'not installed' })
    await expect(new GeminiAdapter({ detect: async () => { throw Object.assign(new Error('detection timed out'), { killed: true }) } }).detectAvailability()).resolves.toMatchObject({ available: false, status: 'DEGRADED', reason: 'detection timed out' })
    await expect(new CodexAdapter({ detect: async () => { throw Object.assign(new Error('detection timed out'), { killed: true }) } }).detectAvailability()).resolves.toMatchObject({ available: false, status: 'DEGRADED', reason: 'detection timed out' })
  })
})

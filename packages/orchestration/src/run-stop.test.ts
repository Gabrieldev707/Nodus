import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Run, RunResult } from '@nodus/domain'
import { EventBus } from '@nodus/events'
import type { RunExecutionAdapter } from '@nodus/terminal-runtime'
import { describe, expect, it, vi } from 'vitest'
import { RunService } from './run-service.js'

describe('owned Run stop', () => {
  it.each([0, null])('retains artifacts and reports interruption even when the adapter exits with %s', async exitCode => {
    const root = await mkdtemp(join(tmpdir(), 'nodus-owned-stop-'))
    const runs = new Map<string, Run>(), results = new Map<string, RunResult>(), events = new EventBus(), published: string[] = []
    for (const type of ['RUN_COMPLETED', 'RUN_INTERRUPTED', 'RUN_FAILED'] as const) events.subscribe(type, () => { published.push(type) })
    let release!: () => void
    const completion = new Promise<void>(resolve => { release = resolve })
    const stopRun = vi.fn(async () => { release() })
    const adapter: RunExecutionAdapter = {
      id: 'codex', getCapabilities: () => ({ adapterId: 'codex', label: 'Codex', adapterVersion: '1', models: [], reasoningOptions: [], sandboxModes: [], permissionModes: [], supportsResume: false, supportsInteractiveInput: false, supportsModelSelection: false }),
      async *execute(input) { yield { type: 'DISPATCHED', sessionId: input.terminalSessionId!, occurredAt: new Date().toISOString() }; yield { type: 'OUTPUT', sessionId: input.terminalSessionId!, data: 'ação retained before stop\n', occurredAt: new Date().toISOString() }; await completion; yield { type: 'COMPLETED', sessionId: input.terminalSessionId!, exitCode, occurredAt: new Date().toISOString() } },
      async interruptRun() {}, stopRun,
    }
    const service = new RunService({ runs: { insert: run => { runs.set(run.id, run) }, get: id => runs.get(id) ?? null, updateLifecycle: (id, status, updatedAt, patch) => { const run = { ...runs.get(id)!, status, updatedAt, ...patch }; runs.set(id, run); return run }, updateMetadata: (id, metadata) => { const run = runs.get(id)!; runs.set(id, { ...run, metadata: { ...run.metadata, ...metadata } }) } }, results: { insert: result => { results.set(result.runId, result) }, getByRun: id => results.get(id) ?? null }, events, adapter, artifactsRoot: root, git: { observe: async () => ({ available: true, changedFiles: ['partial.txt'], diff: '+retained change' }) }, timeoutMs: 2000 })
    try {
      await expect(service.stop('unowned')).rejects.toThrow('not owned'); expect(stopRun).not.toHaveBeenCalled()
      const pending = service.execute({ projectId: 'project', terminalSessionId: 'owned-session', handoffId: null, cwd: root, instruction: 'Bounded controlled stop', contextSerialization: 'immutable context' })
      await vi.waitFor(async () => { const run = [...runs.values()][0]; expect(run).toBeDefined(); expect(await readFile(run!.logPath, 'utf8')).toContain('retained before stop') })
      const id = [...runs.keys()][0]!
      await service.stop(id)
      const result = await pending
      expect(result).toMatchObject({ status: 'INTERRUPTED', changedFiles: ['partial.txt'], exitCode })
      expect(runs.get(id)?.metadata).toMatchObject({ failureReason: 'Execution stopped by user', terminationReason: 'USER_STOP' })
      expect(await readFile(runs.get(id)!.logPath, 'utf8')).toContain('ação retained')
      expect(await readFile(result.diffArtifact!, 'utf8')).toBe('+retained change')
      expect(results.get(id)).toEqual(result); expect(published).toEqual(['RUN_INTERRUPTED'])
      expect(service.ownsSession('owned-session')).toBe(false)
      await expect(service.stop(id)).rejects.toThrow('not owned')
    } finally { await rm(root, { recursive: true, force: true }) }
  })
})

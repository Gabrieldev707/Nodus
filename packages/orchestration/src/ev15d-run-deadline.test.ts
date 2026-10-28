import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Run, RunResult } from '@nodus/domain'
import { EventBus } from '@nodus/events'
import type { RunExecutionAdapter } from '@nodus/terminal-runtime'
import { describe, expect, it } from 'vitest'
import { RunService } from './run-service.js'

describe('EV15-D Run failures and deadline', () => {
  it.each(['timeout', 'nonzero'] as const)('persists %s as a structured failure and stops only its owned process', async mode => {
    const root = await mkdtemp(join(tmpdir(), 'nodus-ev15d-deadline-'))
    const runs = new Map<string, Run>(), results = new Map<string, RunResult>()
    let release!: () => void, stopped: string | null = null
    const completion = new Promise<void>(resolve => { release = resolve })
    const adapter: RunExecutionAdapter = {
      id: 'shell', getCapabilities: () => ({ adapterId: 'shell', label: 'Terminal', adapterVersion: '1', models: [], reasoningOptions: [], sandboxModes: [], permissionModes: [], supportsResume: false, supportsInteractiveInput: true, supportsModelSelection: false }),
      async *execute(input) { yield { type: 'DISPATCHED', sessionId: input.terminalSessionId!, occurredAt: new Date().toISOString() }; yield { type: 'OUTPUT', sessionId: input.terminalSessionId!, data: 'stdout and stderr evidence\n', occurredAt: new Date().toISOString() }; if (mode === 'timeout') await completion; yield { type: 'COMPLETED', sessionId: input.terminalSessionId!, exitCode: mode === 'nonzero' ? 7 : null, occurredAt: new Date().toISOString() } },
      async interruptRun() {}, async stopRun(runId) { stopped = runId; release() },
    }
    const service = new RunService({ runs: { insert: run => { runs.set(run.id, run) }, get: id => runs.get(id) ?? null, updateLifecycle: (id, status, updatedAt, patch) => { const updated = { ...runs.get(id)!, status, updatedAt, ...patch }; runs.set(id, updated); return updated }, updateMetadata: (id, metadata) => { const run = runs.get(id)!; runs.set(id, { ...run, metadata: { ...run.metadata, ...metadata } }) } }, results: { insert: result => { results.set(result.runId, result) }, getByRun: id => results.get(id) ?? null }, events: new EventBus(), adapter, artifactsRoot: root, git: { observe: async () => ({ available: false, changedFiles: [], diff: null }) }, timeoutMs: 50 })
    try {
      const result = await service.execute({ projectId: 'project', terminalSessionId: 'owned-local-session', handoffId: null, cwd: root, instruction: 'Controlled deadline command', contextSerialization: 'Exact immutable context' })
      expect(result.status).toBe('FAILED')
      expect(result.exitCode).toBe(mode === 'timeout' ? null : 7)
      expect(stopped).toBe(mode === 'timeout' ? result.runId : null)
      expect(await readFile(runs.get(result.runId)!.logPath, 'utf8')).toContain('stderr evidence')
      expect(results.get(result.runId)).toEqual(result)
      expect(runs.get(result.runId)?.metadata['gitObservationAvailable']).toBe(false)
      if (mode === 'timeout') { expect(runs.get(result.runId)?.metadata['failureReason']).toContain('timed out'); expect(runs.get(result.runId)?.metadata['terminationReason']).toBe('TIMEOUT') }
      else expect(runs.get(result.runId)?.metadata['terminationReason']).toBeUndefined()
      expect(service.ownsSession('owned-local-session')).toBe(false)
    } finally { await rm(root, { recursive: true, force: true }) }
  })
})

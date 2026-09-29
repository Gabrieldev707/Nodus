import { EventBus } from '@nodus/events'
import type { Run, RunResult } from '@nodus/domain'
import { describe, expect, it, vi } from 'vitest'

import { RunService } from './run-service.js'

describe('EV8 orphan Run reconciliation', () => {
  it('persists exactly one truthful INTERRUPTED RunResult and never claims an exit or Git observation', async () => {
    const run: Run = {
      id: '10000000-0000-4000-8000-000000000001', projectId: '10000000-0000-4000-8000-000000000002',
      terminalSessionId: '10000000-0000-4000-8000-000000000003', handoffId: '10000000-0000-4000-8000-000000000004',
      adapterId: 'shell', status: 'RUNNING', startedAt: '2026-09-11T10:00:00.000Z', completedAt: null, exitCode: null,
      logPath: 'terminal.log', metadata: { contextPath: 'context.txt' }, executionConfig: null,
      createdAt: '2026-09-11T09:59:59.000Z', updatedAt: '2026-09-11T10:00:00.000Z',
    }
    const results: RunResult[] = []
    const updateLifecycle = vi.fn((_id: string, status: Run['status'], updatedAt: string, patch: Pick<Run, 'startedAt' | 'completedAt' | 'exitCode'>) => ({ ...run, ...patch, status, updatedAt }))
    const events = new EventBus(); const interrupted = vi.fn(); events.subscribe('RUN_INTERRUPTED', interrupted)
    const service = new RunService({
      runs: { insert() {}, get: () => run, updateLifecycle },
      results: { insert: result => results.push(result), getByRun: runId => results.find(result => result.runId === runId) ?? null },
      events,
      adapter: { id: 'shell', getCapabilities: () => ({ adapterId: 'shell', label: 'Shell', adapterVersion: '1', models: [], reasoningOptions: [], sandboxModes: [], permissionModes: [], supportsResume: false, supportsInteractiveInput: true, supportsModelSelection: false }), async *execute() {}, async interruptRun() {}, async stopRun() {} },
      artifactsRoot: '.', git: { observe: vi.fn(async () => ({ available: true, changedFiles: ['must-not-be-read'], diff: null })) },
      createId: () => '10000000-0000-4000-8000-000000000005', clock: () => '2026-09-11T10:01:00.000Z',
    })

    service.reconcileOrphan(run)
    service.reconcileOrphan({ ...run, status: 'INTERRUPTED' })
    await Promise.resolve()

    expect(results).toEqual([expect.objectContaining({ runId: run.id, status: 'INTERRUPTED', changedFiles: [], exitCode: null, durationMs: 60_000, artifacts: ['context.txt', 'terminal.log'] })])
    expect(updateLifecycle).toHaveBeenCalledOnce()
    expect(interrupted).toHaveBeenCalledOnce()
  })
})

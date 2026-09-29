import { expect, it } from 'vitest'
import type { Run, TerminalSession } from '@nodus/domain'

import { UsageService } from './usage-service.js'

it('samples only managed live PIDs, calculates CPU deltas and resets reused PID baselines', async () => {
  let now = 10000
  let cpuTotalMs = 100
  let ramBytes = 100000000
  let identity = 'first'
  const session: TerminalSession = { id: 'terminal', projectId: 'project', nodeId: null, status: 'ACTIVE', cwd: 'synthetic', processId: 42, logPath: null, createdAt: new Date(0).toISOString(), updatedAt: new Date(0).toISOString() }
  let status = session.status
  const requested: number[][] = []
  const service = new UsageService({ now: () => now, logicalCpuCount: 2,
    listProjects: () => [{ id: 'project', name: 'Synthetic' }],
    listTerminals: () => [{ ...session, status }], listBrowsers: () => [], browserProcesses: () => [],
    listHandoffs: () => [], contextMetrics: () => [],
    sampler: { async sample(pids) { requested.push([...pids]); return [{ processId: 42, identity, ramBytes, cpuTotalMs }] } },
  })
  const first = await service.snapshot()
  expect(first.sessions[0]).toMatchObject({ processId: 42, runtimeMs: 10000, ramBytes: 100000000, peakRamBytes: 100000000, cpuPercent: null })
  await service.snapshot()
  expect(requested).toEqual([[42]])
  now += 5000; cpuTotalMs += 500; ramBytes = 80000000
  expect((await service.snapshot()).sessions[0]).toMatchObject({ cpuPercent: 5, peakRamBytes: 100000000, ramBytes: 80000000 })
  now += 5000; identity = 'reused'
  expect((await service.snapshot()).sessions[0]?.cpuPercent).toBeNull()
  now += 5000; status = 'STOPPED'
  expect((await service.snapshot()).sessions[0]).toMatchObject({ processId: null, ramBytes: null, cpuPercent: null })
  expect(requested.at(-1)).toEqual([])
})

it('separates prepared from sent context and does not invent omitted context or provider billing', async () => {
  const service = new UsageService({ listProjects: () => [{ id: 'p', name: 'Synthetic' }], listTerminals: () => [], listBrowsers: () => [], browserProcesses: () => [],
    listHandoffs: () => [{ id: 'ready', sentAt: null }, { id: 'sent', sentAt: '2026-09-05T00:00:00Z' }],
    contextMetrics: (id) => id === 'ready' ? [{ type: 'FILE', characters: 4, bytes: 6, estimatedTokens: 1 }] : [{ type: 'NOTE', characters: 8, bytes: 8, estimatedTokens: 2 }],
    sampler: { async sample() { return [] } },
  })
  const { context } = await service.snapshot()
  expect(context[0]?.prepared).toEqual({ handoffs: 2, items: 2, files: 1, characters: 12, bytes: 14, estimatedTokens: 3 })
  expect(context[0]?.transferred).toEqual({ handoffs: 1, items: 1, files: 0, characters: 8, bytes: 8, estimatedTokens: 2 })
  expect(context[0]?.omittedEstimatedTokens).toBeNull()
})

it('aggregates exact persisted Run lifecycle and duration without provider billing or quality inference', async () => {
  const run = (id: string, status: Run['status'], startedAt: string | null, completedAt: string | null, adapterId: string): Run => ({
    id, projectId: 'p', terminalSessionId: `session-${id}`, handoffId: null, adapterId, status, startedAt, completedAt,
    exitCode: status === 'COMPLETED' ? 0 : null, logPath: `${id}.log`, metadata: {}, executionConfig: null,
    createdAt: '2026-09-11T10:00:00.000Z', updatedAt: completedAt ?? '2026-09-11T10:02:00.000Z',
  })
  const service = new UsageService({ now: () => Date.parse('2026-09-11T10:03:00.000Z'), listProjects: () => [{ id: 'p', name: 'Synthetic' }], listTerminals: () => [], listBrowsers: () => [], browserProcesses: () => [],
    listHandoffs: () => [], contextMetrics: () => [],
    listRuns: () => [run('done', 'COMPLETED', '2026-09-11T10:00:00.000Z', '2026-09-11T10:01:00.000Z', 'shell'), run('blocked', 'FAILED', '2026-09-11T10:01:00.000Z', '2026-09-11T10:02:00.000Z', 'codex'), run('active', 'RUNNING', '2026-09-11T10:02:00.000Z', null, 'shell')],
    sampler: { async sample() { return [] } },
  })
  expect((await service.snapshot()).runs).toEqual([{ projectId: 'p', projectName: 'Synthetic', total: 3, active: 1, completed: 1, failed: 1, interrupted: 0, durationMs: 180_000, executors: ['codex', 'shell'] }])
})

it('does not report restart downtime as historical Browser runtime or missing counters as zero', async () => {
  const service = new UsageService({ listProjects: () => [{ id: 'p', name: 'Synthetic' }], listTerminals: () => [],
    listBrowsers: () => [{ id: 'b', projectId: 'p', nodeId: null, partition: 'synthetic', status: 'STOPPED', currentUrl: null, createdAt: '2026-09-01T00:00:00Z', updatedAt: '2026-09-05T00:00:00Z' }],
    browserProcesses: () => [], listHandoffs: () => [], contextMetrics: () => [],
    sampler: { async sample() { throw new Error('Counters unavailable') } },
  })
  const snapshot = await service.snapshot()
  expect(snapshot.metricsAvailable).toBe(false)
  expect(snapshot.sessions[0]).toMatchObject({ runtimeMs: null, ramBytes: null, peakRamBytes: null, cpuPercent: null })
})

it('returns the last real UI sample immediately while a stale refresh runs in the background', async () => {
  let now = 0; let resolveSample!: (value: readonly []) => void; let calls = 0
  const service = new UsageService({ now: () => now, listProjects: () => [], listTerminals: () => [], listBrowsers: () => [], browserProcesses: () => [], listHandoffs: () => [], contextMetrics: () => [],
    sampler: { sample: async () => { calls += 1; if (calls === 1) return []; return new Promise(resolve => { resolveSample = resolve }) } } })
  const first = await service.latest(); now = 5000
  await expect(service.latest()).resolves.toBe(first); expect(calls).toBe(2)
  resolveSample([]); await new Promise(resolve => setTimeout(resolve, 0))
  expect((await service.latest()).sampledAt).toBe(new Date(5000).toISOString())
})

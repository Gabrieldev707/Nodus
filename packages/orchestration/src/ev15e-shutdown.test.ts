import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Run, RunResult } from '@nodus/domain'
import { EventBus } from '@nodus/events'
import type { RunExecutionAdapter } from '@nodus/terminal-runtime'
import { describe, expect, it, vi } from 'vitest'
import { RunService } from './run-service.js'

describe('EV15-E orderly executor shutdown', () => {
  it.each(['running', 'finalizing'] as const)('drains %s work before releasing persistence ownership', async phase => {
    const root = await mkdtemp(join(tmpdir(), 'nodus-ev15e-drain-')), runs = new Map<string, Run>(), results = new Map<string, RunResult>()
    let release!: () => void, releaseGit!: () => void, gitStarted = false, stopped: string | null = null
    const completion = new Promise<void>(resolve => { release = resolve }), git = new Promise<void>(resolve => { releaseGit = resolve })
    const adapter: RunExecutionAdapter = {
      id: 'shell', getCapabilities: () => ({ adapterId: 'shell', label: 'Terminal', adapterVersion: '1', models: [], reasoningOptions: [], sandboxModes: [], permissionModes: [], supportsResume: false, supportsInteractiveInput: true, supportsModelSelection: false }),
      async *execute(input) { yield { type: 'DISPATCHED', sessionId: input.terminalSessionId!, occurredAt: new Date().toISOString() }; if (phase === 'running') await completion; yield { type: 'COMPLETED', sessionId: input.terminalSessionId!, exitCode: phase === 'running' ? null : 0, occurredAt: new Date().toISOString() } },
      async interruptRun() {}, async stopRun(id) { stopped = id; release() },
    }
    const service = new RunService({ runs: { insert: run => { runs.set(run.id, run) }, get: id => runs.get(id) ?? null, updateLifecycle: (id, status, updatedAt, patch) => { const updated = { ...runs.get(id)!, status, updatedAt, ...patch }; runs.set(id, updated); return updated }, updateMetadata: (id, metadata) => { const run = runs.get(id)!; runs.set(id, { ...run, metadata: { ...run.metadata, ...metadata } }) } }, results: { insert: result => { results.set(result.runId, result) }, getByRun: id => results.get(id) ?? null }, events: new EventBus(), adapter, artifactsRoot: root, git: { observe: async () => { gitStarted = true; await git; return { available: false, changedFiles: [], diff: null } } } })
    try {
      const input = { projectId: 'project', terminalSessionId: 'owned', handoffId: null, cwd: root, instruction: 'Owned execution', contextSerialization: 'Immutable snapshot' }
      const operation = service.execute(input)
      await vi.waitFor(() => expect([...runs.values()][0]?.status).toBe('RUNNING'))
      if (phase === 'finalizing') await vi.waitFor(() => expect(gitStarted).toBe(true))
      let closed = false
      const shutdown = service.shutdown().then(() => { closed = true })
      await vi.waitFor(() => expect(gitStarted).toBe(true))
      expect(closed).toBe(false); expect(results.size).toBe(0)
      await expect(service.execute({ ...input, terminalSessionId: 'other' })).rejects.toThrow('shutting down')
      releaseGit(); await shutdown; const result = await operation
      // Shutdown uses the existing owned stop path; it records an interrupted Run.
      expect(result.status).toBe(phase === 'running' ? 'INTERRUPTED' : 'COMPLETED')
      expect(stopped).toBe(phase === 'running' ? result.runId : null)
      expect(results.get(result.runId)).toEqual(result); expect(runs.get(result.runId)?.status).toBe(result.status)
      expect(JSON.parse(await readFile(result.artifacts.find(file => file.endsWith('result.json'))!, 'utf8'))).toEqual(result)
      expect(service.ownsSession('owned')).toBe(false)
    } finally { release(); releaseGit(); await service.shutdown(); await rm(root, { recursive: true, force: true }) }
  })
})

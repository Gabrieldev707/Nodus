import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Run, RunResult } from '@nodus/domain'
import { EventBus } from '@nodus/events'
import type { RunExecutionAdapter } from '@nodus/terminal-runtime'
import { describe, expect, it } from 'vitest'
import { RunService } from './run-service.js'

describe('Run change attribution', () => {
  it('claims only files the Run changed and records actions the CLI denied', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nodus-run-baseline-'))
    await writeFile(join(root, 'dirty-untouched.txt'), 'before')
    await writeFile(join(root, 'dirty-edited.txt'), 'before')
    const runs = new Map<string, Run>(), results = new Map<string, RunResult>()
    const adapter: RunExecutionAdapter = {
      id: 'claude', getCapabilities: () => ({ adapterId: 'claude', label: 'Claude Code', adapterVersion: '1', models: [], reasoningOptions: [], sandboxModes: [], permissionModes: [], supportsResume: false, supportsInteractiveInput: false, supportsModelSelection: false }),
      async *execute(input) {
        yield { type: 'DISPATCHED', sessionId: 's', occurredAt: new Date().toISOString() }
        await writeFile(join(input.cwd, 'dirty-edited.txt'), 'after')
        await writeFile(join(input.cwd, 'created.txt'), 'new')
        yield { type: 'PERMISSION_DENIED', sessionId: 's', vendor: 'claude', tools: ['Bash', 'Write'], occurredAt: new Date().toISOString() }
        yield { type: 'COMPLETED', sessionId: 's', exitCode: 0, occurredAt: new Date().toISOString() }
      },
      async interruptRun() {}, async stopRun() {},
    }
    const before = new Map([['dirty-untouched.txt', 'MODIFIED'], ['dirty-edited.txt', 'MODIFIED']])
    let dispatched = false
    const service = new RunService({
      runs: { insert: run => { runs.set(run.id, run) }, get: id => runs.get(id) ?? null, updateLifecycle: (id, status, updatedAt, patch) => { const run = { ...runs.get(id)!, status, updatedAt, ...patch }; runs.set(id, run); return run }, updateMetadata: (id, metadata) => { const run = runs.get(id)!; runs.set(id, { ...run, metadata: { ...run.metadata, ...metadata } }) } },
      results: { insert: result => { results.set(result.runId, result) }, getByRun: id => results.get(id) ?? null },
      events: new EventBus(), adapter, artifactsRoot: root,
      git: { statuses: async () => before, observe: async () => ({ available: true, changedFiles: ['created.txt', 'dirty-edited.txt', 'dirty-untouched.txt'], diff: null }) },
    })
    try {
      const result = await service.execute({ projectId: 'project', terminalSessionId: 'session', handoffId: null, cwd: root, instruction: 'Edit one file', contextSerialization: 'context', onCreated: () => { dispatched = true } })
      expect(dispatched).toBe(true)
      expect(result.status).toBe('COMPLETED')
      expect(result.changedFiles).toEqual(['created.txt', 'dirty-edited.txt'])
      expect(runs.get(result.runId)?.metadata).toMatchObject({ permissionDenials: { count: 2, tools: ['Bash', 'Write'] } })
    } finally { await rm(root, { recursive: true, force: true }) }
  })
})

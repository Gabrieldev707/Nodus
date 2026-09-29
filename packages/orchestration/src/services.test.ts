import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import type { Handoff, HandoffContextItem, Run, RunResult } from '@nodus/domain'
import { transitionRun } from '@nodus/domain'
import { EventBus } from '@nodus/events'
import type {
  AdapterEvent,
  AdapterInput,
  ExecutionAdapter,
  RunExecutionAdapter,
  RunExecutionInput,
  SessionHandle,
} from '@nodus/terminal-runtime'
import { afterEach, describe, expect, it } from 'vitest'

import { HandoffService } from './handoff-service.js'
import { RunService } from './run-service.js'

const temporaryDirectories: string[] = []
afterEach(async () => { await Promise.all(temporaryDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true }))) })

class MemoryHandoffs {
  readonly rows = new Map<string, Handoff>()
  readonly items = new Map<string, HandoffContextItem[]>()
  insertWithContext(handoff: Handoff, items: readonly HandoffContextItem[]) { this.rows.set(handoff.id, handoff); this.items.set(handoff.id, [...items]) }
  get(id: string) { return this.rows.get(id) ?? null }
  listContext(id: string) { return this.items.get(id) ?? [] }
  updateStatus(id: string, status: Handoff['status'], sentAt: string) {
    const current = this.rows.get(id)!
    const updated = { ...current, status, sentAt: status === 'SENT' ? sentAt : current.sentAt }
    this.rows.set(id, updated)
    return updated
  }
}

class MemoryRuns {
  readonly rows = new Map<string, Run>()
  insert(run: Run) { this.rows.set(run.id, run) }
  get(id: string) { return this.rows.get(id) ?? null }
  updateLifecycle(id: string, status: Run['status'], updatedAt: string, patch: Pick<Run, 'startedAt' | 'completedAt' | 'exitCode'>) {
    const current = this.rows.get(id)!
    transitionRun(current.status, status)
    const updated = { ...current, ...patch, status, updatedAt }
    this.rows.set(id, updated)
    return updated
  }
}

class MemoryResults {
  value: RunResult | null = null
  insert(result: RunResult) { this.value = result }
  getByRun(runId: string) { return this.value?.runId === runId ? this.value : null }
}

class CompletingAdapter implements ExecutionAdapter, RunExecutionAdapter {
  readonly id = 'shell'
  getCapabilities() { return { adapterId: 'shell', label: 'Shell', adapterVersion: '1', models: [], reasoningOptions: [], sandboxModes: [], permissionModes: [], supportsResume: false, supportsInteractiveInput: true, supportsModelSelection: false } }
  private readonly queue: AdapterEvent[] = []
  async detectAvailability() { return { available: true } }
  async startSession() { return { sessionId: 'session-1' } }
  async send(_session: SessionHandle, input: AdapterInput) {
    const marker = input.text.match(/__NODUS_RUN_[^:\r\n]+__/)?.[0]
    this.queue.push({ type: 'OUTPUT', sessionId: 'session-1', sequence: 1, data: `worked\n${marker}:0\n`, occurredAt: '2026-09-04T04:00:01.000Z' })
  }
  async interrupt() {}
  async stop() {}
  async *observe() { while (this.queue.length === 0) await Promise.resolve(); yield this.queue.shift()! }
  async *execute(input: RunExecutionInput) {
    yield { type: 'DISPATCHED' as const, sessionId: 'session-1', occurredAt: '2026-09-04T04:00:01.000Z' }
    yield { type: 'OUTPUT' as const, sessionId: 'session-1', data: 'worked\n', occurredAt: '2026-09-04T04:00:01.000Z' }
    yield { type: 'COMPLETED' as const, sessionId: 'session-1', exitCode: 0, occurredAt: '2026-09-04T04:00:02.000Z' }
    void input
  }
  async interruptRun() {}
  async stopRun() {}
}

class ThrowingAdapter implements RunExecutionAdapter {
  readonly id = 'codex'
  getCapabilities() { return { adapterId: 'codex', label: 'Codex', adapterVersion: '1', models: [], reasoningOptions: [], sandboxModes: ['read-only'], permissionModes: ['deny'], supportsResume: true, supportsInteractiveInput: false, supportsModelSelection: true } }

  async *execute(): AsyncIterable<never> {
    yield* []
    throw new Error('provider process could not start')
  }

  async interruptRun() {}
  async stopRun() {}
}

describe('HandoffService and RunService', () => {
  it('persists an immutable ready Handoff and emits creation', async () => {
    const handoffs = new MemoryHandoffs()
    const events = new EventBus()
    const published: string[] = []
    events.subscribe('HANDOFF_CREATED', (event) => published.push(event.type))
    const service = new HandoffService({ handoffs, events, createId: (() => { let id = 0; return () => `id-${++id}` })(), clock: () => '2026-09-04T04:00:00.000Z' })

    const created = await service.create({
      projectId: 'project-1', source: { kind: 'CONVERSATION', id: null }, destination: { kind: 'TERMINAL', id: 'session-1' },
      instruction: 'echo worked', context: [
        { id: 'selection-1', type: 'USER_INSTRUCTION', ordinal: 0, included: true, source: { author: 'user' }, content: 'echo worked' },
      ],
    })

    expect(created.handoff.status).toBe('READY')
    expect(handoffs.listContext(created.handoff.id)).toMatchObject([{ content: 'echo worked', characters: 11 }])
    expect(published).toEqual(['HANDOFF_CREATED'])
  })

  it('completes a Shell Run, publishes its authoritative event, captures Git provenance, and persists artifacts', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'nodus-run-service-'))
    temporaryDirectories.push(directory)
    const runs = new MemoryRuns()
    const results = new MemoryResults()
    const events = new EventBus()
    const published: string[] = []
    events.subscribe('RUN_COMPLETED', (event) => published.push(event.type))
    let createdRunId: string | null = null
    const service = new RunService({
      runs, results, events, adapter: new CompletingAdapter(), artifactsRoot: join(directory, '.data'),
      createId: (() => { const values = ['run-1', 'result-1']; return () => values.shift()! })(),
      clock: (() => { let second = 0; return () => `2026-09-04T04:00:0${second++}.000Z` })(),
      git: { observe: async () => ({ available: true, changedFiles: ['src/a.ts'], diff: 'diff --git a/src/a.ts b/src/a.ts' }) },
    })

    const result = await service.execute({
      projectId: 'project-1', terminalSessionId: 'session-1', handoffId: 'handoff-1', cwd: directory,
      instruction: 'echo worked', contextSerialization: '[USER_INSTRUCTION]\necho worked',
      executionConfig: { profileId: 'profile-1', profileVersion: 3, executorId: 'shell', adapterVersion: '1',
        model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, capabilities: { supportsInteractiveInput: true }, capturedAt: '2026-09-04T04:00:00.000Z' },
      onCreated: run => { createdRunId = run.id },
    })

    expect(result).toMatchObject({ status: 'COMPLETED', changedFiles: ['src/a.ts'], exitCode: 0 })
    expect(runs.get('run-1')?.status).toBe('COMPLETED')
    expect(runs.get('run-1')?.executionConfig).toMatchObject({ profileId: 'profile-1', profileVersion: 3, executorId: 'shell' })
    expect(createdRunId).toBe('run-1')
    expect(results.getByRun('run-1')).toEqual(result)
    expect(published).toEqual(['RUN_COMPLETED'])
    expect(await readFile(join(directory, '.data', 'projects', 'project-1', 'runs', 'run-1', 'context.txt'), 'utf8')).toContain('echo worked')
    expect(await readFile(result.diffArtifact!, 'utf8')).toContain('diff --git')
  })

  it('persists a deterministic failed RunResult when the execution adapter throws', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'nodus-run-service-failure-'))
    temporaryDirectories.push(directory)
    const runs = new MemoryRuns()
    const results = new MemoryResults()
    const events = new EventBus()
    const failures: string[] = []
    events.subscribe('RUN_FAILED', (event) => failures.push(event.payload.reason))
    const service = new RunService({
      runs, results, events, adapter: new ThrowingAdapter(), artifactsRoot: join(directory, '.data'),
      createId: (() => { const values = ['run-failed', 'result-failed']; return () => values.shift()! })(),
      clock: (() => { let second = 0; return () => `2026-09-04T04:10:0${second++}.000Z` })(),
      git: { observe: async () => ({ available: false, changedFiles: [], diff: null }) },
    })

    const result = await service.execute({
      projectId: 'project-1', terminalSessionId: 'session-failed', handoffId: 'handoff-failed', cwd: directory,
      instruction: 'inspect safely', contextSerialization: '[USER_INSTRUCTION]\ninspect safely',
    })

    expect(result).toMatchObject({ status: 'FAILED', exitCode: null, changedFiles: [] })
    expect(runs.get('run-failed')?.status).toBe('FAILED')
    expect(results.getByRun('run-failed')).toEqual(result)
    expect(failures).toEqual(['provider process could not start'])
    expect(await readFile(join(directory, '.data', 'projects', 'project-1', 'runs', 'run-failed', 'terminal.log'), 'utf8')).toBe('')
  })
})

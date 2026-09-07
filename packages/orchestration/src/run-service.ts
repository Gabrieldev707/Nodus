import { randomUUID } from 'node:crypto'
import { appendFile, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import type { Run, RunResult } from '@nodus/domain'
import type { EventBus } from '@nodus/events'
import type { RunExecutionAdapter, RunExecutionEvent } from '@nodus/terminal-runtime'

export interface RunStore {
  insert(run: Run): void
  get(id: string): Run | null
  updateLifecycle(
    id: string,
    status: Run['status'],
    updatedAt: string,
    patch: Readonly<Pick<Run, 'startedAt' | 'completedAt' | 'exitCode'>>,
  ): Run
}

export interface RunResultStore {
  insert(result: RunResult): void
  getByRun(runId: string): RunResult | null
}

export interface GitObservation {
  readonly available: boolean
  readonly changedFiles: readonly string[]
  readonly diff: string | null
}

export interface GitObserver { observe(cwd: string): Promise<GitObservation> }
export interface NotificationPort {
  notify(input: Readonly<{ title: string; body: string; projectId: string; runId: string }>): void | Promise<void>
}

export interface ExecuteRunInput {
  readonly projectId: string
  readonly terminalSessionId: string
  readonly handoffId: string | null
  readonly cwd: string
  readonly instruction: string
  readonly contextSerialization: string
  readonly onDispatched?: (event: Extract<RunExecutionEvent, { type: 'DISPATCHED' }>) => void | Promise<void>
}

export class RunService {
  // Runs owned by this service are never reconciled as dead while finalizing.
  private readonly executingSessions = new Set<string>()
  ownsSession(sessionId: string): boolean { return this.executingSessions.has(sessionId) }
  reconcileOrphan(run: Run): void {
    if (!['STARTING', 'RUNNING', 'WAITING_FOR_INPUT'].includes(run.status) || this.ownsSession(run.terminalSessionId)) return
    const at = this.clock()
    this.dependencies.runs.updateLifecycle(run.id, 'INTERRUPTED', at, { startedAt: run.startedAt, completedAt: at, exitCode: null })
    void this.dependencies.events.publish({ type: 'RUN_INTERRUPTED', occurredAt: at, payload: { projectId: run.projectId, runId: run.id } })
  }
  private readonly createId: () => string
  private readonly clock: () => string

  constructor(private readonly dependencies: {
    readonly runs: RunStore
    readonly results: RunResultStore
    readonly events: EventBus
    readonly adapter: RunExecutionAdapter
    readonly artifactsRoot: string
    readonly git: GitObserver
    readonly notifications: NotificationPort
    readonly createId?: () => string
    readonly clock?: () => string
  }) {
    this.createId = dependencies.createId ?? randomUUID
    this.clock = dependencies.clock ?? (() => new Date().toISOString())
  }

  async execute(input: ExecuteRunInput): Promise<RunResult> {
    if (this.executingSessions.has(input.terminalSessionId)) throw new Error('A Run already owns this terminal session')
    this.executingSessions.add(input.terminalSessionId)
    try { return await this.executeOwned(input) }
    finally { this.executingSessions.delete(input.terminalSessionId) }
  }

  private async executeOwned(input: ExecuteRunInput): Promise<RunResult> {
    const runId = this.createId()
    const runDirectory = join(this.dependencies.artifactsRoot, 'projects', input.projectId, 'runs', runId)
    const terminalLogPath = join(runDirectory, 'terminal.log')
    const contextPath = join(runDirectory, 'context.txt')
    const resultPath = join(runDirectory, 'result.json')
    const diffPath = join(runDirectory, 'diff.patch')
    await mkdir(runDirectory, { recursive: true })
    await writeFile(contextPath, input.contextSerialization, 'utf8')
    await writeFile(terminalLogPath, '', 'utf8')

    const createdAt = this.clock()
    const run: Run = {
      id: runId, projectId: input.projectId, terminalSessionId: input.terminalSessionId,
      handoffId: input.handoffId, adapterId: this.dependencies.adapter.id, status: 'CREATED',
      startedAt: null, completedAt: null, exitCode: null, logPath: terminalLogPath,
      metadata: { contextPath }, createdAt, updatedAt: createdAt,
    }
    this.dependencies.runs.insert(run)
    await this.dependencies.events.publish({
      type: 'RUN_CREATED', occurredAt: createdAt,
      payload: { projectId: input.projectId, runId, status: 'CREATED' },
    })
    const startedAt = this.clock()
    this.dependencies.runs.updateLifecycle(runId, 'STARTING', startedAt, {
      startedAt, completedAt: null, exitCode: null,
    })
    this.dependencies.runs.updateLifecycle(runId, 'RUNNING', startedAt, {
      startedAt, completedAt: null, exitCode: null,
    })
    await this.dependencies.events.publish({
      type: 'RUN_STARTED', occurredAt: startedAt, payload: { projectId: input.projectId, runId },
    })
    const stream = this.dependencies.adapter.execute({
      projectId: input.projectId,
      cwd: input.cwd,
      runId,
      instruction: input.instruction,
      contextPath,
      terminalSessionId: input.terminalSessionId,
    })[Symbol.asyncIterator]()
    let exitCode: number | null = null
    let failureReason: string | null = null
    try {
      while (exitCode === null) {
        const next = await stream.next()
        if (next.done) throw new Error(`Adapter output ended before Run completion: ${runId}`)
        if (next.value.type === 'DISPATCHED') {
          await input.onDispatched?.(next.value)
        } else if (next.value.type === 'OUTPUT') {
          await appendFile(terminalLogPath, next.value.data, 'utf8')
          await this.dependencies.events.publish({
            type: 'RUN_OUTPUT', occurredAt: next.value.occurredAt,
            payload: { projectId: input.projectId, runId, byteLength: Buffer.byteLength(next.value.data) },
          })
        } else {
          exitCode = next.value.exitCode
          if (exitCode === null) throw new Error(`Adapter completed without an exit code: ${runId}`)
        }
      }
    } catch (error) {
      failureReason = error instanceof Error ? error.message : String(error)
    } finally {
      try {
        await stream.return?.()
      } catch (error) {
        failureReason ??= error instanceof Error ? error.message : String(error)
      }
    }

    const completedAt = this.clock()
    const status = failureReason === null && exitCode === 0 ? 'COMPLETED' : 'FAILED'
    this.dependencies.runs.updateLifecycle(runId, status, completedAt, { startedAt, completedAt, exitCode })
    const git = await this.dependencies.git.observe(input.cwd)
    const diffArtifact = git.diff ? diffPath : null
    if (git.diff) await writeFile(diffPath, git.diff, 'utf8')
    const result: RunResult = {
      id: this.createId(), runId, status, changedFiles: [...git.changedFiles], diffArtifact,
      testResults: null, durationMs: Math.max(0, Date.parse(completedAt) - Date.parse(startedAt)), exitCode,
      sourcesConsulted: [], artifacts: [contextPath, terminalLogPath, resultPath, ...(diffArtifact ? [diffArtifact] : [])],
      createdAt: completedAt,
    }
    this.dependencies.results.insert(result)
    await writeFile(resultPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8')
    if (status === 'COMPLETED') {
      await this.dependencies.events.publish({
        type: 'RUN_COMPLETED', occurredAt: completedAt, payload: { projectId: input.projectId, runId, exitCode },
      })
    } else {
      await this.dependencies.events.publish({
        type: 'RUN_FAILED', occurredAt: completedAt,
        payload: {
          projectId: input.projectId,
          runId,
          reason: failureReason ?? `Execution adapter exited with code ${exitCode}`,
        },
      })
    }
    try {
      await this.dependencies.notifications.notify({
        title: status === 'COMPLETED' ? 'Run completed' : 'Run failed',
        body: `${git.changedFiles.length} changed file(s)`, projectId: input.projectId, runId,
      })
    } catch {
      // Native notification delivery is explicitly noncritical.
    }
    return result
  }
}

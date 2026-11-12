import { createHash, randomUUID } from 'node:crypto'
const contractHashText = (value: string) => createHash('sha256').update(value).digest('hex')
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

import type { AgentResponse, PreparedExecutionContract, Run, RunExecutionConfigSnapshot, RunResult } from '@nodus/domain'
import type { EventBus } from '@nodus/events'
import type { RunExecutionAdapter, RunExecutionEvent } from '@nodus/terminal-runtime'
import { redactContextContent } from './source-service.js'
import { contractHash, canonicalContract } from './agent-session-service.js'

/** Content fingerprints of the files Git reports as changed, so a Run only claims the changes it made. */
async function fingerprint(cwd: string, paths: readonly string[]): Promise<Map<string, string | null>> {
  return new Map(await Promise.all(paths.map(async path => [path, await readFile(join(cwd, path)).then(data => createHash('sha256').update(data).digest('hex'), () => null)] as const)))
}
import { executionContractSchema } from '@nodus/domain'

export interface RunStore {
  updateMetadata?(id: string, metadata: Readonly<Record<string, unknown>>, updatedAt: string): void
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

export interface GitObserver { observe(cwd: string): Promise<GitObservation>; statuses?(cwd: string): Promise<ReadonlyMap<string, string> | null> }
export interface ExecuteRunInput {
  readonly agentSessionId?: string
  readonly executionContract?: PreparedExecutionContract
  readonly continuation?: Readonly<{ readonly vendor: 'codex' | 'claude'; readonly vendorSessionId: string; readonly previousRunId: string }>
  readonly projectId: string
  readonly terminalSessionId: string
  readonly handoffId: string | null
  readonly cwd: string
  readonly instruction: string
  readonly contextSerialization: string
  readonly executionConfig?: RunExecutionConfigSnapshot
  readonly beforeDispatch?: (run: Run) => Promise<void>
  readonly onCreated?: (run: Run) => void | Promise<void>
  readonly onDispatched?: (event: Extract<RunExecutionEvent, { type: 'DISPATCHED' }>) => void | Promise<void>
}

export class RunService {
  // Runs owned by this service are never reconciled as dead while finalizing.
  private readonly executingSessions = new Set<string>()
  private readonly executingRuns = new Set<string>()
  private readonly pending = new Set<Promise<RunResult>>()
  private readonly requestedStops = new Set<string>()
  private stopping = false
  ownsSession(sessionId: string): boolean { return this.executingSessions.has(sessionId) }
  reconcileOrphan(run: Run): void {
    if (!['CREATED', 'STARTING', 'RUNNING', 'WAITING_FOR_INPUT'].includes(run.status) || this.ownsSession(run.terminalSessionId)) return
    const at = this.clock()
    const durable = this.dependencies.results.getByRun(run.id)
    if (durable) {
      // Result is committed before lifecycle publication. A crash in that window
      // must not rewrite the immutable Result or falsely report interruption.
      if (run.status === 'WAITING_FOR_INPUT') this.dependencies.runs.updateLifecycle(run.id, 'RUNNING', at, { startedAt: run.startedAt, completedAt: null, exitCode: null })
      this.dependencies.runs.updateLifecycle(run.id, durable.status, at, { startedAt: run.startedAt, completedAt: durable.createdAt, exitCode: durable.exitCode })
      if (durable.status === 'COMPLETED') {
        void this.dependencies.events.publish({ type: 'RUN_COMPLETED', occurredAt: durable.createdAt, payload: { projectId: run.projectId, runId: run.id, exitCode: durable.exitCode } })
      } else if (durable.status === 'FAILED') {
        void this.dependencies.events.publish({ type: 'RUN_FAILED', occurredAt: durable.createdAt, payload: { projectId: run.projectId, runId: run.id, reason: typeof run.metadata['failureReason'] === 'string' ? run.metadata['failureReason'] : 'Persisted failure Result recovered after restart' } })
      }
      return
    }
    this.dependencies.runs.updateLifecycle(run.id, 'INTERRUPTED', at, { startedAt: run.startedAt, completedAt: at, exitCode: null })
    if (!this.dependencies.results.getByRun(run.id)) {
      const contextPath = typeof run.metadata['contextPath'] === 'string' ? run.metadata['contextPath'] : null
      const artifacts = [...new Set([contextPath, run.logPath].filter((value): value is string => Boolean(value)))]
      this.dependencies.results.insert({
        id: this.createId(), runId: run.id, status: 'INTERRUPTED', changedFiles: [], diffArtifact: null,
        testResults: null,
        durationMs: Math.max(0, Date.parse(at) - Date.parse(run.startedAt ?? run.createdAt)),
        exitCode: null, sourcesConsulted: [], artifacts, createdAt: at,
      })
    }
    void this.dependencies.events.publish({ type: 'RUN_INTERRUPTED', occurredAt: at, payload: { projectId: run.projectId, runId: run.id } })
  }
  private readonly createId: () => string
  private readonly clock: () => string

  constructor(private readonly dependencies: {
    readonly requireExecutionContract?: boolean
    readonly responses?: { insertResponse(value: AgentResponse): void }
    readonly runs: RunStore
    readonly results: RunResultStore
    readonly events: EventBus
    readonly adapter: RunExecutionAdapter
    readonly artifactsRoot: string
    readonly git: GitObserver
    readonly createId?: () => string
    readonly clock?: () => string
    readonly timeoutMs?: number
  }) {
    this.createId = dependencies.createId ?? randomUUID
    this.clock = dependencies.clock ?? (() => new Date().toISOString())
  }

  async execute(input: ExecuteRunInput): Promise<RunResult> {
    if (this.stopping) throw new Error('Executor is shutting down; no new Run can start')
    if (this.executingSessions.has(input.terminalSessionId)) throw new Error('A Run already owns this terminal session')
    this.executingSessions.add(input.terminalSessionId)
    const task = this.executeOwned(input)
    this.pending.add(task)
    try { return await task }
    finally { this.pending.delete(task); this.executingSessions.delete(input.terminalSessionId) }
  }

  async stop(runId: string): Promise<void> {
    if (!this.executingRuns.has(runId)) throw new Error('Run is not owned by this live executor')
    this.requestedStops.add(runId)
    try { await this.dependencies.adapter.stopRun(runId) }
    catch (cause) { this.requestedStops.delete(runId); throw cause }
  }

  async shutdown(): Promise<void> {
    this.stopping = true
    await Promise.allSettled([...this.executingRuns].map(id => this.stop(id)))
    await Promise.allSettled([...this.pending])
  }

  private async executeOwned(input: ExecuteRunInput): Promise<RunResult> {
    if (this.dependencies.requireExecutionContract && (!input.executionContract || !input.agentSessionId || !input.beforeDispatch)) throw new Error('Agent Run requires the reviewed ExecutionContract and an owned AgentSession reservation')
    if (input.executionConfig && input.executionConfig.executorId !== this.dependencies.adapter.id) {
      throw new Error(`Run adapter ${this.dependencies.adapter.id} does not match immutable execution config ${input.executionConfig.executorId}`)
    }
    if (input.executionContract) {
      const contract = executionContractSchema.parse(input.executionContract.contract)
      if (contractHash(contract) !== input.executionContract.sha256 || contract.project.id !== input.projectId || contract.project.cwd !== input.cwd || contract.task.instruction !== input.instruction || contract.provenance.handoffId !== input.handoffId || contract.agent.sessionId !== input.agentSessionId || contract.context.serializationSha256 !== contractHashText(input.contextSerialization) || canonicalContract(contract.agent.continuation) !== canonicalContract(input.continuation ?? null)) throw new Error('Dispatch differs from reviewed ExecutionContract')
    }
    const runId = this.createId()
    const runDirectory = join(this.dependencies.artifactsRoot, 'projects', input.projectId, 'runs', runId)
    const terminalLogPath = join(runDirectory, 'terminal.log')
    const contextPath = join(runDirectory, 'context.txt')
    const resultPath = join(runDirectory, 'result.json')
    const diffPath = join(runDirectory, 'diff.patch')
    const contractPath = input.executionContract ? join(runDirectory, 'execution-contract.json') : null
    await mkdir(runDirectory, { recursive: true })
    await writeFile(contextPath, input.contextSerialization, 'utf8')
    await writeFile(terminalLogPath, '', 'utf8')
    if (contractPath) await writeFile(contractPath, canonicalContract(input.executionContract!.contract) + '\n', 'utf8')
    if (this.stopping) throw new Error('Executor closed before Run creation')

    const createdAt = this.clock()
    const run: Run = {
      id: runId, projectId: input.projectId, terminalSessionId: input.terminalSessionId,
      handoffId: input.handoffId, adapterId: this.dependencies.adapter.id, status: 'CREATED',
      startedAt: null, completedAt: null, exitCode: null, logPath: terminalLogPath,
      metadata: { contextPath, cwd: input.cwd, ...(input.continuation ? { continuation: input.continuation } : {}) }, createdAt, updatedAt: createdAt,
      executionConfig: input.executionConfig ?? null,
      agentSessionId: input.agentSessionId ?? null,
      executionContractId: input.executionContract?.contract.id ?? null,
      executionContractSha256: input.executionContract?.sha256 ?? null,
    }
    this.dependencies.runs.insert(run)
    await this.dependencies.events.publish({
      type: 'RUN_CREATED', occurredAt: createdAt,
      payload: { projectId: input.projectId, runId, status: 'CREATED' },
    })
    await input.onCreated?.(run)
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
    this.executingRuns.add(runId)
    const stream = this.dependencies.adapter.execute({
      projectId: input.projectId,
      cwd: input.cwd,
      runId,
      instruction: input.instruction,
      contextPath,
      ...(contractPath ? { contractPath, ...(input.executionContract?.contract.permissions.effectiveSandbox !== 'CLI_MANAGED' ? { effectiveSandbox: input.executionContract!.contract.permissions.effectiveSandbox } : {}) } : {}),
      terminalSessionId: input.terminalSessionId,
      ...(input.continuation ? { resumeSessionId: input.continuation.vendorSessionId } : {}),
      ...(input.executionConfig ? { config: input.executionConfig } : {}),
    })[Symbol.asyncIterator]()
    const messages = new Map<string, string>()
    let observedSessionId: string | null = null
    let responseVendor: 'codex' | 'claude' | null = null
    let narrativeTruncated = false
    let narrativeRedactions = 0
    let narrativeCharacters = 0
    let exitCode: number | null = null
    let failureReason: string | null = null
    let deadlineExceeded = false
    const denied: string[] = []
    let before = new Map<string, string | null>()
    let timeout: ReturnType<typeof setTimeout> | undefined
    const deadline = new Promise<never>((_resolve, reject) => { timeout = setTimeout(() => { deadlineExceeded = true; reject(new Error('Execution timed out; adapter was stopped')) }, this.dependencies.timeoutMs ?? 600_000) })
    try {
      if (this.stopping) throw new Error('Executor closed before dispatch')
      // The adapter stream is lazy: the CLI starts on the first next(), so this baseline precedes any change it makes.
      const baseline = this.dependencies.git.statuses?.(input.cwd).catch(() => null)
      await input.beforeDispatch?.(run)
      const dirty = await baseline
      before = await fingerprint(input.cwd, dirty ? [...dirty].filter(([, status]) => status !== 'IGNORED').map(([path]) => path) : [])
      while (exitCode === null) {
        const next = await Promise.race([stream.next(), deadline])
        if (next.done) throw new Error(`Adapter output ended before Run completion: ${runId}`)
        if (next.value.type === 'DISPATCHED') {
          await input.onDispatched?.(next.value)
        } else if (next.value.type === 'VENDOR_SESSION') {
          if (this.dependencies.adapter.id !== next.value.vendor) throw new Error('Vendor session event does not match executor')
          if (observedSessionId && observedSessionId !== next.value.vendorSessionId) throw new Error('Official CLI session identity changed during Run')
          if (input.continuation && input.continuation.vendorSessionId !== next.value.vendorSessionId) throw new Error('Official CLI session identity differs from reviewed continuation')
          observedSessionId = next.value.vendorSessionId
          if (!this.dependencies.runs.updateMetadata) throw new Error('Official vendor session persistence unavailable')
          this.dependencies.runs.updateMetadata(runId, { vendorSession: { vendor: next.value.vendor, id: next.value.vendorSessionId, origin: next.value.vendor==='claude'?'CLI_SYSTEM_INIT':'CLI_THREAD_STARTED', cwd: input.cwd } }, next.value.occurredAt)
        } else if (next.value.type === 'AGENT_MESSAGE') {
          if (next.value.vendor !== this.dependencies.adapter.id) throw new Error('Narrative vendor mismatch')
          responseVendor = next.value.vendor
          if (!messages.has(next.value.messageId)) {
            const redacted = redactContextContent(next.value.text)
            narrativeRedactions += redacted.redactions
            const remaining = Math.max(0, 131072 - narrativeCharacters - (messages.size ? 2 : 0))
            narrativeTruncated ||= redacted.content.length > remaining || messages.size >= 10000
            if (messages.size < 10000 && remaining > 0) { const text = redacted.content.slice(0, remaining); messages.set(next.value.messageId, text); narrativeCharacters += text.length + (messages.size > 1 ? 2 : 0) }
          }
        } else if (next.value.type === 'PERMISSION_DENIED') {
          denied.push(...next.value.tools)
        } else if (next.value.type === 'CLI_USAGE') {
          this.dependencies.runs.updateMetadata?.(runId, { cliUsage: { vendor: next.value.vendor, source: next.value.source, tokens: next.value.tokens, billing: 'NOT_INFERRED' } }, next.value.occurredAt)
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
      try { await this.dependencies.adapter.stopRun(runId) } catch { /* Process may already have exited. */ }
    } finally {
      clearTimeout(timeout)
      try {
        await stream.return?.()
      } catch (error) {
        failureReason ??= error instanceof Error ? error.message : String(error)
      }
      this.executingRuns.delete(runId)
    }

    const completedAt = this.clock()
    const userStopped = this.requestedStops.delete(runId)
    if (userStopped) failureReason = 'Execution stopped by user'
    if (failureReason) failureReason = redactContextContent(failureReason).content
    if (failureReason) this.dependencies.runs.updateMetadata?.(runId, { failureReason, ...(userStopped ? { terminationReason: 'USER_STOP' } : deadlineExceeded ? { terminationReason: "TIMEOUT" } : {}) }, completedAt)
    const status: RunResult['status'] = userStopped ? 'INTERRUPTED' : failureReason === null && exitCode === 0 ? 'COMPLETED' : 'FAILED'
    const git = await this.dependencies.git.observe(input.cwd)
    const after = await fingerprint(input.cwd, git.changedFiles)
    // Files already dirty before dispatch count only if this Run changed (or reverted) them.
    const changedFiles = [...new Set([...after.keys(), ...before.keys()])].filter(path => !before.has(path) || !after.has(path) || before.get(path) === null || before.get(path) !== after.get(path)).sort()
    this.dependencies.runs.updateMetadata?.(runId, { gitObservationAvailable: git.available, ...(denied.length ? { permissionDenials: { count: denied.length, tools: [...new Set(denied)] } } : {}) }, completedAt)
    const diffArtifact = git.diff ? diffPath : null
    if (git.diff) await writeFile(diffPath, git.diff, 'utf8')
    let response: AgentResponse | null = null
    if (responseVendor && messages.size && this.dependencies.responses) {
      response = { id: this.createId(), projectId: input.projectId, agentSessionId: input.agentSessionId ?? null, runId, vendor: responseVendor,
        source: responseVendor === 'codex' ? 'CODEX_ITEM_COMPLETED_AGENT_MESSAGE' : 'CLAUDE_ASSISTANT_MESSAGE', text: [...messages.values()].join('\n\n'),
        truncated: narrativeTruncated, redactions: narrativeRedactions, partial: status !== 'COMPLETED', messageIds: [...messages.keys()], createdAt: completedAt }
      this.dependencies.responses.insertResponse(response)
    }
    const result: RunResult = {
      agentResponseId: response?.id ?? null,
      id: this.createId(), runId, status, changedFiles, diffArtifact,
      testResults: null, durationMs: Math.max(0, Date.parse(completedAt) - Date.parse(startedAt)), exitCode,
      sourcesConsulted: [], artifacts: [contextPath, terminalLogPath, resultPath, ...(contractPath ? [contractPath] : []), ...(diffArtifact ? [diffArtifact] : [])],
      createdAt: completedAt,
    }
    await writeFile(resultPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8')
    this.dependencies.results.insert(result)
    this.dependencies.runs.updateLifecycle(runId, status, completedAt, { startedAt, completedAt, exitCode })
    if (status === 'COMPLETED') {
      await this.dependencies.events.publish({
        type: 'RUN_COMPLETED', occurredAt: completedAt, payload: { projectId: input.projectId, runId, exitCode },
      })
    } else if (status === 'INTERRUPTED') {
      await this.dependencies.events.publish({ type: 'RUN_INTERRUPTED', occurredAt: completedAt, payload: { projectId: input.projectId, runId } })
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
    return result
  }
}

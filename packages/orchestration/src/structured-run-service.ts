import { randomUUID } from 'node:crypto'

import type { AgentResponse, PreparedExecutionContract, Handoff, Run, RunExecutionConfigSnapshot, RunResult, TerminalSession } from '@nodus/domain'

import type { ContextSelection, ContextSnapshot } from './context-service.js'
import type { ExecuteRunInput } from './run-service.js'
import type { AgentSessionService } from './agent-session-service.js'

export type StructuredRunSource = Readonly<{
  kind: 'PROJECT' | 'NOTE' | 'HANDOFF'
  id: string
}>

export interface StructuredRunContextSummary {
  readonly itemCount: number
  readonly characters: number
  readonly bytes: number
  readonly estimatedTokens: number
  readonly sourceTypes: readonly string[]
}

export interface StructuredRunPreview {
  readonly executionContract?: PreparedExecutionContract | null
  readonly agentSessionId?: string | null
  readonly continuation: ExecuteRunInput['continuation'] | null
  readonly previewId: string
  readonly projectId: string
  readonly instruction: string
  readonly source: StructuredRunSource
  readonly profileName: string
  readonly executorLabel: string
  readonly executionConfig: RunExecutionConfigSnapshot
  readonly context: StructuredRunContextSummary
  readonly snapshot: ContextSnapshot
  readonly excluded: readonly Readonly<{ label: string; reason: string }>[]
  readonly scope: Readonly<{ kind: 'PROJECT'; workspacePath: string }>
  readonly expiresAt: string
}

export interface PreviewStructuredRunInput {
  readonly agentSessionId?: string
  readonly resumeRunId?: string
  readonly projectId: string
  readonly profileId: string
  readonly instruction: string
  readonly source: StructuredRunSource
  readonly snapshot: ContextSnapshot
  readonly workspacePath: string
  readonly excluded?: readonly Readonly<{ label: string; reason: string }>[]
}

export interface StartStructuredRunInput {
  readonly beforeDispatch?: ((run: Run) => void | Promise<void>) | undefined
  readonly projectId: string
  readonly previewId: string
}

export interface StructuredRunHandle {
  readonly runId: string
  readonly handoffId: string
  readonly terminalSessionId: string
}

export interface StructuredRunDetail {
  readonly agentResponse?: AgentResponse | null
  readonly executionContract?: PreparedExecutionContract | null
  readonly run: Run
  readonly result: RunResult | null
  readonly profileName: string | null
  readonly executorLabel: string
  readonly context: StructuredRunContextSummary | null
  readonly actions: Readonly<{
    viewDiff: boolean
    viewLog: boolean
    openTerminal: boolean
    openFiles: boolean
    continueInConversation: boolean
  }>
}

interface PreviewRecord {
  readonly value: StructuredRunPreview
  readonly snapshot: ContextSnapshot
}

interface AdapterDescriptor {
  readonly available: boolean
  readonly label: string
}

export class StructuredRunService {
  private readonly previews = new Map<string, PreviewRecord>()
  private readonly contextByRun = new Map<string, StructuredRunContextSummary>()
  private readonly pendingContinuations = new Set<string>()
  private readonly createId: () => string
  private readonly clock: () => string

  constructor(private readonly dependencies: {
    readonly agentSessions?: AgentSessionService
    readonly getResponse?: (runId: string) => AgentResponse | null
    readonly getContract?: (id: string) => PreparedExecutionContract | null
    readonly profileSnapshot: (profileId: string) => Promise<RunExecutionConfigSnapshot>
    readonly profileName: (profileId: string) => string | null
    readonly adapterDescriptor: (executorId: string) => Promise<AdapterDescriptor | null>
    readonly createHandoff: (input: Readonly<{
      projectId: string
      source: Handoff['source']
      destination: Handoff['destination']
      instruction: string
      context: readonly ContextSelection[]
    }>) => Promise<Readonly<{ handoff: Handoff; snapshot: ContextSnapshot }>>
    readonly createSession: (projectId: string, executorId: string, cwd: string) => Promise<TerminalSession>
    readonly authorize: (projectId: string, executorId: string, previewId: string) => Promise<void>
    readonly execute: (executorId: string, input: ExecuteRunInput) => Promise<RunResult>
    readonly getRun: (id: string) => Run | null
    readonly listRuns?: (projectId: string) => readonly Run[]
    readonly getResult: (runId: string) => RunResult | null
    readonly getSession: (id: string) => TerminalSession | null
    readonly handoffSnapshot?: (projectId: string, handoffId: string) => ContextSnapshot | null
    readonly hasFilesNode?: (projectId: string) => boolean
    readonly hasConversationTarget?: (projectId: string) => boolean
    readonly createId?: () => string
    readonly clock?: () => string
  }) {
    this.createId = dependencies.createId ?? randomUUID
    this.clock = dependencies.clock ?? (() => new Date().toISOString())
  }

  async preview(input: PreviewStructuredRunInput): Promise<StructuredRunPreview> {
    if (!input.instruction.trim()) throw new Error('Run instruction is required')
    const executionConfig = await this.dependencies.profileSnapshot(input.profileId)
    if (executionConfig.executorId === 'gemini' && this.dependencies.agentSessions) throw new Error('Gemini is not qualified for the Agent Session foundation')
    if (!['codex', 'claude', 'gemini', 'shell'].includes(executionConfig.executorId)) throw new Error('Structured Runs require a registered CLI or Terminal Execution Profile')
    let adapter: AdapterDescriptor
    try { adapter = await this.requireAvailableAdapter(executionConfig.executorId) }
    catch (cause) { if (input.agentSessionId) this.dependencies.agentSessions?.unavailable(input.projectId, input.agentSessionId); throw cause }
    const profileName = this.dependencies.profileName(input.profileId)
    if (!profileName) throw new Error('Execution profile not found')
    let snapshot = input.snapshot
    let agentSessionId: string | null = null
    let executionContract: PreparedExecutionContract | null = null
    let previousRunId = input.resumeRunId
    const foundation = this.dependencies.agentSessions
    if (foundation && ['codex', 'claude'].includes(executionConfig.executorId)) {
      agentSessionId = input.agentSessionId ?? (previousRunId ? this.dependencies.getRun(previousRunId)?.agentSessionId : null) ?? null
      if (previousRunId && !agentSessionId) throw new Error('Legacy Run has no AgentSession; start a new session from reviewed context')
      if (!agentSessionId) agentSessionId = (await foundation.create(input.projectId, input.profileId)).id
      const session = foundation.compatible(agentSessionId, input.projectId, executionConfig, input.workspacePath)
      if (previousRunId && previousRunId !== session.lastRunId) throw new Error('Continuation must use the latest Run of this AgentSession')
      previousRunId = session.lastRunId ?? undefined
      if (previousRunId && !session.vendorSessionId) {
        const prior = this.dependencies.getRun(previousRunId)
        if (prior && ['FAILED', 'INTERRUPTED'].includes(prior.status) && !prior.metadata['vendorSession']) previousRunId = undefined
      }
    } else if (input.agentSessionId) throw new Error('Shell is independent of AgentSession')
    const continuation = previousRunId ? this.resolveContinuation(input.projectId, previousRunId, executionConfig, input.workspacePath) : null
    if (foundation && agentSessionId) {
      const handoffId = input.source.kind === 'HANDOFF' ? input.source.id : (await this.dependencies.createHandoff({ projectId: input.projectId,
        source: { kind: input.source.kind, id: input.source.id }, destination: { kind: executionConfig.executorId.toUpperCase(), id: null },
        instruction: input.instruction, context: snapshot.items.map(item => ({ ...item, included: true })) })).handoff.id
      snapshot = this.dependencies.handoffSnapshot?.(input.projectId, handoffId) ?? snapshot
      executionContract = foundation.prepare({ sessionId: agentSessionId, handoffId, config: executionConfig, continuation })
      if (executionContract.contract.task.instruction !== input.instruction || executionContract.contract.context.serializationSha256 !== snapshot.manifest.serializationSha256) throw new Error('Review differs from durable Handoff')
    }
    const context = this.summarize(snapshot)
    const previewId = this.createId()
    const value: StructuredRunPreview = {
      previewId,
      executionContract,
      agentSessionId,
      continuation,
      projectId: input.projectId,
      instruction: input.instruction,
      source: input.source,
      profileName,
      executorLabel: adapter.label,
      executionConfig,
      context,
      snapshot,
      excluded: input.excluded ?? [],
      scope: { kind: 'PROJECT', workspacePath: input.workspacePath },
      expiresAt: new Date(Date.parse(this.clock()) + 10 * 60_000).toISOString(),
    }
    const now = Date.parse(this.clock())
    for (const [id, record] of this.previews) if (Date.parse(record.value.expiresAt) <= now) this.previews.delete(id)
    if (this.previews.size >= 100) this.previews.delete(this.previews.keys().next().value!)
    this.previews.set(previewId, { value: structuredClone(value), snapshot: structuredClone(snapshot) })
    return value
  }

  async start(input: StartStructuredRunInput): Promise<StructuredRunHandle> {
    const record = this.previews.get(input.previewId)
    const continuation = record?.value.projectId === input.projectId ? record.value.continuation : null
    if (continuation && this.pendingContinuations.has(continuation.vendorSessionId)) throw new Error('This official CLI session already has an active continuation')
    if (continuation) this.pendingContinuations.add(continuation.vendorSessionId)
    try { return await this.startOwned(input) }
    catch (error) { if (continuation) this.pendingContinuations.delete(continuation.vendorSessionId); throw error }
  }

  private async startOwned(input: StartStructuredRunInput): Promise<StructuredRunHandle> {
    const record = this.previews.get(input.previewId)
    if (!record || record.value.projectId !== input.projectId) throw new Error('Structured Run preview not found in project')
    if (Date.parse(record.value.expiresAt) <= Date.parse(this.clock())) {
      this.previews.delete(input.previewId)
      throw new Error('Structured Run preview expired; preview again')
    }
    const adapter = await this.requireAvailableAdapter(record.value.executionConfig.executorId)
    void adapter
    const currentConfig = await this.dependencies.profileSnapshot(record.value.executionConfig.profileId)
    if (currentConfig.profileVersion !== record.value.executionConfig.profileVersion) throw new Error('Execution Profile changed; preview again')
    this.previews.delete(input.previewId)
    await this.dependencies.authorize(input.projectId, record.value.executionConfig.executorId, input.previewId)
    if (Date.parse(record.value.expiresAt) <= Date.parse(this.clock())) throw new Error('Structured Run preview expired while awaiting permission; preview again')
    const authorizedConfig = await this.dependencies.profileSnapshot(record.value.executionConfig.profileId)
    if (authorizedConfig.profileVersion !== record.value.executionConfig.profileVersion) throw new Error('Execution Profile changed while awaiting permission; preview again')
    if (record.value.continuation) this.resolveContinuation(input.projectId, record.value.continuation.previousRunId, authorizedConfig, record.value.scope.workspacePath)
    const foundation = this.dependencies.agentSessions
    const prepared = record.value.executionContract
    // Reserve synchronously after permission and drift checks; never reserve an idle surface.
    const reservationId = prepared && foundation ? foundation.reserve(prepared, authorizedConfig) : null
    try {
    const created = prepared ? { handoff: { id: prepared.contract.provenance.handoffId }, snapshot: record.snapshot } : await this.dependencies.createHandoff({
      projectId: input.projectId,
      source: { kind: record.value.source.kind, id: record.value.source.id },
      destination: { kind: record.value.executionConfig.executorId.toUpperCase(), id: null },
      instruction: record.value.instruction,
      context: record.snapshot.items.map(item => ({ ...item, included: true })),
    })
    const session = await this.dependencies.createSession(
      input.projectId,
      record.value.executionConfig.executorId,
      record.value.scope.workspacePath,
    )
    let resolveCreated!: (handle: StructuredRunHandle) => void
    let rejectCreated!: (cause: unknown) => void
    const handle = new Promise<StructuredRunHandle>((resolve, reject) => { resolveCreated = resolve; rejectCreated = reject })
    let observedCreated = false
    const execution = this.dependencies.execute(record.value.executionConfig.executorId, {
      projectId: input.projectId,
      terminalSessionId: session.id,
      handoffId: created.handoff.id,
      cwd: record.value.scope.workspacePath,
      instruction: record.value.instruction,
      contextSerialization: created.snapshot.serialization,
      executionConfig: record.value.executionConfig,
      ...(prepared ? { executionContract: prepared, agentSessionId: prepared.contract.agent.sessionId } : {}),
      beforeDispatch: async (run: Run) => { if(prepared) await foundation!.assertDispatch(prepared,reservationId!,run.id); await input.beforeDispatch?.(run) },
      ...(record.value.continuation ? { continuation: record.value.continuation } : {}),
      onCreated: run => {
        if (prepared && reservationId) foundation!.attach(prepared.contract.agent.sessionId, reservationId, run)
        observedCreated = true
        this.contextByRun.set(run.id, record.value.context)
        resolveCreated({ runId: run.id, handoffId: created.handoff.id, terminalSessionId: session.id })
      },
    })
    void execution.then(() => { if (prepared && reservationId) foundation!.settle(prepared.contract.agent.sessionId, reservationId) }, cause => {
      if (prepared && reservationId) foundation!.settle(prepared.contract.agent.sessionId, reservationId, true)
      if (!observedCreated) rejectCreated(cause)
    }).finally(() => { if (record.value.continuation) this.pendingContinuations.delete(record.value.continuation.vendorSessionId) }).catch(() => { /* durable restart reconciliation handles a persistence failure */ })
    return handle
    } catch (cause) {
      if (prepared && reservationId) foundation!.settle(prepared.contract.agent.sessionId, reservationId, true)
      throw cause
    }
  }

  detail(projectId: string, runId: string): StructuredRunDetail | null {
    const run = this.dependencies.getRun(runId)
    if (!run || run.projectId !== projectId) return null
    const result = this.dependencies.getResult(runId)
    const session = this.dependencies.getSession(run.terminalSessionId)
    const historical = run.handoffId ? this.dependencies.handoffSnapshot?.(projectId, run.handoffId) : null
    return {
      run,
      result,
      agentResponse: this.dependencies.getResponse?.(runId) ?? null,
      executionContract: run.executionContractId ? this.dependencies.getContract?.(run.executionContractId) ?? null : null,
      profileName: run.executionConfig ? this.dependencies.profileName(run.executionConfig.profileId) : null,
      executorLabel: run.executionConfig?.capabilities['label'] as string | undefined ?? run.adapterId,
      context: this.contextByRun.get(run.id) ?? (historical ? this.summarize(historical) : null),
      actions: {
        viewDiff: Boolean(result?.diffArtifact),
        viewLog: Boolean(run.logPath),
        openTerminal: Boolean(session?.nodeId),
        openFiles: Boolean(result?.changedFiles.length && this.dependencies.hasFilesNode?.(projectId)),
        continueInConversation: Boolean(result && this.dependencies.hasConversationTarget?.(projectId)),
      },
    }
  }

  private summarize(snapshot: ContextSnapshot): StructuredRunContextSummary {
    return {
      itemCount: snapshot.metrics.itemCount,
      characters: snapshot.metrics.characters,
      bytes: snapshot.metrics.bytes,
      estimatedTokens: snapshot.metrics.estimatedTokens,
      sourceTypes: [...new Set(snapshot.items.map(item => item.type))].sort(),
    }
  }

  private resolveContinuation(projectId: string, previousRunId: string, config: RunExecutionConfigSnapshot, cwd: string): NonNullable<ExecuteRunInput['continuation']> {
    const run = this.dependencies.getRun(previousRunId)
    if (!run || run.projectId !== projectId || !['codex','claude'].includes(config.executorId) || run.adapterId !== config.executorId) throw new Error('Official resume requires a previous compatible CLI Run from this project')
    if (!['COMPLETED', 'FAILED', 'INTERRUPTED'].includes(run.status)) throw new Error('Previous CLI Run is still active')
    const vendor = run.metadata['vendorSession'] as { vendor?: unknown; id?: unknown; origin?: unknown; cwd?: unknown } | undefined
    if (!vendor || vendor.vendor !== config.executorId || vendor.origin !== (config.executorId==='claude'?'CLI_SYSTEM_INIT':'CLI_THREAD_STARTED') || typeof vendor.id !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(vendor.id)) throw new Error('No verified official CLI session. Start a NEW SESSION FROM COMPILED CONTEXT instead.')
    if (vendor.cwd !== cwd || run.metadata['cwd'] !== cwd) throw new Error('Project workspace changed; official resume is unavailable')
    const prior = run.executionConfig
    if (!prior || ['profileId', 'profileVersion', 'executorId', 'model', 'reasoningMode', 'sandboxMode', 'permissionMode'].some(key => prior[key as keyof RunExecutionConfigSnapshot] !== config[key as keyof RunExecutionConfigSnapshot])) throw new Error('Official resume requires the unchanged original Execution Profile')
    if (this.dependencies.listRuns?.(projectId).some(candidate => ['CREATED', 'STARTING', 'RUNNING', 'WAITING_FOR_INPUT'].includes(candidate.status) && (candidate.metadata['continuation'] as ExecuteRunInput['continuation'])?.vendorSessionId === vendor.id)) throw new Error('This official CLI session already has an active continuation')
    return { vendor: config.executorId as 'codex'|'claude', vendorSessionId: vendor.id, previousRunId }
  }

  private async requireAvailableAdapter(executorId: string): Promise<AdapterDescriptor> {
    const adapter = await this.dependencies.adapterDescriptor(executorId)
    if (!adapter) throw new Error(`Execution adapter is not registered: ${executorId}`)
    if (!adapter.available) throw new Error(`${adapter.label} is unavailable`)
    return adapter
  }
}

import { createHash, randomUUID } from 'node:crypto'
import { agentConfigurationSchema, agentSessionSchema, executionContractSchema, type AgentConfiguration, type AgentSession, type PreparedExecutionContract, type Run, type RunExecutionConfigSnapshot, type Handoff } from '@nodus/domain'
import type { ContextSnapshot } from './context-service.js'
import { redactContextContent, redactMetadataValue } from './source-service.js'

export function canonicalContract(value: unknown): string {
  const stable = (item: unknown): unknown => Array.isArray(item) ? item.map(stable) : item !== null && typeof item === 'object'
    ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, child]) => [key, stable(child)])) : item
  return JSON.stringify(stable(value))
}
export function contractHash(value: unknown): string { return createHash('sha256').update(canonicalContract(value)).digest('hex') }
export function agentConfiguration(config: RunExecutionConfigSnapshot): AgentConfiguration {
  return agentConfigurationSchema.parse({ profileId: config.profileId, profileVersion: config.profileVersion, executorId: config.executorId,
    adapterVersion: config.adapterVersion, model: config.model, reasoningMode: config.reasoningMode, sandboxMode: config.sandboxMode, permissionMode: config.permissionMode })
}
export interface AgentSessionStore {
  session(id: string): AgentSession | null
  sessions(projectId: string): AgentSession[]
  insertSession(session: AgentSession): void
  updateSession(session: AgentSession, expectedUpdatedAt: string): void
  insertContract(value: PreparedExecutionContract): void
  contract(id: string): PreparedExecutionContract | null
}
export class AgentSessionService {
  private readonly clock: () => string
  private readonly createId: () => string
  constructor(private readonly deps: {
    store: AgentSessionStore
    project: (id: string) => { workspacePath: string } | null
    profile: (id: string) => Promise<RunExecutionConfigSnapshot>
    profileProject: (id: string) => string | null
    handoff: (id: string) => Handoff | null
    snapshot: (id: string) => ContextSnapshot
    origin: (projectId: string, handoffId: string) => string | null
    run: (id: string) => Run | null
    clock?: () => string
    codexSandbox?: 'read-only' | 'workspace-write'
    createId?: () => string
  }) { this.clock = deps.clock ?? (() => new Date().toISOString()); this.createId = deps.createId ?? randomUUID }
  async create(projectId: string, profileId: string): Promise<AgentSession> {
    const project = this.deps.project(projectId)
    if (!project || this.deps.profileProject(profileId) !== projectId) throw new Error('Project/profile scope mismatch')
    const configuration = agentConfiguration(await this.deps.profile(profileId))
    const now = this.clock()
    const session = agentSessionSchema.parse({ id: this.createId(), projectId, agentType: configuration.executorId === 'codex' ? 'CODEX' : 'CLAUDE_CODE',
      cwd: project.workspacePath, configuration, status: 'IDLE', vendorSessionId: null, lastRunId: null, activeRunId: null, reservationId: null, createdAt: now, updatedAt: now })
    this.deps.store.insertSession(session)
    return session
  }
  compatible(id: string, projectId: string, config: RunExecutionConfigSnapshot, cwd: string): AgentSession {
    const session = this.deps.store.session(id)
    if (!session || session.projectId !== projectId || session.cwd !== cwd || canonicalContract(session.configuration) !== canonicalContract(agentConfiguration(config))) throw new Error('AgentSession scope/profile changed; create a new session')
    if (session.activeRunId || session.reservationId) throw new Error('AgentSession already has an active Run')
    return session
  }
  prepare(input: { sessionId: string; handoffId: string; config: RunExecutionConfigSnapshot; continuation: PreparedExecutionContract['contract']['agent']['continuation'] }): PreparedExecutionContract {
    const handoff = this.deps.handoff(input.handoffId)
    if (!handoff || handoff.status !== 'READY') throw new Error('Execution contract requires a READY reviewed Handoff')
    const project = this.deps.project(handoff.projectId)
    if (!project) throw new Error('Project not found')
    const session = this.compatible(input.sessionId, handoff.projectId, input.config, project.workspacePath)
    const snapshot = this.deps.snapshot(handoff.id)
    if (redactContextContent(handoff.instruction).content !== handoff.instruction || snapshot.items.some(item => redactContextContent(item.content).content !== item.content || canonicalContract(redactMetadataValue(item.source).value) !== canonicalContract(item.source))) throw new Error('Historical Handoff contains sensitive data; capture a sanitized Handoff again')
    const contract = executionContractSchema.parse({
      version: 1, id: this.createId(), project: { id: handoff.projectId, cwd: session.cwd }, task: { instruction: handoff.instruction },
      agent: { sessionId: session.id, type: session.agentType, configuration: session.configuration, continuation: input.continuation },
      context: { serializationSha256: snapshot.manifest.serializationSha256, byteSize: Buffer.byteLength(snapshot.serialization), references: snapshot.manifest.items.map(item => ({
        sourceId: item.sourceId, type: item.sourceType, sha256: item.sha256, trust: item.trust, byteSize: item.byteSize,
      })) },
      permissions: { scope: 'PROJECT', capability: 'EXTERNAL_INTEGRATION_ACTION', resource: `executor:${session.configuration.executorId}`,
        gate: 'NODUS_AUTHORIZE_BEFORE_DISPATCH', effectiveSandbox: session.configuration.sandboxMode ?? (session.configuration.executorId === 'codex' ? this.deps.codexSandbox ?? 'workspace-write' : 'workspace-write'),
        approvalPolicy: session.configuration.permissionMode ?? 'CLI_DEFAULT', network: 'CLI_MANAGED' },
      provenance: { handoffId: handoff.id, conversationNodeId: this.deps.origin(handoff.projectId, handoff.id), handoffCreatedAt: handoff.createdAt, preparedAt: this.clock() },
    })
    const inspect = (value: unknown): void => {
      if (typeof value === 'string' && redactContextContent(value).content !== value) throw new Error('Sensitive data cannot enter ExecutionContract')
      if (value && typeof value === 'object') for (const item of Object.values(value)) inspect(item)
    }
    inspect(contract)
    const prepared = { contract, sha256: contractHash(contract) }
    this.deps.store.insertContract(prepared)
    return prepared
  }
  validate(value: PreparedExecutionContract, config: RunExecutionConfigSnapshot): AgentSession {
    const contract = executionContractSchema.parse(value.contract)
    const stored = this.deps.store.contract(contract.id)
    if (contractHash(contract) !== value.sha256 || !stored || stored.sha256 !== value.sha256 || canonicalContract(stored.contract) !== canonicalContract(contract)) throw new Error('Execution contract integrity mismatch')
    const handoff = this.deps.handoff(contract.provenance.handoffId)
    if (!handoff || handoff.projectId !== contract.project.id || handoff.status !== 'READY' || handoff.instruction !== contract.task.instruction || handoff.createdAt !== contract.provenance.handoffCreatedAt) throw new Error('Reviewed Handoff changed or consumed; prepare again')
    if (this.deps.project(contract.project.id)?.workspacePath !== contract.project.cwd || this.deps.profileProject(config.profileId) !== contract.project.id) throw new Error('Project scope changed; prepare again')
    const snapshot = this.deps.snapshot(handoff.id)
    if (snapshot.manifest.serializationSha256 !== contract.context.serializationSha256 || Buffer.byteLength(snapshot.serialization) !== contract.context.byteSize || canonicalContract(snapshot.manifest.items.map(item => ({ sourceId: item.sourceId, type: item.sourceType, sha256: item.sha256, trust: item.trust, byteSize: item.byteSize }))) !== canonicalContract(contract.context.references)) throw new Error('Reviewed Handoff snapshot changed; prepare again')
    const session = this.compatible(contract.agent.sessionId, contract.project.id, config, contract.project.cwd)
    if (canonicalContract(agentConfiguration(config)) !== canonicalContract(contract.agent.configuration)) throw new Error('Execution contract profile mismatch')
    if (contract.agent.continuation) {
      const prior = this.deps.run(contract.agent.continuation.previousRunId)
      if (session.lastRunId !== prior?.id || prior?.agentSessionId !== session.id || session.vendorSessionId !== contract.agent.continuation.vendorSessionId) throw new Error('AgentSession continuation changed; prepare again')
    } else if (session.lastRunId) {
      const prior = this.deps.run(session.lastRunId)
      if (session.vendorSessionId || !prior || prior.agentSessionId !== session.id || !['FAILED', 'INTERRUPTED'].includes(prior.status) || prior.metadata['vendorSession']) throw new Error('Existing AgentSession requires explicit official continuation')
      // A failed attempt with no official thread can be retried only through a fresh reviewed contract.
    }
    return session
  }
  unavailable(projectId: string, sessionId: string): void {
    const session = this.deps.store.session(sessionId)
    if (session?.projectId === projectId && !session.activeRunId && !session.reservationId) this.update(session, { status: 'UNAVAILABLE' })
  }
  async assertDispatch(value: PreparedExecutionContract, reservationId: string, runId: string): Promise<void> {
    const contract = value.contract, session = this.deps.store.session(contract.agent.sessionId)
    const current = await this.deps.profile(contract.agent.configuration.profileId)
    const handoff = this.deps.handoff(contract.provenance.handoffId)
    if (!session || session.activeRunId !== runId || session.reservationId !== reservationId || this.deps.project(contract.project.id)?.workspacePath !== contract.project.cwd || this.deps.profileProject(current.profileId) !== contract.project.id || canonicalContract(agentConfiguration(current)) !== canonicalContract(contract.agent.configuration) || handoff?.status !== 'READY' || handoff.projectId !== contract.project.id || handoff.instruction !== contract.task.instruction || this.deps.snapshot(handoff.id).manifest.serializationSha256 !== contract.context.serializationSha256) throw new Error('Execution scope/profile/Handoff changed before CLI dispatch; prepare again')
  }
  reserve(value: PreparedExecutionContract, config: RunExecutionConfigSnapshot): string {
    const session = this.validate(value, config), reservationId = this.createId()
    this.update(session, { status: 'PREPARING', reservationId })
    return reservationId
  }
  attach(sessionId: string, reservationId: string, run: Run): void {
    const session = this.deps.store.session(sessionId)
    if (!session || session.reservationId !== reservationId || run.projectId !== session.projectId || run.agentSessionId !== session.id) throw new Error('AgentSession dispatch reservation mismatch')
    this.update(session, { status: 'RUNNING', activeRunId: run.id, lastRunId: run.id })
  }
  settle(sessionId: string, reservationId: string, failed = false): void {
    const session = this.deps.store.session(sessionId)
    if (!session || session.reservationId !== reservationId) return
    const run = session.activeRunId ? this.deps.run(session.activeRunId) : null
    const vendor = run?.metadata['vendorSession'] as { vendor?: unknown; id?: unknown; origin?: unknown; cwd?: unknown } | undefined
    const executor=session.configuration.executorId
    const verified = run?.adapterId === executor && vendor?.vendor === executor && vendor.origin === (executor==='claude'?'CLI_SYSTEM_INIT':'CLI_THREAD_STARTED') && vendor.cwd === session.cwd && typeof vendor.id === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(vendor.id) ? vendor.id : null
    if (verified && session.vendorSessionId && session.vendorSessionId !== verified) throw new Error('Official AgentSession identity changed')
    const status = run && ['COMPLETED', 'INTERRUPTED', 'FAILED'].includes(run.status) ? run.status as 'COMPLETED' | 'INTERRUPTED' | 'FAILED' : failed ? 'FAILED' : 'INTERRUPTED'
    this.update(session, { status, activeRunId: null, reservationId: null, vendorSessionId: verified ?? session.vendorSessionId })
  }
  reconcile(projectId: string): void {
    for (const session of this.deps.store.sessions(projectId)) if (session.reservationId || session.activeRunId) this.settle(session.id, session.reservationId ?? '', false)
  }
  private update(session: AgentSession, patch: Partial<AgentSession>): void {
    // Monotonic CAS revision even when a deterministic clock has the same millisecond.
    const updatedAt = new Date(Math.max(Date.parse(this.clock()), Date.parse(session.updatedAt) + 1)).toISOString()
    this.deps.store.updateSession({ ...session, ...patch, updatedAt }, session.updatedAt)
  }
}

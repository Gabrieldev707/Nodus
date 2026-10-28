import type {
  BrowserSession, ContextUsageTotals, Handoff, HandoffContextItem, ProcessCounters, ProcessMetricsPort,
  Project, Run, TerminalSession, UsageSession, UsageSnapshot, UsageActivity,
} from '@nodus/domain'

type ContextMetrics = Pick<HandoffContextItem, 'type' | 'characters' | 'bytes' | 'estimatedTokens'>
const emptyTotals = (): ContextUsageTotals => ({ handoffs: 0, items: 0, files: 0, characters: 0, bytes: 0, estimatedTokens: 0 })
function addContext(total: ContextUsageTotals, items: readonly ContextMetrics[]): ContextUsageTotals {
  return items.reduce<ContextUsageTotals>((sum, item) => ({
    handoffs: sum.handoffs, items: sum.items + 1, files: sum.files + (item.type === 'FILE' ? 1 : 0),
    characters: sum.characters + item.characters, bytes: sum.bytes + item.bytes,
    estimatedTokens: sum.estimatedTokens === null || item.estimatedTokens === null ? null : sum.estimatedTokens + item.estimatedTokens,
  }), { ...total, handoffs: total.handoffs + 1 })
}
const liveStates = new Set(['CREATED', 'STARTING', 'ACTIVE', 'IDLE', 'STOPPING'])
const activeRunStates = new Set(['CREATED', 'STARTING', 'RUNNING', 'WAITING_FOR_INPUT'])

/** Local aggregate, no execution authority and no provider billing claims. */
export class UsageService {
  private cached: UsageSnapshot | null = null
  private pending: Promise<UsageSnapshot> | null = null
  private readonly baselines = new Map<string, ProcessCounters & { sampledAt: number; peak: number }>()
  private readonly now: () => number
  private readonly cpuCount: number
  constructor(private readonly dependencies: {
    listProjects(): readonly Pick<Project, 'id' | 'name'>[]
    listTerminals(projectId: string): readonly TerminalSession[]
    listBrowsers(projectId: string): readonly BrowserSession[]
    browserProcesses(): readonly { readonly sessionId: string; readonly processId: number }[]
    listHandoffs(projectId: string): readonly Pick<Handoff, 'id' | 'sentAt'>[]
    contextMetrics(handoffId: string): readonly ContextMetrics[]
    listRuns?(projectId: string): readonly Pick<Run, 'adapterId' | 'executionConfig' | 'status' | 'startedAt' | 'completedAt' | 'createdAt'>[]
    listConversations?(projectId:string):readonly {id:string;provider:string|null;createdAt:string}[]
    listConversationRequests?(projectId:string):readonly {id:string;conversationId:string;provider:string;createdAt:string;status:string;inputTokens:number|null;outputTokens:number|null;messageCount:number}[]
    runMetadata?(projectId:string):readonly Pick<Run,'id'|'adapterId'|'executionConfig'|'status'|'startedAt'|'completedAt'|'createdAt'>[]
    readonly sampler: ProcessMetricsPort
    readonly now?: () => number
    readonly logicalCpuCount?: number
  }) {
    this.now = dependencies.now ?? Date.now
    this.cpuCount = Math.max(1, dependencies.logicalCpuCount ?? 1)
  }

  snapshot(): Promise<UsageSnapshot> {
    if (this.pending) return this.pending
    if (this.cached && this.now() - Date.parse(this.cached.sampledAt) < 5000) return Promise.resolve(this.cached)
    this.pending = this.collect().then((snapshot) => { this.cached = snapshot; return snapshot }).finally(() => { this.pending = null })
    return this.pending
  }

  /** UI read: return the last truthful sample immediately and refresh stale data in the background. */
  latest(): Promise<UsageSnapshot> {
    if (!this.cached) return this.snapshot()
    if (this.now() - Date.parse(this.cached.sampledAt) >= 5000 && !this.pending) void this.snapshot().catch(() => undefined)
    return Promise.resolve(this.cached)
  }

  private async collect(): Promise<UsageSnapshot> {
    const now = this.now()
    const projects = this.dependencies.listProjects()
    const browserPids = new Map(this.dependencies.browserProcesses().map((item) => [item.sessionId, item.processId]))
    const sessions: UsageSession[] = projects.flatMap((project) => {
      const projectSessions = [
        ...this.dependencies.listTerminals(project.id).map((session) => ({ session, kind: 'TERMINAL' as const, pid: session.processId })),
        ...this.dependencies.listBrowsers(project.id).map((session) => ({ session, kind: 'BROWSER' as const, pid: browserPids.get(session.id) ?? null })),
      ]
      return projectSessions.map(({ session, kind, pid }) => ({
        projectId: project.id, projectName: project.name, sessionId: session.id, kind, state: session.status,
        processId: liveStates.has(session.status) ? pid : null,
        // Restart recovery updates Browser metadata without an authoritative prior exit time.
        runtimeMs: session.status === 'ORPHANED' || (kind === 'BROWSER' && !liveStates.has(session.status)) ? null : Math.max(0, (liveStates.has(session.status) ? now : Date.parse(session.updatedAt)) - Date.parse(session.createdAt)),
        ramBytes: null, peakRamBytes: null, cpuPercent: null,
      }))
    })
    // Gather durable context metadata before the asynchronous host read; no page/file bytes are loaded.
    const context = projects.map((project) => {
      let prepared = emptyTotals(); let transferred = emptyTotals()
      for (const handoff of this.dependencies.listHandoffs(project.id)) {
        const items = this.dependencies.contextMetrics(handoff.id)
        prepared = addContext(prepared, items)
        if (handoff.sentAt) transferred = addContext(transferred, items)
      }
      return { projectId: project.id, projectName: project.name, prepared, transferred, omittedEstimatedTokens: null }
    })
    const runs = projects.map((project) => {
      const values = this.dependencies.listRuns?.(project.id) ?? []
      let active = 0; let completed = 0; let failed = 0; let interrupted = 0; let durationMs = 0
      const executors = new Set<string>()
      for (const run of values) {
        if (activeRunStates.has(run.status)) active += 1
        else if (run.status === 'COMPLETED') completed += 1
        else if (run.status === 'FAILED') failed += 1
        else if (run.status === 'INTERRUPTED') interrupted += 1
        executors.add(run.executionConfig?.executorId ?? run.adapterId)
        const started = Date.parse(run.startedAt ?? run.createdAt)
        const ended = run.completedAt ? Date.parse(run.completedAt) : now
        if (Number.isFinite(started) && Number.isFinite(ended)) durationMs += Math.max(0, ended - started)
      }
      return { projectId: project.id, projectName: project.name, total: values.length, active, completed, failed, interrupted, durationMs, executors: [...executors].sort() }
    })
    const activity:UsageActivity[]=projects.flatMap(project=>[
      ...(this.dependencies.runMetadata?.(project.id)??[]).map((run):UsageActivity=>({id:run.id,projectId:project.id,projectName:project.name,kind:'RUN',channel:'CLI',createdAt:run.createdAt,provider:null,executor:run.executionConfig?.executorId??run.adapterId,status:run.status,durationMs:run.startedAt?Math.max(0,(run.completedAt?Date.parse(run.completedAt):now)-Date.parse(run.startedAt)):null,cost:{kind:'UNKNOWN_COST',amount:null,currency:null},tokens:null})),
      ...(this.dependencies.listConversations?.(project.id)??[]).map((conversation):UsageActivity=>({id:conversation.id,projectId:project.id,projectName:project.name,kind:'CONVERSATION',createdAt:conversation.createdAt,provider:conversation.provider,executor:null,status:'LOCAL',durationMs:null,cost:{kind:'UNKNOWN_COST',amount:null,currency:null},tokens:null})),
    ])
    for (const project of projects) for (const request of this.dependencies.listConversationRequests?.(project.id)??[]) {
      const local=request.provider==='LOCAL'
      activity.push({id:request.id,projectId:project.id,projectName:project.name,kind:'MESSAGE',createdAt:request.createdAt,provider:request.provider,executor:null,status:request.status,durationMs:null,
        channel:local?'LOCAL':request.provider==='CHATGPT'?'ACCOUNT':'API',messageCount:request.messageCount,
        cost:local?{kind:'NO_COST',amount:0,currency:null}:{kind:'UNKNOWN_COST',amount:null,currency:null},
        inputTokens:local?0:request.inputTokens,outputTokens:local?0:request.outputTokens,
        tokens:local?0:request.inputTokens===null||request.outputTokens===null?null:request.inputTokens+request.outputTokens})
    }
    const uniqueActivity=[...new Map(activity.map(item=>[item.kind+':'+item.id,item])).values()]
    const ids = [...new Set(sessions.flatMap((session) => session.processId === null ? [] : [session.processId]))]
    let counters: readonly ProcessCounters[] = []
    try { counters = await this.dependencies.sampler.sample(ids) } catch { /* Availability is explicit, never zero-filled. */ }
    const byPid = new Map(counters.filter((item) => ids.includes(item.processId)).map((item) => [item.processId, item]))
    const measuredAt = this.now()
    const liveKeys = new Set<string>()
    const measured = sessions.map((session): UsageSession => {
      const key = session.sessionId
      const value = session.processId === null ? undefined : byPid.get(session.processId)
      if (!value) { this.baselines.delete(key); return session }
      liveKeys.add(key)
      const previous = this.baselines.get(key)
      const sameProcess = previous?.identity === value.identity && previous.processId === value.processId
      const elapsed = previous ? measuredAt - previous.sampledAt : 0
      const cpuDelta = previous ? value.cpuTotalMs - previous.cpuTotalMs : 0
      const cpuPercent = sameProcess && elapsed > 0 && cpuDelta >= 0 ? Math.min(100, cpuDelta / elapsed / this.cpuCount * 100) : null
      const peakRamBytes = sameProcess ? Math.max(previous!.peak, value.ramBytes) : value.ramBytes
      this.baselines.set(key, { ...value, sampledAt: measuredAt, peak: peakRamBytes })
      return { ...session, ramBytes: value.ramBytes, peakRamBytes, cpuPercent }
    })
    for (const key of this.baselines.keys()) if (!liveKeys.has(key)) this.baselines.delete(key)
    return { sampledAt: new Date(measuredAt).toISOString(), metricsAvailable: byPid.size > 0, sessions: measured, runs, context, activity:uniqueActivity }
  }
}

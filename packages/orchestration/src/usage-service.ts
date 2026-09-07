import type {
  BrowserSession, ContextUsageTotals, Handoff, HandoffContextItem, ProcessCounters, ProcessMetricsPort,
  Project, TerminalSession, UsageSession, UsageSnapshot,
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
    return { sampledAt: new Date(measuredAt).toISOString(), metricsAvailable: byPid.size > 0, sessions: measured, context }
  }
}

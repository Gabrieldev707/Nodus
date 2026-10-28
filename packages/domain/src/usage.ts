export interface ProcessCounters {
  readonly processId: number
  readonly identity: string
  readonly ramBytes: number
  readonly cpuTotalMs: number
}
export interface ProcessMetricsPort { sample(processIds: readonly number[]): Promise<readonly ProcessCounters[]> }
export interface UsageSession {
  readonly projectId: string
  readonly projectName: string
  readonly sessionId: string
  readonly kind: 'TERMINAL' | 'BROWSER'
  readonly state: string
  readonly processId: number | null
  readonly runtimeMs: number | null
  readonly ramBytes: number | null
  readonly peakRamBytes: number | null
  readonly cpuPercent: number | null
}
export interface ContextUsageTotals {
  readonly handoffs: number
  readonly items: number
  readonly files: number
  readonly characters: number
  readonly bytes: number
  readonly estimatedTokens: number | null
}
export interface RunUsageSummary {
  readonly projectId: string
  readonly projectName: string
  readonly total: number
  readonly active: number
  readonly completed: number
  readonly failed: number
  readonly interrupted: number
  readonly durationMs: number
  readonly executors: readonly string[]
}
export interface UsageActivity {
  readonly id:string; readonly projectId:string; readonly projectName:string; readonly kind:'RUN'|'CONVERSATION'|'MESSAGE'; readonly createdAt:string; readonly provider:string|null; readonly executor:string|null; readonly status:string; readonly durationMs:number|null; readonly cost:{ readonly kind:'KNOWN_COST'|'ESTIMATED_COST'|'UNKNOWN_COST'|'NO_COST'; readonly amount:number|null; readonly currency:string|null }; readonly tokens:number|null; readonly inputTokens?:number|null; readonly outputTokens?:number|null; readonly messageCount?:number; readonly channel?:'LOCAL'|'ACCOUNT'|'API'|'CLI'|'WEB'
}
export interface UsageSnapshot {
  readonly activity?:readonly UsageActivity[]
  readonly sampledAt: string
  readonly metricsAvailable: boolean
  readonly sessions: readonly UsageSession[]
  readonly runs: readonly RunUsageSummary[]
  readonly context: readonly {
    readonly projectId: string
    readonly projectName: string
    readonly prepared: ContextUsageTotals
    readonly transferred: ContextUsageTotals
    readonly omittedEstimatedTokens: null
  }[]
}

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
export interface UsageSnapshot {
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

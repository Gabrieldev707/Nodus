import type { RecoverySnapshot, RecoverySummary } from '@nodus/domain'
import type { EventBus } from '@nodus/events'

interface RecoveryCounts {
  readonly projectId: string | null
  readonly terminalSessions: number
  readonly browserSessions: number
  readonly runs: number
  readonly permissionRequests: number
  readonly checklistItems: number
}

interface RecoveryStore {
  beginStartup(startedAt: string): { readonly unclean: boolean; readonly epoch: number }
  recordSummary(epoch: number, summary: RecoverySummary): void
  markClean(epoch: number, cleanAt: string): void
  snapshot(): RecoverySnapshot | null
}

const emptyCounts = (): RecoveryCounts => ({ projectId: null, terminalSessions: 0, browserSessions: 0, runs: 0, permissionRequests: 0, checklistItems: 0 })

export class RecoveryService {
  private epoch: number | null = null
  private readonly clock: () => string

  constructor(private readonly d: { readonly store: RecoveryStore; readonly events: EventBus; readonly reconcile: () => RecoveryCounts; readonly clock?: () => string }) {
    this.clock = d.clock ?? (() => new Date().toISOString())
  }

  snapshot(): RecoverySnapshot | null { return this.d.store.snapshot() }

  start(): RecoverySummary {
    if (this.epoch !== null) throw new Error('Recovery epoch already started')
    const occurredAt = this.clock()
    const startup = this.d.store.beginStartup(occurredAt)
    this.epoch = startup.epoch
    const counts = startup.unclean ? this.d.reconcile() : emptyCounts()
    const recovered = Object.entries(counts).some(([key, value]) => key !== 'projectId' && typeof value === 'number' && value > 0)
    const summary: RecoverySummary = { recovered, terminalSessions: counts.terminalSessions, browserSessions: counts.browserSessions, runs: counts.runs, permissionRequests: counts.permissionRequests, checklistItems: counts.checklistItems, occurredAt }
    this.d.store.recordSummary(startup.epoch, summary)
    if (recovered && counts.projectId) void this.d.events.publish({ type: 'WORKSPACE_RECOVERED', occurredAt, payload: { projectId: counts.projectId, summary } })
    return summary
  }

  markClean(): void {
    if (this.epoch === null) throw new Error('Recovery epoch has not started')
    this.d.store.markClean(this.epoch, this.clock())
    this.epoch = null
  }
}

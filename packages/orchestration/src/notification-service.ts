import { createHash, randomUUID } from 'node:crypto'
import type {
  ExecutableChecklistItem, Handoff, Node, Note, NotificationCapabilities, NotificationDeepLink,
  NotificationPreferences, NotificationRecord, NotificationSeverity, NotificationSnapshot, Project, Run, RunResult, TerminalSession,
} from '@nodus/domain'
import { notificationPreferencesSchema } from '@nodus/domain'
import type { EventBus, EventType, NodusEvent } from '@nodus/events'

export interface NotificationPresentation {
  readonly notificationId: string
  readonly title: string
  readonly body: string
  readonly severity: NotificationSeverity
  readonly deepLink: NotificationDeepLink
  readonly silent: boolean
}

export interface NotificationPresentationPort {
  changed(record: NotificationRecord): void | Promise<void>
  toast(input: NotificationPresentation): void | Promise<void>
  native(input: NotificationPresentation): void | Promise<void>
}

export interface NotificationStore {
  project(record: NotificationRecord, source: Readonly<{ fingerprint: string; eventType: string; occurredAt: string }>, groupAfter: string): Readonly<{ record: NotificationRecord; created: boolean; grouped: boolean }>
  list(input: Readonly<{ projectId?: string | null; limit: number }>): NotificationRecord[]
  unreadCount(projectId?: string | null): number
  markRead(id: string, readAt: string): NotificationRecord
  markAllRead(projectId: string | null, readAt: string): number
  markPresented(id: string, presentedAt: string): NotificationRecord
  globalPreferences(): NotificationPreferences
  projectOverride(projectId: string): NotificationPreferences | null
  effectivePreferences(projectId: string): Readonly<{ source: 'GLOBAL' | 'PROJECT'; preferences: NotificationPreferences }>
  saveGlobalPreferences(value: NotificationPreferences, updatedAt: string): NotificationPreferences
  saveProjectOverride(projectId: string, value: NotificationPreferences, updatedAt: string): NotificationPreferences
  clearProjectOverride(projectId: string): boolean
}

type Category = keyof NotificationPreferences['categories'] | null
interface Projection {
  readonly severity: NotificationSeverity; readonly title: string; readonly body: string
  readonly groupKey: string; readonly category: Category; readonly presentable: boolean; readonly deepLink: NotificationDeepLink
}

const subscribed: readonly EventType[] = [
  'RUN_STARTED', 'RUN_WAITING', 'RUN_COMPLETED', 'RUN_FAILED', 'RUN_INTERRUPTED',
  'CHECKLIST_ITEM_STARTED', 'CHECKLIST_ITEM_COMPLETED', 'CHECKLIST_ITEM_BLOCKED',
  'VALIDATION_PASSED', 'VALIDATION_FAILED', 'PERMISSION_REQUESTED', 'WORKSPACE_RECOVERED', 'HANDOFF_FAILED', 'SESSION_FAILED', 'SESSION_ORPHANED',
]

const stable = (value: unknown): string => {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  if (value && typeof value === 'object') return `{${Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, child]) => `${JSON.stringify(key)}:${stable(child)}`).join(',')}}`
  return JSON.stringify(value)
}
const fingerprint = (event: NodusEvent) => createHash('sha256').update(`${event.type}\n${event.occurredAt}\n${stable(event.payload)}`).digest('hex')
const since = (timestamp: string, milliseconds: number) => new Date(Date.parse(timestamp) - milliseconds).toISOString()
const duration = (milliseconds: number) => milliseconds < 60_000 ? `${Math.max(0, Math.round(milliseconds / 1000))}s` : `${Math.max(1, Math.round(milliseconds / 60_000))}m`
const shortText = (value: string, maximum = 120) => value.length <= maximum ? value : `${value.slice(0, maximum - 1)}…`

export class NotificationService {
  private readonly createId: () => string
  private readonly clock: () => string
  private detachSubscriptions: (() => void)[] = []

  constructor(private readonly d: {
    readonly events: EventBus; readonly store: NotificationStore
    readonly projects: { get(id: string): Project | null }; readonly runs: { get(id: string): Run | null }
    readonly results: { getByRun(id: string): RunResult | null }; readonly terminals: { get(id: string): TerminalSession | null }
    readonly handoffs: { get(id: string): Handoff | null }; readonly checklist: { get(id: string): ExecutableChecklistItem | null }
    readonly notes: { get(id: string): Note | null }; readonly nodes: { get(id: string): Node | null }
    readonly workSessions: { forEntity(projectId: string, input: Readonly<{ runId: string | null; handoffId: string | null }>): string | null }
    readonly activity: { find(projectId: string, eventType: string, occurredAt: string, entityId: string | null): string | null }
    readonly presentation: NotificationPresentationPort; readonly capabilities: NotificationCapabilities
    readonly createId?: () => string; readonly clock?: () => string
  }) {
    this.createId = d.createId ?? randomUUID
    this.clock = d.clock ?? (() => new Date().toISOString())
  }

  attach(): void {
    if (this.detachSubscriptions.length) return
    this.detachSubscriptions = subscribed.map(type => this.d.events.subscribe(type, event => this.onEvent(event as NodusEvent)))
  }
  detach(): void { for (const detach of this.detachSubscriptions.splice(0)) detach() }

  snapshot(projectId?: string | null): NotificationSnapshot {
    const scope = projectId ?? null
    const globalPreferences = this.d.store.globalPreferences()
    const projectOverride = scope ? this.d.store.projectOverride(scope) : null
    return {
      notifications: this.d.store.list({ projectId: scope, limit: 200 }).map(record => this.sanitize(record)),
      unreadCount: this.d.store.unreadCount(scope),
      effective: scope && projectOverride ? { source: 'PROJECT', preferences: projectOverride } : { source: 'GLOBAL', preferences: globalPreferences },
      globalPreferences, projectOverride, capabilities: this.d.capabilities,
    }
  }
  markRead(id: string): NotificationRecord { return this.d.store.markRead(id, this.clock()) }
  markAllRead(projectId: string | null): number { return this.d.store.markAllRead(projectId, this.clock()) }
  saveGlobalPreferences(value: NotificationPreferences): NotificationPreferences { return this.d.store.saveGlobalPreferences(notificationPreferencesSchema.parse(value), this.clock()) }
  saveProjectOverride(projectId: string, value: NotificationPreferences): NotificationPreferences {
    if (!this.d.projects.get(projectId)) throw new Error('Notification project not found')
    return this.d.store.saveProjectOverride(projectId, notificationPreferencesSchema.parse(value), this.clock())
  }
  clearProjectOverride(projectId: string): boolean { return this.d.store.clearProjectOverride(projectId) }

  private async onEvent(event: NodusEvent): Promise<void> {
    const projection = this.project(event)
    if (!projection) return
    const source = { fingerprint: fingerprint(event), eventType: event.type, occurredAt: event.occurredAt }
    const record: NotificationRecord = {
      id: this.createId(), projectId: event.payload.projectId, severity: projection.severity,
      title: projection.title, body: projection.body, readAt: null, groupKey: projection.groupKey, groupCount: 1,
      deepLink: projection.deepLink, sourceEventType: event.type, sourceEventFingerprint: source.fingerprint,
      sourceEventAvailable: true, occurredAt: event.occurredAt, updatedAt: event.occurredAt, presentedAt: null,
    }
    const result = this.d.store.project(record, source, since(event.occurredAt, 5 * 60_000))
    if (!result.created && !result.grouped) return
    try { await this.d.presentation.changed(result.record) } catch { /* Center refresh delivery is noncritical. */ }
    if (!projection.presentable || result.record.presentedAt) return
    const effective = this.d.store.effectivePreferences(result.record.projectId).preferences
    if (!this.allowed(projection, effective, event.occurredAt)) return
    const input: NotificationPresentation = {
      notificationId: result.record.id, title: result.record.title, body: result.record.body,
      severity: result.record.severity, deepLink: result.record.deepLink, silent: !effective.sound,
    }
    let delivered = false
    if (effective.deliveryMode === 'IN_APP' || effective.deliveryMode === 'SYSTEM') {
      try { await this.d.presentation.toast(input); delivered = true } catch { /* Toast failure cannot affect Core truth. */ }
    }
    if (effective.deliveryMode === 'SYSTEM' && this.d.capabilities.nativeSupported) {
      try { await this.d.presentation.native(input); delivered = true } catch { /* Native failure cannot affect Core truth. */ }
    }
    if (delivered) this.d.store.markPresented(result.record.id, this.clock())
  }

  private allowed(projection: Projection, preferences: NotificationPreferences, occurredAt: string): boolean {
    if (preferences.deliveryMode === 'OFF') return false
    if (preferences.mutedUntil && Date.parse(preferences.mutedUntil) > Date.parse(occurredAt)) return false
    if (projection.category && !preferences.categories[projection.category]) return false
    return preferences.importance !== 'IMPORTANT_ONLY' || ['warning', 'error', 'action-required'].includes(projection.severity)
  }

  private project(event: NodusEvent): Projection | null {
    const project = this.d.projects.get(event.payload.projectId)
    if (!project) return null
    const entity = this.entity(event)
    const deepLink = this.link(event, entity)
    const run = entity.runId ? this.d.runs.get(entity.runId) : null
    const result = entity.runId ? this.d.results.getByRun(entity.runId) : null
    const adapter = run?.adapterId ? run.adapterId.charAt(0).toUpperCase() + run.adapterId.slice(1) : 'Run'
    const resultBody = result ? `${project.name} · ${result.changedFiles.length > 0 || run?.metadata['gitObservationAvailable'] === true ? `${result.changedFiles.length} file${result.changedFiles.length === 1 ? '' : 's'} changed` : 'changes not observed'} · ${duration(result.durationMs)}` : project.name
    switch (event.type) {
      case 'RUN_STARTED': return { severity: 'informational', title: `${adapter} started`, body: project.name, groupKey: `run:${event.payload.runId}`, category: null, presentable: false, deepLink }
      case 'RUN_WAITING': return { severity: 'action-required', title: `${adapter} is waiting`, body: `${project.name} · input required`, groupKey: `run:${event.payload.runId}`, category: 'waitingActionRequired', presentable: true, deepLink }
      case 'RUN_COMPLETED': return { severity: 'success', title: `${adapter} completed`, body: resultBody, groupKey: `run:${event.payload.runId}`, category: 'runCompleted', presentable: true, deepLink }
      case 'RUN_FAILED': return { severity: 'error', title: `${adapter} failed`, body: `${project.name} · ${shortText(event.payload.reason)}`, groupKey: `run:${event.payload.runId}`, category: 'runFailed', presentable: true, deepLink }
      case 'RUN_INTERRUPTED': return { severity: 'warning', title: `${adapter} interrupted`, body: project.name, groupKey: `run:${event.payload.runId}`, category: 'runFailed', presentable: true, deepLink }
      case 'VALIDATION_PASSED': return { severity: 'success', title: 'Validation passed', body: resultBody, groupKey: `run:${event.payload.runId}`, category: 'runCompleted', presentable: true, deepLink }
      case 'VALIDATION_FAILED': return { severity: 'error', title: 'Validation failed', body: `${project.name} · ${shortText(event.payload.reason)}`, groupKey: `run:${event.payload.runId}`, category: 'runFailed', presentable: true, deepLink }
      case 'CHECKLIST_ITEM_STARTED': return { severity: 'informational', title: 'Checklist item started', body: `${project.name} · ${shortText(this.d.checklist.get(event.payload.itemId)?.text ?? 'Executable item')}`, groupKey: entity.runId ? `run:${entity.runId}` : `checklist:${event.payload.itemId}`, category: null, presentable: false, deepLink }
      case 'CHECKLIST_ITEM_COMPLETED': return { severity: 'success', title: 'Checklist item completed', body: `${project.name} · ${shortText(this.d.checklist.get(event.payload.itemId)?.text ?? 'Executable item')}`, groupKey: `run:${event.payload.runId}`, category: 'runCompleted', presentable: true, deepLink }
      case 'CHECKLIST_ITEM_BLOCKED': return { severity: 'action-required', title: 'Checklist item blocked', body: `${project.name} · ${shortText(event.payload.reason)}`, groupKey: `checklist:${event.payload.itemId}`, category: 'checklistBlocked', presentable: true, deepLink }
      case 'PERMISSION_REQUESTED': return { severity: 'action-required', title: 'Permission required', body: `${project.name} · open request`, groupKey: `permission:${event.payload.permissionRequestId}`, category: 'permissionRequests', presentable: true, deepLink }
      case 'WORKSPACE_RECOVERED': return { severity: 'warning', title: 'Workspace recovered', body: `${project.name} · ${event.payload.summary.runs} task(s) reconciled`, groupKey: `recovery:${event.occurredAt}`, category: 'waitingActionRequired', presentable: true, deepLink }
      case 'HANDOFF_FAILED': return { severity: 'error', title: 'Handoff failed', body: `${project.name} · ${shortText(event.payload.reason)}`, groupKey: `handoff:${event.payload.handoffId}`, category: 'runFailed', presentable: true, deepLink }
      case 'SESSION_FAILED': return { severity: 'error', title: 'Session failed', body: `${project.name} · ${shortText(event.payload.reason)}`, groupKey: `session:${event.payload.sessionId}`, category: 'runFailed', presentable: true, deepLink }
      case 'SESSION_ORPHANED': return { severity: 'warning', title: 'Session interrupted by restart', body: project.name, groupKey: `session:${event.payload.sessionId}`, category: 'waitingActionRequired', presentable: true, deepLink }
      default: return null
    }
  }

  private entity(event: NodusEvent): { runId: string | null; handoffId: string | null; terminalSessionId: string | null; noteId: string | null; checklistItemId: string | null; permissionRequestId: string | null; entityId: string | null } {
    const payload = event.payload as Readonly<Record<string, unknown>>
    const checklistItemId = typeof payload['itemId'] === 'string' ? payload['itemId'] : null
    const item = checklistItemId ? this.d.checklist.get(checklistItemId) : null
    const runId = typeof payload['runId'] === 'string' ? payload['runId'] : item?.runId ?? null
    const run = runId ? this.d.runs.get(runId) : null
    const handoffId = typeof payload['handoffId'] === 'string' ? payload['handoffId'] : run?.handoffId ?? item?.handoffId ?? null
    const terminalSessionId = typeof payload['sessionId'] === 'string' ? payload['sessionId'] : run?.terminalSessionId ?? null
    const noteId = typeof payload['noteId'] === 'string' ? payload['noteId'] : item?.noteId ?? null
    const permissionRequestId = typeof payload['permissionRequestId'] === 'string' ? payload['permissionRequestId'] : null
    const entityId = event.type.startsWith('CHECKLIST_') ? checklistItemId
      : event.type.startsWith('PERMISSION_') ? permissionRequestId
        : event.type === 'WORKSPACE_RECOVERED' ? event.payload.projectId
        : event.type.startsWith('HANDOFF_') ? handoffId
          : event.type.startsWith('SESSION_') ? terminalSessionId
            : runId
    return { runId, handoffId, terminalSessionId, noteId, checklistItemId, permissionRequestId, entityId }
  }

  private link(event: NodusEvent, entity: ReturnType<NotificationService['entity']>): NotificationDeepLink {
    const terminal = entity.terminalSessionId ? this.d.terminals.get(entity.terminalSessionId) : null
    const note = entity.noteId ? this.d.notes.get(entity.noteId) : null
    let conversationId: string | null = null, handoffId = entity.handoffId
    const visited = new Set<string>()
    while (handoffId && visited.size < 100 && !visited.has(handoffId)) {
      visited.add(handoffId)
      const handoff = this.d.handoffs.get(handoffId)
      if (!handoff || handoff.projectId !== event.payload.projectId) break
      if (handoff.source.kind === 'CONVERSATION') { conversationId = handoff.source.id; break }
      handoffId = handoff.source.kind === 'HANDOFF' ? handoff.source.id : null
    }
    const candidateNodeId = conversationId ?? terminal?.nodeId ?? note?.nodeId ?? null
    const node = candidateNodeId ? this.d.nodes.get(candidateNodeId) : null
    const workSessionId = this.d.workSessions.forEntity(event.payload.projectId, { runId: entity.runId, handoffId: entity.handoffId })
    return {
      projectId: event.payload.projectId, workSessionId, nodeId: node?.projectId === event.payload.projectId ? node.id : null,
      runId: entity.runId, terminalSessionId: entity.terminalSessionId, handoffId: entity.handoffId,
      noteId: entity.noteId, checklistItemId: entity.checklistItemId, permissionRequestId: entity.permissionRequestId,
      activityEventId: this.d.activity.find(event.payload.projectId, event.type, event.occurredAt, entity.entityId),
      fallback: node ? 'PROJECT' : 'HISTORICAL',
    }
  }

  private sanitize(record: NotificationRecord): NotificationRecord {
    const node = record.deepLink.nodeId ? this.d.nodes.get(record.deepLink.nodeId) : null
    if (!record.deepLink.nodeId || node?.projectId === record.projectId) return record
    return { ...record, deepLink: { ...record.deepLink, nodeId: null, fallback: 'HISTORICAL' } }
  }
}

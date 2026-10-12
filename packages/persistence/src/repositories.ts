import type {
  ActivityEvent,
  BrowserObservation,
  BrowserPolicy,
  BrowserSession,
  Diagram,
  FileSelection,
  Handoff,
  HandoffContextItem,
  Connection,
  Node,
  Note,
  Project,
  ResourceSample,
  Run,
  RunResult,
  Source,
  RunStatus,
  TerminalSession,
  TerminalSessionStatus,
  ExecutionProfile,
  ExecutableNoteConfig,
  ExecutableChecklistItem,
  NotificationPreferences,
  NotificationRecord,
} from '@nodus/domain'
import { defaultNotificationPreferences, notificationDeepLinkSchema, notificationPreferencesSchema, notificationSeveritySchema, transitionHandoff, transitionRun } from '@nodus/domain'
import { and, asc, desc, eq, gte, inArray, isNull } from 'drizzle-orm'

import type { NodusOrm } from './database.js'
import {
  activityEvents,
  browserObservations,
  browserPolicies,
  browserSessions,
  connections,
  diagrams,
  fileSelections,
  handoffContextItems,
  handoffs,
  nodes,
  notes,
  projects,
  resourceSamples,
  runResults,
  runs,
  sources,
  terminalSessions,
  executionProfiles,
  executableNoteConfigs,
  executableChecklistItems,
  notifications,
  notificationSources,
  notificationSettings,
} from './schema.js'

type StoredNotification = typeof notifications.$inferSelect
function restoreNotification(row: StoredNotification, sourceAvailable: boolean): NotificationRecord {
  const eventType = row.sourceEventType.trim() || 'UNKNOWN'
  const severity = notificationSeveritySchema.safeParse(row.severity)
  const deepLink = notificationDeepLinkSchema.safeParse(row.deepLink)
  return {
    ...row,
    severity: severity.success ? severity.data : 'warning',
    sourceEventType: eventType,
    sourceEventAvailable: sourceAvailable && eventType !== 'UNKNOWN',
    deepLink: deepLink.success ? deepLink.data : {
      projectId: row.projectId, workSessionId: null, nodeId: null, runId: null, terminalSessionId: null,
      handoffId: null, noteId: null, checklistItemId: null, permissionRequestId: null,
      activityEventId: null, fallback: 'HISTORICAL',
    },
  }
}

export class NotificationRepository {
  constructor(private readonly db: NodusOrm) {}

  project(record: NotificationRecord, source: Readonly<{ fingerprint: string; eventType: string; occurredAt: string }>, groupAfter: string): Readonly<{ record: NotificationRecord; created: boolean; grouped: boolean }> {
    return this.db.transaction(() => {
      const seen = this.db.select().from(notificationSources).where(eq(notificationSources.fingerprint, source.fingerprint)).get()
      if (seen) {
        const existing = this.get(seen.notificationId)
        if (!existing) throw new Error('Notification source points to missing notification')
        return { record: existing, created: false, grouped: false }
      }
      const group = this.db.select().from(notifications).where(and(
        eq(notifications.projectId, record.projectId), eq(notifications.groupKey, record.groupKey), gte(notifications.updatedAt, groupAfter),
      )).orderBy(desc(notifications.updatedAt), desc(notifications.id)).limit(1).get()
      if (group) {
        this.db.update(notifications).set({
          severity: record.severity, title: record.title, body: record.body, readAt: null,
          groupCount: group.groupCount + 1, deepLink: record.deepLink,
          sourceEventType: source.eventType, sourceEventFingerprint: source.fingerprint, updatedAt: record.updatedAt,
        }).where(eq(notifications.id, group.id)).run()
        this.db.insert(notificationSources).values({ ...source, notificationId: group.id }).run()
        return { record: this.get(group.id)!, created: false, grouped: true }
      }
      const { sourceEventAvailable, ...stored } = record
      void sourceEventAvailable
      this.db.insert(notifications).values(stored).run()
      this.db.insert(notificationSources).values({ ...source, notificationId: record.id }).run()
      return { record: this.get(record.id)!, created: true, grouped: false }
    })
  }

  get(id: string): NotificationRecord | null {
    const row = this.db.select().from(notifications).where(eq(notifications.id, id)).get()
    if (!row) return null
    const source = this.db.select().from(notificationSources).where(eq(notificationSources.fingerprint, row.sourceEventFingerprint)).get()
    return restoreNotification(row, Boolean(source && source.eventType === row.sourceEventType))
  }

  list(input: Readonly<{ projectId?: string | null; limit: number }>): NotificationRecord[] {
    if (!Number.isSafeInteger(input.limit) || input.limit < 1 || input.limit > 500) throw new Error('Notification limit must be between 1 and 500')
    const rows = input.projectId
      ? this.db.select().from(notifications).where(eq(notifications.projectId, input.projectId)).orderBy(desc(notifications.updatedAt), desc(notifications.id)).limit(input.limit).all()
      : this.db.select().from(notifications).orderBy(desc(notifications.updatedAt), desc(notifications.id)).limit(input.limit).all()
    return rows.map(row => {
      const source = this.db.select().from(notificationSources).where(eq(notificationSources.fingerprint, row.sourceEventFingerprint)).get()
      return restoreNotification(row, Boolean(source && source.eventType === row.sourceEventType))
    })
  }

  sourceCount(notificationId: string): number { return this.db.select().from(notificationSources).where(eq(notificationSources.notificationId, notificationId)).all().length }

  unreadCount(projectId?: string | null): number {
    return (projectId
      ? this.db.select({ id: notifications.id }).from(notifications).where(and(eq(notifications.projectId, projectId), isNull(notifications.readAt))).all()
      : this.db.select({ id: notifications.id }).from(notifications).where(isNull(notifications.readAt)).all()).length
  }

  markRead(id: string, readAt: string): NotificationRecord {
    if (!this.db.update(notifications).set({ readAt }).where(eq(notifications.id, id)).run().changes) throw new Error('Notification not found')
    return this.get(id)!
  }

  markAllRead(projectId: string | null, readAt: string): number {
    const where = projectId ? and(eq(notifications.projectId, projectId), isNull(notifications.readAt)) : isNull(notifications.readAt)
    return Number(this.db.update(notifications).set({ readAt }).where(where).run().changes)
  }

  markPresented(id: string, presentedAt: string): NotificationRecord {
    if (!this.db.update(notifications).set({ presentedAt }).where(eq(notifications.id, id)).run().changes) throw new Error('Notification not found')
    return this.get(id)!
  }

  globalPreferences(): NotificationPreferences {
    return this.readPreferences('GLOBAL') ?? defaultNotificationPreferences()
  }
  projectOverride(projectId: string): NotificationPreferences | null {
    return this.readPreferences(`PROJECT:${projectId}`)
  }
  private readPreferences(scopeKey: string): NotificationPreferences | null {
    try {
      const row = this.db.select().from(notificationSettings).where(eq(notificationSettings.scopeKey, scopeKey)).get()
      const parsed = notificationPreferencesSchema.safeParse(row?.value)
      return parsed.success ? parsed.data : null
    } catch (error) {
      if (error instanceof SyntaxError) return null
      throw error
    }
  }
  effectivePreferences(projectId: string): Readonly<{ source: 'GLOBAL' | 'PROJECT'; preferences: NotificationPreferences }> {
    const override = this.projectOverride(projectId)
    return override ? { source: 'PROJECT', preferences: override } : { source: 'GLOBAL', preferences: this.globalPreferences() }
  }
  saveGlobalPreferences(value: NotificationPreferences, updatedAt: string): NotificationPreferences {
    const parsed = notificationPreferencesSchema.parse(value)
    this.db.insert(notificationSettings).values({ scopeKey: 'GLOBAL', projectId: null, value: parsed, updatedAt }).onConflictDoUpdate({ target: notificationSettings.scopeKey, set: { value: parsed, updatedAt } }).run()
    return parsed
  }
  saveProjectOverride(projectId: string, value: NotificationPreferences, updatedAt: string): NotificationPreferences {
    const parsed = notificationPreferencesSchema.parse(value)
    this.db.insert(notificationSettings).values({ scopeKey: `PROJECT:${projectId}`, projectId, value: parsed, updatedAt }).onConflictDoUpdate({ target: notificationSettings.scopeKey, set: { value: parsed, updatedAt } }).run()
    return parsed
  }
  clearProjectOverride(projectId: string): boolean { return Number(this.db.delete(notificationSettings).where(eq(notificationSettings.scopeKey, `PROJECT:${projectId}`)).run().changes) === 1 }
}

export class ProjectRepository {
  constructor(private readonly db: NodusOrm) {}

  insert(project: Project): void {
    this.db.insert(projects).values(project).run()
  }

  get(id: string): Project | null {
    return this.db.select().from(projects).where(eq(projects.id, id)).get() ?? null
  }

  list(): Project[] {
    return this.db.select().from(projects).orderBy(asc(projects.createdAt), asc(projects.id)).all()
  }
}

export class BrowserSessionRepository {
  constructor(private readonly database: NodusOrm) {}
  insert(session: BrowserSession): void { this.database.insert(browserSessions).values(session).run() }
  get(id: string): BrowserSession | null { return this.database.select().from(browserSessions).where(eq(browserSessions.id, id)).get() ?? null }
  listByProject(projectId: string): BrowserSession[] {
    return this.database.select().from(browserSessions).where(eq(browserSessions.projectId, projectId)).orderBy(asc(browserSessions.createdAt), asc(browserSessions.id)).all()
  }
  update(session: BrowserSession): void {
    const result = this.database.update(browserSessions).set({ status: session.status, currentUrl: session.currentUrl, updatedAt: session.updatedAt })
      .where(and(eq(browserSessions.id, session.id), eq(browserSessions.projectId, session.projectId))).run()
    if (!result.changes) throw new Error('Browser session not found in project')
  }
  markLiveAsStopped(updatedAt: string): number {
    return Number(this.database.update(browserSessions).set({ status: 'STOPPED', updatedAt })
      .where(inArray(browserSessions.status, ['CREATED', 'ACTIVE', 'IDLE'])).run().changes)
  }
}

export class BrowserPolicyRepository {
  constructor(private readonly database: NodusOrm) {}
  insert(policy: BrowserPolicy): void { this.database.insert(browserPolicies).values(policy).run() }
  get(sessionId: string): BrowserPolicy | null {
    return this.database.select().from(browserPolicies).where(eq(browserPolicies.sessionId, sessionId)).get() ?? null
  }
}

export class BrowserObservationRepository {
  constructor(private readonly database: NodusOrm) {}
  insert(observation: BrowserObservation): void {
    const { text, ...metadata } = observation
    this.database.insert(browserObservations).values({ ...metadata, content: text }).run()
  }
  listBySession(projectId: string, sessionId: string): BrowserObservation[] {
    return this.database.select().from(browserObservations)
      .where(and(eq(browserObservations.projectId, projectId), eq(browserObservations.sessionId, sessionId)))
      .orderBy(asc(browserObservations.observedAt), asc(browserObservations.id)).all()
      .map(({ content, ...metadata }) => ({ ...metadata, text: content }))
  }
}

export class NodeRepository {
  constructor(private readonly db: NodusOrm) {}

  insert(node: Node): void { this.db.insert(nodes).values(node).run() }

  updateConfiguration(id: string, projectId: string, configuration: Node['configuration'], updatedAt: string): void {
    const result = this.db.update(nodes).set({ configuration, updatedAt }).where(and(eq(nodes.id, id), eq(nodes.projectId, projectId))).run()
    if (Number(result.changes) !== 1) throw new Error('Canvas node not found in project')
  }

  get(id: string): Node | null {
    return this.db.select().from(nodes).where(eq(nodes.id, id)).get() as Node | undefined ?? null
  }

  listByProject(projectId: string): Node[] {
    return this.db.select().from(nodes).where(eq(nodes.projectId, projectId))
      .orderBy(asc(nodes.createdAt), asc(nodes.id)).all() as Node[]
  }

  updateGeometry(
    id: string,
    projectId: string,
    position: Node['position'],
    size: Node['size'],
    updatedAt: string,
  ): Node {
    const result = this.db.update(nodes).set({ position, size, updatedAt })
      .where(and(eq(nodes.id, id), eq(nodes.projectId, projectId))).run()
    if (Number(result.changes) !== 1) throw new Error(`Canvas node not found in project: ${id}`)
    const updated = this.get(id)
    if (!updated) throw new Error(`Canvas node disappeared after update: ${id}`)
    return updated
  }
}

export class ConnectionRepository {
  constructor(private readonly db: NodusOrm) {}

  updateSettings(id: string, projectId: string, contextPolicy: Connection['contextPolicy'], updatedAt: string): Connection {
    const result = this.db.update(connections).set({ contextPolicy, updatedAt })
      .where(and(eq(connections.id, id), eq(connections.projectId, projectId))).run()
    if (Number(result.changes) !== 1) throw new Error('Canvas connection not found in project')
    return this.get(id)!
  }

  insert(connection: Connection): void { this.db.insert(connections).values(connection).run() }

  remove(id: string, projectId: string): boolean {
    const result = this.db.delete(connections).where(and(eq(connections.id, id), eq(connections.projectId, projectId))).run()
    return Number(result.changes) === 1
  }

  get(id: string): Connection | null {
    return this.db.select().from(connections).where(eq(connections.id, id)).get() as Connection | undefined ?? null
  }

  listByProject(projectId: string): Connection[] {
    return this.db.select().from(connections).where(eq(connections.projectId, projectId))
      .orderBy(asc(connections.createdAt), asc(connections.id)).all() as Connection[]
  }
}

export class FileSelectionRepository {
  constructor(private readonly db: NodusOrm) {}

  insert(selection: FileSelection): void { this.db.insert(fileSelections).values(selection).run() }

  remove(projectId: string, nodeId: string, path: string): boolean {
    const result = this.db.delete(fileSelections).where(and(
      eq(fileSelections.projectId, projectId), eq(fileSelections.nodeId, nodeId), eq(fileSelections.path, path),
    )).run()
    return Number(result.changes) === 1
  }

  list(projectId: string, nodeId: string): FileSelection[] {
    return this.db.select().from(fileSelections).where(and(
      eq(fileSelections.projectId, projectId), eq(fileSelections.nodeId, nodeId),
    )).orderBy(asc(fileSelections.path), asc(fileSelections.id)).all()
  }
}

export class NoteRepository {
  constructor(private readonly db: NodusOrm) {}

  insert(note: Note): void { this.db.insert(notes).values(note).run() }

  get(id: string): Note | null {
    return this.db.select().from(notes).where(eq(notes.id, id)).get() ?? null
  }

  getByNode(projectId: string, nodeId: string): Note | null {
    return this.db.select().from(notes).where(and(eq(notes.projectId, projectId), eq(notes.nodeId, nodeId))).get() ?? null
  }

  updateMarkdown(id: string, projectId: string, markdown: string, expectedVersion: number, updatedAt: string): Note {
    const result = this.db.update(notes).set({ markdown, version: expectedVersion + 1, updatedAt }).where(and(
      eq(notes.id, id), eq(notes.projectId, projectId), eq(notes.version, expectedVersion),
    )).run()
    if (Number(result.changes) !== 1) throw new Error(`Note version conflict: ${id}`)
    const updated = this.get(id)
    if (!updated) throw new Error(`Note disappeared after update: ${id}`)
    return updated
  }
}

export class ExecutionProfileRepository {
  constructor(private readonly db: NodusOrm) {}
  insert(profile: ExecutionProfile): void { this.db.insert(executionProfiles).values(profile).run() }
  insertDefault(profile: ExecutionProfile): void {
    this.db.transaction(tx => {
      tx.update(executionProfiles).set({ isDefault: false }).where(eq(executionProfiles.projectId, profile.projectId)).run()
      tx.insert(executionProfiles).values(profile).run()
    })
  }
  get(id: string): ExecutionProfile | null { return this.db.select().from(executionProfiles).where(eq(executionProfiles.id, id)).get() ?? null }
  list(projectId: string): ExecutionProfile[] { return this.db.select().from(executionProfiles).where(eq(executionProfiles.projectId, projectId)).orderBy(asc(executionProfiles.createdAt), asc(executionProfiles.id)).all() }
  clearDefault(projectId: string): void { this.db.update(executionProfiles).set({ isDefault: false }).where(eq(executionProfiles.projectId, projectId)).run() }
  delete(id: string, projectId: string): boolean { return Number(this.db.delete(executionProfiles).where(and(eq(executionProfiles.id, id), eq(executionProfiles.projectId, projectId))).run().changes) === 1 }
  update(profile: ExecutionProfile, expectedVersion: number): ExecutionProfile {
    const result = this.db.update(executionProfiles).set({ name: profile.name, kind: profile.kind, executorId: profile.executorId,
      model: profile.model, reasoningMode: profile.reasoningMode, sandboxMode: profile.sandboxMode, permissionMode: profile.permissionMode,
      isDefault: profile.isDefault, version: profile.version, updatedAt: profile.updatedAt,
    }).where(and(eq(executionProfiles.id, profile.id), eq(executionProfiles.projectId, profile.projectId), eq(executionProfiles.version, expectedVersion))).run()
    if (Number(result.changes) !== 1) throw new Error(`Execution profile version conflict: ${profile.id}`)
    return this.get(profile.id)!
  }
  updateDefault(profile: ExecutionProfile, expectedVersion: number): ExecutionProfile {
    this.db.transaction(tx => {
      const current = tx.select({ version: executionProfiles.version }).from(executionProfiles)
        .where(and(eq(executionProfiles.id, profile.id), eq(executionProfiles.projectId, profile.projectId))).get()
      if (!current || current.version !== expectedVersion) throw new Error(`Execution profile version conflict: ${profile.id}`)
      tx.update(executionProfiles).set({ isDefault: false }).where(eq(executionProfiles.projectId, profile.projectId)).run()
      const result = tx.update(executionProfiles).set({ name: profile.name, kind: profile.kind, executorId: profile.executorId,
        model: profile.model, reasoningMode: profile.reasoningMode, sandboxMode: profile.sandboxMode, permissionMode: profile.permissionMode,
        isDefault: true, version: profile.version, updatedAt: profile.updatedAt,
      }).where(and(eq(executionProfiles.id, profile.id), eq(executionProfiles.projectId, profile.projectId), eq(executionProfiles.version, expectedVersion))).run()
      if (Number(result.changes) !== 1) throw new Error(`Execution profile version conflict: ${profile.id}`)
    })
    return this.get(profile.id)!
  }
}

export class ExecutableNoteRepository {
  constructor(private readonly db: NodusOrm) {}
  getItem(id: string): ExecutableChecklistItem | null { return this.db.select().from(executableChecklistItems).where(eq(executableChecklistItems.id, id)).get() ?? null }
  getConfig(noteId: string): ExecutableNoteConfig | null { return this.db.select().from(executableNoteConfigs).where(eq(executableNoteConfigs.noteId, noteId)).get() ?? null }
  saveConfig(config: ExecutableNoteConfig): ExecutableNoteConfig { this.db.insert(executableNoteConfigs).values(config).onConflictDoUpdate({ target: executableNoteConfigs.noteId, set: { enabled: config.enabled, profileId: config.profileId, advancePolicy: config.advancePolicy, updatedAt: config.updatedAt } }).run(); return this.getConfig(config.noteId)! }
  listItems(noteId: string, includeInactive = false): ExecutableChecklistItem[] { const query = includeInactive ? eq(executableChecklistItems.noteId, noteId) : and(eq(executableChecklistItems.noteId, noteId), eq(executableChecklistItems.active, true)); return this.db.select().from(executableChecklistItems).where(query).orderBy(asc(executableChecklistItems.ordinal), asc(executableChecklistItems.id)).all() }
  listRunning(projectId: string): ExecutableChecklistItem[] { return this.db.select().from(executableChecklistItems).where(and(eq(executableChecklistItems.projectId, projectId), eq(executableChecklistItems.status, 'RUNNING'))).orderBy(asc(executableChecklistItems.updatedAt), asc(executableChecklistItems.id)).all() }
  listByProject(projectId: string, includeInactive = true): ExecutableChecklistItem[] { const query = includeInactive ? eq(executableChecklistItems.projectId, projectId) : and(eq(executableChecklistItems.projectId, projectId), eq(executableChecklistItems.active, true)); return this.db.select().from(executableChecklistItems).where(query).orderBy(asc(executableChecklistItems.updatedAt), asc(executableChecklistItems.id)).all() }
  insertItem(item: ExecutableChecklistItem): void { this.db.insert(executableChecklistItems).values(item).run() }
  updateItem(item: ExecutableChecklistItem): ExecutableChecklistItem { this.db.update(executableChecklistItems).set({ ordinal: item.ordinal, text: item.text, status: item.status, active: item.active, runId: item.runId, handoffId: item.handoffId, lastReason: item.lastReason, updatedAt: item.updatedAt }).where(eq(executableChecklistItems.id, item.id)).run(); return this.db.select().from(executableChecklistItems).where(eq(executableChecklistItems.id, item.id)).get()! }
}

export class DiagramRepository {
  constructor(private readonly db: NodusOrm) {}

  insert(diagram: Diagram): void { this.db.insert(diagrams).values({ ...diagram, formatVersion: diagram.formatVersion ?? 1 }).run() }

  get(id: string): Diagram | null {
    return this.db.select().from(diagrams).where(eq(diagrams.id, id)).get() as Diagram | undefined ?? null
  }

  getByNode(projectId: string, nodeId: string): Diagram | null {
    return this.db.select().from(diagrams).where(and(eq(diagrams.projectId, projectId), eq(diagrams.nodeId, nodeId)))
      .get() as Diagram | undefined ?? null
  }

  update(diagram: Diagram, expectedVersion: number): Diagram {
    const result = this.db.update(diagrams).set({
      title: diagram.title, elements: diagram.elements, edges: diagram.edges,
      formatVersion: diagram.formatVersion ?? 1,
      version: diagram.version, updatedAt: diagram.updatedAt,
    }).where(and(
      eq(diagrams.id, diagram.id), eq(diagrams.projectId, diagram.projectId), eq(diagrams.version, expectedVersion),
    )).run()
    if (Number(result.changes) !== 1) throw new Error(`Diagram version conflict: ${diagram.id}`)
    const updated = this.get(diagram.id)
    if (!updated) throw new Error(`Diagram disappeared after update: ${diagram.id}`)
    return updated
  }
}

export class SourceRepository {
  constructor(private readonly db: NodusOrm) {}
  /** Cheap session-list projection: never materialize captured payloads. */
  listHeadersByProject(projectId: string): Pick<Source,'id' | 'type' | 'locator'>[] {
    return this.db.select({id:sources.id,type:sources.type,locator:sources.locator}).from(sources).where(eq(sources.projectId,projectId)).orderBy(asc(sources.createdAt),asc(sources.id)).all()
  }

  insert(source: Source): void {
    const existing = this.db.select({ id: sources.id }).from(sources).where(and(
      eq(sources.projectId, source.projectId), eq(sources.identityKey, source.identityKey),
    )).get()
    if (existing) throw new Error('Duplicate Source identity in project')
    try { this.db.insert(sources).values(source).run() }
    catch (error) {
      if (error instanceof Error && /UNIQUE constraint failed: sources\.project_id, sources\.identity_key/u.test(error.message)) {
        throw new Error('Duplicate Source identity in project', { cause: error })
      }
      throw error
    }
  }

  get(id: string): Source | null {
    return this.db.select().from(sources).where(eq(sources.id, id)).get() as Source | undefined ?? null
  }

  listByProject(projectId: string): Source[] {
    return this.db.select().from(sources).where(eq(sources.projectId, projectId))
      .orderBy(asc(sources.createdAt), asc(sources.id)).all() as Source[]
  }

  setSelected(id: string, projectId: string, selected: boolean, updatedAt: string): Source {
    const result = this.db.update(sources).set({ selected, updatedAt }).where(and(eq(sources.id, id), eq(sources.projectId, projectId))).run()
    if (Number(result.changes) !== 1) throw new Error('Source not found in project')
    return this.get(id)!
  }

  remove(id: string, projectId: string): boolean {
    return Number(this.db.delete(sources).where(and(eq(sources.id, id), eq(sources.projectId, projectId))).run().changes) === 1
  }
}

export class RunRepository {
  constructor(private readonly db: NodusOrm) {}

  insert(run: Run): void {
    this.db.insert(runs).values(run).run()
  }

  get(id: string): Run | null {
    return this.db.select().from(runs).where(eq(runs.id, id)).get() ?? null
  }

  updateMetadata(id: string, metadata: Readonly<Record<string, unknown>>, updatedAt: string): void {
    const current = this.get(id)
    if (!current) throw new Error(`Run not found: ${id}`)
    this.db.update(runs).set({ metadata: { ...current.metadata, ...metadata }, updatedAt }).where(eq(runs.id, id)).run()
  }

  updateStatus(id: string, next: RunStatus, updatedAt: string): Run {
    const current = this.get(id)
    if (!current) throw new Error(`Run not found: ${id}`)
    transitionRun(current.status, next)
    this.db.update(runs).set({ status: next, updatedAt }).where(eq(runs.id, id)).run()
    const updated = this.get(id)
    if (!updated) throw new Error(`Run disappeared after update: ${id}`)
    return updated
  }

  updateLifecycle(
    id: string,
    next: RunStatus,
    updatedAt: string,
    patch: Readonly<Pick<Run, 'startedAt' | 'completedAt' | 'exitCode'>>,
  ): Run {
    const current = this.get(id)
    if (!current) throw new Error(`Run not found: ${id}`)
    transitionRun(current.status, next)
    this.db.update(runs).set({ status: next, updatedAt, ...patch }).where(eq(runs.id, id)).run()
    const updated = this.get(id)
    if (!updated) throw new Error(`Run disappeared after update: ${id}`)
    return updated
  }

  listByProject(projectId: string): Run[] {
    return this.db.select().from(runs).where(eq(runs.projectId, projectId))
      .orderBy(asc(runs.createdAt), asc(runs.id)).all()
  }
}

export class ActivityRepository {
  constructor(private readonly db: NodusOrm) {}

  insert(activity: ActivityEvent): void {
    this.db.insert(activityEvents).values(activity).run()
  }

  listByProject(projectId: string): ActivityEvent[] {
    return this.db
      .select()
      .from(activityEvents)
      .where(eq(activityEvents.projectId, projectId))
      .orderBy(asc(activityEvents.occurredAt), asc(activityEvents.id))
      .all()
  }

  listRecentByProject(projectId: string, limit: number): ActivityEvent[] {
    if (!Number.isSafeInteger(limit) || limit < 1) throw new Error('Activity limit must be a positive integer')
    return this.db
      .select()
      .from(activityEvents)
      .where(eq(activityEvents.projectId, projectId))
      .orderBy(desc(activityEvents.occurredAt), desc(activityEvents.id))
      .limit(limit)
      .all()
  }

  findProjection(projectId: string, type: string, occurredAt: string, entityId: string | null): ActivityEvent | null {
    return this.db.select().from(activityEvents).where(and(
      eq(activityEvents.projectId, projectId), eq(activityEvents.type, type), eq(activityEvents.occurredAt, occurredAt),
    )).all().find(event => event.entityId === entityId) ?? null
  }
}

const LIVE_TERMINAL_STATUSES: readonly TerminalSessionStatus[] = [
  'STARTING', 'ACTIVE', 'IDLE', 'SUSPENDED', 'STOPPING',
]

export class TerminalSessionRepository {
  constructor(private readonly db: NodusOrm) {}

  insert(session: TerminalSession): void {
    this.db.insert(terminalSessions).values(session).run()
  }

  get(id: string): TerminalSession | null {
    return this.db.select().from(terminalSessions).where(eq(terminalSessions.id, id)).get() ?? null
  }

  listByProject(projectId: string): TerminalSession[] {
    return this.db.select().from(terminalSessions).where(eq(terminalSessions.projectId, projectId))
      .orderBy(asc(terminalSessions.createdAt), asc(terminalSessions.id)).all()
  }

  update(session: TerminalSession): void {
    this.db.update(terminalSessions).set({
      status: session.status,
      processId: session.processId,
      logPath: session.logPath,
      updatedAt: session.updatedAt,
    }).where(eq(terminalSessions.id, session.id)).run()
  }

  markLiveAsOrphaned(updatedAt: string): number {
    const result = this.db.update(terminalSessions)
      .set({ status: 'ORPHANED', processId: null, updatedAt })
      .where(inArray(terminalSessions.status, LIVE_TERMINAL_STATUSES))
      .run()
    return Number(result.changes)
  }
}

export class ResourceSampleRepository {
  constructor(private readonly db: NodusOrm) {}

  insert(sample: ResourceSample): void {
    this.db.insert(resourceSamples).values(sample).run()
  }

  listBySession(sessionId: string): ResourceSample[] {
    return this.db.select().from(resourceSamples).where(eq(resourceSamples.sessionId, sessionId))
      .orderBy(asc(resourceSamples.sampledAt), asc(resourceSamples.id)).all()
  }
}

export class HandoffRepository {
  constructor(private readonly db: NodusOrm) {}

  insertWithContext(handoff: Handoff, items: readonly HandoffContextItem[], connection?: Readonly<{
    connectionId: string
    projectId: string
    lastHandoffId: string
    state: 'HANDOFF'
    updatedAt: string
  }>): void {
    this.db.transaction((transaction) => {
      transaction.insert(handoffs).values(handoff).run()
      if (items.length > 0) transaction.insert(handoffContextItems).values([...items]).run()
      if (connection) {
        const result = transaction.update(connections).set({
          lastHandoffId: connection.lastHandoffId,
          state: connection.state,
          updatedAt: connection.updatedAt,
        }).where(and(eq(connections.id, connection.connectionId), eq(connections.projectId, connection.projectId))).run()
        if (Number(result.changes) !== 1) throw new Error('Handoff connection not found in project')
      }
    })
  }

  get(id: string): Handoff | null {
    return this.db.select().from(handoffs).where(eq(handoffs.id, id)).get() ?? null
  }

  listByProject(projectId: string): Handoff[] {
    return this.db.select().from(handoffs).where(eq(handoffs.projectId, projectId))
      .orderBy(asc(handoffs.createdAt), asc(handoffs.id)).all()
  }

  listContext(handoffId: string): HandoffContextItem[] {
    return this.db.select().from(handoffContextItems).where(eq(handoffContextItems.handoffId, handoffId))
      .orderBy(asc(handoffContextItems.ordinal), asc(handoffContextItems.id)).all()
  }

  listContextReferences(handoffId: string): Pick<HandoffContextItem, 'source'>[] {
    return this.db.select({ source: handoffContextItems.source }).from(handoffContextItems).where(eq(handoffContextItems.handoffId, handoffId)).all()
  }

  listContextMetrics(handoffId: string): Pick<HandoffContextItem, 'type' | 'characters' | 'bytes' | 'estimatedTokens'>[] {
    return this.db.select({ type: handoffContextItems.type, characters: handoffContextItems.characters,
      bytes: handoffContextItems.bytes, estimatedTokens: handoffContextItems.estimatedTokens })
      .from(handoffContextItems).where(eq(handoffContextItems.handoffId, handoffId)).all()
  }

  updateStatus(id: string, next: Handoff['status'], updatedAt: string): Handoff {
    const current = this.get(id)
    if (!current) throw new Error(`Handoff not found: ${id}`)
    transitionHandoff(current.status, next)
    this.db.update(handoffs).set({
      status: next,
      sentAt: next === 'SENT' ? updatedAt : current.sentAt,
    }).where(eq(handoffs.id, id)).run()
    const updated = this.get(id)
    if (!updated) throw new Error(`Handoff disappeared after update: ${id}`)
    return updated
  }
}

export class RunResultRepository {
  constructor(private readonly db: NodusOrm) {}

  insert(result: RunResult): void { this.db.insert(runResults).values(result).run() }

  getByRun(runId: string): RunResult | null {
    return this.db.select().from(runResults).where(eq(runResults.runId, runId)).get() as RunResult | undefined ?? null
  }

  listByProject(projectId: string): RunResult[] {
    return this.db.select({ result: runResults }).from(runResults).innerJoin(runs, eq(runResults.runId, runs.id))
      .where(eq(runs.projectId, projectId)).orderBy(asc(runResults.createdAt), asc(runResults.id)).all()
      .map(({ result }) => result as RunResult)
  }
}

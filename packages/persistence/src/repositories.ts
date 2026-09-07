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
  RunStatus,
  TerminalSession,
  TerminalSessionStatus,
} from '@nodus/domain'
import { transitionHandoff, transitionRun } from '@nodus/domain'
import { and, asc, eq, inArray } from 'drizzle-orm'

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
  terminalSessions,
} from './schema.js'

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

  insert(connection: Connection): void { this.db.insert(connections).values(connection).run() }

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

export class DiagramRepository {
  constructor(private readonly db: NodusOrm) {}

  insert(diagram: Diagram): void { this.db.insert(diagrams).values(diagram).run() }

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

export class RunRepository {
  constructor(private readonly db: NodusOrm) {}

  insert(run: Run): void {
    this.db.insert(runs).values(run).run()
  }

  get(id: string): Run | null {
    return this.db.select().from(runs).where(eq(runs.id, id)).get() ?? null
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

  insertWithContext(handoff: Handoff, items: readonly HandoffContextItem[]): void {
    this.db.transaction((transaction) => {
      transaction.insert(handoffs).values(handoff).run()
      if (items.length > 0) transaction.insert(handoffContextItems).values([...items]).run()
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

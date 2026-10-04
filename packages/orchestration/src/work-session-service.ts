import { randomUUID } from 'node:crypto'
import { emptySessionVisual, entityIdSchema, navigationCommandSchema, navigationPreferencesPatchSchema, navigationPreferencesSchema, saveWorkSessionSchema, sessionFallbackTitle, type NavigationCommand, type NavigationResult, type NavigationSnapshot, type SessionRestore, type SessionVisual, type WorkSession } from '@nodus/domain'
import type { NavigationRepository, ProjectRepository, NodeRepository, RunRepository, HandoffRepository, TerminalSessionRepository, BrowserSessionRepository } from '@nodus/persistence'

export class WorkSessionService {
  constructor(private readonly d: {
    store: NavigationRepository; projects: ProjectRepository; nodes: NodeRepository; runs: RunRepository; handoffs: HandoffRepository;
    terminals: TerminalSessionRepository; browsers: BrowserSessionRepository; reconcile: (projectId: string) => void;
    clock?: () => string; createId?: () => string;
    frameIds?: (projectId: string) => string[];
  }) {}
  private now() { return this.d.clock?.() ?? new Date().toISOString() }
  snapshot(): NavigationSnapshot {
    const hidden = new Set(this.d.store.hidden())
    return { projects: this.d.projects.list().filter(project => !hidden.has(project.id)), sessions: this.d.store.summaries().filter(session => !hidden.has(session.projectId)), preferences: this.d.store.preferences() }
  }
  private project(id: string) {
    const project = this.d.projects.get(entityIdSchema.parse(id))
    if (!project) throw new Error('Session project not found')
    if (this.d.store.hidden().includes(id)) throw new Error('Session project is hidden; reopen its folder first')
    return project
  }
  private require(id: string) {
    const session = this.d.store.get(entityIdSchema.parse(id))
    if (!session) throw new Error('Work session not found')
    this.project(session.projectId)
    return session
  }
  private references(projectId: string) {
    return { runIds: this.d.runs.listByProject(projectId).map(run => run.id), handoffIds: this.d.handoffs.listByProject(projectId).map(handoff => handoff.id) }
  }
  create(projectId: string): WorkSession {
    const project = this.project(projectId); const now = this.now()
    const session: WorkSession = { id: this.d.createId?.() ?? randomUUID(), projectId, title: sessionFallbackTitle(project.name, now), pinned: false, version: 0, visual: emptySessionVisual(), ...this.references(projectId), createdAt: now, updatedAt: now, lastOpenedAt: now }
    this.d.store.transaction(() => { this.d.store.insert(session); this.d.store.savePreferences({ ...this.d.store.preferences(), activeSessionId: session.id }) })
    return session
  }
  save(input: { id: string; expectedVersion: number; visual: SessionVisual }): WorkSession {
    const value = saveWorkSessionSchema.parse(input); const session = this.require(value.id)
    this.validateVisual(session.projectId, value.visual, session.visual)
    const refs = this.references(session.projectId)
    const updated = { ...session, visual: value.visual, version: session.version + 1, updatedAt: this.now(), runIds: [...new Set([...session.runIds, ...refs.runIds])], handoffIds: [...new Set([...session.handoffIds, ...refs.handoffIds])] }
    this.d.store.update(updated, value.expectedVersion)
    return updated
  }
  private validateVisual(projectId: string, visual: SessionVisual, prior: SessionVisual) {
    const check = (id: string, type?: string) => {
      const node = this.d.nodes.get(id)
      if (!node || node.projectId !== projectId || (type && node.type !== type)) throw new Error('Visual reference does not belong to the Session project/type')
    }
    if (visual.selectedNodeId) check(visual.selectedNodeId)
    for (const id of visual.selectedNodeIds ?? []) check(id)
    const frames = new Set(this.d.frameIds?.(projectId) ?? [])
    if (visual.selectedFrameIds?.some(id => !frames.has(id))) throw new Error('Frame reference does not belong to Session project')
    const drafts = (current: Record<string, unknown>, previous: Record<string, unknown>, type: string) => {
      for (const [id, value] of Object.entries(current)) {
        // Keep an unchanged historical draft when its node has disappeared.
        // This does not authorize a new/edited dangling or cross-project draft.
        if (!this.d.nodes.get(id) && Object.hasOwn(previous, id) && JSON.stringify(value) === JSON.stringify(previous[id])) continue
        check(id, type)
      }
    }
    drafts(visual.noteDrafts, prior.noteDrafts, 'NOTE')
    drafts(visual.diagramDrafts, prior.diagramDrafts, 'DIAGRAM')
    drafts(visual.conversationDrafts, prior.conversationDrafts, 'CONVERSATION')
  }
  restore(id: string): SessionRestore {
    const session = this.require(id)
    this.d.reconcile(session.projectId)
    const visual = structuredClone(session.visual)
    if (visual.selectedNodeId && this.d.nodes.get(visual.selectedNodeId)?.projectId !== session.projectId) visual.selectedNodeId = null
    if (visual.selectedNodeIds) visual.selectedNodeIds = visual.selectedNodeIds.filter(id => this.d.nodes.get(id)?.projectId === session.projectId)
    if (visual.selectedFrameIds) { const frames = new Set(this.d.frameIds?.(session.projectId) ?? []); visual.selectedFrameIds = visual.selectedFrameIds.filter(id => frames.has(id)) }
    // Historical drafts remain in the session; missing nodes are not recreated.
    const opened = { ...session, lastOpenedAt: this.now(), version: session.version + 1 }
    this.d.store.transaction(() => { this.d.store.update(opened, session.version); this.d.store.savePreferences({ ...this.d.store.preferences(), activeSessionId: id }) })
    return { session: { ...opened, visual }, runtime: [
      ...this.d.terminals.listByProject(session.projectId).map(item => ({ id: item.id, nodeId: item.nodeId, kind: 'TERMINAL' as const, status: item.status })),
      ...this.d.browsers.listByProject(session.projectId).map(item => ({ id: item.id, nodeId: item.nodeId, kind: 'BROWSER' as const, status: item.status })),
    ], runs: session.runIds.flatMap(runId => { const run = this.d.runs.get(runId); return run?.projectId === session.projectId ? [{ id: run.id, status: run.status, handoffId: run.handoffId, startedAt: run.startedAt, completedAt: run.completedAt }] : [] }) }
  }
  rename(input: { id: string; title: string }): WorkSession {
    const value = navigationCommandSchema.parse({ type: 'RENAME', ...input }); if (value.type !== 'RENAME') throw new Error('Invalid rename')
    const session = this.require(value.id)
    const updated = { ...session, title: value.title || sessionFallbackTitle(this.project(session.projectId).name, session.createdAt), version: session.version + 1, updatedAt: this.now() }
    this.d.store.update(updated, session.version); return updated
  }
  pin(input: { id: string; pinned: boolean }): WorkSession {
    const session = this.require(input.id)
    if (input.pinned && !session.pinned && this.d.store.pinCount() >= 50) throw new Error('Unpin a session before adding more than 50 pins')
    const updated = { ...session, pinned: input.pinned, version: session.version + 1, updatedAt: this.now() }
    this.d.store.update(updated, session.version); return updated
  }
  preferences(patch: unknown): NavigationSnapshot {
    const valid = navigationPreferencesPatchSchema.parse(patch)
    if (valid.activeSessionId) this.require(valid.activeSessionId)
    this.d.store.savePreferences(navigationPreferencesSchema.parse({ ...this.d.store.preferences(), ...Object.fromEntries(Object.entries(valid).filter(([, value]) => value !== undefined)) })); return this.snapshot()
  }
  hideProject(id: string): NavigationSnapshot {
    this.project(id)
    this.d.store.transaction(() => {
      this.d.store.hide(id)
      const pref = this.d.store.preferences()
      if (pref.activeSessionId && this.d.store.get(pref.activeSessionId)?.projectId === id) this.d.store.savePreferences({ ...pref, activeSessionId: null })
    })
    return this.snapshot()
  }
  showProject(id: string): NavigationSnapshot {
    if (!this.d.projects.get(entityIdSchema.parse(id))) throw new Error('Project not found')
    this.d.store.show(id); return this.snapshot()
  }
  command(input: NavigationCommand): NavigationResult {
    const command = navigationCommandSchema.parse(input)
    switch (command.type) {
      case 'OPEN_PROJECT': {
        this.project(command.projectId)
        return this.restore(this.d.store.latest(command.projectId) ?? this.create(command.projectId).id)
      }
      case 'CREATE': return this.create(command.projectId)
      case 'SAVE': return this.save(command.input)
      case 'RESTORE': return this.restore(command.id)
      case 'RENAME': return this.rename(command)
      case 'PIN': return this.pin(command)
      case 'PREFERENCES': return this.preferences(command.patch)
      case 'HIDE_PROJECT': return this.hideProject(command.id)
      case 'SHOW_PROJECT': return this.showProject(command.id)
    }
  }
}

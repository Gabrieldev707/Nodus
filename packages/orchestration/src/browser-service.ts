import { randomUUID } from 'node:crypto'

import {
  createBrowserSessionInputSchema, isAllowedBrowserUrl, navigateBrowserInputSchema,
  normalizeBrowserOrigin, observeBrowserInputSchema,
  type BrowserObservation, type BrowserPolicy, type BrowserSession, type CreateBrowserSessionInput,
  type NavigateBrowserInput, type Node, type ObserveBrowserInput, type Project,
} from '@nodus/domain'
import type { EventBus } from '@nodus/events'

export interface BrowserPageSnapshot { readonly url: string; readonly title: string; readonly text: string; readonly truncated: boolean }
export interface BrowserRuntimeObserver {
  navigated(url: string): void
  blocked(url: string): void
  closed(): void
  failed(reason: string): void
}
export interface BrowserRuntimePort {
  managedProcesses?(): readonly { readonly sessionId: string; readonly processId: number }[]
  create(session: BrowserSession, allowedOrigins: readonly string[], observer: BrowserRuntimeObserver): Promise<void>
  navigate(sessionId: string, url: string): Promise<void>
  reload(sessionId: string): Promise<void>
  read(sessionId: string): Promise<BrowserPageSnapshot>
  close(sessionId: string): void | Promise<void>
}

export const unavailableBrowserRuntime: BrowserRuntimePort = {
  async create() { throw new Error('Browser runtime is unavailable in this host') },
  async navigate() { throw new Error('Browser runtime is unavailable in this host') },
  async reload() { throw new Error('Browser runtime is unavailable in this host') },
  async read() { throw new Error('Browser runtime is unavailable in this host') },
  close() {},
}
interface BrowserSessionStore {
  insert(session: BrowserSession): void
  get(id: string): BrowserSession | null
  listByProject(projectId: string): BrowserSession[]
  update(session: BrowserSession): void
}
export interface BrowserNodeSnapshot {
  readonly session: BrowserSession | null
  readonly allowedOrigins: readonly string[]
  readonly observations: readonly BrowserObservation[]
}

/** Core policy/provenance only: no Electron, page scripting, or execution adapter authority. */
export class BrowserService {
  private readonly active = new Set<string>()
  private readonly createId: () => string
  private readonly clock: () => string
  constructor(private readonly dependencies: {
    readonly projects: { get(id: string): Project | null }
    readonly nodes: { get(id: string): Node | null }
    readonly sessions: BrowserSessionStore
    readonly policies: { insert(policy: BrowserPolicy): void; get(sessionId: string): BrowserPolicy | null }
    readonly observations: { insert(value: BrowserObservation): void; listBySession(projectId: string, sessionId: string): BrowserObservation[] }
    readonly runs: { get(id: string): { readonly projectId: string } | null }
    readonly runtime: BrowserRuntimePort
    readonly events: EventBus
    readonly createId?: () => string
    readonly clock?: () => string
  }) {
    this.createId = dependencies.createId ?? randomUUID
    this.clock = dependencies.clock ?? (() => new Date().toISOString())
  }

  snapshot(projectId: string, nodeId: string): BrowserNodeSnapshot {
    this.requireNode(projectId, nodeId)
    const sessions = this.dependencies.sessions.listByProject(projectId).filter((session) => session.nodeId === nodeId)
    const session = sessions.find((candidate) => this.active.has(candidate.id)) ?? sessions.at(-1) ?? null
    return {
      session, allowedOrigins: session ? this.dependencies.policies.get(session.id)?.allowedOrigins ?? [] : [],
      observations: session ? this.dependencies.observations.listBySession(projectId, session.id) : [],
    }
  }

  async create(input: CreateBrowserSessionInput): Promise<BrowserSession> {
    const value = createBrowserSessionInputSchema.parse(input)
    this.requireNode(value.projectId, value.nodeId)
    if (this.active.size >= 3) throw new Error('Browser capacity is limited to three active sessions')
    if (this.dependencies.sessions.listByProject(value.projectId).some((session) => session.nodeId === value.nodeId && this.active.has(session.id))) {
      throw new Error('Browser node already has an active session')
    }
    const now = this.clock()
    const id = this.createId()
    const session: BrowserSession = {
      id, projectId: value.projectId, nodeId: value.nodeId, status: 'CREATED', partition: `nodus-browser-${id}`,
      currentUrl: null, createdAt: now, updatedAt: now,
    }
    this.dependencies.sessions.insert(session)
    this.dependencies.policies.insert({ sessionId: id, allowedOrigins: [...new Set(value.allowedOrigins)] })
    this.active.add(id)
    await this.dependencies.events.publish({ type: 'BROWSER_SESSION_CREATED', occurredAt: now, payload: { projectId: value.projectId, sessionId: id } })
    try {
      await this.dependencies.runtime.create(session, value.allowedOrigins, {
        navigated: (url) => this.navigated(id, url),
        blocked: (url) => this.blocked(id, url),
        closed: () => this.stopped(id),
        failed: () => this.failed(id),
      })
      return await this.navigate({ projectId: value.projectId, sessionId: id, url: value.url })
    } catch (error) {
      this.failed(id)
      await this.dependencies.runtime.close(id)
      throw error
    }
  }

  async navigate(input: NavigateBrowserInput): Promise<BrowserSession> {
    const value = navigateBrowserInputSchema.parse(input)
    this.requireActive(value.projectId, value.sessionId)
    if (!this.allowed(value.sessionId, value.url)) {
      this.blocked(value.sessionId, value.url)
      throw new Error('Browser origin is not explicitly granted')
    }
    await this.dependencies.runtime.navigate(value.sessionId, value.url)
    return this.requireActive(value.projectId, value.sessionId)
  }

  async reload(projectId: string, sessionId: string): Promise<BrowserSession> {
    this.requireActive(projectId, sessionId)
    await this.dependencies.runtime.reload(sessionId)
    return this.requireActive(projectId, sessionId)
  }

  async observe(input: ObserveBrowserInput): Promise<BrowserObservation> {
    const value = observeBrowserInputSchema.parse(input)
    this.requireActive(value.projectId, value.sessionId)
    if (value.runId && this.dependencies.runs.get(value.runId)?.projectId !== value.projectId) throw new Error('Run not found in Browser project')
    const page = await this.dependencies.runtime.read(value.sessionId)
    this.requireActive(value.projectId, value.sessionId)
    if (!this.allowed(value.sessionId, page.url)) throw new Error('Snapshot origin is not granted')
    const observation: BrowserObservation = {
      id: this.createId(), projectId: value.projectId, sessionId: value.sessionId, runId: value.runId,
      actor: 'LOCAL_USER', url: page.url, title: page.title.slice(0, 512), text: page.text.slice(0, 50_000),
      truncated: page.truncated || page.text.length > 50_000, observedAt: this.clock(),
    }
    this.dependencies.observations.insert(observation)
    await this.dependencies.events.publish({ type: 'BROWSER_OBSERVED', occurredAt: observation.observedAt, payload: { projectId: value.projectId, sessionId: value.sessionId, observationId: observation.id } })
    return observation
  }

  async close(projectId: string, sessionId: string): Promise<BrowserSession> {
    this.requireSession(projectId, sessionId)
    await this.dependencies.runtime.close(sessionId)
    this.stopped(sessionId)
    return this.requireSession(projectId, sessionId)
  }

  async shutdown(): Promise<void> {
    for (const id of [...this.active]) {
      const session = this.dependencies.sessions.get(id)
      if (session) await this.close(session.projectId, id)
    }
  }

  reconcile(projectId: string): void {
    for (const session of this.dependencies.sessions.listByProject(projectId)) {
      if (!this.active.has(session.id) && ['CREATED', 'ACTIVE', 'IDLE'].includes(session.status)) {
        this.dependencies.sessions.update({ ...session, status: 'STOPPED', updatedAt: this.clock() })
      }
    }
  }

  private requireNode(projectId: string, nodeId: string): void {
    const node = this.dependencies.nodes.get(nodeId)
    if (!this.dependencies.projects.get(projectId) || !node || node.projectId !== projectId || node.type !== 'BROWSER') {
      throw new Error('Browser node not found in project')
    }
  }
  private requireSession(projectId: string, id: string): BrowserSession {
    const session = this.dependencies.sessions.get(id)
    if (!session || session.projectId !== projectId) throw new Error('Browser session not found in project')
    return session
  }
  private requireActive(projectId: string, id: string): BrowserSession {
    if (!this.active.has(id)) throw new Error('Browser session is not active')
    return this.requireSession(projectId, id)
  }
  private allowed(id: string, url: string): boolean {
    return isAllowedBrowserUrl(url, this.dependencies.policies.get(id)?.allowedOrigins ?? [])
  }
  private navigated(id: string, url: string): void {
    if (!this.active.has(id)) return
    if (!this.allowed(id, url)) { this.blocked(id, url); this.failed(id); void this.dependencies.runtime.close(id); return }
    const session = this.dependencies.sessions.get(id)!
    const updatedAt = this.clock()
    this.dependencies.sessions.update({ ...session, currentUrl: url, status: 'ACTIVE', updatedAt })
    void this.dependencies.events.publish({ type: 'BROWSER_NAVIGATED', occurredAt: updatedAt, payload: { projectId: session.projectId, sessionId: id, url } })
  }
  private blocked(id: string, url: string): void {
    if (!this.active.has(id)) return
    const session = this.dependencies.sessions.get(id)
    if (!session) return
    let origin = 'unsupported URL'
    try { origin = normalizeBrowserOrigin(url) } catch { /* Never persist rejected credentials or local paths. */ }
    void this.dependencies.events.publish({ type: 'BROWSER_BLOCKED', occurredAt: this.clock(), payload: { projectId: session.projectId, sessionId: id, origin } })
  }
  private failed(id: string): void {
    if (!this.active.delete(id)) return
    const session = this.dependencies.sessions.get(id)!
    const updatedAt = this.clock()
    this.dependencies.sessions.update({ ...session, status: 'FAILED', updatedAt })
    void this.dependencies.events.publish({ type: 'BROWSER_FAILED', occurredAt: updatedAt, payload: { projectId: session.projectId, sessionId: id } })
  }
  private stopped(id: string): void {
    if (!this.active.delete(id)) return
    const session = this.dependencies.sessions.get(id)!
    const updatedAt = this.clock()
    this.dependencies.sessions.update({ ...session, status: 'STOPPED', updatedAt })
    void this.dependencies.events.publish({ type: 'BROWSER_STOPPED', occurredAt: updatedAt, payload: { projectId: session.projectId, sessionId: id } })
  }
}

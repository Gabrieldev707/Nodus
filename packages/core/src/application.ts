import { randomUUID } from 'node:crypto'
import { availableParallelism } from 'node:os'
import { dirname, join } from 'node:path'

import {
  transitionTerminalSession,
  type CreateHandoffInput,
  type CreateProjectInput,
  type Project,
  type ProcessMetricsPort,
  type TerminalSession,
  type CanvasRuntimeItem,
} from '@nodus/domain'
import { EventBus } from '@nodus/events'
import { createNodusGraphQLApi } from '@nodus/graphql'
import {
  ConversationBridgeService,
  CanvasService,
  CanvasStructureService,
  ContextSurfaceService,
  ContextHandoffService,
  BrowserService,
  UsageService,
  WorkSessionService,
  unavailableBrowserRuntime,
  type BrowserRuntimePort,
  GitService,
  HandoffService,
  RunService,
  type NotificationPort,
} from '@nodus/orchestration'
import {
  ActivityRepository,
  BrowserSessionRepository,
  BrowserPolicyRepository,
  BrowserObservationRepository,
  ConnectionRepository,
  DiagramRepository,
  FileSelectionRepository,
  HandoffRepository,
  migrate,
  openNodusDatabase,
  NodeRepository,
  NoteRepository,
  ProjectRepository,
  ResourceSampleRepository,
  RunResultRepository,
  RunRepository,
  TerminalSessionRepository,
  NavigationRepository,
  CanvasStructureRepository,
} from '@nodus/persistence'
import {
  CodexAdapter,
  ProcessManager,
  WindowsProcessMetrics,
  ShellAdapter,
  type CodexAdapterOptions,
  type ProcessManagerOptions,
} from '@nodus/terminal-runtime'

import { attachActivityProjector } from './activity-projector.js'
import { createCoreRuntime } from './runtime.js'

export interface CoreApplicationOptions {
  readonly databasePath: string
  readonly clock?: () => string
  readonly createId?: () => string
  readonly terminal?: Omit<ProcessManagerOptions, 'logRoot' | 'clock' | 'createId' | 'onSessionChanged' | 'onOutput'> & {
    readonly logRoot?: string
  }
  readonly artifactsRoot?: string
  readonly notifications?: NotificationPort
  readonly codex?: CodexAdapterOptions
  readonly browser?: BrowserRuntimePort
  readonly processMetrics?: ProcessMetricsPort
}

export function createCoreApplication(options: CoreApplicationOptions) {
  const clock = options.clock ?? (() => new Date().toISOString())
  const createId = options.createId ?? randomUUID
  const runtime = createCoreRuntime()
  const database = openNodusDatabase(options.databasePath)
  const events = new EventBus()
  const repositories = {
    projects: new ProjectRepository(database.db),
    browsers: new BrowserSessionRepository(database.db),
    browserPolicies: new BrowserPolicyRepository(database.db),
    browserObservations: new BrowserObservationRepository(database.db),
    nodes: new NodeRepository(database.db),
    connections: new ConnectionRepository(database.db),
    fileSelections: new FileSelectionRepository(database.db),
    notes: new NoteRepository(database.db),
    diagrams: new DiagramRepository(database.db),
    runs: new RunRepository(database.db),
    activity: new ActivityRepository(database.db),
    terminals: new TerminalSessionRepository(database.db),
    resources: new ResourceSampleRepository(database.db),
    handoffs: new HandoffRepository(database.db),
    results: new RunResultRepository(database.db),
    navigation: new NavigationRepository(database.db),
    canvasDocuments: new CanvasStructureRepository(database.db),
  }
  let detachActivity: (() => void) | null = null
  const usageService = new UsageService({
    listProjects: () => repositories.projects.list(),
    listTerminals: (projectId) => repositories.terminals.listByProject(projectId),
    listBrowsers: (projectId) => repositories.browsers.listByProject(projectId),
    browserProcesses: () => options.browser?.managedProcesses?.() ?? [],
    listHandoffs: (projectId) => repositories.handoffs.listByProject(projectId),
    contextMetrics: (handoffId) => repositories.handoffs.listContextMetrics(handoffId),
    sampler: options.processMetrics ?? new WindowsProcessMetrics(), logicalCpuCount: availableParallelism(),
  })
  const terminals = new ProcessManager({
    ...options.terminal,
    logRoot: options.terminal?.logRoot ?? join(dirname(options.databasePath), 'terminal-logs'),
    clock,
    createId,
    onSessionChanged(session) {
      if (repositories.terminals.get(session.id)) repositories.terminals.update(session)
      else repositories.terminals.insert(session)
      void events.publish({
        type: 'TERMINAL_SESSION_STATUS_CHANGED',
        occurredAt: session.updatedAt,
        payload: { projectId: session.projectId, sessionId: session.id, status: session.status },
      })
      const lifecycleType = session.status === 'CREATED' ? 'SESSION_CREATED'
        : session.status === 'ACTIVE' ? 'SESSION_STARTED'
          : session.status === 'STOPPED' ? 'SESSION_STOPPED'
            : null
      if (lifecycleType) {
        void events.publish({
          type: lifecycleType,
          occurredAt: session.updatedAt,
          payload: { projectId: session.projectId, sessionId: session.id },
        })
      }
      if (session.status === 'FAILED') {
        void events.publish({
          type: 'SESSION_FAILED', occurredAt: session.updatedAt,
          payload: { projectId: session.projectId, sessionId: session.id, reason: 'Terminal process exited with failure' },
        })
      }
    },
  })
  const shell = new ShellAdapter(terminals, clock)
  const codex = new CodexAdapter({ ...options.codex, clock })
  const handoffService = new HandoffService({
    handoffs: repositories.handoffs, events, clock, createId,
  })
  const conversationBridge = new ConversationBridgeService({ handoffs: handoffService, createId })
  const canvasService = new CanvasService({
    persistNode: (node, created) => canvasStructure.persistLegacyNode(node, created),
    projects: repositories.projects,
    nodes: repositories.nodes,
    connections: repositories.connections,
    terminals: repositories.terminals,
    browsers: repositories.browsers,
    events,
    clock,
    createId,
  })
  const contextSurfaces = new ContextSurfaceService({
    projects: repositories.projects,
    nodes: repositories.nodes,
    selections: repositories.fileSelections,
    notes: repositories.notes,
    diagrams: repositories.diagrams,
    git: new GitService(),
    events,
    clock,
    createId,
  })
  const runService = new RunService({
    runs: repositories.runs,
    results: repositories.results,
    events,
    adapter: shell,
    artifactsRoot: options.artifactsRoot ?? join(dirname(options.databasePath), '.data'),
    git: new GitService(),
    notifications: options.notifications ?? { notify() {} },
    clock,
    createId,
  })
  const contextHandoffs = new ContextHandoffService({
    nodes: repositories.nodes, connections: repositories.connections,
    surfaces: contextSurfaces, handoffs: handoffService,
  })
  const browserService = new BrowserService({
    projects: repositories.projects, nodes: repositories.nodes, sessions: repositories.browsers,
    policies: repositories.browserPolicies, observations: repositories.browserObservations,
    runs: repositories.runs, events, runtime: options.browser ?? unavailableBrowserRuntime, clock, createId,
  })
  const codexRunService = new RunService({
    runs: repositories.runs,
    results: repositories.results,
    events,
    adapter: codex,
    artifactsRoot: options.artifactsRoot ?? join(dirname(options.databasePath), '.data'),
    git: new GitService(),
    notifications: options.notifications ?? { notify() {} },
    clock,
    createId,
  })

  const reconcileProject = (projectId: string) => {
    const live = new Set(terminals.listLive().map(session => session.id))
    for (const session of repositories.terminals.listByProject(projectId)) {
      if (['CREATED', 'STARTING', 'ACTIVE', 'IDLE', 'SUSPENDED', 'STOPPING'].includes(session.status) && !live.has(session.id) && !codexRunService.ownsSession(session.id)) {
        repositories.terminals.update({ ...session, status: transitionTerminalSession(session.status, session.status === 'CREATED' ? 'STOPPED' : 'ORPHANED'), processId: null, updatedAt: clock() })
      }
    }
    browserService.reconcile(projectId)
    for (const run of repositories.runs.listByProject(projectId)) {
      if (!runService.ownsSession(run.terminalSessionId) && !codexRunService.ownsSession(run.terminalSessionId)) runService.reconcileOrphan(run)
    }
  }
  const workSessions = new WorkSessionService({ store: repositories.navigation, projects: repositories.projects, nodes: repositories.nodes, runs: repositories.runs, handoffs: repositories.handoffs, terminals: repositories.terminals, browsers: repositories.browsers, reconcile: reconcileProject, frameIds: projectId => repositories.canvasDocuments.get(projectId)?.structure.frames.map(frame => frame.id) ?? [], clock, createId })
  const canvasStructure = new CanvasStructureService({
    store: repositories.canvasDocuments, nodes: repositories.nodes, projects: repositories.projects, clock,
    runtime: projectId => {
      reconcileProject(projectId)
      const live = new Set(terminals.listLive().map(session => session.id))
      const ownedRuns = new Set(repositories.runs.listByProject(projectId).filter(run => codex.getRunSession(run.id)).map(run => run.terminalSessionId))
      const entries: CanvasRuntimeItem[] = [
        ...repositories.terminals.listByProject(projectId).filter(session => session.nodeId).map(session => ({ nodeId: session.nodeId!, kind: 'TERMINAL', status: session.status, canStop: live.has(session.id) || ownedRuns.has(session.id) })),
        ...repositories.browsers.listByProject(projectId).filter(session => session.nodeId).map(session => ({ nodeId: session.nodeId!, kind: 'BROWSER', status: session.status, canStop: ['ACTIVE', 'IDLE'].includes(session.status) })),
      ]
      const grouped = new Map<string, CanvasRuntimeItem>()
      const isActive = (item: CanvasRuntimeItem) => ['CREATED', 'STARTING', 'ACTIVE', 'IDLE', 'RUNNING', 'SUSPENDED', 'STOPPING'].includes(item.status)
      for (const item of entries) {
        const previous = grouped.get(item.nodeId)
        if (!previous || !isActive(previous)) grouped.set(item.nodeId, item)
        else if (isActive(item)) grouped.set(item.nodeId, { ...item, canStop: previous.canStop && item.canStop })
      }
      return [...grouped.values()]
    },
    stop: async (projectId, nodeId) => {
      reconcileProject(projectId)
      if (repositories.browsers.listByProject(projectId).some(session => session.nodeId === nodeId && session.status === 'CREATED') || repositories.terminals.listByProject(projectId).some(session => session.nodeId === nodeId && ['CREATED', 'STARTING'].includes(session.status))) throw new Error('Process is still starting; safe stop is not available yet')
      const sessions = terminals.listLive().filter(session => session.projectId === projectId && session.nodeId === nodeId)
      const runs = repositories.runs.listByProject(projectId).filter(run => repositories.terminals.get(run.terminalSessionId)?.nodeId === nodeId && codex.getRunSession(run.id))
      for (const session of sessions) terminals.terminate(session.id)
      for (const run of runs) await codex.stopRun(run.id)
      for (const session of repositories.browsers.listByProject(projectId).filter(session => session.nodeId === nodeId && ['ACTIVE', 'IDLE'].includes(session.status))) await browserService.close(projectId, session.id)
      const deadline = Date.now() + 5000
      while (sessions.some(session => terminals.listLive().some(live => live.id === session.id)) || runs.some(run => codex.getRunSession(run.id))) {
        if (Date.now() >= deadline) throw new Error('Process stop could not be confirmed; visual item retained')
        await new Promise(resolve => setTimeout(resolve, 25))
      }
      reconcileProject(projectId)
      if (repositories.browsers.listByProject(projectId).some(session => session.nodeId === nodeId && ['CREATED', 'ACTIVE', 'IDLE'].includes(session.status)) || repositories.terminals.listByProject(projectId).some(session => session.nodeId === nodeId && ['CREATED', 'STARTING', 'ACTIVE', 'IDLE', 'SUSPENDED', 'STOPPING'].includes(session.status))) throw new Error('Attached process is still live; visual item retained')
    },
  })

  const updateManagedSession = (session: TerminalSession, status: TerminalSession['status'], processId: number | null) => {
    const updated: TerminalSession = {
      ...session,
      status: transitionTerminalSession(session.status, status),
      processId,
      updatedAt: clock(),
    }
    repositories.terminals.update(updated)
    void events.publish({
      type: 'TERMINAL_SESSION_STATUS_CHANGED', occurredAt: updated.updatedAt,
      payload: { projectId: updated.projectId, sessionId: updated.id, status: updated.status },
    })
    return updated
  }

  const projectService = {
    list: () => repositories.projects.list(),
    create: async (input: CreateProjectInput): Promise<Project> => {
      const now = clock()
      const project: Project = {
        id: createId(),
        name: input.name,
        workspacePath: input.workspacePath,
        repository: null,
        createdAt: now,
        updatedAt: now,
      }
      repositories.projects.insert(project)
      await events.publish({
        type: 'PROJECT_CREATED', occurredAt: now,
        payload: { projectId: project.id, name: project.name },
      })
      return project
    },
  }

  const graphql = createNodusGraphQLApi({
    canvasStructure,
    navigation: workSessions,
    usage: usageService,
    browser: browserService,
    listProjects: () => projectService.list(),
    listActivity: (projectId) => repositories.activity.listByProject(projectId),
    createProject: (input: CreateProjectInput) => projectService.create(input),
    terminals: {
      list: (projectId) => repositories.terminals.listByProject(projectId),
      start: (input) => {
        if (!repositories.projects.get(input.projectId)) throw new Error(`Project not found: ${input.projectId}`)
        return terminals.spawn(input)
      },
      write: (sessionId, data) => { terminals.write(sessionId, data); return terminals.getSession(sessionId) },
      interrupt: (sessionId) => { terminals.interrupt(sessionId); return terminals.getSession(sessionId) },
      stop: (sessionId) => { terminals.terminate(sessionId); return terminals.getSession(sessionId) },
      sample: async (sessionId) => {
        const sample = terminals.sampleResources(sessionId)
        repositories.resources.insert(sample)
        await events.publish({
          type: 'RESOURCE_SAMPLE_RECORDED', occurredAt: sample.sampledAt,
          payload: { projectId: sample.projectId, resourceSampleId: sample.id },
        })
        return sample
      },
      observe: (sessionId) => terminals.outputStream(sessionId),
    },
    workflows: {
      listHandoffs: (projectId) => repositories.handoffs.listByProject(projectId),
      listRuns: (projectId) => repositories.runs.listByProject(projectId),
      getRunResult: (runId) => repositories.results.getByRun(runId),
      createHandoff: async (input: CreateHandoffInput) => {
        if (!repositories.projects.get(input.projectId)) throw new Error(`Project not found: ${input.projectId}`)
        return (await handoffService.create(input)).handoff
      },
      captureConversationSelection: async (input) => {
        if (!repositories.projects.get(input.projectId)) throw new Error(`Project not found: ${input.projectId}`)
        return conversationBridge.captureSelection(input)
      },
      formatConversationResult: (runId) => {
        const result = repositories.results.getByRun(runId)
        if (!result) throw new Error(`RunResult not found: ${runId}`)
        return conversationBridge.formatResult(result)
      },
      dispatch: async (handoffId, terminalSessionId) => {
        const handoff = repositories.handoffs.get(handoffId)
        if (!handoff) throw new Error(`Handoff not found: ${handoffId}`)
        if (handoff.status !== 'READY') throw new Error(`Handoff is not ready: ${handoffId}`)
        if (handoff.destination.kind === 'CODEX') {
          if (terminalSessionId) throw new Error('Codex Handoff creates its own managed session')
          const project = repositories.projects.get(handoff.projectId)
          if (!project) throw new Error(`Project not found: ${handoff.projectId}`)
          const now = clock()
          let session: TerminalSession = {
            id: createId(), projectId: project.id, nodeId: null, status: 'CREATED', cwd: project.workspacePath,
            processId: null, logPath: null, createdAt: now, updatedAt: now,
          }
          repositories.terminals.insert(session)
          session = updateManagedSession(session, 'STARTING', null)
          const snapshot = handoffService.snapshot(handoffId)
          try {
            const result = await codexRunService.execute({
              projectId: handoff.projectId,
              terminalSessionId: session.id,
              handoffId,
              cwd: session.cwd,
              instruction: handoff.instruction,
              contextSerialization: snapshot.serialization,
              onDispatched: async (dispatched) => {
                session = updateManagedSession(session, 'ACTIVE', dispatched.processId ?? null)
                await handoffService.markSent(handoffId)
              },
            })
            session = updateManagedSession(session, 'STOPPING', session.processId)
            updateManagedSession(session, 'STOPPED', null)
            return result
          } catch (error) {
            updateManagedSession(session, 'FAILED', null)
            throw error
          }
        }
        if (!terminalSessionId) throw new Error('Shell Handoff requires a terminal session')
        const terminal = repositories.terminals.get(terminalSessionId)
        if (!terminal || terminal.projectId !== handoff.projectId || terminal.status !== 'ACTIVE') {
          throw new Error(`Active terminal not found for Handoff: ${terminalSessionId}`)
        }
        if (handoff.destination.kind !== 'TERMINAL' || (handoff.destination.id && handoff.destination.id !== terminalSessionId)) {
          throw new Error(`Handoff destination does not match terminal: ${terminalSessionId}`)
        }
        const snapshot = handoffService.snapshot(handoffId)
        return runService.execute({
          projectId: handoff.projectId,
          terminalSessionId,
          handoffId,
          cwd: terminal.cwd,
          instruction: handoff.instruction,
          contextSerialization: snapshot.serialization,
          onDispatched: () => handoffService.markSent(handoffId).then(() => undefined),
        })
      },
    },
    canvas: {
      snapshot: (projectId) => canvasService.snapshot(projectId),
      createNode: (input) => canvasService.createNode(input),
      updateNodeGeometry: (input) => canvasService.updateNodeGeometry(input),
      createConnection: (input) => canvasService.createConnection(input),
    },
    contextSurfaces: {
      createHandoff: async (input) => (await contextHandoffs.create(input)).handoff,
      filesSnapshot: (projectId, nodeId) => contextSurfaces.filesSnapshot(projectId, nodeId),
      setFileSelection: (input) => contextSurfaces.setFileSelection(input),
      getNote: (projectId, nodeId) => contextSurfaces.getNote(projectId, nodeId),
      saveNote: (input) => contextSurfaces.saveNote(input),
      toggleChecklistItem: (input) => contextSurfaces.toggleChecklistItem(input),
      getDiagram: (projectId, nodeId) => contextSurfaces.getDiagram(projectId, nodeId),
      saveDiagram: (input) => contextSurfaces.saveDiagram(input),
      contextForNode: (projectId, nodeId, ordinal) => contextSurfaces.contextForNode(projectId, nodeId, ordinal),
      exportDiagram: (diagram) => contextSurfaces.exportDiagram(diagram),
    },
  })

  return {
    runtime,
    database,
    events,
    terminals,
    shell,
    codex,
    handoffService,
    conversationBridge,
    canvasService,
    canvasStructure,
    contextSurfaces,
    contextHandoffs,
    browserService,
    usageService,
    workSessions,
    projectService,
    runService,
    codexRunService,
    repositories,
    graphql,
    start() {
      migrate(database)
      repositories.terminals.markLiveAsOrphaned(clock())
      repositories.browsers.markLiveAsStopped(clock())
      detachActivity = attachActivityProjector(events, repositories.activity)
      for (const project of repositories.projects.list()) reconcileProject(project.id)
      return runtime.start()
    },
    async stop() {
      await browserService.shutdown()
      detachActivity?.()
      detachActivity = null
      const snapshot = runtime.stop()
      codex.shutdown()
      await terminals.shutdown()
      database.close()
      return snapshot
    },
  }
}

export type CoreApplication = ReturnType<typeof createCoreApplication>

import { FlowRunService } from './flow-run-service.js'
import { flowFileEvidence } from './flow-file-evidence.js'
import { CanvasTrashService } from './canvas-trash-service.js'
import { CanvasTrashRepository } from '@nodus/persistence'
import type { Run } from '@nodus/domain'
import { reviewedPermissionAction } from '@nodus/domain'
import { InteractiveAgentTerminals } from './interactive-agent-terminals.js'
import {NativeConversationService,type ConversationApiPort} from './native-conversation-service.js'
import { CanvasAgentBindingService } from './canvas-agent-binding-service.js'
import { conversationOrigin } from './conversation-continuity.js'
import { ArchiveService } from './archive-service.js'
import { LibraryService } from './library-service.js'
import { randomUUID } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { availableParallelism } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'

import {
  transitionTerminalSession,
  type CreateHandoffInput,
  type ExecutionWorkspaceSnapshot,
  type ExecutionPresentation,
  type CreateProjectInput,
  type ActivityEvent,
  type Project,
  type ProcessMetricsPort,
  type TerminalSession,
  type CanvasRuntimeItem,
  type CaptureConversationSelectionInput,
  type NotificationCapabilities,
} from '@nodus/domain'
import { EventBus } from '@nodus/events'
import { createNodusGraphQLApi } from '@nodus/graphql'
import {
  ConversationBridgeService,
  CanvasService,
  CanvasStructureService,
  ContextSurfaceService,
  ContextHandoffService,
  ContextService,
  sanitizeContextSelections,
  type ContextSelection,
  SourceService,
  redactContextContent,
  BrowserService,
  UsageService,
  WorkSessionService,
  unavailableBrowserRuntime,
  type BrowserRuntimePort,
  GitService,
  HandoffService,
  RunService,
  AgentSessionService,
  StructuredRunService,
  ExecutionProfileService,
  ExecutableNoteService,
  NotificationService,
  PermissionService,
  RecoveryService,
  ProjectBundleService,
  type ProjectBundleSource,
  type NotificationPresentationPort,
} from '@nodus/orchestration'
import {
  ArchiveRepository,
  AgentFoundationRepository,
  NativeConversationRepository,
  LibraryRepository,
  ActivityRepository,
  BrowserSessionRepository,
  BrowserPolicyRepository,
  BrowserObservationRepository,
  ConnectionRepository,
  DiagramRepository,
  FileSelectionRepository,
  HandoffRepository,
  migrate,
  migrationIds,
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
  SourceRepository,
  ExecutionProfileRepository,
  ExecutableNoteRepository,
  NotificationRepository,
  PermissionRequestRepository,
  PermissionRuleRepository,
  RecoveryRepository,
  ProjectBundleRepository,
} from '@nodus/persistence'
import {
  resolveCodexLaunch,
  resolveProviderLaunch,
  ClaudeAdapter,
  CodexAdapter,
  GeminiAdapter,
  ProcessManager,
  WindowsProcessMetrics,
  ShellAdapter,
  type CodexAdapterOptions,
  type ProviderCliAdapterOptions,
  type ProcessManagerOptions,
} from '@nodus/terminal-runtime'

import { attachActivityProjector } from './activity-projector.js'
import { EnvironmentService } from './environment-service.js'
import { ProfileBackupService } from './profile-backup.js'
import { createCoreRuntime } from './runtime.js'

export interface CoreApplicationOptions {
  readonly conversationApi?: ConversationApiPort
  readonly databasePath: string
  readonly clock?: () => string
  readonly createId?: () => string
  readonly terminal?: Omit<ProcessManagerOptions, 'logRoot' | 'clock' | 'createId' | 'onSessionChanged' | 'onOutput'> & {
    readonly logRoot?: string
  }
  readonly artifactsRoot?: string
  /** Product version recorded in profile backups. */
  readonly appVersion?: string
  /** Legacy native host port retained for Gate 3/4 compatibility; delivery is invoked only by NotificationService. */
  readonly notifications?: Readonly<{ notify(input: Readonly<{ title: string; body: string; projectId: string; runId: string | null }>): void | Promise<void> }>
  readonly notificationPresentation?: NotificationPresentationPort
  readonly notificationCapabilities?: NotificationCapabilities
  readonly codex?: CodexAdapterOptions
  readonly claude?: ProviderCliAdapterOptions
  readonly browser?: BrowserRuntimePort
  readonly processMetrics?: ProcessMetricsPort
}

function deepFreeze<Value>(value: Value): Value {
  if (value !== null && typeof value === 'object' && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) deepFreeze(child)
    Object.freeze(value)
  }
  return value
}

export function createCoreApplication(options: CoreApplicationOptions) {
  const clock = options.clock ?? (() => new Date().toISOString())
  const createId = options.createId ?? randomUUID
  const runtime = createCoreRuntime()
  const database = openNodusDatabase(options.databasePath)
  const events = new EventBus()
  const repositories = {
    agents: new AgentFoundationRepository(database),
    nativeConversations: new NativeConversationRepository(database),
    archives: new ArchiveRepository(database),
    library: new LibraryRepository(database),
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
    sources: new SourceRepository(database.db),
    executionProfiles: new ExecutionProfileRepository(database.db),
    executableNotes: new ExecutableNoteRepository(database.db),
    notifications: new NotificationRepository(database.db),
    permissionRequests: new PermissionRequestRepository(database.db),
    permissionRules: new PermissionRuleRepository(database.db),
    recovery: new RecoveryRepository(database.db),
    bundles: new ProjectBundleRepository(database.db),
  }
  const permissionService = new PermissionService({ requests: repositories.permissionRequests, rules: repositories.permissionRules, events, clock, createId })
  let detachActivity: (() => void) | null = null
  const usageService = new UsageService({
    listProjects: () => repositories.projects.list(),
    listTerminals: (projectId) => repositories.terminals.listByProject(projectId),
    listBrowsers: (projectId) => repositories.browsers.listByProject(projectId),
    browserProcesses: () => options.browser?.managedProcesses?.() ?? [],
    listHandoffs: (projectId) => repositories.handoffs.listByProject(projectId),
    contextMetrics: (handoffId) => repositories.handoffs.listContextMetrics(handoffId),
    listRuns: (projectId) => repositories.runs.listByProject(projectId),
    runMetadata: projectId => repositories.runs.listByProject(projectId),
    listConversations: projectId => repositories.nodes.listByProject(projectId).filter(node=>node.type==='CONVERSATION').map(node=>({id:node.id,provider:typeof node.configuration['providerId']==='string'?node.configuration['providerId']:null,createdAt:node.createdAt})),
    listConversationRequests: projectId => repositories.nativeConversations.usage(projectId),
    sampler: options.processMetrics ?? new WindowsProcessMetrics(), logicalCpuCount: availableParallelism(),
  })
  const terminalLogRoot = options.terminal?.logRoot ?? join(dirname(options.databasePath), 'terminal-logs')
  const terminals = new ProcessManager({
    ...options.terminal,
    logRoot: terminalLogRoot,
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
  const claude = new ClaudeAdapter({ ...options.claude, clock })
  const gemini = new GeminiAdapter({ clock })
  const executionAdapters = [shell, codex, claude, gemini] as const
  const executionAdaptersById = new Map(executionAdapters.map(adapter => [adapter.id, adapter]))
  const handoffService = new HandoffService({
    handoffs: repositories.handoffs, events, clock, createId,
    artifactsRoot: options.artifactsRoot ?? join(dirname(options.databasePath), '.data'),
  })
  const conversationBridge = new ConversationBridgeService({ handoffs: handoffService, createId })
  const conversationNodes = {
    timeline: async (projectId: string, nodeId: string) => {
      const node = repositories.nodes.get(nodeId)
      if (!node || node.projectId !== projectId || node.type !== 'CONVERSATION') throw new Error('Conversation not found in project')
      const runs = repositories.runs.listByProject(projectId).filter(run => conversationOrigin(projectId, run.handoffId, id => repositories.handoffs.get(id)) === nodeId)
      // Reconcile durable results after restart or interrupted presentation. No dispatch and no implicit context selection.
      for (const run of runs) if (repositories.results.getByRun(run.id)) await execution.addResultToConversation(projectId, run.id, nodeId)
      return { availableSourceCount: repositories.sources.listByProject(projectId).length, objectives: Object.fromEntries(runs.map(run => [run.id, run.handoffId ? repositories.handoffs.get(run.handoffId)?.instruction ?? '' : ''])), sources: repositories.sources.listByProject(projectId).filter(source => source.metadata['conversationNodeId'] === nodeId && (source.type === 'RUN_RESULT' || source.metadata['captureMethod'] === 'LOCAL_USER_MESSAGE')), runs: runs.map(run => structuredRuns.detail(projectId, run.id)).filter(value => value !== null) }
    },
    propose: async (input: { projectId: string; nodeId: string; providerId: string; instruction: string; selectedText: string; sourceIds: string[] }) => {
      const node = repositories.nodes.get(input.nodeId)
      if (!node || node.projectId !== input.projectId || node.type !== 'CONVERSATION') throw new Error('Conversation node not found in project')
      const compilation = await sources.compile(input.projectId, input.sourceIds)
      if (compilation.excluded.length) throw new Error(`Selected context unavailable: ${compilation.excluded.map(item => item.reasonCode).join(', ')}`)
      const content = redactContextContent(input.selectedText).content
      return handoffService.create({ projectId: input.projectId, source: { kind: 'CONVERSATION', id: node.id }, destination: { kind: 'EXECUTOR_SELECTION', id: null }, instruction: redactContextContent(input.instruction).content,
        context: [{ id: createId(), type: 'CONVERSATION_SELECTION', ordinal: 0, included: true, content, source: { providerId: input.providerId, conversationNodeId: node.id, remoteSessionId: null, captureMethod: 'EXPLICIT_USER_PASTE', inclusionReason: 'EXPLICIT_SEND_TO_AGENT', trust: 'UNTRUSTED_DATA' } }, ...compilation.selections.map((item, index) => ({ ...item, ordinal: index + 1 }))] })
    },
    capture: (input: CaptureConversationSelectionInput & { readonly nodeId: string }) => {
      const source = repositories.nodes.get(input.nodeId)
      const destination = input.destination.id ? repositories.nodes.get(input.destination.id) : null
      if (!source || source.projectId !== input.projectId || source.type !== 'CONVERSATION') throw new Error('Conversation node not found in project')
      if (!destination || destination.projectId !== input.projectId || destination.type !== input.destination.kind) throw new Error('Conversation capture destination not found in project')
      const connection = repositories.connections.listByProject(input.projectId).find(candidate => candidate.capabilities.includes('HANDOFF') && candidate.contextPolicy['explicit'] === true && (
        candidate.sourceNodeId === source.id && candidate.targetNodeId === destination.id || candidate.direction === 'BIDIRECTIONAL' && candidate.targetNodeId === source.id && candidate.sourceNodeId === destination.id
      ))
      if (!connection) throw new Error('Conversation capture requires an eligible explicit Connection')
      return conversationBridge.captureSelection({ ...input, conversationSessionId: source.id }, connection.id)
    },
  }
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
    artifactsRoot: options.artifactsRoot ?? join(dirname(options.databasePath), '.data'),
    clock,
    createId,
  })
  const sources = new SourceService({
    projects: repositories.projects, sources: repositories.sources, notes: repositories.notes,
    diagrams: repositories.diagrams, results: repositories.results, git: new GitService(),
    verifyNativeSource: (projectId,metadata,content) => nativeConversations.verifySource(projectId,metadata,content),
    verifyArchiveSource: (projectId, metadata, content) => archive.verifySource(projectId, metadata, content),
    exportDiagram: (diagram) => contextSurfaces.exportDiagram(diagram), handoffs: handoffService, events,
    artifactsRoot: options.artifactsRoot ?? join(dirname(options.databasePath), '.data'), clock, createId,
  })
  const nativeConversations = new NativeConversationService({store:repositories.nativeConversations,sources,api:options.conversationApi??null,clock,validateOwner:(projectId,nodeId)=>{const project=repositories.projects.get(projectId),node=repositories.nodes.get(nodeId);if(!project||!node||node.projectId!==projectId||node.type!=='CONVERSATION')throw Error('Conversation node not found in project')},cancelAuthorization:async(projectId,nodeId,provider,conversationId)=>{const request=permissionService.snapshot(projectId).pending.find(item=>item.nodeId===nodeId&&item.resource==='conversation-api:'+provider+':'+conversationId);if(request)await permissionService.resolve({requestId:request.id,decision:'DENY',persistScope:null})},authorize:(projectId,nodeId,provider,reason,conversationId)=>permissionService.authorize({projectId,nodeId,workSessionId:null,runId:null,terminalSessionId:null,capability:'EXTERNAL_INTEGRATION_ACTION',resource:'conversation-api:'+provider+':'+conversationId,action:'Send native Conversation message to '+provider,reason}).then(()=>undefined)})
  const archive = new ArchiveService({ store: repositories.archives, projects: repositories.projects, nodes: repositories.nodes, sources, handoffs: handoffService, clock })
  const runService = new RunService({
    runs: repositories.runs,
    results: repositories.results,
    events,
    adapter: shell,
    artifactsRoot: options.artifactsRoot ?? join(dirname(options.databasePath), '.data'),
    git: new GitService(),
    clock,
    createId,
  })
  const contextHandoffs = new ContextHandoffService({
    nodes: repositories.nodes, connections: repositories.connections,
    surfaces: contextSurfaces, sources, handoffs: handoffService,
  })
  const browserService = new BrowserService({
    projects: repositories.projects, nodes: repositories.nodes, sessions: repositories.browsers,
    policies: repositories.browserPolicies, observations: repositories.browserObservations,
    runs: repositories.runs, events, runtime: options.browser ?? unavailableBrowserRuntime, clock, createId,
  })
  const codexRunService = new RunService({
    requireExecutionContract: true,
    responses: repositories.agents,
    runs: repositories.runs,
    results: repositories.results,
    events,
    adapter: codex,
    artifactsRoot: options.artifactsRoot ?? join(dirname(options.databasePath), '.data'),
    git: new GitService(),
    clock,
    createId,
  })
  const claudeRunService = new RunService({
    requireExecutionContract: true,
    responses: repositories.agents,
    runs: repositories.runs, results: repositories.results, events, adapter: claude,
    artifactsRoot: options.artifactsRoot ?? join(dirname(options.databasePath), '.data'), git: new GitService(),
    clock, createId,
  })
  const geminiRunService = new RunService({
    runs: repositories.runs, results: repositories.results, events, adapter: gemini,
    artifactsRoot: options.artifactsRoot ?? join(dirname(options.databasePath), '.data'), git: new GitService(),
    clock, createId,
  })
  const executionProfiles = new ExecutionProfileService({ repository: repositories.executionProfiles, adapters: executionAdapters, clock, createId,
    permissionPolicy: (_projectId, executorId) => {
      const capabilities = executionAdaptersById.get(executorId)?.getCapabilities()
      return capabilities ? { sandboxModes: capabilities.sandboxModes, permissionModes: capabilities.permissionModes } : { sandboxModes: [], permissionModes: [] }
    },
  })
  const executableNotes = new ExecutableNoteService({ store: repositories.executableNotes, events, clock, createId })
  const executionContext = new ContextService()
  const executionPreviews = new Map<string, {
    readonly foundationPreview?: Awaited<ReturnType<StructuredRunService['preview']>>
    readonly projectId: string
    readonly noteId: string
    readonly noteVersion: number
    readonly itemId: string
    readonly itemIdentityKey: string
    readonly itemText: string
    readonly noteConfigUpdatedAt: string
    readonly advancePolicy: 'MANUAL' | 'ON_SUCCESS'
    readonly config: Awaited<ReturnType<ExecutionProfileService['snapshot']>>
    readonly snapshot: ReturnType<ContextService['compile']>
    readonly expiresAt: string
  }>()
  const runServices = new Map([
    ['shell', runService], ['codex', codexRunService], ['claude', claudeRunService], ['gemini', geminiRunService],
  ])

  const reconcileProject = (projectId: string) => {
    const live = new Set(terminals.listLive().map(session => session.id))
    for (const session of repositories.terminals.listByProject(projectId)) {
      if (['CREATED', 'STARTING', 'ACTIVE', 'IDLE', 'SUSPENDED', 'STOPPING'].includes(session.status) && !live.has(session.id) && ![...runServices.values()].some(service => service.ownsSession(session.id))) {
        repositories.terminals.update({ ...session, status: transitionTerminalSession(session.status, session.status === 'CREATED' ? 'STOPPED' : 'ORPHANED'), processId: null, updatedAt: clock() })
      }
    }
    browserService.reconcile(projectId)
    for (const run of repositories.runs.listByProject(projectId)) {
      if (![...runServices.values()].some(service => service.ownsSession(run.terminalSessionId))) runService.reconcileOrphan(run)
    }
  }
  const workSessions = new WorkSessionService({ store: repositories.navigation, projects: repositories.projects, nodes: repositories.nodes, runs: repositories.runs, handoffs: repositories.handoffs, terminals: repositories.terminals, browsers: repositories.browsers, reconcile: reconcileProject, frameIds: projectId => repositories.canvasDocuments.get(projectId)?.structure.frames.map(frame => frame.id) ?? [], clock, createId })
  const notificationCapabilities: NotificationCapabilities = options.notificationCapabilities ?? {
    nativeSupported: Boolean(options.notifications), soundSupported: false, osDndObservable: false,
    conversationResponseSupported: false, localOnly: true,
  }
  const notificationPresentation: NotificationPresentationPort = options.notificationPresentation ?? {
    changed() {}, toast() {},
    native(value) { return options.notifications?.notify({ title: value.title, body: value.body, projectId: value.deepLink.projectId, runId: value.deepLink.runId }) },
  }
  const notificationService = new NotificationService({
    events, store: repositories.notifications, projects: repositories.projects, runs: repositories.runs,
    results: repositories.results, terminals: repositories.terminals, handoffs: repositories.handoffs,
    checklist: { get: id => repositories.executableNotes.getItem(id) }, notes: repositories.notes, nodes: repositories.nodes,
    workSessions: { forEntity: (projectId, input) => repositories.navigation.forEntity(projectId, input) },
    activity: { find: (projectId, eventType, occurredAt, entityId) => repositories.activity.findProjection(projectId, eventType, occurredAt, entityId)?.id ?? null },
    presentation: notificationPresentation, capabilities: notificationCapabilities, clock, createId,
  })
  const canvasTrashStore = new CanvasTrashRepository(database.sqlite)
  const canvasStructure = new CanvasStructureService({
    isPurged: id => canvasTrashStore.isPurged(id),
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
      await permissionService.authorize({ projectId, workSessionId: null, nodeId, runId: null, terminalSessionId: null, capability: 'PROCESS_TERMINATE', resource: `node:${nodeId}`, action: 'Stop processes attached to Canvas node', reason: 'User requested a bounded stop for this project-owned node' })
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

  const agentSessions = new AgentSessionService({
    codexSandbox: options.codex?.sandbox ?? 'workspace-write',
    store: repositories.agents, project: id => repositories.projects.get(id), profile: id => executionProfiles.snapshot(id),
    profileProject: id => repositories.executionProfiles.get(id)?.projectId ?? null,
    handoff: id => repositories.handoffs.get(id), snapshot: id => handoffService.snapshot(id),
    origin: (projectId, handoffId) => conversationOrigin(projectId, handoffId, id => repositories.handoffs.get(id)), run: id => repositories.runs.get(id), clock, createId,
  })
  const canvasAgentBindings = new CanvasAgentBindingService({
    node: id => repositories.nodes.get(id),
    liveShell: (projectId, nodeId) => repositories.terminals.listByProject(projectId).some(item => item.nodeId === nodeId && ['CREATED','STARTING','ACTIVE','IDLE','SUSPENDED','STOPPING'].includes(item.status)),
    createSession: async (projectId, profileId) => { const session = await agentSessions.create(projectId, profileId); repositories.agents.saveWorkspacePreferences(projectId, session.id, profileId); return session },
    apiStatus: (projectId, nodeId) => nativeConversations.snapshot(projectId, nodeId).providers,
    createConversation: (projectId, nodeId, provider) => { nativeConversations.create({ projectId, nodeId, provider }) },
    configure: (node, patch) => repositories.nodes.updateConfiguration(node.id, node.projectId, { ...node.configuration, ...patch }, clock()),
  })
  const structuredRuns = new StructuredRunService({
    agentSessions,
    getResponse: runId => repositories.agents.response(runId),
    getContract: id => repositories.agents.contract(id),
    clock,
    createId,
    handoffSnapshot: (projectId, handoffId) => repositories.handoffs.get(handoffId)?.projectId === projectId ? handoffService.snapshot(handoffId) : null,
    profileSnapshot: profileId => executionProfiles.snapshot(profileId).then(deepFreeze),
    profileName: profileId => repositories.executionProfiles.get(profileId)?.name ?? null,
    adapterDescriptor: async executorId => {
      const adapter = executionAdaptersById.get(executorId)
      if (!adapter) return null
      const capabilities = adapter.getCapabilities()
      const availability = 'detectAvailability' in adapter && typeof adapter.detectAvailability === 'function'
        ? await adapter.detectAvailability()
        : { available: true }
      return { available: availability.available, label: capabilities.label }
    },
    createHandoff: input => handoffService.create(input),
    createSession: async (projectId, executorId, cwd) => {
      if (!runServices.has(executorId)) throw new Error(`Run service unavailable: ${executorId}`)
      if (executorId === 'shell') return terminals.spawn({ projectId, nodeId: null, cwd, columns: 120, rows: 30 })
      const createdAt = clock()
      let session: TerminalSession = { id: createId(), projectId, nodeId: null, status: 'CREATED', cwd, processId: null, logPath: null, createdAt, updatedAt: createdAt }
      repositories.terminals.insert(session)
      session = updateManagedSession(session, 'STARTING', null)
      return session
    },
    authorize: (projectId, executorId, previewId) => permissionService.authorize({
      projectId, workSessionId: (() => {
        const id = repositories.navigation.preferences().activeSessionId
        const active = id ? repositories.navigation.get(id) : null
        return active?.projectId === projectId ? active.id : null
      })(), nodeId: null, runId: null, terminalSessionId: null,
      capability: executorId === 'shell' ? 'PROCESS_START' : 'EXTERNAL_INTEGRATION_ACTION', resource: `executor:${executorId}`,
      action: reviewedPermissionAction(`Execute structured Run with ${executorId}`, previewId), reason: executorId === 'shell' ? 'Start a confirmed project-owned Terminal command' : 'Dispatch confirmed work to an external AI CLI integration',
    }).then(() => undefined),
    execute: async (executorId, input) => {
      const service = runServices.get(executorId)
      if (!service) throw new Error(`Run service unavailable: ${executorId}`)
      let session = repositories.terminals.get(input.terminalSessionId)
      if (!session) throw new Error('Structured Run terminal session not found')
      try {
        const result = await service.execute({ ...input, onDispatched: async event => {
          if (executorId !== 'shell') session = updateManagedSession(session!, 'ACTIVE', event.processId ?? null)
          if (input.handoffId) await handoffService.markSent(input.handoffId)
          await input.onDispatched?.(event)
        } })
        if (executorId === 'shell') terminals.terminate(session.id)
        else { session = updateManagedSession(session, 'STOPPING', session.processId); updateManagedSession(session, 'STOPPED', null) }
        const origin = conversationOrigin(input.projectId, input.handoffId ?? null, id => repositories.handoffs.get(id))
        if (origin && repositories.nodes.get(origin)?.type === 'CONVERSATION') {
          // Presentation persistence must not turn a completed execution into a failure. Timeline retries safely.
          try { await execution.addResultToConversation(input.projectId, result.runId, origin) } catch { /* retried by timeline */ }
        }
        return result
      } catch (cause) {
        if (executorId === 'shell') { if (terminals.listLive().some(item => item.id === session!.id)) terminals.terminate(session.id) }
        else if (['STARTING', 'ACTIVE', 'IDLE', 'SUSPENDED', 'STOPPING'].includes(session.status)) session = updateManagedSession(session, 'FAILED', null)
        if (input.handoffId && repositories.handoffs.get(input.handoffId)?.status === 'READY') await handoffService.markFailed(input.handoffId, cause instanceof Error ? cause.message : String(cause))
        throw cause
      }
    },
    getRun: id => repositories.runs.get(id),
    listRuns: projectId => repositories.runs.listByProject(projectId),
    getResult: runId => repositories.results.getByRun(runId),
    getSession: id => repositories.terminals.get(id),
    hasFilesNode: projectId => repositories.nodes.listByProject(projectId).some(node => node.type === 'FILES'),
    hasConversationTarget: projectId => repositories.nodes.listByProject(projectId).some(node => node.type === 'CONVERSATION'),
  })

  const requireWorkspaceEntity = (projectId: string, id: string) => {
    if (!repositories.projects.get(projectId)) throw new Error('Project not found')
    const agent = repositories.agents.session(id), shell = repositories.terminals.get(id)
    const presentation = repositories.agents.presentation(id)
    if (agent?.projectId === projectId) return { kind: 'AGENT' as const, createdAt: agent.createdAt, presentation }
    if (shell?.projectId === projectId && shell.nodeId === null && presentation?.kind === 'SHELL' && presentation.projectId === projectId) return { kind: 'SHELL' as const, createdAt: shell.createdAt, presentation }
    throw new Error('Execution session not found in project')
  }
  const interactiveAgentTerminals = new InteractiveAgentTerminals({
    requireAgent: (projectId,agentId) => {
      const agent = repositories.agents.session(agentId), project = repositories.projects.get(projectId)
      if (!project || !agent || agent.projectId !== projectId || agent.cwd !== project.workspacePath) throw new Error('AgentSession not found in project workspace')
      return agent
    },
    authorize: async (projectId,agentId,approvalId) => { await permissionService.authorize({projectId,workSessionId:null,nodeId:null,runId:null,terminalSessionId:null,capability:'PROCESS_START',resource:'agent-terminal:'+agentId,action:approvalId ? reviewedPermissionAction('Start interactive CLI process',approvalId) : 'Start interactive CLI process',reason:'Start a project-owned coding agent process'}); await permissionService.authorize({ projectId,workSessionId:null,nodeId:null,runId:null,terminalSessionId:null,capability:'EXTERNAL_INTEGRATION_ACTION',resource:'agent-terminal:'+agentId,action:approvalId ? reviewedPermissionAction('Open interactive agent CLI',approvalId) : 'Open interactive agent CLI',reason:'Start the official coding CLI in this project. Prompts, model choices and action approvals are handled inside this terminal; saved Nodus tasks remain separate.' }) },
    cancelPermission: async (projectId,agentId) => { for (const request of permissionService.snapshot(projectId).pending) if(request.resource==='agent-terminal:'+agentId) await permissionService.resolve({requestId:request.id,decision:'DENY',persistScope:null}) },
    launch: async agent => {
      const codex = agent.configuration.executorId === 'codex'
      const launch = codex ? await (options.codex?.resolveLaunch ?? resolveCodexLaunch)() : await (options.claude?.resolveLaunch ?? (()=>resolveProviderLaunch('claude')))()
      const args = [...launch.argsPrefix]
      if(codex) { args.push('--sandbox',agent.configuration.sandboxMode??'workspace-write','--ask-for-approval',agent.configuration.permissionMode==='deny'?'never':'on-request','--no-alt-screen','--no-daemon'); if(agent.configuration.reasoningMode)args.push('-c','model_reasoning_effort='+JSON.stringify(agent.configuration.reasoningMode)) }
      else args.push('--permission-mode','default')
      if(agent.configuration.model)args.push('--model',agent.configuration.model)
      return {file:launch.file,args}
    },
    terminals,
    persist: (session,agent) => repositories.agents.savePresentation({id:session.id,projectId:agent.projectId,kind:'SHELL',title:(agent.agentType==='CODEX'?'Codex':'Claude Code')+' · CLI',draft:'',hidden:false,createdAt:session.createdAt,updatedAt:clock()}),
  })
  const execution = {
    agentTerminal: (projectId:string,agentId:string) => interactiveAgentTerminals.snapshot(projectId,agentId),
    startAgentTerminal: (projectId:string,agentId:string,approvalId?:string) => interactiveAgentTerminals.start(projectId,agentId,approvalId),
    cancelAgentTerminal: (projectId:string,agentId:string) => interactiveAgentTerminals.cancel(projectId,agentId),
    workspace: (projectId: string): ExecutionWorkspaceSnapshot => {
      if (!repositories.projects.get(projectId)) throw new Error('Project not found')
      const presentations = new Map(repositories.agents.presentations(projectId).map(item => [item.id,item]))
      const agents = repositories.agents.sessions(projectId), counters = { CODEX: 0, CLAUDE_CODE: 0 }
      const agentEntries = agents.map(session => { const p = presentations.get(session.id); const ordinal = ++counters[session.agentType]; return { id: session.id, kind: 'AGENT' as const, name: p?.title ?? (session.agentType === 'CODEX' ? 'Codex ' : 'Claude Code ') + ordinal, status: session.status, updatedAt: session.updatedAt, hidden: p?.hidden ?? false, draft: p?.draft ?? '', agentType: session.agentType } })
      const shells = repositories.terminals.listByProject(projectId).filter(session => session.nodeId === null && presentations.get(session.id)?.kind === 'SHELL')
      const shellEntries = shells.map((session,index) => { const p = presentations.get(session.id)!; return { id: session.id, kind: 'SHELL' as const, name: p.title ?? 'Shell ' + (index+1), status: session.status, updatedAt: session.updatedAt, hidden: p.hidden, draft: '', agentType: null } })
      return { entries: [...agentEntries,...shellEntries], ...repositories.agents.workspacePreferences(projectId), sources: repositories.sources.listHeadersByProject(projectId).map((source,index) => ({ id: source.id, type: source.type, label: (source.locator.path ?? source.locator.url ?? source.type.replaceAll('_',' ') + ' ' + (index+1)).slice(0,160) })) }
    },
    updatePresentation: (input: { projectId: string; id: string; title?: string | null | undefined; draft?: string | undefined; hidden?: boolean | undefined }) => {
      const entity = requireWorkspaceEntity(input.projectId,input.id)
      const current = entity.presentation
      const value: ExecutionPresentation = { id: input.id, projectId: input.projectId, kind: entity.kind, title: input.title === undefined ? current?.title ?? null : input.title, draft: input.draft ?? current?.draft ?? '', hidden: input.hidden ?? current?.hidden ?? false, createdAt: entity.createdAt, updatedAt: clock() }
      repositories.agents.savePresentation(value); return value
    },
    selectSession: (projectId: string, id: string | null) => {
      if (!repositories.projects.get(projectId)) throw new Error('Project not found')
      if (id) requireWorkspaceEntity(projectId,id)
      const prefs = repositories.agents.workspacePreferences(projectId)
      repositories.agents.saveWorkspacePreferences(projectId,id,prefs.preferredProfileId)
    },
    createShellSession: async (projectId: string) => {
      const project = repositories.projects.get(projectId); if (!project) throw new Error('Project not found')
      const session = await terminalActions.start({ projectId, nodeId: null, cwd: project.workspacePath, columns: 100, rows: 30 })
      try { repositories.agents.savePresentation({ id: session.id, projectId, kind: 'SHELL', title: null, draft: '', hidden: false, createdAt: session.createdAt, updatedAt: clock() }); execution.selectSession(projectId,session.id); return session }
      catch (error) { terminals.terminate(session.id); throw error }
    },
    workspaceShell: (projectId: string, id: string) => {
      if (requireWorkspaceEntity(projectId,id).kind !== 'SHELL') throw new Error('Not a free Shell session')
      const session = repositories.terminals.get(id)!
      return { session, sequence: terminals.listLive().some(item => item.id === id) ? terminals.getOutputSequence(id) : 0, live: terminals.listLive().some(item => item.id === id), scrollback: terminals.listLive().some(item => item.id === id) ? terminals.getScrollback(id) : null }
    },
    prepareAgentTask: async (input: { projectId: string; sessionId: string; instruction: string; sourceIds: readonly string[]; includePreviousResult: boolean }) => {
      const session = repositories.agents.session(input.sessionId)
      if (!session || session.projectId !== input.projectId) throw new Error('AgentSession not found in project')
      if(session.activeRunId || session.reservationId || interactiveAgentTerminals.isLive(session.id)) throw new Error('This agent is already working; stop its active task or interactive CLI first')
      const ids = [...input.sourceIds]
      if (input.includePreviousResult) {
        const runId = session.lastRunId, result = runId ? repositories.results.getByRun(runId) : null
        if (!runId || !result) throw new Error('Previous Result is unavailable')
        let source = repositories.sources.listByProject(input.projectId).find(item => item.type === 'RUN_RESULT' && item.locator.runId === runId && item.metadata['captureMethod'] === 'EXPLICIT_AGENT_SESSION_RESULT')
        if (!source) source = await sources.create({ projectId: input.projectId, type: 'RUN_RESULT', origin: 'run', locator: { runId }, metadata: { captureMethod: 'EXPLICIT_AGENT_SESSION_RESULT', agentResponseId: result.agentResponseId ?? null }, content: conversationBridge.formatResult(result) + '\nAgent response (bounded excerpt):\n' + (repositories.agents.response(runId)?.text.slice(0,8192) ?? 'Not reported'), selected: false })
        ids.push(source.id)
      }
      const compilation = await sources.compile(input.projectId,[...new Set(ids)])
      if (compilation.excluded.length) throw new Error('Selected context is unavailable; reselect Sources')
      const instruction = redactContextContent(input.instruction).content
      const selections: ContextSelection[] = [{ id: createId(), type: 'USER_INSTRUCTION', ordinal: 0, included: true, content: instruction, source: { inclusionReason: 'EXPLICIT_AGENT_TASK' } }, ...compilation.selections.map((item,index) => ({ ...item, ordinal: index+1 }))]
      const created = await handoffService.create({ projectId: input.projectId, source: { kind: 'AGENT_SESSION', id: session.id }, destination: { kind: session.agentType, id: session.id }, instruction, context: selections })
      return execution.previewRun({ projectId: input.projectId, profileId: session.configuration.profileId, agentSessionId: session.id, source: { kind: 'HANDOFF', id: created.handoff.id }, instruction })
    },
    catalog: async () => (await executionProfiles.catalog()).map(({ capabilities, availability }) => ({ capabilities, availability })),
    listProfiles: (projectId: string) => executionProfiles.list(projectId),
    saveProfile: (input: Parameters<ExecutionProfileService['save']>[0]) => executionProfiles.save(input),
    deleteProfile: (projectId: string, profileId: string) => executionProfiles.delete(projectId, profileId),
    canvasApiProviders: (projectId: string) => { if (!repositories.projects.get(projectId)) throw new Error('Project not found'); return options.conversationApi?.status(projectId).filter(item => ['OPENAI','ANTHROPIC','GEMINI'].includes(item.provider)) ?? [] },
    bindCanvasAgent: (input: unknown) => canvasAgentBindings.bind(input),
    createAgentSession: async (projectId: string, profileId: string) => {
      const session = await agentSessions.create(projectId,profileId)
      repositories.agents.saveWorkspacePreferences(projectId,session.id,profileId)
      return session
    },
    listAgentSessions: (projectId: string) => { if (!repositories.projects.get(projectId)) throw new Error('Project not found'); return repositories.agents.sessions(projectId) },
    agentSessionDetail: (projectId: string, sessionId: string) => {
      const session = repositories.agents.session(sessionId)
      if (!session || session.projectId !== projectId) throw new Error('AgentSession not found in project')
      const activeRun = session.activeRunId ? repositories.runs.get(session.activeRunId) : null
      const process = activeRun ? repositories.terminals.get(activeRun.terminalSessionId) : null
      const canStop = Boolean(activeRun && process?.projectId === projectId && process.status === 'ACTIVE' && runServices.get(activeRun.adapterId)?.ownsSession(process.id))
      return { session, canStop, presentation: repositories.agents.presentation(sessionId), runs: repositories.runs.listByProject(projectId).filter(run => run.agentSessionId === sessionId).map(run => structuredRuns.detail(projectId, run.id)) }
    },
    previewRun: async (input: { readonly agentSessionId?: string; readonly projectId: string; readonly profileId: string; readonly source: { readonly kind: 'PROJECT' | 'NOTE' | 'HANDOFF'; readonly id: string }; readonly instruction: string; readonly resumeRunId?: string }) => {
      const project = repositories.projects.get(input.projectId)
      if (!project) throw new Error('Project not found')
      let instruction = redactContextContent(input.instruction).content
      let snapshot
      if (input.source.kind === 'HANDOFF') {
        const handoff = repositories.handoffs.get(input.source.id)
        if (!handoff || handoff.projectId !== input.projectId || handoff.status !== 'READY') throw new Error('Confirmed local Handoff not found in project')
        instruction = handoff.instruction
        snapshot = handoffService.snapshot(handoff.id)
      } else {
        const compilation = await sources.compile(input.projectId)
        if (compilation.excluded.length) throw new Error(`Context compilation blocked: ${compilation.excluded.map(value => value.reasonCode).join(', ')}`)
        const selections: ContextSelection[] = [{ id: createId(), type: 'USER_INSTRUCTION', ordinal: 0, included: true, content: instruction, source: { inclusionReason: 'EXPLICIT_RUN_INSTRUCTION' } }]
        if (input.source.kind === 'NOTE') {
          const note = repositories.notes.get(input.source.id)
          if (!note || note.projectId !== input.projectId) throw new Error('Saved Note not found in project')
          if (!compilation.selections.some(selection => selection.source['sourceType'] === 'NOTE' && selection.source['pathOrUrl'] === note.id)) selections.push({ id: note.id, type: 'NOTE' as const, ordinal: selections.length, included: true, content: note.markdown, source: { noteId: note.id, origin: 'note', version: note.version, inclusionReason: 'SAVED_NOTE' } })
        } else if (input.source.id !== input.projectId) throw new Error('Project Run source does not match project')
        snapshot = executionContext.compile(sanitizeContextSelections([...selections, ...compilation.selections.map((selection, index) => ({ ...selection, ordinal: selections.length + index }))]))
      }
      const includedSources = new Set(snapshot.manifest.items.map(item => item.sourceId))
      const excluded = repositories.sources.listByProject(input.projectId).filter(source => !includedSources.has(source.id)).map(source => ({ label: `${source.type}: ${source.locator.path ?? source.locator.url ?? source.id}`, reason: 'Not part of this compiled snapshot' }))
      return structuredRuns.preview({ ...input, instruction, snapshot, workspacePath: project.workspacePath, excluded })
    },
    startRun: (projectId: string, previewId: string, beforeDispatch?: (run: Run) => void | Promise<void>) => structuredRuns.start({ projectId, previewId, beforeDispatch }),
    runDetail: (projectId: string, runId: string) => structuredRuns.detail(projectId, runId),
    runDiff: async (projectId: string, runId: string) => {
      const run = repositories.runs.get(runId)
      if (!run || run.projectId !== projectId) throw new Error('Run not found in project')
      const artifact = repositories.results.getByRun(runId)?.diffArtifact
      if (!artifact) return null
      const root = resolve(options.artifactsRoot ?? join(dirname(options.databasePath), '.data'))
      const target = resolve(artifact)
      const location = relative(root, target)
      if (location.startsWith('..') || location.includes(':')) throw new Error('Run diff artifact is outside artifact storage')
      const info = await stat(target)
      if (!info.isFile() || info.size > 2 * 1024 * 1024) throw new Error('Run diff artifact exceeds the bounded reader limit')
      return readFile(target, 'utf8')
    },
    formatRunResult: (projectId: string, runId: string) => {
      const run = repositories.runs.get(runId)
      if (!run || run.projectId !== projectId) throw new Error('Run not found in project')
      const result = repositories.results.getByRun(runId)
      if (!result) throw new Error('RunResult not found')
      return conversationBridge.formatResult(result, typeof run.metadata['failureReason'] === 'string' ? run.metadata['failureReason'] : null, typeof run.metadata['gitObservationAvailable'] === 'boolean' ? run.metadata['gitObservationAvailable'] : null)
    },
    addResultToConversation: async (projectId: string, runId: string, nodeId: string) => {
      const node = repositories.nodes.get(nodeId), run = repositories.runs.get(runId), result = repositories.results.getByRun(runId)
      if (!node || node.projectId !== projectId || node.type !== 'CONVERSATION' || !run || run.projectId !== projectId || !result) throw new Error('Run Result and Conversation must belong to this project')
      const existing = repositories.sources.listByProject(projectId).find(source => source.type === 'RUN_RESULT' && source.locator.runId === runId && source.metadata['conversationNodeId'] === nodeId)
      if (existing) return existing
      return sources.create({ projectId, type: 'RUN_RESULT', origin: 'run', locator: { runId, reference: nodeId }, metadata: { conversationNodeId: nodeId, executorId: run.adapterId, handoffId: run.handoffId, resultId: result.id, agentResponseId: result.agentResponseId ?? null, agentSessionId: run.agentSessionId ?? null, captureMethod: 'EXPLICIT_OBSERVED_RUN_RESULT', remoteSessionId: null }, content: `${conversationBridge.formatResult(result, typeof run.metadata['failureReason'] === 'string' ? run.metadata['failureReason'] : null, typeof run.metadata['gitObservationAvailable'] === 'boolean' ? run.metadata['gitObservationAvailable'] : null)}\nExecutor: ${run.adapterId}\nHandoff: ${run.handoffId ?? 'none'}\nTests: ${result.testResults ? JSON.stringify(result.testResults) : 'Not observed'}\nCommit: not inferred\nAgent response reference: ${result.agentResponseId ?? 'unavailable'}\n${repositories.agents.response(runId)?.text ? 'Agent narrative (bounded excerpt):\n' + repositories.agents.response(runId)!.text.slice(0, 8192) : 'Agent narrative: not reported'}\nWarnings: operational Result and agent narrative are separate; no summary model was called.`, selected: false })
    },
    note: (projectId: string, noteId: string) => {
      const note = repositories.notes.get(noteId)
      if (!note || note.projectId !== projectId) throw new Error('Note not found in project')
      return { config: repositories.executableNotes.getConfig(noteId), items: executableNotes.reconcile(projectId, noteId, note.markdown) }
    },
    configureNote: (projectId: string, noteId: string, enabled: boolean, profileId: string | null, advancePolicy: 'MANUAL' | 'ON_SUCCESS') => {
      const note = repositories.notes.get(noteId)
      if (!note || note.projectId !== projectId) throw new Error('Note not found in project')
      if (profileId && repositories.executionProfiles.get(profileId)?.projectId !== projectId) throw new Error('Execution profile not found in project')
      if (enabled && advancePolicy === 'ON_SUCCESS' && profileId && ['codex', 'claude'].includes(repositories.executionProfiles.get(profileId)!.executorId)) throw new Error('Agent checklist execution requires MANUAL review for each Run')
      const config = executableNotes.configure(projectId, noteId, enabled, profileId, advancePolicy)
      return { config, items: executableNotes.reconcile(projectId, noteId, note.markdown) }
    },
    transitionItem: (projectId: string, noteId: string, itemId: string, status: 'TODO' | 'RUNNING' | 'DONE' | 'BLOCKED' | 'SKIPPED', reason: string | null = null) => {
      const note = repositories.notes.get(noteId)
      if (!note || note.projectId !== projectId) throw new Error('Note not found in project')
      return executableNotes.transition(itemId, noteId, status, reason)
    },
    previewItem: async (projectId: string, noteId: string, itemId: string) => {
      const now = Date.parse(clock())
      for (const [id, entry] of executionPreviews) if (Date.parse(entry.expiresAt) <= now) executionPreviews.delete(id)
      if (executionPreviews.size >= 100) executionPreviews.delete(executionPreviews.keys().next().value!)
      const note = repositories.notes.get(noteId)
      if (!note || note.projectId !== projectId) throw new Error('Note not found in project')
      const item = executableNotes.reconcile(projectId, noteId, note.markdown).find(candidate => candidate.id === itemId && candidate.active)
      if (!item) throw new Error('Executable checklist item not found in current Note')
      const noteConfig = repositories.executableNotes.getConfig(noteId)
      if (!noteConfig?.enabled || !noteConfig.profileId) throw new Error('Executable Note requires an explicit Execution Profile')
      const config = deepFreeze(await executionProfiles.snapshot(noteConfig.profileId))
      if (config.executorId === 'gemini') throw new Error('Gemini checklist execution is not qualified for Agent Session foundation')
      const compilation = await sources.compile(projectId)
      if (compilation.excluded.length) throw new Error(`Context compilation blocked: ${compilation.excluded.map(value => value.reasonCode).join(', ')}`)
      const snapshot = executionContext.compile([{ id: item.id, type: 'USER_INSTRUCTION', ordinal: 0, included: true, content: item.text,
        source: { noteId, checklistItemId: item.id, executable: true, inclusionReason: 'EXPLICIT_CHECKLIST_ITEM' } },
      ...compilation.selections.map((selection, index) => ({ ...selection, ordinal: index + 1 }))])
      let foundationPreview: Awaited<ReturnType<StructuredRunService['preview']>> | undefined
      if (['codex', 'claude'].includes(config.executorId)) {
        if (noteConfig.advancePolicy !== 'MANUAL') throw new Error('Agent checklist requires MANUAL review for each Run')
        const project = repositories.projects.get(projectId)
        if (!project) throw new Error('Project not found')
        const created = await handoffService.create({ projectId, source: { kind: 'NOTE_CHECKLIST_ITEM', id: item.id }, destination: { kind: config.executorId.toUpperCase(), id: null }, instruction: item.text, context: snapshot.items.map(item => ({ ...item, included: true })) })
        foundationPreview = await structuredRuns.preview({ projectId, profileId: config.profileId, source: { kind: 'HANDOFF', id: created.handoff.id }, instruction: created.handoff.instruction, snapshot: created.snapshot, workspacePath: project.workspacePath })
      }
      const previewId = createId()
      const expiresAt = foundationPreview?.expiresAt ?? new Date(now + 10 * 60_000).toISOString()
      executionPreviews.set(previewId, { projectId, noteId, noteVersion: note.version, itemId, itemIdentityKey: item.identityKey, itemText: item.text,
        noteConfigUpdatedAt: noteConfig.updatedAt, advancePolicy: noteConfig.advancePolicy, config, snapshot: foundationPreview?.snapshot ?? snapshot, expiresAt, ...(foundationPreview ? { foundationPreview } : {}) })
      return { executionContract: foundationPreview?.executionContract ?? null, previewId, projectId, noteId, itemId, instruction: foundationPreview?.instruction ?? item.text, snapshot: foundationPreview?.snapshot ?? snapshot, executionConfig: config, advancePolicy: noteConfig.advancePolicy, expiresAt,
        warnings: ['Confirmation uses this immutable context and execution snapshot.', 'Changes to the Note or selected Profile require a new preview.'] }
    },
    executeItem: async (projectId: string, noteId: string, itemId: string, previewId: string) => {
      const entry = executionPreviews.get(previewId)
      if (!entry || entry.projectId !== projectId || entry.noteId !== noteId || entry.itemId !== itemId) throw new Error('Execution Handoff preview not found in scope')
      executionPreviews.delete(previewId)
      if (Date.parse(entry.expiresAt) <= Date.parse(clock())) throw new Error('Execution Handoff preview expired; preview again')
      const note = repositories.notes.get(noteId)
      if (!note || note.projectId !== projectId || note.version !== entry.noteVersion) throw new Error('Note changed; preview again')
      const noteConfig = repositories.executableNotes.getConfig(noteId)
      if (!noteConfig?.enabled || noteConfig.profileId !== entry.config.profileId || noteConfig.advancePolicy !== entry.advancePolicy || noteConfig.updatedAt !== entry.noteConfigUpdatedAt) throw new Error('Execution configuration changed; preview again')
      const profile = repositories.executionProfiles.get(entry.config.profileId)
      if (!profile || profile.version !== entry.config.profileVersion) throw new Error('Execution Profile changed; preview again')
      if (!entry.foundationPreview) await permissionService.authorize({ projectId, workSessionId: null, nodeId: repositories.notes.get(noteId)?.nodeId ?? null, runId: null, terminalSessionId: null, capability: entry.config.executorId === 'shell' ? 'PROCESS_START' : 'EXTERNAL_INTEGRATION_ACTION', resource: `executor:${entry.config.executorId}`, action: 'Execute confirmed checklist item', reason: entry.config.executorId === 'shell' ? 'Start a project-owned shell process' : 'Dispatch work to an external CLI integration' })
      const currentItem = executableNotes.reconcile(projectId, noteId, note.markdown).find(candidate => candidate.id === itemId && candidate.active)
      if (!currentItem || currentItem.identityKey !== entry.itemIdentityKey || currentItem.text !== entry.itemText) throw new Error('Checklist item changed; preview again')
      return executableNotes.execute(itemId, noteId, async (item) => {
        const project = repositories.projects.get(projectId)
        if (!project) throw new Error('Project not found')
        const config = entry.config
        if (entry.foundationPreview) {
          const handle = await structuredRuns.start({ projectId, previewId: entry.foundationPreview.previewId })
          await events.publish({ type: 'VALIDATION_STARTED', occurredAt: clock(), payload: { projectId, runId: handle.runId } })
          const deadline = Date.now() + 610_000
          while (!repositories.results.getByRun(handle.runId)) { if (Date.now() >= deadline) throw new Error('Run finalization timed out; inspect durable Run'); await new Promise(resolve => setTimeout(resolve, 25)) }
          const result = repositories.results.getByRun(handle.runId)!
          await events.publish(result.status === 'COMPLETED' ? { type: 'VALIDATION_PASSED', occurredAt: clock(), payload: { projectId, runId: result.runId } } : { type: 'VALIDATION_FAILED', occurredAt: clock(), payload: { projectId, runId: result.runId, reason: `Exit code ${result.exitCode}` } })
          return { runId: result.runId, handoffId: handle.handoffId, success: result.status === 'COMPLETED', ...(result.status === 'COMPLETED' ? {} : { reason: `Exit code ${result.exitCode}` }) }
        }
        const instructionContext = {
          ...entry.snapshot.items[0]!, id: item.id, content: item.text,
          source: { noteId, checklistItemId: item.id, executable: true, inclusionReason: 'EXPLICIT_CHECKLIST_ITEM' },
        }
        const created = await handoffService.create({ projectId, source: { kind: 'NOTE_CHECKLIST_ITEM', id: item.id },
          destination: { kind: config.executorId.toUpperCase(), id: null }, instruction: item.text,
          context: [instructionContext, ...entry.snapshot.items.slice(1)].map(contextItem => ({ ...contextItem, included: true })) })
        const service = runServices.get(config.executorId)
        if (!service) throw new Error(`Run service unavailable: ${config.executorId}`)
        const interactive = executionProfiles.getAdapter(config.executorId).getCapabilities().supportsInteractiveInput
        let session: TerminalSession
        if (interactive) session = terminals.spawn({ projectId, nodeId: null, cwd: project.workspacePath, columns: 120, rows: 30 })
        else {
          const now = clock()
          session = { id: createId(), projectId, nodeId: null, status: 'CREATED', cwd: project.workspacePath, processId: null, logPath: null, createdAt: now, updatedAt: now }
          repositories.terminals.insert(session)
          session = updateManagedSession(session, 'STARTING', null)
        }
        try {
          const result = await service.execute({ projectId, terminalSessionId: session.id, handoffId: created.handoff.id,
            cwd: project.workspacePath, instruction: item.text, contextSerialization: created.snapshot.serialization, executionConfig: config,
            onCreated: async run => {
              await events.publish({ type: 'VALIDATION_STARTED', occurredAt: clock(), payload: { projectId, runId: run.id } })
            },
            onDispatched: async event => {
              if (!interactive) session = updateManagedSession(session, 'ACTIVE', event.processId ?? null)
              await handoffService.markSent(created.handoff.id)
            } })
          if (interactive) terminals.terminate(session.id)
          else { session = updateManagedSession(session, 'STOPPING', session.processId); updateManagedSession(session, 'STOPPED', null) }
          await events.publish(result.status === 'COMPLETED'
            ? { type: 'VALIDATION_PASSED', occurredAt: clock(), payload: { projectId, runId: result.runId } }
            : { type: 'VALIDATION_FAILED', occurredAt: clock(), payload: { projectId, runId: result.runId, reason: `Exit code ${result.exitCode}` } })
          return { runId: result.runId, handoffId: created.handoff.id, success: result.status === 'COMPLETED', ...(result.status === 'COMPLETED' ? {} : { reason: `Exit code ${result.exitCode}` }) }
        } catch (error) {
          if (interactive) {
            if (terminals.listLive().some(live => live.id === session.id)) terminals.terminate(session.id)
          } else if (['STARTING', 'ACTIVE', 'IDLE', 'SUSPENDED', 'STOPPING'].includes(session.status)) {
            session = updateManagedSession(session, 'FAILED', null)
          }
          if (repositories.handoffs.get(created.handoff.id)?.status === 'READY') await handoffService.markFailed(created.handoff.id, error instanceof Error ? error.message : String(error))
          throw error
        }
      }, entry.config.profileId)
    },
  }

  const environmentService = new EnvironmentService({
    platform: process.platform,
    shell: terminals.getCapabilities().shell,
    getProject: id => repositories.projects.get(id),
    git: new GitService(),
    catalog: () => execution.catalog(),
    listProfiles: projectId => executionProfiles.list(projectId),
    listTerminals: projectId => repositories.terminals.listByProject(projectId),
    listBrowsers: projectId => repositories.browsers.listByProject(projectId),
    listRuns: projectId => repositories.runs.listByProject(projectId),
    listRunResults: projectId => repositories.results.listByProject(projectId),
    listChecklistItems: projectId => repositories.executableNotes.listByProject(projectId, true),
    getNote: noteId => repositories.notes.get(noteId),
    listRecentActivity: (projectId, limit) => repositories.activity.listRecentByProject(projectId, limit),
    snapshotUsage: () => usageService.latest(),
    interruptTerminal: async sessionId => {
      const session = repositories.terminals.get(sessionId); if (!session) throw new Error('Terminal session not found')
      await permissionService.authorize({ projectId: session.projectId, workSessionId: null, nodeId: session.nodeId, runId: null, terminalSessionId: session.id, capability: 'PROCESS_INTERRUPT', resource: `terminal:${session.id}`, action: 'Interrupt managed terminal', reason: 'User requested interruption of a project-owned process' })
      const run = repositories.runs.listByProject(session.projectId).find(value => value.terminalSessionId === sessionId && runServices.get(value.adapterId)?.ownsSession(sessionId))
      if (run && run.adapterId !== 'shell') await executionProfiles.getAdapter(run.adapterId).interruptRun(run.id)
      else terminals.interrupt(sessionId)
    },
    stopTerminal: async sessionId => {
      const session = repositories.terminals.get(sessionId); if (!session) throw new Error('Terminal session not found')
      await permissionService.authorize({ projectId: session.projectId, workSessionId: null, nodeId: session.nodeId, runId: null, terminalSessionId: session.id, capability: 'PROCESS_TERMINATE', resource: `terminal:${session.id}`, action: 'Stop managed terminal', reason: 'User requested termination of a project-owned process' })
      const run = repositories.runs.listByProject(session.projectId).find(value => value.terminalSessionId === sessionId && runServices.get(value.adapterId)?.ownsSession(sessionId))
      if (run) await runServices.get(run.adapterId)!.stop(run.id)
      else terminals.terminate(sessionId)
    },
    stopBrowser: async (projectId, sessionId) => {
      await permissionService.authorize({ projectId, workSessionId: null, nodeId: repositories.browsers.get(sessionId)?.nodeId ?? null, runId: null, terminalSessionId: null, capability: 'PROCESS_TERMINATE', resource: `browser:${sessionId}`, action: 'Stop isolated Browser session', reason: 'User requested termination of a project-owned Browser process' })
      return browserService.close(projectId, sessionId)
    },
    logRoot: terminalLogRoot,
    runLogRoot: join(options.artifactsRoot ?? join(dirname(options.databasePath), '.data'), 'projects'),
    activityTargetNodes: (activity: readonly ActivityEvent[]) => {
      const projectId = activity[0]?.projectId
      if (!projectId) return new Map<string, string>()
      const nodeIds = new Set(repositories.nodes.listByProject(projectId).map(node => node.id))
      const terminalsById = new Map(repositories.terminals.listByProject(projectId).map(session => [session.id, session]))
      const browsersById = new Map(repositories.browsers.listByProject(projectId).map(session => [session.id, session]))
      const runsById = new Map(repositories.runs.listByProject(projectId).map(run => [run.id, run]))
      const handoffsById = new Map(repositories.handoffs.listByProject(projectId).map(handoff => [handoff.id, handoff]))
      const checklistItems = repositories.executableNotes.listByProject(projectId, true)
      const checklistById = new Map(checklistItems.map(item => [item.id, item]))
      const checklistByRun = new Map(checklistItems.flatMap(item => item.runId ? [[item.runId, item] as const] : []))
      const checklistByHandoff = new Map(checklistItems.flatMap(item => item.handoffId ? [[item.handoffId, item] as const] : []))
      const noteTarget = (noteId: string | null | undefined) => noteId ? repositories.notes.get(noteId)?.nodeId ?? null : null
      const checklistTarget = (item: typeof checklistItems[number] | undefined) => noteTarget(item?.noteId)
      const targets = new Map<string, string>()
      for (const event of activity) {
        if (!event.entityId) continue
        let target: string | null = null
        if (event.entityType === 'Node' || event.entityType === 'Note' || event.entityType === 'Diagram') target = nodeIds.has(event.entityId) ? event.entityId : null
        else if (event.entityType === 'TerminalSession') target = terminalsById.get(event.entityId)?.nodeId ?? null
        else if (event.entityType === 'BrowserSession') target = browsersById.get(event.entityId)?.nodeId ?? null
        else if (event.entityType === 'Run') {
          const run = runsById.get(event.entityId)
          target = run ? terminalsById.get(run.terminalSessionId)?.nodeId ?? checklistTarget(checklistByRun.get(run.id) ?? (run.handoffId ? checklistByHandoff.get(run.handoffId) : undefined)) : null
        } else if (event.entityType === 'Handoff') {
          const handoff = handoffsById.get(event.entityId); const candidate = handoff?.destination.id ?? handoff?.source.id ?? null
          target = candidate && nodeIds.has(candidate) ? candidate : checklistTarget(checklistByHandoff.get(event.entityId) ?? (handoff?.source.kind === 'NOTE_CHECKLIST_ITEM' && handoff.source.id ? checklistById.get(handoff.source.id) : undefined))
        } else if (event.entityType === 'ExecutableChecklistItem') {
          target = checklistTarget(checklistById.get(event.entityId))
        }
        if (target && nodeIds.has(target)) targets.set(event.id, target)
      }
      return targets
    },
  })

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

  const withinWorkspace = (workspacePath: string, targetPath: string) => {
    const location = relative(resolve(workspacePath), resolve(targetPath))
    return location === '' || (!location.startsWith('..') && !location.includes(':'))
  }
  const terminalActions = {
    start: async (input: { readonly projectId: string; readonly cwd: string; readonly nodeId?: string | null | undefined; readonly columns?: number | undefined; readonly rows?: number | undefined }) => {
      const project = repositories.projects.get(input.projectId)
      if (!project) throw new Error(`Project not found: ${input.projectId}`)
      if (input.nodeId) { const node = repositories.nodes.get(input.nodeId); if (!node || node.projectId !== input.projectId || node.type !== 'TERMINAL') throw new Error('Terminal node not found in project') }
      if (!withinWorkspace(project.workspacePath, input.cwd)) await permissionService.authorize({ projectId: input.projectId, workSessionId: null, nodeId: input.nodeId ?? null, runId: null, terminalSessionId: null, capability: 'OUTSIDE_WORKSPACE_ACCESS', resource: input.cwd, action: 'Start terminal outside project workspace', reason: 'The requested terminal working directory is outside the managed project boundary' })
      await permissionService.authorize({ projectId: input.projectId, workSessionId: null, nodeId: input.nodeId ?? null, runId: null, terminalSessionId: null, capability: 'PROCESS_START', resource: `workspace:${project.workspacePath}`, action: 'Start managed terminal', reason: 'Start a project-owned local shell process' })
      return terminals.spawn({ projectId: input.projectId, cwd: input.cwd, ...(input.nodeId === undefined ? {} : { nodeId: input.nodeId }), ...(input.columns === undefined ? {} : { columns: input.columns }), ...(input.rows === undefined ? {} : { rows: input.rows }) })
    },
    interrupt: async (sessionId: string) => {
      const session = repositories.terminals.get(sessionId); if (!session) throw new Error('Terminal session not found')
      await permissionService.authorize({ projectId: session.projectId, workSessionId: null, nodeId: session.nodeId, runId: null, terminalSessionId: sessionId, capability: 'PROCESS_INTERRUPT', resource: `terminal:${sessionId}`, action: 'Interrupt managed terminal', reason: 'Interrupt a project-owned process' })
      terminals.interrupt(sessionId); return terminals.getSession(sessionId)
    },
    stop: async (sessionId: string) => {
      const session = repositories.terminals.get(sessionId); if (!session) throw new Error('Terminal session not found')
      await permissionService.authorize({ projectId: session.projectId, workSessionId: null, nodeId: session.nodeId, runId: null, terminalSessionId: sessionId, capability: 'PROCESS_TERMINATE', resource: `terminal:${sessionId}`, action: 'Stop managed terminal', reason: 'Terminate a project-owned process' })
      terminals.terminate(sessionId); return terminals.getSession(sessionId)
    },
  }
  const browserActions = {
    snapshot: (projectId: string, nodeId: string) => browserService.snapshot(projectId, nodeId),
    create: async (input: Parameters<BrowserService['create']>[0]) => {
      await permissionService.authorize({ projectId: input.projectId, workSessionId: null, nodeId: input.nodeId, runId: null, terminalSessionId: null, capability: 'NETWORK_ACCESS', resource: input.url, action: 'Open isolated Browser page', reason: 'The Browser requires network access to the requested origin' })
      await permissionService.authorize({ projectId: input.projectId, workSessionId: null, nodeId: input.nodeId, runId: null, terminalSessionId: null, capability: 'BROWSER_NAVIGATE', resource: input.url, action: 'Navigate isolated Browser', reason: 'Navigate within the explicit Browser origin policy' })
      return browserService.create(input)
    },
    navigate: async (input: Parameters<BrowserService['navigate']>[0]) => {
      const session = repositories.browsers.get(input.sessionId)
      await permissionService.authorize({ projectId: input.projectId, workSessionId: null, nodeId: session?.nodeId ?? null, runId: null, terminalSessionId: null, capability: 'NETWORK_ACCESS', resource: input.url, action: 'Navigate isolated Browser page', reason: 'The Browser requires network access to the requested origin' })
      await permissionService.authorize({ projectId: input.projectId, workSessionId: null, nodeId: session?.nodeId ?? null, runId: null, terminalSessionId: null, capability: 'BROWSER_NAVIGATE', resource: input.url, action: 'Navigate isolated Browser', reason: 'Navigate within the explicit Browser origin policy' })
      return browserService.navigate(input)
    },
    reload: async (projectId: string, sessionId: string) => {
      const session = repositories.browsers.get(sessionId); if (!session?.currentUrl) throw new Error('Browser session has no URL to reload')
      await permissionService.authorize({ projectId, workSessionId: null, nodeId: session.nodeId, runId: null, terminalSessionId: null, capability: 'NETWORK_ACCESS', resource: session.currentUrl, action: 'Reload isolated Browser page', reason: 'The Browser requires network access to reload the current origin' })
      return browserService.reload(projectId, sessionId)
    },
    observe: async (input: Parameters<BrowserService['observe']>[0]) => {
      const session = repositories.browsers.get(input.sessionId)
      await permissionService.authorize({ projectId: input.projectId, workSessionId: null, nodeId: session?.nodeId ?? null, runId: input.runId, terminalSessionId: null, capability: 'BROWSER_INTERACT', resource: `browser:${input.sessionId}`, action: 'Read isolated Browser observation', reason: 'Capture explicitly requested untrusted page content' })
      return browserService.observe(input)
    },
    close: async (projectId: string, sessionId: string) => {
      const session = repositories.browsers.get(sessionId)
      await permissionService.authorize({ projectId, workSessionId: null, nodeId: session?.nodeId ?? null, runId: null, terminalSessionId: null, capability: 'PROCESS_TERMINATE', resource: `browser:${sessionId}`, action: 'Stop isolated Browser session', reason: 'Terminate a project-owned Browser process' })
      return browserService.close(projectId, sessionId)
    },
  }
  const projectBundleService = new ProjectBundleService({
    load: projectId => repositories.bundles.load(projectId) as ProjectBundleSource,
    persist: (bundle, workspacePath, id, occurredAt) => repositories.bundles.import(bundle, workspacePath, id, occurredAt),
    permissions: permissionService, clock, createId,
  })
  const recoveryService = new RecoveryService({
    store: repositories.recovery, events, clock,
    reconcile: () => {
      const projects = repositories.projects.list()
      const terminalSessions = projects.flatMap(project => repositories.terminals.listByProject(project.id).filter(session => ['STARTING', 'ACTIVE', 'IDLE', 'SUSPENDED', 'STOPPING'].includes(session.status)))
      const browserSessions = projects.flatMap(project => repositories.browsers.listByProject(project.id).filter(session => ['CREATED', 'ACTIVE', 'IDLE'].includes(session.status)))
      const activeRuns = projects.flatMap(project => repositories.runs.listByProject(project.id).filter(run => ['CREATED', 'STARTING', 'RUNNING', 'WAITING_FOR_INPUT'].includes(run.status)))
      const pending = repositories.permissionRequests.pending()
      const runningChecklist = projects.flatMap(project => repositories.executableNotes.listRunning(project.id))
      const recoveredAt = clock()
      repositories.terminals.markLiveAsOrphaned(recoveredAt); repositories.browsers.markLiveAsStopped(recoveredAt)
      for (const session of terminalSessions) void events.publish({ type: 'TERMINAL_SESSION_STATUS_CHANGED', occurredAt: recoveredAt, payload: { projectId: session.projectId, sessionId: session.id, status: 'ORPHANED' } })
      for (const session of browserSessions) void events.publish({ type: 'BROWSER_STOPPED', occurredAt: recoveredAt, payload: { projectId: session.projectId, sessionId: session.id } })
      for (const run of activeRuns) runService.reconcileOrphan(run)
      let checklistItems = 0
      for (const project of projects) checklistItems += executableNotes.reconcileRestart(project.id)
      const permissionRequests = permissionService.expirePending(recoveredAt)
      const affected = terminalSessions[0]?.projectId ?? browserSessions[0]?.projectId ?? activeRuns[0]?.projectId ?? pending[0]?.projectId ?? runningChecklist[0]?.projectId ?? null
      return { projectId: affected, terminalSessions: terminalSessions.length, browserSessions: browserSessions.length, runs: activeRuns.length, permissionRequests, checklistItems }
    },
  })

  const graphql = createNodusGraphQLApi({
    canvasStructure,
    navigation: workSessions,
    usage: usageService,
    browser: browserActions,
    listProjects: () => projectService.list(),
    listActivity: (projectId) => repositories.activity.listByProject(projectId),
    createProject: (input: CreateProjectInput) => projectService.create(input),
    terminals: {
      list: (projectId) => repositories.terminals.listByProject(projectId),
      start: (input) => terminalActions.start(input),
      write: (sessionId, data) => { terminals.write(sessionId, data); return terminals.getSession(sessionId) },
      interrupt: (sessionId) => terminalActions.interrupt(sessionId),
      stop: (sessionId) => terminalActions.stop(sessionId),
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
        const run = repositories.runs.get(runId)
        const result = repositories.results.getByRun(runId)
        if (!result) throw new Error(`RunResult not found: ${runId}`)
        return conversationBridge.formatResult(result, typeof run?.metadata['failureReason'] === 'string' ? run.metadata['failureReason'] : null, typeof run?.metadata['gitObservationAvailable'] === 'boolean' ? run.metadata['gitObservationAvailable'] : null)
      },
      dispatch: async (handoffId, terminalSessionId) => {
        const handoff = repositories.handoffs.get(handoffId)
        if (!handoff) throw new Error(`Handoff not found: ${handoffId}`)
        if (handoff.status !== 'READY') throw new Error(`Handoff is not ready: ${handoffId}`)
        if (handoff.destination.kind === 'CODEX') throw new Error('Codex requires reviewed ExecutionContract: use execution.previewRun and execution.startRun')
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
      updateConnection: (input) => canvasService.updateConnection(input),
    },
    contextSurfaces: {
      previewHandoff: (input) => contextHandoffs.preview(input),
      confirmHandoff: (input) => contextHandoffs.confirm(input),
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
    sources,
  })

  const library = new LibraryService({ store: repositories.library, documents: repositories.canvasDocuments, canvas: canvasStructure, nodes: repositories.nodes, notes: repositories.notes, connections: repositories.connections, projects: repositories.projects, clock, listSources: projectId => [...sources.list(projectId)], saveNote: input => contextSurfaces.saveNote(input) })
  const flows = new FlowRunService({
    store: repositories.library, nodes: repositories.nodes, connections: repositories.connections, notes: repositories.notes, diagrams: repositories.diagrams, selections: repositories.fileSelections, conversations: repositories.nativeConversations, clock,
    fileEvidence: (projectId, paths) => { const project = repositories.projects.get(projectId); return project ? flowFileEvidence(project.workspacePath, paths) : null },
    execution: {
      preview: async (projectId, node, instruction, selectedProfileId, purpose) => {
        const agentId = node.configuration['agentSessionId']
        const session = typeof agentId === 'string' ? repositories.agents.session(agentId) : null
        if (purpose === 'IMPLEMENT') {
          if (!session || session.projectId !== projectId) throw new Error('FLOW_NO_AGENT')
          return execution.previewRun({ projectId, profileId: session.configuration.profileId, agentSessionId: session.id, source: { kind: 'PROJECT', id: projectId }, instruction })
        }
        let profile = (await execution.listProfiles(projectId)).find(item => item.id === selectedProfileId)
        if (!profile || !['codex', 'claude'].includes(profile.executorId)) throw new Error('FLOW_REVIEW_PROFILE')
        if (profile.sandboxMode !== 'read-only' || profile.executorId === 'codex' && profile.permissionMode !== 'deny') {
          const base = profile
          profile = (await execution.listProfiles(projectId)).find(item => item.name === ('Review · ' + base.name).slice(0, 80) && item.executorId === base.executorId && item.model === base.model && item.reasoningMode === base.reasoningMode && item.sandboxMode === 'read-only' && item.permissionMode === (base.executorId === 'codex' ? 'deny' : null))
            ?? await execution.saveProfile({ projectId, name: ('Review · ' + base.name).slice(0, 80), kind: 'REVIEW', executorId: base.executorId as 'codex' | 'claude', model: base.model, reasoningMode: base.reasoningMode, sandboxMode: 'read-only', permissionMode: base.executorId === 'codex' ? 'deny' : null, isDefault: false })
        }
        return execution.previewRun({ projectId, profileId: profile.id, source: { kind: 'PROJECT', id: projectId }, instruction })
      },
      start: (projectId, previewId, beforeDispatch) => execution.startRun(projectId, previewId, beforeDispatch),
      detail: (projectId, runId) => execution.runDetail(projectId, runId),
      saveNote: (projectId, nodeId, markdown, expectedVersion) => contextSurfaces.saveNote({ projectId, nodeId, markdown, expectedVersion }),
    },
  })
  let detachFlowResults: (() => void)[] = []
  const canvasTrash = new CanvasTrashService({
    nodes: repositories.nodes, projects: repositories.projects, canvas: canvasStructure, store: canvasTrashStore, clock,
    isActive: node => {
      if (canvasStructure.runtime(node.projectId).some(item => item.nodeId === node.id && item.canStop)) return true
      const sessionId = node.configuration['agentSessionId']
      if (typeof sessionId !== 'string') return false
      const session = repositories.agents.session(sessionId)
      return interactiveAgentTerminals.isLive(sessionId) || Boolean(session?.activeRunId || session?.reservationId)
    },
  })
  return {
    nativeConversations,
    library,
    flows,
    agentSessions,
    runtime,
    database,
    events,
    terminals,
    shell,
    codex,
    handoffService,
    conversationBridge,
    archive,
    conversationNodes,
    canvasService,
    canvasStructure,
    canvasTrash,
    contextSurfaces,
    contextHandoffs,
    sources,
    browserService,
    usageService,
    environmentService,
    workSessions,
    projectService,
    runService,
    codexRunService,
    claudeRunService,
    geminiRunService,
    executionProfiles,
    executableNotes,
    notificationService,
    permissionService,
    recoveryService,
    projectBundleService,
    profileBackup: new ProfileBackupService({ profileRoot: dirname(options.databasePath), sqlite: database.sqlite, appVersion: options.appVersion ?? 'development', knownMigrations: migrationIds, clock }),
    terminalActions,
    browserActions,
    execution,
    repositories,
    graphql,
    start() {
      migrate(database)
      nativeConversations.reconcile()
      repositories.permissionRules.expireSessionRules()
      detachActivity = attachActivityProjector(events, repositories.activity)
      notificationService.attach()
      detachFlowResults = ['RUN_COMPLETED', 'RUN_FAILED', 'RUN_INTERRUPTED'].map(type => events.subscribe(type as 'RUN_COMPLETED' | 'RUN_FAILED' | 'RUN_INTERRUPTED', event => flows.reconcile(event.payload.projectId)))
      recoveryService.start()
      permissionService.expirePending()
      for (const project of repositories.projects.list()) { reconcileProject(project.id); agentSessions.reconcile(project.id); flows.reconcileRestart(project.id) }
      return runtime.start()
    },
    async stop() {
      permissionService.expirePending()
      await nativeConversations.shutdown()
      await browserService.shutdown()
      await Promise.all([...runServices.values()].map(service => service.shutdown()))
      notificationService.detach()
      for (const detach of detachFlowResults) detach()
      detachFlowResults = []
      detachActivity?.()
      detachActivity = null
      const snapshot = runtime.stop()
      codex.shutdown()
      claude.shutdown()
      gemini.shutdown()
      executionPreviews.clear()
      await terminals.shutdown()
      for (const project of repositories.projects.list()) reconcileProject(project.id)
      recoveryService.markClean()
      database.close()
      return snapshot
    },
  }
}

export type CoreApplication = ReturnType<typeof createCoreApplication>

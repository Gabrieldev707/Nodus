import {
  updateCanvasConnectionInputSchema,
  confirmSurfaceHandoffInputSchema,
  type UpdateCanvasConnectionInput,
  type ConfirmSurfaceHandoffInput,
  captureConversationSelectionInputSchema,
  createCanvasConnectionInputSchema,
  createCanvasNodeInputSchema,
  createProjectInputSchema,
  createHandoffInputSchema,
  createSurfaceHandoffInputSchema,
  createBrowserSessionInputSchema,
  navigateBrowserInputSchema,
  observeBrowserInputSchema,
  type BrowserSession,
  type BrowserObservation,
  type CreateBrowserSessionInput,
  type NavigateBrowserInput,
  type ObserveBrowserInput,
  type CreateSurfaceHandoffInput,
  entityIdSchema,
  saveDiagramInputSchema,
  saveNoteInputSchema,
  setFileSelectionInputSchema,
  startTerminalInputSchema,
  terminalWriteInputSchema,
  toggleChecklistItemInputSchema,
  updateCanvasNodeGeometryInputSchema,
  type ActivityEvent,
  type CaptureConversationSelectionInput,
  type Connection,
  type CreateCanvasConnectionInput,
  type CreateCanvasNodeInput,
  type CreateProjectInput,
  type CreateHandoffInput,
  type Handoff,
  type Diagram,
  type FileSelection,
  type Node,
  type Note,
  type Project,
  type ResourceSample,
  type UsageSnapshot,
  type Run,
  type RunResult,
  type TerminalSession,
  type SaveDiagramInput,
  type SaveNoteInput,
  type SetFileSelectionInput,
  type ToggleChecklistItemInput,
  type WorkspaceEntry,
  type UpdateCanvasNodeGeometryInput,
  compileSourcesInputSchema,
  createSourceInputSchema,
  type CreateSourceInput,
  type Source,
  type SourceInspection,
} from '@nodus/domain'
import { GraphQLError } from 'graphql'
import { navigationCommandSchema, PROFILE_AVATAR_MAX_DATA_URI, type NavigationCommand, type NavigationResult, type NavigationSnapshot } from '@nodus/domain'
import { canvasCommitInputSchema, canvasNodeScopeSchema, type CanvasCommitInput, type CanvasDocument, type CanvasRuntimeItem } from '@nodus/domain'
import { createSchema, createYoga } from 'graphql-yoga'

export interface NodusGraphQLServices {
  readonly canvasStructure?: { snapshot(projectId: string): CanvasDocument; commit(input: CanvasCommitInput): CanvasDocument; runtime(projectId: string): CanvasRuntimeItem[]; stopNode(input: { projectId: string; nodeId: string }): Promise<void> }
  readonly navigation?: { snapshot(): NavigationSnapshot; command(input: NavigationCommand): NavigationResult }
  listProjects(): readonly Project[] | Promise<readonly Project[]>
  createProject(input: CreateProjectInput): Project | Promise<Project>
  listActivity(projectId: string): readonly ActivityEvent[] | Promise<readonly ActivityEvent[]>
  readonly terminals?: NodusTerminalGraphQLServices
  readonly workflows?: NodusWorkflowGraphQLServices
  readonly canvas?: NodusCanvasGraphQLServices
  readonly contextSurfaces?: NodusContextGraphQLServices
  readonly sources?: NodusSourceGraphQLServices
  readonly browser?: NodusBrowserGraphQLServices
  readonly usage?: { snapshot(): Promise<UsageSnapshot> }
}

export interface NodusSourceGraphQLServices {
  create(input: CreateSourceInput): Source | Promise<Source>
  list(projectId: string): readonly Source[] | Promise<readonly Source[]>
  setSelected(projectId: string, sourceId: string, selected: boolean): Source | Promise<Source>
  remove(projectId: string, sourceId: string): void | Promise<void>
  inspect(projectId: string, sourceId: string): SourceInspection | Promise<SourceInspection>
  compile(projectId: string, sourceIds?: readonly string[]): unknown | Promise<unknown>
}

export interface NodusBrowserGraphQLServices {
  snapshot(projectId: string, nodeId: string): { readonly session: BrowserSession | null; readonly allowedOrigins: readonly string[]; readonly observations: readonly BrowserObservation[] }
  create(input: CreateBrowserSessionInput): Promise<BrowserSession>
  navigate(input: NavigateBrowserInput): Promise<BrowserSession>
  reload(projectId: string, sessionId: string): Promise<BrowserSession>
  observe(input: ObserveBrowserInput): Promise<BrowserObservation>
  close(projectId: string, sessionId: string): Promise<BrowserSession>
}

export interface GraphQLContextSelection {
  readonly id: string
  readonly type: string
  readonly ordinal: number
  readonly included: boolean
  readonly source: Readonly<Record<string, unknown>>
  readonly content: string
}

export interface NodusContextGraphQLServices {
  previewHandoff?(input: CreateSurfaceHandoffInput): Promise<unknown>
  confirmHandoff?(input: ConfirmSurfaceHandoffInput): Promise<unknown>
  createHandoff?(input: CreateSurfaceHandoffInput): Handoff | Promise<Handoff>
  filesSnapshot(projectId: string, nodeId: string): readonly WorkspaceEntry[] | Promise<readonly WorkspaceEntry[]>
  setFileSelection(input: SetFileSelectionInput): readonly FileSelection[] | Promise<readonly FileSelection[]>
  getNote(projectId: string, nodeId: string): Note | null | Promise<Note | null>
  saveNote(input: SaveNoteInput): Note | Promise<Note>
  toggleChecklistItem(input: ToggleChecklistItemInput): Note | Promise<Note>
  getDiagram(projectId: string, nodeId: string): Diagram | null | Promise<Diagram | null>
  saveDiagram(input: SaveDiagramInput): Diagram | Promise<Diagram>
  contextForNode(projectId: string, nodeId: string, ordinal: number): readonly GraphQLContextSelection[] | Promise<readonly GraphQLContextSelection[]>
  exportDiagram(diagram: Diagram): string
}

export interface NodusCanvasGraphQLServices {
  updateConnection?(input: UpdateCanvasConnectionInput): Connection | Promise<Connection>
  snapshot(projectId: string): CanvasGraphQLSnapshot | Promise<CanvasGraphQLSnapshot>
  createNode(input: CreateCanvasNodeInput): Node | Promise<Node>
  updateNodeGeometry(input: UpdateCanvasNodeGeometryInput): Node | Promise<Node>
  createConnection(input: CreateCanvasConnectionInput): Connection | Promise<Connection>
}

export interface CanvasGraphQLSnapshot {
  readonly projectId: string
  readonly nodes: readonly Node[]
  readonly connections: readonly Connection[]
  readonly runtime: readonly Readonly<{ nodeId: string; kind: string; status: string }>[]
}

export interface NodusWorkflowGraphQLServices {
  listHandoffs(projectId: string): readonly Handoff[] | Promise<readonly Handoff[]>
  listRuns(projectId: string): readonly Run[] | Promise<readonly Run[]>
  getRunResult(runId: string): RunResult | null | Promise<RunResult | null>
  createHandoff(input: CreateHandoffInput): Handoff | Promise<Handoff>
  dispatch(handoffId: string, terminalSessionId?: string): RunResult | Promise<RunResult>
  captureConversationSelection(input: CaptureConversationSelectionInput): Handoff | Promise<Handoff>
  formatConversationResult(runId: string): string | Promise<string>
}

export interface TerminalOutput {
  readonly sessionId: string
  readonly sequence: number
  readonly data: string
  readonly occurredAt: string
}

export interface NodusTerminalGraphQLServices {
  list(projectId: string): readonly TerminalSession[] | Promise<readonly TerminalSession[]>
  start(input: { projectId: string; cwd: string; nodeId?: string | null | undefined }): TerminalSession | Promise<TerminalSession>
  write(sessionId: string, data: string): TerminalSession | Promise<TerminalSession>
  interrupt(sessionId: string): TerminalSession | Promise<TerminalSession>
  stop(sessionId: string): TerminalSession | Promise<TerminalSession>
  sample(sessionId: string): ResourceSample | Promise<ResourceSample>
  observe(sessionId: string): AsyncIterable<TerminalOutput>
}

const typeDefs = /* GraphQL */ `
  input UpdateCanvasConnectionInput { projectId: ID!, connectionId: ID!, routing: String!, eligibleContextTypes: [String!]! }
  input ConfirmSurfaceHandoffInput { projectId: ID!, previewId: ID! }
  type UsageSession {
    projectId: ID!
    projectName: String!
    sessionId: ID!
    kind: String!
    state: String!
    processId: Int
    runtimeMs: Float
    ramBytes: Float
    peakRamBytes: Float
    cpuPercent: Float
  }
  type ContextUsageTotals { handoffs: Int! items: Int! files: Int! characters: Float! bytes: Float! estimatedTokens: Float }
  type ProjectContextUsage { projectId: ID! projectName: String! prepared: ContextUsageTotals! transferred: ContextUsageTotals! omittedEstimatedTokens: Float }
  type ProjectRunUsage { projectId: ID! projectName: String! total: Int! active: Int! completed: Int! failed: Int! interrupted: Int! durationMs: Float! executors: [String!]! }
  type UsageSnapshot { sampledAt: String! metricsAvailable: Boolean! sessions: [UsageSession!]! runs: [ProjectRunUsage!]! context: [ProjectContextUsage!]! }
  type Project {
    id: ID!
    name: String!
    workspacePath: String!
    createdAt: String!
    updatedAt: String!
  }

  type ActivityEvent {
    id: ID!
    projectId: ID!
    type: String!
    summary: String!
    entityType: String!
    entityId: ID
    occurredAt: String!
  }

  type TerminalSession {
    id: ID!
    projectId: ID!
    nodeId: ID
    status: String!
    cwd: String!
    processId: Int
    logPath: String
    createdAt: String!
    updatedAt: String!
  }

  type TerminalOutput {
    sessionId: ID!
    sequence: Int!
    data: String!
    occurredAt: String!
  }

  type ResourceSample {
    id: ID!
    projectId: ID!
    sessionId: ID
    processId: Int
    runtimeMs: Float!
    ramBytes: Float
    cpuPercent: Float
    sampledAt: String!
  }

  type Handoff {
    id: ID!
    projectId: ID!
    instruction: String!
    status: String!
    createdAt: String!
    sentAt: String
  }

  type Run {
    id: ID!
    projectId: ID!
    terminalSessionId: ID!
    handoffId: ID
    adapterId: String!
    status: String!
    startedAt: String
    completedAt: String
    exitCode: Int
    logPath: String!
    createdAt: String!
    updatedAt: String!
  }

  type RunResult {
    id: ID!
    runId: ID!
    status: String!
    changedFiles: [String!]!
    diffArtifact: String
    durationMs: Float!
    exitCode: Int
    artifacts: [String!]!
    createdAt: String!
  }

  type CanvasNode {
    id: ID!
    projectId: ID!
    type: String!
    x: Float!
    y: Float!
    width: Float!
    height: Float!
    configurationJson: String!
    visualStateJson: String!
    createdAt: String!
    updatedAt: String!
  }

  type CanvasConnection {
    id: ID!
    projectId: ID!
    sourceNodeId: ID!
    targetNodeId: ID!
    direction: String!
    contextPolicyJson: String!
    capabilities: [String!]!
    lastHandoffId: ID
    state: String!
    createdAt: String!
    updatedAt: String!
  }

  type CanvasSnapshot {
    projectId: ID!
    nodes: [CanvasNode!]!
    connections: [CanvasConnection!]!
    runtime: [CanvasRuntime!]!
  }

  type CanvasRuntime {
    nodeId: ID!
    kind: String!
    status: String!
  }

  type WorkspaceEntry {
    path: String!
    name: String!
    kind: String!
    size: Float
    gitStatus: String!
    selected: Boolean!
    children: [WorkspaceEntry!]!
  }

  type FileSelection { id: ID!, projectId: ID!, nodeId: ID!, path: String!, createdAt: String! }
  type Note { id: ID!, projectId: ID!, nodeId: ID, markdown: String!, version: Int!, createdAt: String!, updatedAt: String! }
  type DiagramElement { id: ID!, kind: String!, label: String! }
  type DiagramEdge { id: ID!, sourceId: ID!, targetId: ID!, label: String! }
  type Diagram {
    id: ID!, projectId: ID!, nodeId: ID!, title: String!, elements: [DiagramElement!]!, edges: [DiagramEdge!]!,
    version: Int!, createdAt: String!, updatedAt: String!, exportText: String!
  }
  type NodeContextSelection { id: ID!, type: String!, ordinal: Int!, sourceJson: String!, content: String! }
  type Source {
    id: ID!, projectId: ID!, type: String!, origin: String!, locatorJson: String!, metadataJson: String!, trust: String!,
    referenceMode: String!, selected: Boolean!, baselineSha256: String, baselineBytes: Float, createdAt: String!, updatedAt: String!
  }

  input CreateProjectInput {
    name: String!
    workspacePath: String!
  }

  input HandoffContextInput {
    id: ID!
    type: String!
    ordinal: Int!
    included: Boolean!
    sourceJson: String!
    content: String!
  }

  input CreateHandoffInput {
    projectId: ID!
    sourceKind: String!
    sourceId: ID
    destinationKind: String!
    destinationId: ID
    instruction: String!
    context: [HandoffContextInput!]!
  }

  input CaptureConversationSelectionInput {
    projectId: ID!
    providerId: String!
    conversationSessionId: ID
    destinationKind: String!
    destinationId: ID
    instruction: String!
    selectedText: String!
  }

  input CreateCanvasNodeInput {
    projectId: ID!
    type: String!
    x: Float!
    y: Float!
    width: Float!
    height: Float!
  }

  input UpdateCanvasNodeGeometryInput {
    projectId: ID!
    nodeId: ID!
    x: Float!
    y: Float!
    width: Float!
    height: Float!
  }

  input CreateCanvasConnectionInput {
    projectId: ID!
    sourceNodeId: ID!
    targetNodeId: ID!
  }

  input SetFileSelectionInput { projectId: ID!, nodeId: ID!, path: String!, selected: Boolean! }
  input SaveNoteInput { projectId: ID!, nodeId: ID!, markdown: String!, expectedVersion: Int }
  input ToggleChecklistItemInput { projectId: ID!, noteId: ID!, line: Int!, expectedVersion: Int! }
  input DiagramElementInput { id: ID!, kind: String!, label: String! }
  input DiagramEdgeInput { id: ID!, sourceId: ID!, targetId: ID!, label: String! }
  input SaveDiagramInput {
    projectId: ID!, nodeId: ID!, title: String!, elements: [DiagramElementInput!]!, edges: [DiagramEdgeInput!]!,
    expectedVersion: Int
  }
  input CreateSourceInput {
    projectId: ID!, type: String!, origin: String!, locatorJson: String!, metadataJson: String = "{}", content: String, selected: Boolean = false
  }

  type BrowserSession {
    id: ID!, projectId: ID!, nodeId: ID, status: String!, partition: String!, currentUrl: String, createdAt: String!, updatedAt: String!
  }
  type BrowserObservation {
    id: ID!, projectId: ID!, sessionId: ID!, runId: ID, actor: String!, url: String!, title: String!, text: String!, truncated: Boolean!, observedAt: String!
  }
  type BrowserNodeSnapshot { session: BrowserSession, allowedOrigins: [String!]!, observations: [BrowserObservation!]! }
  input CreateBrowserSessionInput { projectId: ID!, nodeId: ID!, url: String!, allowedOrigins: [String!]! }
  input NavigateBrowserInput { projectId: ID!, sessionId: ID!, url: String! }
  input ObserveBrowserInput { projectId: ID!, sessionId: ID!, runId: ID }

  type Query {
    canvasDocument(projectId: ID!): String!
    canvasRuntime(projectId: ID!): String!
    navigationSnapshot: String!
    usage: UsageSnapshot!
    browserNodeSnapshot(projectId: ID!, nodeId: ID!): BrowserNodeSnapshot!
    health: String!
    projects: [Project!]!
    activity(projectId: ID!): [ActivityEvent!]!
    terminalSessions(projectId: ID!): [TerminalSession!]!
    handoffs(projectId: ID!): [Handoff!]!
    runs(projectId: ID!): [Run!]!
    runResult(runId: ID!): RunResult
    conversationResultTransfer(runId: ID!): String!
    canvas(projectId: ID!): CanvasSnapshot!
    workspaceFiles(projectId: ID!, nodeId: ID!): [WorkspaceEntry!]!
    note(projectId: ID!, nodeId: ID!): Note
    diagram(projectId: ID!, nodeId: ID!): Diagram
    nodeContext(projectId: ID!, nodeId: ID!, firstOrdinal: Int = 0): [NodeContextSelection!]!
    sources(projectId: ID!): [Source!]!
    inspectSource(projectId: ID!, sourceId: ID!): String!
    compileSources(projectId: ID!, sourceIds: [ID!]): String!
  }

  input CreateSurfaceHandoffInput {
    projectId: ID!
    nodeId: ID!
    destinationNodeId: ID!
    instruction: String!
    sourceIds: [ID!]
  }

  type Mutation {
    commitCanvas(inputJson: String!): String!
    stopCanvasNode(inputJson: String!): String!
    navigationCommand(inputJson: String!): String!
    createBrowserSession(input: CreateBrowserSessionInput!): BrowserSession!
    navigateBrowser(input: NavigateBrowserInput!): BrowserSession!
    reloadBrowser(projectId: ID!, sessionId: ID!): BrowserSession!
    observeBrowser(input: ObserveBrowserInput!): BrowserObservation!
    closeBrowser(projectId: ID!, sessionId: ID!): BrowserSession!
    createSurfaceHandoff(input: CreateSurfaceHandoffInput!): Handoff!
    previewSurfaceHandoff(input: CreateSurfaceHandoffInput!): String!
    confirmSurfaceHandoff(input: ConfirmSurfaceHandoffInput!): String!
    updateCanvasConnection(input: UpdateCanvasConnectionInput!): CanvasConnection!
    createProject(input: CreateProjectInput!): Project!
    startTerminal(projectId: ID!, cwd: String!, nodeId: ID): TerminalSession!
    writeTerminal(sessionId: ID!, data: String!): TerminalSession!
    interruptTerminal(sessionId: ID!): TerminalSession!
    stopTerminal(sessionId: ID!): TerminalSession!
    sampleTerminalResources(sessionId: ID!): ResourceSample!
    createHandoff(input: CreateHandoffInput!): Handoff!
    captureConversationSelection(input: CaptureConversationSelectionInput!): Handoff!
    createCanvasNode(input: CreateCanvasNodeInput!): CanvasNode!
    updateCanvasNodeGeometry(input: UpdateCanvasNodeGeometryInput!): CanvasNode!
    createCanvasConnection(input: CreateCanvasConnectionInput!): CanvasConnection!
    setFileSelection(input: SetFileSelectionInput!): [FileSelection!]!
    saveNote(input: SaveNoteInput!): Note!
    toggleChecklistItem(input: ToggleChecklistItemInput!): Note!
    saveDiagram(input: SaveDiagramInput!): Diagram!
    dispatchHandoff(handoffId: ID!, terminalSessionId: ID): RunResult!
    createSource(input: CreateSourceInput!): Source!
    setSourceSelected(projectId: ID!, sourceId: ID!, selected: Boolean!): Source!
    removeSource(projectId: ID!, sourceId: ID!): Boolean!
  }

  type Subscription {
    terminalOutput(sessionId: ID!): TerminalOutput!
  }
`

function requireTerminals(services: NodusGraphQLServices): NodusTerminalGraphQLServices {
  if (!services.terminals) {
    throw new GraphQLError('Terminal runtime is unavailable', { extensions: { code: 'NOT_SUPPORTED' } })
  }
  return services.terminals
}

function requireWorkflows(services: NodusGraphQLServices): NodusWorkflowGraphQLServices {
  if (!services.workflows) {
    throw new GraphQLError('Workflow runtime is unavailable', { extensions: { code: 'NOT_SUPPORTED' } })
  }
  return services.workflows
}

function requireCanvas(services: NodusGraphQLServices): NodusCanvasGraphQLServices {
  if (!services.canvas) {
    throw new GraphQLError('Canvas runtime is unavailable', { extensions: { code: 'NOT_SUPPORTED' } })
  }
  return services.canvas
}

function requireContextSurfaces(services: NodusGraphQLServices): NodusContextGraphQLServices {
  if (!services.contextSurfaces) {
    throw new GraphQLError('Context surfaces are unavailable', { extensions: { code: 'NOT_SUPPORTED' } })
  }
  return services.contextSurfaces
}

function requireSources(services: NodusGraphQLServices): NodusSourceGraphQLServices {
  if (!services.sources) throw new GraphQLError('Source service unavailable', { extensions: { code: 'NOT_SUPPORTED' } })
  return services.sources
}

function requireBrowser(services: NodusGraphQLServices): NodusBrowserGraphQLServices {
  if (!services.browser) throw new GraphQLError('Browser service unavailable')
  return services.browser
}

function validId(value: string): string {
  const parsed = entityIdSchema.safeParse(value)
  if (!parsed.success) throw new GraphQLError('Invalid entity id', { extensions: { code: 'BAD_USER_INPUT' } })
  return parsed.data
}

export function createNodusGraphQLSchema(services: NodusGraphQLServices) {
  return createSchema({
    typeDefs,
    resolvers: {
      Query: {
        canvasDocument: (_parent: unknown, input: { projectId: string }) => {
          if (!services.canvasStructure) throw new GraphQLError('Canvas structure unavailable')
          return JSON.stringify(services.canvasStructure.snapshot(entityIdSchema.parse(input.projectId)))
        },
        canvasRuntime: (_parent: unknown, input: { projectId: string }) => {
          if (!services.canvasStructure) throw new GraphQLError('Canvas structure unavailable')
          return JSON.stringify(services.canvasStructure.runtime(entityIdSchema.parse(input.projectId)))
        },
        navigationSnapshot: () => {
          if (!services.navigation) throw new GraphQLError('Navigation unavailable')
          return JSON.stringify(services.navigation.snapshot())
        },
        usage: () => {
          if (!services.usage) throw new GraphQLError('Usage service unavailable')
          return services.usage.snapshot()
        },
        browserNodeSnapshot: (_parent: unknown, input: { projectId: string; nodeId: string }) =>
          requireBrowser(services).snapshot(validId(input.projectId), validId(input.nodeId)),
        health: () => 'READY',
        projects: () => services.listProjects(),
        activity: (_parent: unknown, input: { projectId: string }) => {
          const parsed = entityIdSchema.safeParse(input.projectId)
          if (!parsed.success) {
            throw new GraphQLError('Invalid project id', { extensions: { code: 'BAD_USER_INPUT' } })
          }
          return services.listActivity(parsed.data)
        },
        terminalSessions: (_parent: unknown, input: { projectId: string }) =>
          requireTerminals(services).list(validId(input.projectId)),
        handoffs: (_parent: unknown, input: { projectId: string }) =>
          requireWorkflows(services).listHandoffs(validId(input.projectId)),
        runs: (_parent: unknown, input: { projectId: string }) =>
          requireWorkflows(services).listRuns(validId(input.projectId)),
        runResult: (_parent: unknown, input: { runId: string }) =>
          requireWorkflows(services).getRunResult(validId(input.runId)),
        conversationResultTransfer: (_parent: unknown, input: { runId: string }) =>
          requireWorkflows(services).formatConversationResult(validId(input.runId)),
        canvas: (_parent: unknown, input: { projectId: string }) =>
          requireCanvas(services).snapshot(validId(input.projectId)),
        workspaceFiles: (_parent: unknown, input: { projectId: string; nodeId: string }) =>
          requireContextSurfaces(services).filesSnapshot(validId(input.projectId), validId(input.nodeId)),
        note: (_parent: unknown, input: { projectId: string; nodeId: string }) =>
          requireContextSurfaces(services).getNote(validId(input.projectId), validId(input.nodeId)),
        diagram: (_parent: unknown, input: { projectId: string; nodeId: string }) =>
          requireContextSurfaces(services).getDiagram(validId(input.projectId), validId(input.nodeId)),
        nodeContext: (_parent: unknown, input: { projectId: string; nodeId: string; firstOrdinal: number }) => {
          if (!Number.isSafeInteger(input.firstOrdinal) || input.firstOrdinal < 0) throw new GraphQLError('Invalid context ordinal')
          return requireContextSurfaces(services).contextForNode(validId(input.projectId), validId(input.nodeId), input.firstOrdinal)
        },
        sources: (_parent: unknown, input: { projectId: string }) => requireSources(services).list(validId(input.projectId)),
        inspectSource: async (_parent: unknown, input: { projectId: string; sourceId: string }) => JSON.stringify(await requireSources(services).inspect(validId(input.projectId), validId(input.sourceId))),
        compileSources: async (_parent: unknown, input: { projectId: string; sourceIds?: string[] }) => {
          if (input.sourceIds === undefined) return JSON.stringify(await requireSources(services).compile(validId(input.projectId)))
          const parsed = compileSourcesInputSchema.safeParse({ projectId: input.projectId, sourceIds: input.sourceIds })
          if (!parsed.success) throw new GraphQLError('Invalid Source compilation input', { extensions: { code: 'BAD_USER_INPUT' } })
          return JSON.stringify(await requireSources(services).compile(parsed.data.projectId, parsed.data.sourceIds))
        },
      },
      CanvasNode: {
        x: (node: Node) => node.position.x,
        y: (node: Node) => node.position.y,
        width: (node: Node) => node.size.width,
        height: (node: Node) => node.size.height,
        configurationJson: (node: Node) => JSON.stringify(node.configuration),
        visualStateJson: (node: Node) => JSON.stringify(node.visualState),
      },
      CanvasConnection: {
        contextPolicyJson: (connection: Connection) => JSON.stringify(connection.contextPolicy),
      },
      Diagram: {
        exportText: (diagram: Diagram) => requireContextSurfaces(services).exportDiagram(diagram),
      },
      NodeContextSelection: {
        sourceJson: (selection: GraphQLContextSelection) => JSON.stringify(selection.source),
      },
      Source: {
        locatorJson: (source: Source) => JSON.stringify(source.locator),
        metadataJson: (source: Source) => JSON.stringify(source.metadata),
      },
      Mutation: {
        commitCanvas: (_parent: unknown, input: { inputJson: string }) => {
          if (!services.canvasStructure || input.inputJson.length > 8_000_000) throw new GraphQLError('Canvas structure unavailable or input too large')
          return JSON.stringify(services.canvasStructure.commit(canvasCommitInputSchema.parse(JSON.parse(input.inputJson))))
        },
        stopCanvasNode: async (_parent: unknown, input: { inputJson: string }) => {
          if (!services.canvasStructure || input.inputJson.length > 1000) throw new GraphQLError('Canvas structure unavailable or input too large')
          await services.canvasStructure.stopNode(canvasNodeScopeSchema.parse(JSON.parse(input.inputJson))); return 'null'
        },
        navigationCommand: (_parent: unknown, input: { inputJson: string }) => {
          if (!services.navigation) throw new GraphQLError('Navigation unavailable')
          if (input.inputJson.length > 900000 + PROFILE_AVATAR_MAX_DATA_URI) throw new GraphQLError('Navigation input exceeds limit')
          const command = navigationCommandSchema.parse(JSON.parse(input.inputJson))
          if (command.type !== 'PREFERENCES' && input.inputJson.length > 900000) throw new GraphQLError('Navigation input exceeds limit')
          return JSON.stringify(services.navigation.command(command))
        },
        createBrowserSession: (_parent: unknown, input: { input: unknown }) => {
          const parsed = createBrowserSessionInputSchema.safeParse(input.input)
          if (!parsed.success) throw new GraphQLError('Invalid Browser session input')
          return requireBrowser(services).create(parsed.data)
        },
        navigateBrowser: (_parent: unknown, input: { input: unknown }) => {
          const parsed = navigateBrowserInputSchema.safeParse(input.input)
          if (!parsed.success) throw new GraphQLError('Invalid Browser navigation input')
          return requireBrowser(services).navigate(parsed.data)
        },
        observeBrowser: (_parent: unknown, input: { input: unknown }) => {
          const parsed = observeBrowserInputSchema.safeParse(input.input)
          if (!parsed.success) throw new GraphQLError('Invalid Browser observation input')
          return requireBrowser(services).observe(parsed.data)
        },
        reloadBrowser: (_parent: unknown, input: { projectId: string; sessionId: string }) => requireBrowser(services).reload(validId(input.projectId), validId(input.sessionId)),
        closeBrowser: (_parent: unknown, input: { projectId: string; sessionId: string }) => requireBrowser(services).close(validId(input.projectId), validId(input.sessionId)),
        createSurfaceHandoff: (_parent: unknown, input: { input: unknown }) => {
          const parsed = createSurfaceHandoffInputSchema.safeParse(input.input)
          if (!parsed.success) throw new GraphQLError('Invalid context Handoff input')
          const surfaces = requireContextSurfaces(services)
          if (!surfaces.createHandoff) throw new GraphQLError('Context Handoff service unavailable')
          return surfaces.createHandoff(parsed.data)
        },
        previewSurfaceHandoff: async (_parent: unknown, input: { input: unknown }) => {
          const parsed = createSurfaceHandoffInputSchema.safeParse(input.input)
          if (!parsed.success) throw new GraphQLError('Invalid context Handoff input')
          const surfaces = requireContextSurfaces(services)
          if (!surfaces.previewHandoff) throw new GraphQLError('Handoff preview unavailable')
          return JSON.stringify(await surfaces.previewHandoff(parsed.data))
        },
        confirmSurfaceHandoff: async (_parent: unknown, input: { input: unknown }) => {
          const parsed = confirmSurfaceHandoffInputSchema.safeParse(input.input)
          if (!parsed.success) throw new GraphQLError('Invalid Handoff confirmation input')
          const surfaces = requireContextSurfaces(services)
          if (!surfaces.confirmHandoff) throw new GraphQLError('Handoff preview unavailable')
          return JSON.stringify(await surfaces.confirmHandoff(parsed.data))
        },
        updateCanvasConnection: (_parent: unknown, input: { input: unknown }) => {
          const parsed = updateCanvasConnectionInputSchema.safeParse(input.input)
          if (!parsed.success) throw new GraphQLError('Invalid Canvas connection settings')
          const canvas = requireCanvas(services)
          if (!canvas.updateConnection) throw new GraphQLError('Connection settings unavailable')
          return canvas.updateConnection(parsed.data)
        },
        createProject: (_parent: unknown, input: { input: unknown }) => {
          const parsed = createProjectInputSchema.safeParse(input.input)
          if (!parsed.success) {
            throw new GraphQLError('Invalid project input', { extensions: { code: 'BAD_USER_INPUT' } })
          }
          return services.createProject(parsed.data)
        },
        createSource: (_parent: unknown, input: { input: { projectId: string; type: string; origin: string; locatorJson: string; metadataJson?: string; content?: string; selected?: boolean } }) => {
          let locator: unknown
          let metadata: unknown
          const { locatorJson, metadataJson, ...sourceInput } = input.input
          try { locator = JSON.parse(locatorJson); metadata = JSON.parse(metadataJson ?? '{}') }
          catch { throw new GraphQLError('Invalid Source input') }
          const parsed = createSourceInputSchema.safeParse({ ...sourceInput, locator, metadata })
          if (!parsed.success) throw new GraphQLError('Invalid Source input')
          return requireSources(services).create(parsed.data)
        },
        setSourceSelected: (_parent: unknown, input: { projectId: string; sourceId: string; selected: boolean }) => requireSources(services).setSelected(validId(input.projectId), validId(input.sourceId), input.selected),
        removeSource: async (_parent: unknown, input: { projectId: string; sourceId: string }) => {
          await requireSources(services).remove(validId(input.projectId), validId(input.sourceId)); return true
        },
        startTerminal: (_parent: unknown, input: { projectId: string; cwd: string; nodeId?: string | null }) => {
          const parsed = startTerminalInputSchema.safeParse(input)
          if (!parsed.success) throw new GraphQLError('Invalid terminal input', { extensions: { code: 'BAD_USER_INPUT' } })
          return requireTerminals(services).start(parsed.data)
        },
        writeTerminal: (_parent: unknown, input: { sessionId: string; data: string }) => {
          const parsed = terminalWriteInputSchema.safeParse(input)
          if (!parsed.success) throw new GraphQLError('Invalid terminal input', { extensions: { code: 'BAD_USER_INPUT' } })
          return requireTerminals(services).write(parsed.data.sessionId, parsed.data.data)
        },
        interruptTerminal: (_parent: unknown, input: { sessionId: string }) =>
          requireTerminals(services).interrupt(validId(input.sessionId)),
        stopTerminal: (_parent: unknown, input: { sessionId: string }) =>
          requireTerminals(services).stop(validId(input.sessionId)),
        sampleTerminalResources: (_parent: unknown, input: { sessionId: string }) =>
          requireTerminals(services).sample(validId(input.sessionId)),
        createHandoff: (_parent: unknown, input: { input: {
          projectId: string
          sourceKind: string
          sourceId?: string | null
          destinationKind: string
          destinationId?: string | null
          instruction: string
          context: Array<{ id: string; type: string; ordinal: number; included: boolean; sourceJson: string; content: string }>
        } }) => {
          let candidate: unknown
          try {
            candidate = {
              projectId: input.input.projectId,
              source: { kind: input.input.sourceKind, id: input.input.sourceId ?? null },
              destination: { kind: input.input.destinationKind, id: input.input.destinationId ?? null },
              instruction: input.input.instruction,
              context: input.input.context.map(({ sourceJson, ...item }) => ({ ...item, source: JSON.parse(sourceJson) })),
            }
          } catch {
            throw new GraphQLError('Invalid Handoff input', { extensions: { code: 'BAD_USER_INPUT' } })
          }
          const parsed = createHandoffInputSchema.safeParse(candidate)
          if (!parsed.success) throw new GraphQLError('Invalid Handoff input', { extensions: { code: 'BAD_USER_INPUT' } })
          return requireWorkflows(services).createHandoff(parsed.data)
        },
        captureConversationSelection: (_parent: unknown, input: { input: {
          projectId: string
          providerId: string
          conversationSessionId?: string | null
          destinationKind: string
          destinationId?: string | null
          instruction: string
          selectedText: string
        } }) => {
          const candidate = {
            projectId: input.input.projectId,
            providerId: input.input.providerId,
            conversationSessionId: input.input.conversationSessionId ?? null,
            destination: { kind: input.input.destinationKind, id: input.input.destinationId ?? null },
            instruction: input.input.instruction,
            selectedText: input.input.selectedText,
          }
          const parsed = captureConversationSelectionInputSchema.safeParse(candidate)
          if (!parsed.success) {
            throw new GraphQLError('Invalid conversation selection input', { extensions: { code: 'BAD_USER_INPUT' } })
          }
          return requireWorkflows(services).captureConversationSelection(parsed.data)
        },
        createCanvasNode: (_parent: unknown, input: { input: {
          projectId: string; type: string; x: number; y: number; width: number; height: number
        } }) => {
          const parsed = createCanvasNodeInputSchema.safeParse({
            projectId: input.input.projectId, type: input.input.type,
            position: { x: input.input.x, y: input.input.y },
            size: { width: input.input.width, height: input.input.height },
          })
          if (!parsed.success) throw new GraphQLError('Invalid Canvas node input', { extensions: { code: 'BAD_USER_INPUT' } })
          return requireCanvas(services).createNode(parsed.data)
        },
        updateCanvasNodeGeometry: (_parent: unknown, input: { input: {
          projectId: string; nodeId: string; x: number; y: number; width: number; height: number
        } }) => {
          const parsed = updateCanvasNodeGeometryInputSchema.safeParse({
            projectId: input.input.projectId, nodeId: input.input.nodeId,
            position: { x: input.input.x, y: input.input.y },
            size: { width: input.input.width, height: input.input.height },
          })
          if (!parsed.success) throw new GraphQLError('Invalid Canvas geometry input', { extensions: { code: 'BAD_USER_INPUT' } })
          return requireCanvas(services).updateNodeGeometry(parsed.data)
        },
        createCanvasConnection: (_parent: unknown, input: { input: {
          projectId: string; sourceNodeId: string; targetNodeId: string
        } }) => {
          const parsed = createCanvasConnectionInputSchema.safeParse(input.input)
          if (!parsed.success) throw new GraphQLError('Invalid Canvas connection input', { extensions: { code: 'BAD_USER_INPUT' } })
          return requireCanvas(services).createConnection(parsed.data)
        },
        setFileSelection: (_parent: unknown, input: { input: unknown }) => {
          const parsed = setFileSelectionInputSchema.safeParse(input.input)
          if (!parsed.success) throw new GraphQLError('Invalid file selection input', { extensions: { code: 'BAD_USER_INPUT' } })
          return requireContextSurfaces(services).setFileSelection(parsed.data)
        },
        saveNote: (_parent: unknown, input: { input: Record<string, unknown> }) => {
          const parsed = saveNoteInputSchema.safeParse({ ...input.input, expectedVersion: input.input['expectedVersion'] ?? null })
          if (!parsed.success) throw new GraphQLError('Invalid Note input', { extensions: { code: 'BAD_USER_INPUT' } })
          return requireContextSurfaces(services).saveNote(parsed.data)
        },
        toggleChecklistItem: (_parent: unknown, input: { input: unknown }) => {
          const parsed = toggleChecklistItemInputSchema.safeParse(input.input)
          if (!parsed.success) throw new GraphQLError('Invalid checklist input', { extensions: { code: 'BAD_USER_INPUT' } })
          return requireContextSurfaces(services).toggleChecklistItem(parsed.data)
        },
        saveDiagram: (_parent: unknown, input: { input: Record<string, unknown> }) => {
          const parsed = saveDiagramInputSchema.safeParse({ ...input.input, expectedVersion: input.input['expectedVersion'] ?? null })
          if (!parsed.success) throw new GraphQLError('Invalid Diagram input', { extensions: { code: 'BAD_USER_INPUT' } })
          return requireContextSurfaces(services).saveDiagram(parsed.data)
        },
        dispatchHandoff: (_parent: unknown, input: { handoffId: string; terminalSessionId?: string | null }) =>
          requireWorkflows(services).dispatch(
            validId(input.handoffId),
            input.terminalSessionId ? validId(input.terminalSessionId) : undefined,
          ),
      },
      Subscription: {
        terminalOutput: {
          subscribe: (_parent: unknown, input: { sessionId: string }) =>
            requireTerminals(services).observe(validId(input.sessionId)),
          resolve: (event: TerminalOutput) => event,
        },
      },
    },
  })
}

export function createNodusGraphQLApi(services: NodusGraphQLServices) {
  const schema = createNodusGraphQLSchema(services)
  return createYoga({
    schema,
    graphqlEndpoint: '/graphql',
    landingPage: false,
    logging: false,
    maskedErrors: false,
  })
}

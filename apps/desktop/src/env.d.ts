import type { CanvasTrashEntry, FlowStepView } from '@nodus/core'
import type {McpBridge} from '../electron/shared/mcp.js'
import type { BackupBridge } from '../electron/shared/backup.js'
import type { ChatGPTAccountStatus } from '../electron/shared/chatgpt-account.js'
import type { CanvasAgentBindingInput } from '@nodus/domain'
import type {NativeConversation,NativeConversationSnapshot,NativeMessage,NativeProviderStatus} from '@nodus/domain'
/// <reference types="vite/client" />
import type { SetupTool, SourceRelation, HistoryRecord } from '../electron/shared/frontend-closure.js'
import type { ExecutionWorkspaceSnapshot, ExecutionPresentation, AgentSession, PreparedExecutionContract } from '@nodus/domain'
import type { SourceService } from '@nodus/orchestration'
import type { WorkspaceFileView, WorkspaceFileDiff } from '@nodus/orchestration'

import type { CapturePolicy, ArchiveCaptureInput, ArchiveCaptureResult, ArchiveQuery, CapturedTranscript, ArchiveEntryView, ArchiveSelectionInput } from '@nodus/domain'
import type { EngineeringRecommendation, Blueprint, BuilderAnswers, BuilderDraft, BuilderProposal, LibraryPath, Recipe, IntegrationCapability } from '@nodus/domain'
import type { RemoteBuilderConfig, RemoteBuilderStatus, BuilderConsentPreview } from '../electron/shared/builder-remote.js'
import type { GitHubBridge } from '../electron/shared/github.js'
import type {
  UpdateCanvasConnectionInput,
  ConfirmSurfaceHandoffInput,
  CanvasDocument, CanvasCommitInput, CanvasRuntimeItem,
  Connection,
  BrowserSession,
  BrowserObservation,
  CreateBrowserSessionInput,
  NavigateBrowserInput,
  ObserveBrowserInput,
  CreateSurfaceHandoffInput,
  CreateCanvasConnectionInput,
  DeleteCanvasConnectionInput,
  CreateCanvasNodeInput,
  Node,
  Project,
  UpdateCanvasNodeGeometryInput,
  Diagram,
  DiagramAssetReference,
  FileSelection,
  Note,
  SaveDiagramInput,
  DependencyDiagram,
  SaveNoteInput,
  SetFileSelectionInput,
  ToggleChecklistItemInput,
  WorkspaceEntry,
  TerminalSession,
  Handoff,
  UsageSnapshot,
  EnvironmentSnapshot,
  ManagedProcessLog,
  NavigationCommand,
  NavigationResult,
  NavigationSnapshot,
  CreateSourceInput,
  Source,
  SourceInspection,
  ExecutionProfile,
  ExecutableNoteConfig,
  ExecutableChecklistItem,
  SaveExecutionProfileInput,
  ConfigureExecutableNoteInput,
  TransitionExecutableItemInput,
  RunExecutionConfigSnapshot,
  NotificationDeepLink,
  NotificationPreferences,
  NotificationRecord,
  NotificationSnapshot,
  PermissionRequest,
  PermissionRule,
  ResolvePermissionInput,
  SavePermissionRuleInput,
  RecoverySnapshot,
  ProjectBundleV1,
} from '@nodus/domain'
import type { NotificationPresentation } from '@nodus/orchestration'
import type { BrowserNodeSnapshot, CanvasSnapshot, ContextSelection, ContextHandoffService, ContextSnapshot, SourceCompilation, StructuredRunDetail, StructuredRunHandle, StructuredRunPreview } from '@nodus/orchestration'
import type { AdapterCapabilities, AvailabilityResult } from '@nodus/terminal-runtime'
import type { ProviderExternalState } from '../electron/shared/provider-surface-policy.js'
import type { ProviderId } from '../electron/shared/provider-surface-policy.js'
import type { ProviderGatewaySnapshot } from '../electron/shared/conversation-provider.js'
type ProviderFocusScope = { projectId: string; nodeId: string; provider: ProviderId; owner: string }
type ProviderFocusBounds = { x: number; y: number; width: number; height: number }

/** Flow engine view of a Library Path (see @nodus/core FlowRunService). */
type FlowState = { startedAt: string | null; recommendations: readonly EngineeringRecommendation[]; steps: readonly FlowStepView[]; edges: ReadonlyArray<{ id: string; source: string; target: string }> }
declare global {
  interface Window {
    readonly nodus?: {
      readonly github: GitHubBridge
      readonly builderRemote: {
        status(): Promise<RemoteBuilderStatus>
        configure(input: RemoteBuilderConfig): Promise<RemoteBuilderStatus>
        credential(input: { provider: 'OPENROUTER'; secret: string }): Promise<RemoteBuilderStatus>
        disconnect(): Promise<RemoteBuilderStatus>
        prepare(input: { projectId: string; answers: BuilderAnswers; request: string }): Promise<BuilderConsentPreview>
        decide(input: { projectId: string; previewId: string; decision: 'CANCEL' | 'ALLOW_ONCE' }): Promise<{ status: 'CANCELLED' | 'PROPOSAL'; proposal?: BuilderProposal; payloadSha256?: string }>
      }
      readonly library: {
        discardDraft(projectId: string, draftId: string): Promise<void>
        recordResearch(input: { projectId: string; nodeId: string; report: unknown; expectedVersion: number | null }): Promise<Note>
        catalog(): Promise<{ blueprints: Blueprint[]; recipes: readonly Recipe[]; favorites: string[]; capabilities: readonly IntegrationCapability[] }>
        favorite(id: string, enabled: boolean): ReturnType<NonNullable<Window['nodus']>['library']['catalog']>
        saveDefinition(input: Blueprint): Promise<Blueprint>
        duplicateDefinition(id: string, version: number): Promise<Blueprint>
        deleteDefinition(id: string): Promise<void>
        paths(projectId: string): Promise<LibraryPath[]>
        drafts(projectId: string): Promise<BuilderDraft[]>
        propose(input: { projectId: string; blueprintId: string; blueprintVersion: number; answers: BuilderAnswers; draftId?: string; proposal?: BuilderProposal }): Promise<BuilderDraft>
        apply(projectId: string, draftId: string): Promise<{ path: LibraryPath; document: CanvasDocument }>
        editPath(input: { projectId: string; pathId: string; name: string; color: LibraryPath['color']; status: LibraryPath['status'] }): Promise<LibraryPath>
        savePath(projectId: string, pathId: string, name: string): Promise<Blueprint>
        flowState(projectId: string, pathId: string): Promise<FlowState>
        flowRun(projectId: string, pathId: string): Promise<FlowState>
        flowPreview(projectId: string, pathId: string, nodeId: string, profileId: string | null, locale: 'en' | 'pt-BR', purpose: 'ANALYZE' | 'IMPLEMENT'): Promise<StructuredRunPreview>
        flowStart(projectId: string, pathId: string, nodeId: string, previewId: string): Promise<StructuredRunHandle>
        flowApplyAnalysis(projectId: string, pathId: string, nodeId: string): Promise<void>
        flowApprove(projectId: string, pathId: string, nodeId: string, locale: 'en' | 'pt-BR'): Promise<{ task: string; agentSessionId: string | null; executorId: string | null }>
        flowComplete(projectId: string, pathId: string, nodeId: string, output: string): Promise<FlowState>
        flowSkip(projectId: string, pathId: string, nodeId: string): Promise<FlowState>
        flowReopen(projectId: string, pathId: string, nodeId: string): Promise<FlowState>
        flowReset(projectId: string, pathId: string): Promise<FlowState>
      }
      readonly providerFocus: {
        confirmAuth(input: ProviderFocusScope & { event: 'USER_SIGNED_IN' | 'USER_SIGNED_OUT' | 'EXPIRE' | 'UNSUPPORTED' }): Promise<ProviderGatewaySnapshot>
        snapshot(input: ProviderFocusScope): Promise<ProviderGatewaySnapshot>
        connect(input: ProviderFocusScope): Promise<ProviderGatewaySnapshot>
        open(input: ProviderFocusScope & { bounds: ProviderFocusBounds }): Promise<ProviderGatewaySnapshot>
        bounds(input: ProviderFocusScope & { bounds: ProviderFocusBounds; visible: boolean }): Promise<void>
        release(input: ProviderFocusScope): Promise<void>
        disconnect(input: ProviderFocusScope): Promise<ProviderGatewaySnapshot>
        reset(input: ProviderFocusScope): Promise<ProviderGatewaySnapshot>
      }
      readonly canvasStructure: { snapshot(projectId: string): Promise<CanvasDocument>; commit(input: CanvasCommitInput): Promise<CanvasDocument>; runtime(projectId: string): Promise<CanvasRuntimeItem[]>; stopNode(input: { projectId: string; nodeId: string }): Promise<void> }
      readonly canvasTrash: {
        list(projectId: string): Promise<CanvasTrashEntry[]>
        restore(projectId: string, nodeId: string): Promise<CanvasDocument>
        purge(projectId: string, nodeId: string, confirmation: 'DELETE'): Promise<void>
      }
      readonly terminal: {
        snapshot(projectId: string, nodeId: string): Promise<{ readonly session: TerminalSession | null; readonly scrollback: string; readonly sequence?:number }>
        start(input: { projectId: string; nodeId: string; columns: number; rows: number }): Promise<TerminalSession>
        write(input: { projectId: string; nodeId: string | null; sessionId: string; data: string }): Promise<void>
        resize(input: { projectId: string; nodeId: string | null; sessionId: string; columns: number; rows: number }): Promise<void>
        interrupt(input: { projectId: string; nodeId: string | null; sessionId: string }): Promise<void>
        stop(input: { projectId: string; nodeId: string | null; sessionId: string }): Promise<void>
        attach(input: { projectId: string; nodeId: string | null; sessionId: string; subscriptionId?: string }): Promise<boolean>
        detach(input: { projectId: string; nodeId: string | null; sessionId: string; subscriptionId?: string }): Promise<boolean>
        onOutput(listener: (event: { sessionId: string; sequence: number; data: string; occurredAt: string; subscriptionId?: string }) => void): () => void
      }
      readonly archive: {
        policy(): Promise<CapturePolicy>
        setPolicy(input: CapturePolicy): Promise<CapturePolicy>
        capture(input: ArchiveCaptureInput): Promise<ArchiveCaptureResult>
        list(input: ArchiveQuery): Promise<CapturedTranscript[]>
        read(input: { projectId: string; archiveId: string }): Promise<ArchiveEntryView>
        pin(input: { projectId: string; archiveId: string; pinned: boolean }): Promise<CapturedTranscript>
        source(input: ArchiveSelectionInput): Promise<Source>
        handoff(input: ArchiveSelectionInput): Promise<{ handoff: Handoff; snapshot: ContextSnapshot }>
        continuation(input: ArchiveSelectionInput): Promise<ContextSnapshot>
      }
      readonly mcp:McpBridge
      readonly nativeConversation: {
      chatgptStatus(input: {projectId:string;nodeId:string}):Promise<ChatGPTAccountStatus>
      chatgptSignIn(input: {projectId:string;nodeId:string;accountId?:string}):Promise<ChatGPTAccountStatus>
      chatgptCancel(input: {projectId:string;nodeId:string}):Promise<ChatGPTAccountStatus>
      chatgptSelect(input: {projectId:string;nodeId:string;accountId:string}):Promise<ChatGPTAccountStatus>
snapshot(projectId:string,nodeId:string):Promise<NativeConversationSnapshot>;create(input:unknown):Promise<NativeConversation>;configure(input:unknown):Promise<readonly NativeProviderStatus[]>;select(input:unknown):Promise<void>;draft(input:unknown):Promise<NativeConversation>;messages(input:unknown):Promise<{messages:NativeMessage[];total:number;hasEarlier:boolean}>;send(input:unknown):Promise<NativeMessage>;cancel(input:unknown):Promise<void>;source(input:unknown):Promise<Source>}
      readonly conversation: {
        timeline(projectId: string, nodeId: string): Promise<{ availableSourceCount: number; objectives: Record<string,string>; sources: Source[]; runs: StructuredRunDetail[] }>
        propose(input: { projectId: string; nodeId: string; providerId: string; instruction: string; selectedText: string; sourceIds: string[] }): Promise<{ handoff: Handoff; snapshot: ContextSnapshot }>
        providerSnapshot(provider: string): Promise<ProviderExternalState>
        openProvider(provider: string): Promise<ProviderExternalState>
        capture(input: { projectId: string; nodeId: string; providerId: string; conversationSessionId: string | null; destination: { kind: string; id: string }; instruction: string; selectedText: string }): Promise<Handoff>
      }
      readonly navigation: { snapshot(): Promise<NavigationSnapshot>; command(input: NavigationCommand): Promise<NavigationResult>; onFlush(flush: () => Promise<void>, onCancel: () => void): () => void }
      readonly appearance: { apply(theme: 'light' | 'graphite' | 'true-black'): Promise<void>; localePreference(): Promise<'en' | 'pt-BR' | 'system'>; saveLocalePreference(value: 'en' | 'pt-BR' | 'system'): Promise<void> }
      readonly frontend: {
        history(projectId:string):Promise<HistoryRecord[]>
        tools():Promise<SetupTool[]>
        relations(projectId:string,sourceId:string):Promise<SourceRelation[]>
        sourceHandoff(projectId:string,sourceId:string,instruction:string):ReturnType<SourceService['createSnapshotHandoff']>
      }
      readonly usage: { snapshot(): Promise<UsageSnapshot> }
      readonly environment: {
        snapshot(projectId: string): Promise<EnvironmentSnapshot>
        activity(projectId: string): Promise<EnvironmentSnapshot['activity']>
        interrupt(projectId: string, sessionId: string): Promise<void>
        stop(projectId: string, sessionId: string): Promise<void>
        log(projectId: string, sessionId: string): Promise<ManagedProcessLog>
      }
      readonly notifications: {
        snapshot(projectId?: string | null): Promise<NotificationSnapshot>
        markRead(notificationId: string): Promise<NotificationRecord>
        markAllRead(projectId?: string | null): Promise<number>
        saveGlobal(preferences: NotificationPreferences): Promise<NotificationPreferences>
        saveProject(projectId: string, preferences: NotificationPreferences): Promise<NotificationPreferences>
        useGlobal(projectId: string): Promise<boolean>
        onChanged(listener: () => void): () => void
        onToast(listener: (value: NotificationPresentation) => void): () => void
        onDeepLink(listener: (value: { readonly notificationId: string; readonly deepLink: NotificationDeepLink }) => void): () => void
      }
      readonly permissions: {
        snapshot(projectId?: string | null): Promise<{ readonly pending: PermissionRequest[]; readonly recent: PermissionRequest[]; readonly rules: PermissionRule[] }>
        resolve(input: ResolvePermissionInput): Promise<PermissionRequest>
        saveRule(input: SavePermissionRuleInput): Promise<PermissionRule>
        removeRule(id: string): Promise<boolean>
      }
      readonly recovery: { snapshot(): Promise<RecoverySnapshot | null> }
      readonly bundle: {
        summary(projectId: string): Promise<ProjectBundleV1['manifest']>
        exportProject(projectId: string): Promise<{ readonly path: string; readonly preview: { readonly projectName: string; readonly manifest: ProjectBundleV1['manifest']; readonly relinkRequired: number } } | null>
        previewImport(authorityProjectId: string): Promise<{ readonly path: string; readonly preview: { readonly projectName: string; readonly manifest: ProjectBundleV1['manifest']; readonly relinkRequired: number } } | null>
        importProject(authorityProjectId: string, sourcePath: string): Promise<Project | null>
      }
      readonly backup: BackupBridge
      readonly runtime: {
        readonly appName: 'Nodus'
        readonly platform: NodeJS.Platform
      }
      readonly canvas: {
        listProjects(): Promise<readonly Project[]>
        openProject(): Promise<Project | null>
        snapshot(projectId: string): Promise<CanvasSnapshot>
        createNode(input: CreateCanvasNodeInput): Promise<Node>
        updateNodeGeometry(input: UpdateCanvasNodeGeometryInput): Promise<Node>
        createConnection(input: CreateCanvasConnectionInput): Promise<Connection>
        deleteConnection(input: DeleteCanvasConnectionInput): Promise<boolean>
        updateConnection(input: UpdateCanvasConnectionInput): Promise<Connection>
      }
      readonly context: {
        createHandoff(input: CreateSurfaceHandoffInput): ReturnType<ContextHandoffService['create']>
        previewHandoff(input: CreateSurfaceHandoffInput): ReturnType<ContextHandoffService['preview']>
        confirmHandoff(input: ConfirmSurfaceHandoffInput): ReturnType<ContextHandoffService['confirm']>
        filesSnapshot(projectId: string, nodeId: string, directoryPath?: string): Promise<readonly WorkspaceEntry[]>
        viewFile(projectId: string, nodeId: string, path: string): Promise<WorkspaceFileView>
        fileDiff(projectId: string, nodeId: string, path: string): Promise<WorkspaceFileDiff>
        setFileSelection(input: SetFileSelectionInput): Promise<readonly FileSelection[]>
        getNote(projectId: string, nodeId: string): Promise<Note | null>
        saveNote(input: SaveNoteInput): Promise<Note>
        toggleChecklistItem(input: ToggleChecklistItemInput): Promise<Note>
        getDiagram(projectId: string, nodeId: string): Promise<Diagram | null>
        dependencyDiagram(projectId: string, nodeId: string): Promise<DependencyDiagram>
        saveDiagram(input: SaveDiagramInput): Promise<Diagram>
        chooseDiagramImage(projectId: string, nodeId: string): Promise<DiagramAssetReference | null>
        diagramAssetData(projectId: string, nodeId: string, artifactRef: string): Promise<string>
        contextForNode(projectId: string, nodeId: string, ordinal?: number): Promise<readonly ContextSelection[]>
        listSources(projectId: string): Promise<readonly Source[]>
        createSource(input: CreateSourceInput): Promise<Source>
        setSourceSelected(projectId: string, sourceId: string, selected: boolean): Promise<Source>
        removeSource(projectId: string, sourceId: string): Promise<void>
        inspectSource(projectId: string, sourceId: string): Promise<SourceInspection>
        compileSources(projectId: string, sourceIds: readonly string[]): Promise<SourceCompilation>
        listHandoffs(projectId: string): Promise<readonly Handoff[]>
        handoffSnapshot(projectId: string, handoffId: string): Promise<ContextSnapshot>
      }
      readonly execution: {
        agentTerminal(projectId:string,agentId:string):Promise<{sessionId:string|null;starting:boolean}>
        startAgentTerminal(projectId:string,agentId:string,approvalId?:string):Promise<string>
        cancelAgentTerminal(projectId:string,agentId:string):Promise<void>
        workspace(projectId: string): Promise<ExecutionWorkspaceSnapshot>
        updatePresentation(input: { projectId: string; id: string; title?: string | null; draft?: string; hidden?: boolean }): Promise<ExecutionPresentation>
        selectSession(projectId: string, id: string | null): Promise<void>
        createShellSession(projectId: string): Promise<TerminalSession>
        workspaceShell(projectId: string, id: string): Promise<{ session: TerminalSession; live: boolean; scrollback: string; sequence: number }>
        prepareAgentTask(input: { projectId: string; sessionId: string; instruction: string; sourceIds: readonly string[]; includePreviousResult: boolean }): Promise<StructuredRunPreview>
        canvasApiProviders(projectId: string): Promise<readonly NativeProviderStatus[]>
        bindCanvasAgent(input: CanvasAgentBindingInput): Promise<Node>
        createAgentSession(projectId: string, profileId: string): Promise<AgentSession>
        listAgentSessions(projectId: string): Promise<readonly AgentSession[]>
        agentSessionDetail(projectId: string, sessionId: string): Promise<{ session: AgentSession; canStop: boolean; presentation: ExecutionPresentation | null; runs: readonly (StructuredRunDetail | null)[] }>
        catalog(): Promise<readonly { readonly capabilities: AdapterCapabilities; readonly availability: AvailabilityResult | null }[]>
        profiles(projectId: string): Promise<readonly ExecutionProfile[]>
        saveProfile(input: SaveExecutionProfileInput): Promise<ExecutionProfile>
        deleteProfile(projectId: string, profileId: string): Promise<void>
        note(projectId: string, noteId: string): Promise<{ readonly config: ExecutableNoteConfig | null; readonly items: readonly ExecutableChecklistItem[] }>
        configureNote(input: ConfigureExecutableNoteInput): Promise<{ readonly config: ExecutableNoteConfig; readonly items: readonly ExecutableChecklistItem[] }>
        transitionItem(input: TransitionExecutableItemInput): Promise<ExecutableChecklistItem>
        previewItem(projectId: string, noteId: string, itemId: string): Promise<{ readonly executionContract?: PreparedExecutionContract | null; readonly previewId: string; readonly projectId: string; readonly noteId: string; readonly itemId: string; readonly instruction: string; readonly snapshot: ContextSnapshot; readonly executionConfig: RunExecutionConfigSnapshot; readonly advancePolicy: 'MANUAL' | 'ON_SUCCESS'; readonly expiresAt: string; readonly warnings: readonly string[] }>
        executeItem(projectId: string, noteId: string, itemId: string, previewId: string): Promise<readonly ExecutableChecklistItem[]>
        previewRun(input: { readonly agentSessionId?: string; readonly projectId: string; readonly profileId: string; readonly source: { readonly kind: 'PROJECT' | 'NOTE' | 'HANDOFF'; readonly id: string }; readonly instruction: string; readonly resumeRunId?: string }): Promise<StructuredRunPreview>
        startRun(projectId: string, previewId: string): Promise<StructuredRunHandle>
        runDetail(projectId: string, runId: string): Promise<StructuredRunDetail | null>
        runDiff(projectId: string, runId: string): Promise<string | null>
        formatRunResult(projectId: string, runId: string): Promise<string>
        addResultToConversation(projectId: string, runId: string, nodeId: string): Promise<Source>
      }
      readonly browser: {
        snapshot(projectId: string, nodeId: string): Promise<BrowserNodeSnapshot>
        create(input: CreateBrowserSessionInput): Promise<BrowserSession>
        navigate(input: NavigateBrowserInput): Promise<BrowserSession>
        reload(projectId: string, sessionId: string): Promise<BrowserSession>
        observe(input: ObserveBrowserInput): Promise<BrowserObservation>
        close(projectId: string, sessionId: string): Promise<BrowserSession>
      }
    }
  }
}

export {}

import type { RunStatus } from './run-state.js'
import type { PermissionCapability, PermissionScope } from './permission.js'
import type { TerminalSessionStatus } from './session-state.js'

export type EntityId = string
export type IsoTimestamp = string

export type NodeType = 'CONVERSATION' | 'TERMINAL' | 'NOTE' | 'DIAGRAM' | 'FILES' | 'BROWSER'
export type ConnectionDirection = 'FORWARD' | 'REVERSE' | 'BIDIRECTIONAL'
export type ConnectionState = 'IDLE' | 'HANDOFF' | 'RUNNING' | 'RESULT' | 'BLOCKED' | 'ERROR'
export type HandoffStatus = 'DRAFT' | 'READY' | 'SENT' | 'FAILED'
export type ContextItemType =
  | 'USER_INSTRUCTION'
  | 'CONVERSATION_SELECTION'
  | 'CAPTURED_TRANSCRIPT_SELECTION'
  | 'NOTE'
  | 'FILE'
  | 'FILE_REFERENCE'
  | 'GIT_DIFF'
  | 'GIT_STATUS'
  | 'RUN_RESULT'
  | 'DIAGRAM_EXPORT'
export type SourceType =
  | 'FILE'
  | 'FOLDER'
  | 'NOTE'
  | 'DIAGRAM'
  | 'GIT_STATUS'
  | 'GIT_DIFF'
  | 'GIT_COMMIT'
  | 'RUN_RESULT'
  | 'CONVERSATION_SELECTION'
  | 'CAPTURED_TRANSCRIPT_SELECTION'
  | 'WEB_SOURCE'
  | 'DOCUMENTATION_URL'
  | 'REPOSITORY_REFERENCE'
  | 'EXTERNAL_INTEGRATION'
export type SourceTrust = 'TRUSTED_LOCAL' | 'UNTRUSTED_DATA'
export type SourceReferenceMode = 'LIVE_REFERENCE' | 'CAPTURED_REFERENCE'
export type SourceStatus = 'AVAILABLE' | 'CHANGED' | 'MISSING' | 'TOO_LARGE' | 'CORRUPT'
export type ChecklistItemStatus = 'TODO' | 'RUNNING' | 'DONE' | 'BLOCKED' | 'SKIPPED'
export type ExecutionProfileKind = 'QUICK' | 'DEEP_WORK' | 'REVIEW' | 'CUSTOM'
export type ChecklistAdvancePolicy = 'MANUAL' | 'ON_SUCCESS'
export type PermissionStatus = 'PENDING' | 'GRANTED' | 'DENIED' | 'EXPIRED'
export type BrowserSessionStatus = 'CREATED' | 'ACTIVE' | 'IDLE' | 'STOPPED' | 'FAILED'

export interface Project {
  readonly id: EntityId
  readonly name: string
  readonly workspacePath: string
  readonly repository: Readonly<{ root: string; isGit: boolean }> | null
  readonly createdAt: IsoTimestamp
  readonly updatedAt: IsoTimestamp
}

export interface CanvasPosition { readonly x: number; readonly y: number }
export interface CanvasSize { readonly width: number; readonly height: number }

export interface Node {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly type: NodeType
  readonly position: CanvasPosition
  readonly size: CanvasSize
  readonly configuration: Readonly<Record<string, unknown>>
  readonly visualState: Readonly<Record<string, unknown>>
  readonly createdAt: IsoTimestamp
  readonly updatedAt: IsoTimestamp
}

export interface Connection {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly sourceNodeId: EntityId
  readonly targetNodeId: EntityId
  readonly direction: ConnectionDirection
  readonly contextPolicy: Readonly<Record<string, unknown>> & {
    readonly routing?: 'SMOOTH' | 'STRAIGHT' | 'STEP'
    readonly eligibleContextTypes?: readonly ContextItemType[]
  }
  readonly capabilities: readonly string[]
  readonly lastHandoffId: EntityId | null
  readonly state: ConnectionState
  readonly createdAt: IsoTimestamp
  readonly updatedAt: IsoTimestamp
}

export interface ConversationSession {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly nodeId: EntityId
  readonly providerId: string
  readonly state: 'CREATED' | 'ACTIVE' | 'STOPPED' | 'FAILED'
  readonly metadata: Readonly<Record<string, unknown>>
  readonly createdAt: IsoTimestamp
  readonly updatedAt: IsoTimestamp
}

export interface TerminalSession {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly nodeId: EntityId | null
  readonly status: TerminalSessionStatus
  readonly cwd: string
  readonly processId: number | null
  readonly logPath: string | null
  readonly createdAt: IsoTimestamp
  readonly updatedAt: IsoTimestamp
}

export interface BrowserSession {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly nodeId: EntityId | null
  readonly status: BrowserSessionStatus
  readonly partition: string
  readonly currentUrl: string | null
  readonly createdAt: IsoTimestamp
  readonly updatedAt: IsoTimestamp
}

export interface Handoff {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly source: Readonly<{ kind: string; id: EntityId | null }>
  readonly destination: Readonly<{ kind: string; id: EntityId | null }>
  readonly instruction: string
  readonly status: HandoffStatus
  readonly createdAt: IsoTimestamp
  readonly sentAt: IsoTimestamp | null
  readonly metadata: Readonly<Record<string, unknown>>
}

export interface BrowserPolicy {
  readonly sessionId: EntityId
  readonly allowedOrigins: readonly string[]
}

export interface BrowserObservation {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly sessionId: EntityId
  readonly runId: EntityId | null
  readonly actor: 'LOCAL_USER'
  readonly url: string
  readonly title: string
  readonly text: string
  readonly truncated: boolean
  readonly observedAt: IsoTimestamp
}

export interface HandoffContextItem {
  readonly id: EntityId
  readonly handoffId: EntityId
  readonly type: ContextItemType
  readonly ordinal: number
  readonly source: Readonly<Record<string, unknown>>
  readonly content: string
  readonly characters: number
  readonly bytes: number
  readonly estimatedTokens: number | null
  readonly contentArtifact: string | null
  readonly contentSha256: string | null
  readonly createdAt: IsoTimestamp
}

export interface Run {
  readonly agentSessionId?: EntityId | null
  readonly executionContractId?: EntityId | null
  readonly executionContractSha256?: string | null
  readonly id: EntityId
  readonly projectId: EntityId
  readonly terminalSessionId: EntityId
  readonly handoffId: EntityId | null
  readonly adapterId: string
  readonly status: RunStatus
  readonly startedAt: IsoTimestamp | null
  readonly completedAt: IsoTimestamp | null
  readonly exitCode: number | null
  readonly logPath: string
  readonly metadata: Readonly<Record<string, unknown>>
  readonly executionConfig?: RunExecutionConfigSnapshot | null
  readonly createdAt: IsoTimestamp
  readonly updatedAt: IsoTimestamp
}

export interface ExecutionSelection {
  readonly executorId: string
  readonly model: string | null
  readonly reasoningMode: string | null
  readonly sandboxMode: string | null
  readonly permissionMode: string | null
}

export interface RunExecutionConfigSnapshot extends ExecutionSelection {
  readonly profileId: EntityId
  readonly profileVersion: number
  readonly adapterVersion: string
  readonly capabilities: Readonly<Record<string, unknown>>
  readonly capturedAt: IsoTimestamp
}

export interface ExecutionProfile extends ExecutionSelection {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly name: string
  readonly kind: ExecutionProfileKind
  readonly isDefault: boolean
  readonly version: number
  readonly createdAt: IsoTimestamp
  readonly updatedAt: IsoTimestamp
}

export interface ExecutableNoteConfig {
  readonly noteId: EntityId
  readonly projectId: EntityId
  readonly enabled: boolean
  readonly profileId: EntityId | null
  readonly advancePolicy: ChecklistAdvancePolicy
  readonly updatedAt: IsoTimestamp
}

export interface ExecutableChecklistItem {
  readonly id: EntityId
  readonly noteId: EntityId
  readonly projectId: EntityId
  readonly identityKey: string
  readonly ordinal: number
  readonly text: string
  readonly status: ChecklistItemStatus
  readonly active: boolean
  readonly runId: EntityId | null
  readonly handoffId: EntityId | null
  readonly lastReason: string | null
  readonly createdAt: IsoTimestamp
  readonly updatedAt: IsoTimestamp
}

export interface RunEvent {
  readonly id: EntityId
  readonly runId: EntityId
  readonly projectId: EntityId
  readonly type: string
  readonly payload: Readonly<Record<string, unknown>>
  readonly occurredAt: IsoTimestamp
}

export interface RunResult {
  readonly agentResponseId?: EntityId | null
  readonly id: EntityId
  readonly runId: EntityId
  readonly status: Extract<RunStatus, 'COMPLETED' | 'FAILED' | 'INTERRUPTED'>
  readonly changedFiles: readonly string[]
  readonly diffArtifact: string | null
  readonly testResults: Readonly<Record<string, unknown>> | null
  readonly durationMs: number
  readonly exitCode: number | null
  readonly sourcesConsulted: readonly Readonly<Record<string, unknown>>[]
  readonly artifacts: readonly string[]
  readonly createdAt: IsoTimestamp
}

export interface Note {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly nodeId: EntityId | null
  readonly markdown: string
  readonly version: number
  readonly createdAt: IsoTimestamp
  readonly updatedAt: IsoTimestamp
}

export interface FileSelection {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly nodeId: EntityId
  readonly path: string
  readonly createdAt: IsoTimestamp
}

export interface SourceLineRange {
  readonly startLine: number
  readonly endLine: number
}

export interface SourceLocator {
  readonly path?: string
  readonly url?: string
  readonly noteId?: EntityId
  readonly diagramId?: EntityId
  readonly runId?: EntityId
  readonly handoffId?: EntityId
  readonly observationId?: EntityId
  readonly revision?: string
  readonly reference?: string
  readonly integrationKind?: string
  readonly range?: SourceLineRange
}

export interface Source {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly type: SourceType
  readonly origin: string
  readonly identityKey: string
  readonly locator: SourceLocator
  readonly metadata: Readonly<Record<string, unknown>>
  readonly trust: SourceTrust
  readonly referenceMode: SourceReferenceMode
  readonly selected: boolean
  readonly payload: string | null
  readonly payloadArtifact: string | null
  readonly payloadSha256: string | null
  readonly payloadBytes: number | null
  readonly baselineSha256: string | null
  readonly baselineBytes: number | null
  readonly createdAt: IsoTimestamp
  readonly updatedAt: IsoTimestamp
}

export interface SourceInspection {
  readonly source: Source
  readonly status: SourceStatus
  readonly currentSha256: string | null
  readonly currentBytes: number | null
  readonly changedSinceCapture: boolean
  readonly reasonCode: string | null
}

export type WorkspaceEntryKind = 'FILE' | 'DIRECTORY'
export type WorkspaceGitStatus = 'MODIFIED' | 'ADDED' | 'DELETED' | 'RENAMED' | 'UNTRACKED' | 'IGNORED' | 'CLEAN' | 'UNAVAILABLE'

export interface WorkspaceEntry {
  readonly path: string
  readonly name: string
  readonly kind: WorkspaceEntryKind
  readonly size: number | null
  readonly gitStatus: WorkspaceGitStatus
  readonly selected: boolean
  readonly children: readonly WorkspaceEntry[]
}

export type DiagramElementKind =
  | 'CONCEPT' | 'PROCESS' | 'DECISION' | 'RESOURCE'
  | 'RECTANGLE' | 'ROUNDED_RECTANGLE' | 'ELLIPSE' | 'DIAMOND'
  | 'TEXT' | 'FREEHAND' | 'FRAME' | 'IMAGE'
export type DiagramRelationshipKind = 'LINE' | 'ARROW'
export interface DiagramPoint { readonly x: number; readonly y: number }
export interface DiagramGeometry {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  readonly rotation: number
}
export interface DiagramElementStyle {
  readonly fill: string
  readonly stroke: string
  readonly strokeWidth: number
  readonly textColor: string
}
export interface DiagramAssetReference {
  readonly artifactRef: string
  readonly mimeType: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif'
  readonly byteLength: number
}
export interface DiagramElement {
  readonly id: string
  readonly kind: DiagramElementKind
  readonly label: string
  readonly geometry?: DiagramGeometry | undefined
  readonly style?: DiagramElementStyle | undefined
  readonly parentId?: string | null | undefined
  readonly zIndex?: number | undefined
  readonly points?: DiagramPoint[] | undefined
  readonly asset?: DiagramAssetReference | null | undefined
}
export interface DiagramEdge {
  readonly id: string
  readonly sourceId: string
  readonly targetId: string
  readonly label: string
  readonly kind?: DiagramRelationshipKind | undefined
  readonly stroke?: string | undefined
  readonly strokeWidth?: number | undefined
}

export interface Diagram {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly nodeId: EntityId
  readonly title: string
  readonly elements: readonly DiagramElement[]
  readonly edges: readonly DiagramEdge[]
  readonly formatVersion?: number | undefined
  readonly version: number
  readonly createdAt: IsoTimestamp
  readonly updatedAt: IsoTimestamp
}

export interface ActivityEvent {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly type: string
  readonly summary: string
  readonly entityType: string
  readonly entityId: EntityId | null
  readonly metadata: Readonly<Record<string, unknown>>
  readonly occurredAt: IsoTimestamp
}

export interface PermissionRequest {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly runId: EntityId | null
  readonly sessionId: EntityId | null
  readonly workSessionId: EntityId | null
  readonly nodeId: EntityId | null
  readonly capability: PermissionCapability
  readonly resource: string
  readonly action: string
  readonly reason: string
  readonly intentKey: string
  readonly status: PermissionStatus
  readonly decisionScope: PermissionScope | null
  readonly resolvedByRuleId: EntityId | null
  readonly createdAt: IsoTimestamp
  readonly resolvedAt: IsoTimestamp | null
}

export interface ResourceSample {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly sessionId: EntityId | null
  readonly processId: number | null
  readonly runtimeMs: number
  readonly ramBytes: number | null
  readonly cpuPercent: number | null
  readonly sampledAt: IsoTimestamp
}

export interface ProjectSettings {
  readonly projectId: EntityId
  readonly values: Readonly<Record<string, unknown>>
  readonly updatedAt: IsoTimestamp
}

export interface ProviderSettings {
  readonly id: EntityId
  readonly projectId: EntityId | null
  readonly providerId: string
  readonly values: Readonly<Record<string, unknown>>
  readonly updatedAt: IsoTimestamp
}

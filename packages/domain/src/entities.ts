import type { RunStatus } from './run-state.js'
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
  | 'NOTE'
  | 'FILE'
  | 'FILE_REFERENCE'
  | 'GIT_DIFF'
  | 'GIT_STATUS'
  | 'RUN_RESULT'
  | 'DIAGRAM_EXPORT'
export type ChecklistItemStatus = 'TODO' | 'RUNNING' | 'DONE' | 'BLOCKED' | 'SKIPPED'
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
  readonly contextPolicy: Readonly<Record<string, unknown>>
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
  readonly createdAt: IsoTimestamp
}

export interface Run {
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

export type DiagramElementKind = 'CONCEPT' | 'PROCESS' | 'DECISION' | 'RESOURCE'
export interface DiagramElement { readonly id: string; readonly kind: DiagramElementKind; readonly label: string }
export interface DiagramEdge { readonly id: string; readonly sourceId: string; readonly targetId: string; readonly label: string }

export interface Diagram {
  readonly id: EntityId
  readonly projectId: EntityId
  readonly nodeId: EntityId
  readonly title: string
  readonly elements: readonly DiagramElement[]
  readonly edges: readonly DiagramEdge[]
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
  readonly capability: string
  readonly resource: string
  readonly reason: string
  readonly status: PermissionStatus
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

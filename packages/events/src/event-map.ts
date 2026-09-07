import type { RunStatus, TerminalSessionStatus } from '@nodus/domain'

export interface EventPayloadMap {
  PROJECT_CREATED: { readonly projectId: string; readonly name: string }
  PROJECT_OPENED: { readonly projectId: string }
  NODE_CREATED: { readonly projectId: string; readonly nodeId: string }
  NODE_GEOMETRY_CHANGED: { readonly projectId: string; readonly nodeId: string }
  CONNECTION_CREATED: { readonly projectId: string; readonly connectionId: string }
  SESSION_CREATED: { readonly projectId: string; readonly sessionId: string }
  SESSION_STARTED: { readonly projectId: string; readonly sessionId: string }
  SESSION_IDLE: { readonly projectId: string; readonly sessionId: string }
  SESSION_STOPPED: { readonly projectId: string; readonly sessionId: string }
  SESSION_FAILED: { readonly projectId: string; readonly sessionId: string; readonly reason: string }
  SESSION_ORPHANED: { readonly projectId: string; readonly sessionId: string }
  HANDOFF_CREATED: { readonly projectId: string; readonly handoffId: string }
  HANDOFF_SENT: { readonly projectId: string; readonly handoffId: string }
  HANDOFF_FAILED: { readonly projectId: string; readonly handoffId: string; readonly reason: string }
  RUN_CREATED: { readonly projectId: string; readonly runId: string; readonly status: RunStatus }
  RUN_STARTED: { readonly projectId: string; readonly runId: string }
  RUN_OUTPUT: { readonly projectId: string; readonly runId: string; readonly byteLength: number }
  RUN_WAITING: { readonly projectId: string; readonly runId: string }
  RUN_RESUMED: { readonly projectId: string; readonly runId: string }
  RUN_COMPLETED: { readonly projectId: string; readonly runId: string; readonly exitCode: number | null }
  RUN_FAILED: { readonly projectId: string; readonly runId: string; readonly reason: string }
  RUN_INTERRUPTED: { readonly projectId: string; readonly runId: string }
  FILE_CHANGED: { readonly projectId: string; readonly path: string }
  FILE_SELECTION_CHANGED: { readonly projectId: string; readonly nodeId: string; readonly path: string; readonly selected: boolean }
  NOTE_UPDATED: { readonly projectId: string; readonly noteId: string; readonly version: number }
  DIAGRAM_UPDATED: { readonly projectId: string; readonly diagramId: string; readonly version: number }
  GIT_STATE_CHANGED: { readonly projectId: string }
  BROWSER_SESSION_CREATED: { readonly projectId: string; readonly sessionId: string }
  BROWSER_NAVIGATED: { readonly projectId: string; readonly sessionId: string; readonly url: string }
  BROWSER_OBSERVED: { readonly projectId: string; readonly sessionId: string; readonly observationId: string }
  BROWSER_BLOCKED: { readonly projectId: string; readonly sessionId: string; readonly origin: string }
  BROWSER_STOPPED: { readonly projectId: string; readonly sessionId: string }
  BROWSER_FAILED: { readonly projectId: string; readonly sessionId: string }
  PERMISSION_REQUESTED: { readonly projectId: string; readonly permissionRequestId: string }
  PERMISSION_GRANTED: { readonly projectId: string; readonly permissionRequestId: string }
  PERMISSION_DENIED: { readonly projectId: string; readonly permissionRequestId: string }
  RESOURCE_SAMPLE_RECORDED: { readonly projectId: string; readonly resourceSampleId: string }
  TERMINAL_SESSION_STATUS_CHANGED: {
    readonly projectId: string
    readonly sessionId: string
    readonly status: TerminalSessionStatus
  }
}

export type EventType = keyof EventPayloadMap

export type EventOf<Type extends EventType> = Readonly<{
  type: Type
  occurredAt: string
  payload: EventPayloadMap[Type]
}>

export type NodusEvent = {
  [Type in EventType]: EventOf<Type>
}[EventType]

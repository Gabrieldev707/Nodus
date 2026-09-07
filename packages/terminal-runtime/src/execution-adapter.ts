export interface AvailabilityResult {
  readonly available: boolean
  readonly reason?: string
  readonly metadata?: Readonly<Record<string, unknown>>
}

export interface StartSessionInput {
  readonly projectId: string
  readonly cwd: string
  readonly nodeId?: string | null
  readonly columns?: number
  readonly rows?: number
}

export interface SessionHandle {
  readonly sessionId: string
}

export interface AdapterInput {
  readonly text: string
}

export type AdapterEvent =
  | Readonly<{ type: 'OUTPUT'; sessionId: string; data: string; sequence: number; occurredAt: string }>
  | Readonly<{ type: 'EXIT'; sessionId: string; exitCode: number; signal?: number; occurredAt: string }>

export interface ExecutionAdapter {
  readonly id: string
  detectAvailability(): Promise<AvailabilityResult>
  startSession(input: StartSessionInput): Promise<SessionHandle>
  send(session: SessionHandle, input: AdapterInput): Promise<void>
  interrupt(session: SessionHandle): Promise<void>
  stop(session: SessionHandle): Promise<void>
  observe(session: SessionHandle): AsyncIterable<AdapterEvent>
}

export interface RunExecutionInput {
  readonly projectId: string
  readonly cwd: string
  readonly runId: string
  readonly instruction: string
  readonly contextPath: string
  readonly terminalSessionId?: string
}

export type RunExecutionEvent =
  | Readonly<{ type: 'DISPATCHED'; sessionId: string; processId?: number; occurredAt: string }>
  | Readonly<{ type: 'OUTPUT'; sessionId: string; data: string; occurredAt: string }>
  | Readonly<{ type: 'COMPLETED'; sessionId: string; exitCode: number | null; occurredAt: string }>

export interface RunExecutionAdapter {
  readonly id: string
  execute(input: RunExecutionInput): AsyncIterable<RunExecutionEvent>
  interruptRun(runId: string): Promise<void>
  stopRun(runId: string): Promise<void>
}

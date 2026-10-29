export interface AvailabilityResult {
  readonly available: boolean
  readonly status?: 'AVAILABLE' | 'UNAVAILABLE' | 'DEGRADED' | 'UNSUPPORTED_CAPABILITY'
  readonly version?: string
  readonly reason?: string
  readonly metadata?: Readonly<Record<string, unknown>>
}

export interface AdapterCapabilities {
  readonly adapterId: string
  readonly label: string
  readonly adapterVersion: string
  readonly models: readonly string[]
  readonly reasoningOptions: readonly string[]
  readonly sandboxModes: readonly string[]
  readonly permissionModes: readonly string[]
  readonly supportsResume: boolean
  readonly supportsInteractiveInput: boolean
  readonly supportsModelSelection: boolean
}

export interface RunExecutionSelection {
  readonly executorId: string
  readonly model: string | null
  readonly reasoningMode: string | null
  readonly sandboxMode: string | null
  readonly permissionMode: string | null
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
  getCapabilities(): AdapterCapabilities
  detectAvailability(): Promise<AvailabilityResult>
  startSession(input: StartSessionInput): Promise<SessionHandle>
  send(session: SessionHandle, input: AdapterInput): Promise<void>
  interrupt(session: SessionHandle): Promise<void>
  stop(session: SessionHandle): Promise<void>
  observe(session: SessionHandle): AsyncIterable<AdapterEvent>
}

export interface RunExecutionInput {
  /** Official vendor UUID captured from a prior CLI event; never a local session handle. */
  readonly resumeSessionId?: string
  readonly projectId: string
  readonly cwd: string
  readonly runId: string
  readonly instruction: string
  readonly contextPath: string
  readonly contractPath?: string
  readonly effectiveSandbox?: 'read-only' | 'workspace-write'
  readonly terminalSessionId?: string
  readonly config?: RunExecutionSelection
}

export type RunExecutionEvent =
  | Readonly<{ type: 'AGENT_MESSAGE'; sessionId: string; vendor: 'codex' | 'claude'; messageId: string; text: string; occurredAt: string }>
  | Readonly<{ type: 'PERMISSION_DENIED'; sessionId: string; vendor: 'codex' | 'claude'; tools: readonly string[]; occurredAt: string }>
  | Readonly<{ type: 'CLI_USAGE'; sessionId: string; vendor: 'codex' | 'claude'; source: string; tokens: Readonly<Record<string, number>>; occurredAt: string }>
  | { readonly type: 'VENDOR_SESSION'; readonly sessionId: string; readonly vendorSessionId: string; readonly vendor: 'codex' | 'claude'; readonly occurredAt: string }
  | Readonly<{ type: 'DISPATCHED'; sessionId: string; processId?: number; occurredAt: string }>
  | Readonly<{ type: 'OUTPUT'; sessionId: string; data: string; occurredAt: string }>
  | Readonly<{ type: 'COMPLETED'; sessionId: string; exitCode: number | null; occurredAt: string }>

export interface RunExecutionAdapter {
  readonly id: string
  getCapabilities(): AdapterCapabilities
  execute(input: RunExecutionInput): AsyncIterable<RunExecutionEvent>
  interruptRun(runId: string): Promise<void>
  stopRun(runId: string): Promise<void>
}

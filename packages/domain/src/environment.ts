import type { ActivityEvent, ExecutionProfile, RunExecutionConfigSnapshot } from './entities.js'
import type { RunStatus } from './run-state.js'

export type ActivityCategory = 'PROJECT' | 'CANVAS' | 'PROCESS' | 'EXECUTION' | 'CONTEXT' | 'BROWSER' | 'RESOURCE'

export interface ProjectGitInfo {
  readonly available: boolean
  readonly root: string | null
  readonly branch: string | null
  readonly revision: string | null
  readonly changedFiles: number
}

export interface EnvironmentAdapterInfo {
  readonly id: string
  readonly label: string
  readonly version: string
  readonly state: 'AVAILABLE' | 'UNAVAILABLE' | 'DEGRADED' | 'UNSUPPORTED_CAPABILITY'
  readonly reason: string | null
}

export interface ManagedProcessInfo {
  readonly projectId: string
  readonly sessionId: string
  readonly nodeId: string | null
  readonly kind: 'TERMINAL' | 'BROWSER'
  readonly state: string
  readonly processId: number | null
  readonly runtimeMs: number | null
  readonly ramBytes: number | null
  readonly peakRamBytes: number | null
  readonly cpuPercent: number | null
  readonly createdAt: string
  readonly updatedAt: string
  readonly canOpenTerminal: boolean
  readonly canInterrupt: boolean
  readonly canStop: boolean
  readonly logAvailable: boolean
  readonly runIds: readonly string[]
}

export interface EnvironmentRunInfo {
  readonly id: string
  readonly handoffId: string | null
  readonly terminalSessionId: string
  readonly checklistItemId: string | null
  readonly noteId: string | null
  readonly targetNodeId: string | null
  readonly status: RunStatus
  readonly executorId: string
  readonly executionConfig: RunExecutionConfigSnapshot | null
  readonly processState: string | null
  readonly liveProcess: boolean
  readonly startedAt: string | null
  readonly completedAt: string | null
  readonly durationMs: number | null
  readonly exitCode: number | null
  readonly resultStatus: 'COMPLETED' | 'FAILED' | 'INTERRUPTED' | null
}

export interface EnvironmentActivityItem extends ActivityEvent {
  readonly category: ActivityCategory
  readonly targetNodeId: string | null
}

export interface EnvironmentSnapshot {
  readonly sampledAt: string
  readonly project: Readonly<{ id: string; name: string; workspacePath: string }>
  readonly platform: string
  readonly shell: string
  readonly git: ProjectGitInfo
  readonly adapters: readonly EnvironmentAdapterInfo[]
  readonly profiles: readonly ExecutionProfile[]
  readonly processes: readonly ManagedProcessInfo[]
  readonly runs: readonly EnvironmentRunInfo[]
  readonly activity: readonly EnvironmentActivityItem[]
  readonly metricsAvailable: boolean
}

export interface ManagedProcessLog {
  readonly sessionId: string
  readonly content: string
  readonly truncated: boolean
  readonly bytes: number
}

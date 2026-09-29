/* global structuredClone */
import { performance } from 'node:perf_hooks'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname } from 'node:path'

const NOT_STARTED = 'NOT_STARTED'
const NOT_OBSERVED = 'NOT_OBSERVED'

export function summarizeElectronProcessTree(processes, electronPid) {
  const valid = (processes ?? []).filter(value => Number.isInteger(value?.ProcessId))
  const children = valid.filter(value => value.ParentProcessId === electronPid)
  const pidsFor = pattern => children.filter(value => pattern.test(String(value.CommandLine ?? ''))).map(value => value.ProcessId).sort((left, right) => left - right)
  return {
    PROCESS_CREATED: Number.isInteger(electronPid) ? true : 'UNKNOWN',
    ELECTRON_PID: Number.isInteger(electronPid) ? electronPid : NOT_OBSERVED,
    RENDERER_PIDS: pidsFor(/--type=renderer(?:\s|$)/iu),
    GPU_PIDS: pidsFor(/--type=gpu-process(?:\s|$)/iu),
    UTILITY_PIDS: pidsFor(/--type=utility(?:\s|$)/iu),
  }
}

function sanitizedLaunchLog(value) {
  if (!value || typeof value !== 'object') return NOT_OBSERVED
  const spec = value.spec && typeof value.spec === 'object' ? {
    executablePath: value.spec.executablePath ?? NOT_OBSERVED,
    args: Array.isArray(value.spec.args) ? value.spec.args : NOT_OBSERVED,
    cwd: value.spec.cwd ?? NOT_OBSERVED,
    gpuMode: value.spec.gpuMode ?? NOT_OBSERVED,
    instrumentation: value.spec.instrumentation ?? NOT_OBSERVED,
  } : NOT_OBSERVED
  return { stdout: value.stdout ?? '', stderr: value.stderr ?? '', spec }
}

function materialError(error, { stage, sourceComponent, scenario, timestamp, lastSuccessfulCheckpoint }) {
  return {
    ERROR_TYPE: error?.name ?? typeof error,
    ERROR_MESSAGE: error instanceof Error ? error.message : String(error),
    ERROR_STACK: typeof error?.stack === 'string' ? error.stack : NOT_OBSERVED,
    ERROR_STAGE: stage ?? NOT_OBSERVED,
    ERROR_TIMESTAMP: timestamp,
    SOURCE_COMPONENT: sourceComponent ?? NOT_OBSERVED,
    SCENARIO: scenario,
    LAST_SUCCESSFUL_CHECKPOINT: lastSuccessfulCheckpoint ?? NOT_STARTED,
  }
}

export async function createPerformanceObservability({ file, scenario, monotonicNow = () => performance.now(), wallClock = () => new Date().toISOString() }) {
  const state = {
    SCHEMA: 'EV12_PERFORMANCE_OBSERVABILITY_V1',
    SCENARIO: scenario,
    CREATED_AT: wallClock(),
    CHECKPOINTS: [],
    LAST_SUCCESSFUL_CHECKPOINT: NOT_STARTED,
    PRIMARY_ERROR: null,
    CLEANUP_ERROR: null,
    DERIVED_INVARIANTS: [],
    PROCESS_CREATE_ATTEMPTED: NOT_STARTED,
    PROCESS_CREATED: NOT_STARTED,
    ELECTRON_PID: NOT_OBSERVED,
    RENDERER_PIDS: NOT_OBSERVED,
    GPU_PIDS: NOT_OBSERVED,
    UTILITY_PIDS: NOT_OBSERVED,
    GPU_RESULT: NOT_STARTED,
    CDP_ATTEMPTED: NOT_STARTED,
    CDP_CONNECTED: NOT_STARTED,
    ORACLE_EVALUATION_STARTED: NOT_STARTED,
    ORACLE_COMPONENT_RESULTS: NOT_OBSERVED,
    ORACLE_READY: NOT_STARTED,
    CONTROLLED_FIXTURE_ACTIVE: NOT_STARTED,
    NATIVE_SAVE_DIALOG_INTERCEPTED: NOT_OBSERVED,
    PERMISSION_REQUEST_MATCHED: NOT_STARTED,
    ALLOW_ONCE_TRIGGERED: NOT_STARTED,
    PERMISSION_RESOLVED_ALLOW_ONCE: NOT_STARTED,
    EXPORT_RESUMED: NOT_STARTED,
    EXPORT_COMPLETED: NOT_STARTED,
    COLLECTOR_STARTED: NOT_STARTED,
    COLLECTOR_RESULT: NOT_STARTED,
    COUNTERS_STARTED: NOT_STARTED,
    COUNTER_RESULT: NOT_STARTED,
    CLEANUP_REGISTERED: NOT_STARTED,
    CLEANUP_STARTED: NOT_STARTED,
    CLEANUP_COUNT: 0,
    CLEANUP_COMPLETED: NOT_STARTED,
    CLEANUP_FAILED: NOT_STARTED,
    CLEANUP_RESULT: NOT_STARTED,
    ELECTRON_EXIT_OBSERVED: NOT_OBSERVED,
    ELECTRON_EXIT_CODE: NOT_OBSERVED,
    ELECTRON_SIGNAL_CODE: NOT_OBSERVED,
    TERMINATION_REQUESTED_BY: NOT_OBSERVED,
    VALIDATOR_EXIT_CODE: NOT_OBSERVED,
    RESIDUAL_PROCESS_COUNT: NOT_OBSERVED,
    LAUNCH_LOG: NOT_OBSERVED,
  }

  async function persist() {
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, `${JSON.stringify(state, null, 2)}\n`, 'utf8')
  }

  async function appendCheckpoint(id, patch = {}, successful = true) {
    Object.assign(state, patch)
    const entry = { sequence: state.CHECKPOINTS.length + 1, id, timestamp: wallClock(), monotonicMs: monotonicNow(), successful }
    state.CHECKPOINTS.push(entry)
    if (successful) state.LAST_SUCCESSFUL_CHECKPOINT = id
    await persist()
    return entry
  }

  await persist()

  return {
    file,
    state,
    checkpoint: (id, patch = {}) => appendCheckpoint(id, patch, true),
    async recordPrimaryError(error, { stage, sourceComponent } = {}) {
      if (state.PRIMARY_ERROR) return state.PRIMARY_ERROR
      const process = error?.launchProcess
      if (process && Number.isInteger(process.pid)) {
        state.PROCESS_CREATED = true
        state.ELECTRON_PID = process.pid
        state.ELECTRON_EXIT_CODE = Number.isInteger(process.exitCode) ? process.exitCode : NOT_OBSERVED
        state.ELECTRON_SIGNAL_CODE = process.signalCode ?? NOT_OBSERVED
      }
      if (error?.launchLog) {
        state.CDP_ATTEMPTED = true
        state.LAUNCH_LOG = sanitizedLaunchLog(error.launchLog)
      }
      if (error?.readinessObservation) {
        state.ORACLE_EVALUATION_STARTED = true
        state.ORACLE_COMPONENT_RESULTS = error.readinessObservation.requiredComponents ?? NOT_OBSERVED
        state.ORACLE_READY = error.readinessObservation.oracleReady === true
      }
      state.PRIMARY_ERROR = materialError(error, {
        stage,
        sourceComponent,
        scenario,
        timestamp: wallClock(),
        lastSuccessfulCheckpoint: state.LAST_SUCCESSFUL_CHECKPOINT,
      })
      await appendCheckpoint('PRIMARY_ERROR_CAPTURED', {}, false)
      return state.PRIMARY_ERROR
    },
    async recordCleanupError(error, { stage = 'CLEANUP_STARTED' } = {}) {
      state.CLEANUP_ERROR = materialError(error, {
        stage,
        sourceComponent: 'cleanup',
        scenario,
        timestamp: wallClock(),
        lastSuccessfulCheckpoint: state.LAST_SUCCESSFUL_CHECKPOINT,
      })
      state.CLEANUP_COMPLETED = false
      state.CLEANUP_FAILED = true
      state.CLEANUP_RESULT = 'FAIL'
      await appendCheckpoint('CLEANUP_ERROR_CAPTURED', {}, false)
      return state.CLEANUP_ERROR
    },
    snapshot: () => structuredClone(state),
    persist,
  }
}

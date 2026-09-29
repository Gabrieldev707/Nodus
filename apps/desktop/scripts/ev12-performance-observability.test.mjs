import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { createPerformanceObservability, summarizeElectronProcessTree } from './ev12-performance-observability.mjs'

async function controlledTrace() {
  const root = await mkdtemp(join(tmpdir(), 'nodus-ev12-observability-test-'))
  let monotonic = 10
  const recorder = await createPerformanceObservability({
    file: join(root, 'trace.json'),
    scenario: 'permission-ui',
    monotonicNow: () => ++monotonic,
    wallClock: () => '2026-09-15T12:00:00.000Z',
  })
  return { root, recorder }
}

async function readTrace(recorder) {
  return JSON.parse(await readFile(recorder.file, 'utf8'))
}

async function withTrace(run) {
  const value = await controlledTrace()
  try { await run(value.recorder) } finally { await rm(value.root, { recursive: true, force: true }) }
}

test('exception before CreateProcess remains the primary error and process stays NOT_STARTED', async () => withTrace(async recorder => {
  await recorder.recordPrimaryError(new Error('pre-create'), { stage: 'FIXTURE_READY', sourceComponent: 'native-validator' })
  const trace = await readTrace(recorder)
  assert.equal(trace.PRIMARY_ERROR.ERROR_MESSAGE, 'pre-create')
  assert.equal(trace.PROCESS_CREATED, 'NOT_STARTED')
}))

test('exception immediately after CreateProcess preserves Electron PID', async () => withTrace(async recorder => {
  await recorder.checkpoint('PROCESS_CREATED', { PROCESS_CREATED: true, ELECTRON_PID: 4312 })
  await recorder.recordPrimaryError(new Error('after-create'), { stage: 'PROCESS_CREATED', sourceComponent: 'cdp-launcher' })
  const trace = await readTrace(recorder)
  assert.equal(trace.PROCESS_CREATED, true)
  assert.equal(trace.ELECTRON_PID, 4312)
}))

test('exception before CDP keeps CDP connected state UNKNOWN', async () => withTrace(async recorder => {
  await recorder.checkpoint('LAUNCH_REQUESTED', { CDP_ATTEMPTED: true, CDP_CONNECTED: 'UNKNOWN' })
  await recorder.recordPrimaryError(new Error('before-cdp'), { stage: 'LAUNCH_REQUESTED', sourceComponent: 'cdp-launcher' })
  assert.equal((await readTrace(recorder)).CDP_CONNECTED, 'UNKNOWN')
}))

test('CDP failure preserves the original error and launch process observation', async () => withTrace(async recorder => {
  const error = Object.assign(new Error('CDP endpoint timeout'), { launchProcess: { pid: 991, exitCode: null, signalCode: null } })
  await recorder.recordPrimaryError(error, { stage: 'CDP_CONNECTING', sourceComponent: 'cdp-launcher' })
  const trace = await readTrace(recorder)
  assert.equal(trace.PRIMARY_ERROR.ERROR_MESSAGE, 'CDP endpoint timeout')
  assert.equal(trace.ELECTRON_PID, 991)
  assert.equal(trace.PROCESS_CREATED, true)
}))

test('exception during oracle retains the last component results', async () => withTrace(async recorder => {
  await recorder.checkpoint('ORACLE_STARTED', { ORACLE_EVALUATION_STARTED: true, ORACLE_COMPONENT_RESULTS: { cdpConnected: true }, ORACLE_READY: false })
  await recorder.recordPrimaryError(new Error('oracle exception'), { stage: 'ORACLE_STARTED', sourceComponent: 'readiness-oracle' })
  assert.deepEqual((await readTrace(recorder)).ORACLE_COMPONENT_RESULTS, { cdpConnected: true })
}))

test('oracle false without exception is an observation rather than a primary error', async () => withTrace(async recorder => {
  await recorder.checkpoint('ORACLE_OBSERVED', { ORACLE_EVALUATION_STARTED: true, ORACLE_READY: false })
  const trace = await readTrace(recorder)
  assert.equal(trace.ORACLE_READY, false)
  assert.equal(trace.PRIMARY_ERROR, null)
}))

test('collector not started remains NOT_STARTED', async () => withTrace(async recorder => {
  assert.equal((await readTrace(recorder)).COLLECTOR_RESULT, 'NOT_STARTED')
}))

test('allow-once and controlled-export evidence starts unknown rather than as false failure', async () => withTrace(async recorder => {
  const trace = await readTrace(recorder)
  assert.equal(trace.CONTROLLED_FIXTURE_ACTIVE, 'NOT_STARTED')
  assert.equal(trace.NATIVE_SAVE_DIALOG_INTERCEPTED, 'NOT_OBSERVED')
  assert.equal(trace.PERMISSION_REQUEST_MATCHED, 'NOT_STARTED')
  assert.equal(trace.ALLOW_ONCE_TRIGGERED, 'NOT_STARTED')
  assert.equal(trace.PERMISSION_RESOLVED_ALLOW_ONCE, 'NOT_STARTED')
  assert.equal(trace.EXPORT_RESUMED, 'NOT_STARTED')
  assert.equal(trace.EXPORT_COMPLETED, 'NOT_STARTED')
}))

test('collector exception is primary and retains collector state', async () => withTrace(async recorder => {
  await recorder.checkpoint('COLLECTOR_STARTED', { COLLECTOR_STARTED: true, COLLECTOR_RESULT: 'PENDING' })
  await recorder.recordPrimaryError(new Error('clock unavailable'), { stage: 'COLLECTOR_STARTED', sourceComponent: 'collector' })
  const trace = await readTrace(recorder)
  assert.equal(trace.COLLECTOR_STARTED, true)
  assert.equal(trace.PRIMARY_ERROR.SOURCE_COMPONENT, 'collector')
}))

test('counters not started remain NOT_STARTED', async () => withTrace(async recorder => {
  assert.equal((await readTrace(recorder)).COUNTER_RESULT, 'NOT_STARTED')
}))

test('scenario adapter exception preserves scenario and stage', async () => withTrace(async recorder => {
  await recorder.recordPrimaryError(new TypeError('locator failed'), { stage: 'SCENARIO_STARTED', sourceComponent: 'permission-ui-adapter' })
  const trace = await readTrace(recorder)
  assert.equal(trace.SCENARIO, 'permission-ui')
  assert.equal(trace.PRIMARY_ERROR.ERROR_STAGE, 'SCENARIO_STARTED')
  assert.equal(trace.PRIMARY_ERROR.ERROR_TYPE, 'TypeError')
}))

test('cleanup registered and executed records exactly one completion', async () => withTrace(async recorder => {
  assert.equal(recorder.state.CLEANUP_COMPLETED, 'NOT_STARTED')
  assert.equal(recorder.state.CLEANUP_FAILED, 'NOT_STARTED')
  assert.equal(recorder.state.ELECTRON_EXIT_OBSERVED, 'NOT_OBSERVED')
  await recorder.checkpoint('CLEANUP_REGISTERED', { CLEANUP_REGISTERED: true, CLEANUP_RESULT: 'PENDING' })
  await recorder.checkpoint('CLEANUP_STARTED', { CLEANUP_STARTED: true, CLEANUP_COUNT: 1 })
  await recorder.checkpoint('CLEANUP_COMPLETED', { CLEANUP_COMPLETED: true, CLEANUP_FAILED: false, CLEANUP_RESULT: 'PASS', ELECTRON_EXIT_OBSERVED: false, ELECTRON_EXIT_CODE: 'NOT_OBSERVED' })
  const trace = await readTrace(recorder)
  assert.equal(trace.CLEANUP_COUNT, 1)
  assert.equal(trace.CLEANUP_RESULT, 'PASS')
  assert.equal(trace.CLEANUP_COMPLETED, true)
  assert.equal(trace.CLEANUP_FAILED, false)
  assert.equal(trace.ELECTRON_EXIT_OBSERVED, false)
  assert.equal(trace.ELECTRON_EXIT_CODE, 'NOT_OBSERVED')
}))

test('cleanup exception is separate from primary error', async () => withTrace(async recorder => {
  await recorder.recordPrimaryError(new Error('primary'), { stage: 'SCENARIO_STARTED', sourceComponent: 'adapter' })
  await recorder.recordCleanupError(new Error('cleanup'), { stage: 'CLEANUP_STARTED' })
  const trace = await readTrace(recorder)
  assert.equal(trace.PRIMARY_ERROR.ERROR_MESSAGE, 'primary')
  assert.equal(trace.CLEANUP_ERROR.ERROR_MESSAGE, 'cleanup')
  assert.equal(trace.CLEANUP_RESULT, 'FAIL')
  assert.equal(trace.CLEANUP_COMPLETED, false)
  assert.equal(trace.CLEANUP_FAILED, true)
}))

test('primary error is never overwritten by a later cleanup error', async () => withTrace(async recorder => {
  await recorder.recordPrimaryError(new Error('first'), { stage: 'CDP_CONNECTING', sourceComponent: 'launcher' })
  await recorder.recordPrimaryError(new Error('second'), { stage: 'SCENARIO_STARTED', sourceComponent: 'adapter' })
  await recorder.recordCleanupError(new Error('cleanup'), { stage: 'CLEANUP_STARTED' })
  const trace = await readTrace(recorder)
  assert.equal(trace.PRIMARY_ERROR.ERROR_MESSAGE, 'first')
  assert.equal(trace.CHECKPOINTS.filter(value => value.id === 'PRIMARY_ERROR_CAPTURED').length, 1)
}))

test('durable artifact exists immediately after material failure', async () => withTrace(async recorder => {
  await recorder.recordPrimaryError(new Error('durable'), { stage: 'CDP_CONNECTING', sourceComponent: 'launcher' })
  assert.equal((await readTrace(recorder)).PRIMARY_ERROR.ERROR_MESSAGE, 'durable')
}))

test('original stack is preserved', async () => withTrace(async recorder => {
  const error = new Error('stacked'); error.stack = 'Error: stacked\n    at original-source:10:20'
  await recorder.recordPrimaryError(error, { stage: 'SCENARIO_STARTED', sourceComponent: 'adapter' })
  assert.match((await readTrace(recorder)).PRIMARY_ERROR.ERROR_STACK, /original-source:10:20/u)
}))

test('checkpoints remain in monotonic sequence', async () => withTrace(async recorder => {
  await recorder.checkpoint('FIXTURE_READY')
  await recorder.checkpoint('LAUNCH_REQUESTED')
  await recorder.checkpoint('CDP_CONNECTING')
  const checkpoints = (await readTrace(recorder)).CHECKPOINTS
  assert.deepEqual(checkpoints.map(value => value.sequence), [1, 2, 3])
  assert.deepEqual(checkpoints.map(value => value.monotonicMs), [11, 12, 13])
}))

test('NOT_STARTED component states are not emitted as derived functional failures', async () => withTrace(async recorder => {
  await recorder.recordPrimaryError(new Error('launch failed'), { stage: 'LAUNCH_REQUESTED', sourceComponent: 'launcher' })
  const trace = await readTrace(recorder)
  assert.deepEqual(trace.DERIVED_INVARIANTS, [])
  assert.equal(trace.ORACLE_READY, 'NOT_STARTED')
  assert.equal(trace.COUNTER_RESULT, 'NOT_STARTED')
}))

test('GPU NOT_STARTED is not converted into GPU failure', async () => withTrace(async recorder => {
  const trace = await readTrace(recorder)
  assert.equal(trace.GPU_RESULT, 'NOT_STARTED')
  assert.equal(trace.DERIVED_INVARIANTS.includes('GPU_VALIDATION_FAILED'), false)
}))

test('zero cleanup count is explicit accounting and not a root cause by default', async () => withTrace(async recorder => {
  const trace = await readTrace(recorder)
  assert.equal(trace.CLEANUP_COUNT, 0)
  assert.equal(trace.CLEANUP_RESULT, 'NOT_STARTED')
  assert.equal(trace.PRIMARY_ERROR, null)
}))

test('observed Electron process tree separates renderer GPU and utility PIDs without guessing', () => {
  assert.deepEqual(summarizeElectronProcessTree([
    { ProcessId: 100, ParentProcessId: 1, CommandLine: 'electron.exe desktop' },
    { ProcessId: 101, ParentProcessId: 100, CommandLine: 'electron.exe --type=renderer' },
    { ProcessId: 102, ParentProcessId: 100, CommandLine: 'electron.exe --type=gpu-process' },
    { ProcessId: 103, ParentProcessId: 100, CommandLine: 'electron.exe --type=utility --utility-sub-type=network' },
    { queryError: 'unobservable row' },
  ], 100), {
    PROCESS_CREATED: true,
    ELECTRON_PID: 100,
    RENDERER_PIDS: [101],
    GPU_PIDS: [102],
    UTILITY_PIDS: [103],
  })
})

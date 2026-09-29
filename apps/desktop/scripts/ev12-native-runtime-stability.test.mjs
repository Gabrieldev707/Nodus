/* global setImmediate */
import assert from 'node:assert/strict'
import { access, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'

import {
  classifyQualificationRun,
  executeFinalQualificationSequence,
  executeQualificationMatrices,
  normalizeNativeResult,
  proveMinimalFixtureAuthority,
  qualificationFailureSignals,
} from './ev12-native-runtime-stability.mjs'

const desktop = resolveDesktop()

function resolveDesktop() {
  return join(dirname(fileURLToPath(import.meta.url)), '..')
}

function rawPass(matrix, ordinal) {
  return {
    runId: `${matrix.toLowerCase()}-${String(ordinal).padStart(2, '0')}`,
    matrix,
    processCreated: true,
    cdpEndpointAvailable: true,
    cdpConnected: true,
    ready: true,
    rendererResponsive: true,
    gpu: { fatal: false, statusDllNotFound: false },
    unexpectedExit: false,
    cleanup: { result: 'PASS', count: 1, fixtureRemoved: true },
    cleanShutdownProven: true,
    shutdownRequested: true,
    processExitEventObserved: true,
    exitCodeObserved: true,
    exitSignalObserved: false,
    forcedTermination: false,
    exitObservationTimedOut: false,
    exitCode: 0,
    residualProcessCount: 0,
    hostSanityBefore: { pass: true },
    hostSanityAfter: { pass: true },
    mainCjsExecutionProven: matrix === 'MINIMAL' ? true : null,
    expectedElectronExecutable: 'electron.exe',
    expectedElectronRuntimeIdentity: 'electron-runtime',
    expectedFixtureIdentity: matrix === 'MINIMAL' ? 'minimal-fixture' : null,
    expectedBuildIdentity: matrix === 'NODUS' ? 'build' : null,
  }
}

test('qualification failure signals cover every all-samples disqualifier', () => {
  const base = rawPass('MINIMAL', 1)
  assert.deepEqual(qualificationFailureSignals(base), [])
  const cases = [
    [{ ...base, processCreated: false }, 'PROCESS_NOT_CREATED'],
    [{ ...base, gpu: { fatal: true, statusDllNotFound: true } }, 'STATUS_DLL_NOT_FOUND'],
    [{ ...base, unexpectedExit: true }, 'UNEXPECTED_PROCESS_EXIT'],
    [{ ...base, cdpConnected: false }, 'CDP_NOT_CONNECTED'],
    [{ ...base, ready: false }, 'READINESS_NOT_PROVEN'],
    [{ ...base, cleanup: { ...base.cleanup, result: 'FAIL' } }, 'CLEAN_SHUTDOWN_FAILED'],
    [{ ...base, cleanup: { ...base.cleanup, fixtureRemoved: false } }, 'FIXTURE_CLEANUP_FAILED'],
    [{ ...base, residualProcessCount: 1 }, 'MATERIAL_ORPHAN'],
    [{ ...base, hostSanityAfter: { pass: false } }, 'HOST_SANITY_AFTER_FAILED'],
  ]
  for (const [record, expected] of cases) assert.ok(qualificationFailureSignals(record).includes(expected))
})

test('minimal Electron control is an executable app fixture rather than a bare source directory', async () => {
  const fixture = join(desktop, 'fixtures', 'ev12-minimal-electron')
  const packageJson = JSON.parse(await readFile(join(fixture, 'package.json'), 'utf8'))
  assert.equal(packageJson.main, 'main.cjs')
  await access(join(fixture, packageJson.main))
  await access(join(fixture, 'index.html'))
  const authority = await proveMinimalFixtureAuthority(join(desktop, '..', '..'))
  assert.equal(authority.fixtureStructure, 'PASS')
  assert.equal(authority.packageEntrypoint, 'PASS')
  assert.equal(authority.entrypointExecutionProofDesign, 'PASS')
  assert.equal(authority.resolvedEntrypoint, join(fixture, 'main.cjs'))
})

test('real fixture entrypoint emits its own deterministic execution marker before readiness', async () => {
  const source = await readFile(join(desktop, 'fixtures', 'ev12-minimal-electron', 'main.cjs'), 'utf8')
  const stdout = []
  const fakeApp = {
    on() {},
    whenReady: () => Promise.resolve(),
    getGPUFeatureStatus: () => ({}),
  }
  class FakeBrowserWindow { async loadFile() {} }
  vm.runInNewContext(source, {
    __dirname: join(desktop, 'fixtures', 'ev12-minimal-electron'),
    require: specifier => specifier === 'electron' ? { app: fakeApp, BrowserWindow: FakeBrowserWindow } : { join },
    process: { stdout: { write: value => stdout.push(value) }, stderr: { write() {} } },
  })
  await new Promise(resolve => setImmediate(resolve))
  assert.match(stdout.join(''), /EV12_MINIMAL_MAIN_CJS_EXECUTED/u)
})

test('classifies one run without averaging away a lifecycle failure', () => {
  const passed = classifyQualificationRun(rawPass('MINIMAL', 1))
  assert.equal(passed.status, 'PASS')
  assert.equal(passed.qualifyingRuntimeFailure, false)
  const failed = classifyQualificationRun({ ...rawPass('MINIMAL', 2), unexpectedExit: true })
  assert.equal(failed.status, 'FAIL')
  assert.equal(failed.qualifyingRuntimeFailure, true)
  assert.deepEqual(failed.failureSignals, ['UNEXPECTED_PROCESS_EXIT'])
})

test('minimal process without fixture entrypoint proof is invalid rather than a runtime failure', () => {
  const invalid = classifyQualificationRun({ ...rawPass('MINIMAL', 1), mainCjsExecutionProven: false })
  assert.equal(invalid.status, 'INVALID')
  assert.equal(invalid.qualifyingRuntimeFailure, false)
  assert.deepEqual(invalid.failureSignals, ['MAIN_CJS_EXECUTION_NOT_PROVEN'])
})

test('cleanup without an observed clean process exit is invalid evidence', () => {
  const invalid = classifyQualificationRun({
    ...rawPass('MINIMAL', 1),
    processExitEventObserved: false,
    exitCodeObserved: false,
    cleanShutdownProven: false,
    exitCode: null,
  })
  assert.equal(invalid.status, 'INVALID')
  assert.equal(invalid.qualifyingRuntimeFailure, false)
  assert.ok(invalid.failureSignals.includes('PROCESS_EXIT_EVENT_NOT_PROVEN'))
  assert.ok(invalid.failureSignals.includes('EXIT_CODE_NOT_PROVEN'))
})

test('executes exactly five minimal and five Nodus attempts with no retries when controls pass', async () => {
  const calls = []
  const outcome = await executeQualificationMatrices({
    runAttempt: async (matrix, ordinal) => { calls.push({ matrix, ordinal }); return rawPass(matrix, ordinal) },
    automatedGatesPass: true,
    identityUnchanged: true,
  })
  assert.deepEqual(calls, [
    ...Array.from({ length: 5 }, (_, index) => ({ matrix: 'MINIMAL', ordinal: index + 1 })),
    ...Array.from({ length: 5 }, (_, index) => ({ matrix: 'NODUS', ordinal: index + 1 })),
  ])
  assert.equal(outcome.final.primaryState, 'A')
  assert.equal(outcome.state.minimalRuns.length, 5)
  assert.equal(outcome.state.nodusRuns.length, 5)
  assert.ok([...outcome.state.minimalRuns, ...outcome.state.nodusRuns].every(run => run.retryCount === 0))
})

test('stops immediately after a valid minimal runtime failure and never enters Nodus', async () => {
  const calls = []
  const outcome = await executeQualificationMatrices({
    runAttempt: async (matrix, ordinal) => {
      calls.push({ matrix, ordinal })
      return ordinal === 2 ? { ...rawPass(matrix, ordinal), gpu: { fatal: true, statusDllNotFound: true } } : rawPass(matrix, ordinal)
    },
    automatedGatesPass: true,
    identityUnchanged: true,
  })
  assert.equal(calls.length, 2)
  assert.ok(calls.every(call => call.matrix === 'MINIMAL'))
  assert.equal(outcome.final.primaryState, 'B')
})

test('stops immediately after an invalid minimal execution and returns state E', async () => {
  const calls = []
  const outcome = await executeQualificationMatrices({
    runAttempt: async (matrix, ordinal) => {
      calls.push({ matrix, ordinal })
      return { ...rawPass(matrix, ordinal), mainCjsExecutionProven: false }
    },
    automatedGatesPass: true,
    identityUnchanged: true,
  })
  assert.deepEqual(calls, [{ matrix: 'MINIMAL', ordinal: 1 }])
  assert.equal(outcome.final.primaryState, 'E')
})

test('failed automated preflight authorizes zero native attempts', async () => {
  const calls = []
  const outcome = await executeQualificationMatrices({
    runAttempt: async (matrix, ordinal) => { calls.push({ matrix, ordinal }); return rawPass(matrix, ordinal) },
    automatedGatesPass: false,
    identityUnchanged: true,
  })
  assert.deepEqual(calls, [])
  assert.equal(outcome.final.primaryState, 'E')
})

test('normalized minimal evidence binds the frozen executable runtime and fixture identities', () => {
  const expectedExecutable = join(desktop, 'node_modules', 'electron', 'dist', 'electron.exe')
  const frozenIdentity = {
    electronRuntime: { executable: expectedExecutable, sha256: 'electron-runtime' },
    build: { sha256: 'build' },
    fixtures: { minimal: { sha256: 'minimal-fixture' } },
  }
  const raw = {
    workerArtifact: {
      status: 'READY', ready: true, cdpConnected: true,
      electron: { pid: 42, exitCode: 0 },
      lifecycle: {
        shutdownRequested: true, processExitEventObserved: true, exitCodeObserved: true,
        exitCode: 0, exitSignalObserved: false, signalCode: null,
        observationTimedOut: false, forcedTermination: false,
        cleanupComplete: true, cleanShutdownProven: true,
      },
      logs: { stdout: '{"event":"EV12_MINIMAL_MAIN_CJS_EXECUTED"}', stderr: '' },
      page: { milestone: { rendererResponsive: true } },
      gpu: { exitCount: 0, exitCodes: [] }, processIds: { gpu: [] },
      cleanup: { result: 'PASS', count: 1 }, fixtureCleanup: { removed: true },
    },
    residualProcessResult: { beforeCleanup: [], afterCleanup: [] },
  }
  const normalized = normalizeNativeResult('MINIMAL', 1, raw, { pass: true }, { pass: true }, frozenIdentity)
  assert.equal(normalized.expectedElectronExecutable, expectedExecutable)
  assert.equal(normalized.expectedElectronRuntimeIdentity, 'electron-runtime')
  assert.equal(normalized.expectedFixtureIdentity, 'minimal-fixture')
  assert.equal(normalized.expectedBuildIdentity, null)
  assert.equal(normalized.mainCjsExecutionProven, true)
  assert.equal(normalized.cleanShutdownProven, true)
  assert.equal(normalized.shutdownRequested, true)
  assert.equal(normalized.processExitEventObserved, true)
  assert.equal(normalized.exitCodeObserved, true)
  assert.equal(normalized.forcedTermination, false)
  assert.equal(normalized.residualProcessCount, 0)
})

test('normalizer never infers clean shutdown when authoritative lifecycle evidence rejects it', () => {
  const frozenIdentity = {
    electronRuntime: { executable: 'electron.exe', sha256: 'electron-runtime' },
    build: { sha256: 'build' },
    fixtures: { minimal: { sha256: 'minimal-fixture' } },
  }
  const raw = {
    workerArtifact: {
      status: 'CLEAN_SHUTDOWN_FAILURE', ready: true, cdpConnected: true,
      electron: { pid: 42, exitCode: 0, signalCode: null },
      lifecycle: {
        shutdownRequested: true, processExitEventObserved: false, exitCodeObserved: false,
        exitCode: null, exitSignalObserved: false, signalCode: null,
        observationTimedOut: true, forcedTermination: true,
        cleanupComplete: true, cleanShutdownProven: false,
      },
      logs: { stdout: '{"event":"EV12_MINIMAL_MAIN_CJS_EXECUTED"}', stderr: '' },
      page: { milestone: { rendererResponsive: true } },
      gpu: { exitCount: 0, exitCodes: [] }, processIds: { gpu: [] },
      cleanup: { result: 'PASS', count: 1 }, fixtureCleanup: { removed: true },
    },
    residualProcessResult: { beforeCleanup: [], afterCleanup: [] },
  }
  const normalized = normalizeNativeResult('MINIMAL', 1, raw, { pass: true }, { pass: true }, frozenIdentity)
  assert.equal(normalized.exitCode, null)
  assert.equal(normalized.processExitEventObserved, false)
  assert.equal(normalized.exitCodeObserved, false)
  assert.equal(normalized.forcedTermination, true)
  assert.equal(normalized.cleanShutdownProven, false)
  assert.equal(classifyQualificationRun(normalized).status, 'INVALID')
})

test('final sequence stops after exactly one non-classificatory canary failure', async () => {
  const calls = []
  const identity = { executionIdentity: 'same', qualificationHarness: { sha256: 'same-harness' } }
  const outcome = await executeFinalQualificationSequence({
    automatedGatesPass: true,
    fixtureAuthorityPass: true,
    captureIdentity: async () => identity,
    runAttempt: async (matrix, ordinal, _identity, phase) => {
      calls.push({ matrix, ordinal, phase })
      return { ...rawPass(matrix, ordinal), processExitEventObserved: false, exitCodeObserved: false, cleanShutdownProven: false }
    },
  })
  assert.deepEqual(calls, [{ matrix: 'MINIMAL', ordinal: 'canary', phase: 'CANARY' }])
  assert.equal(outcome.canary.status, 'INVALID')
  assert.equal(outcome.final.primaryState, 'E')
  assert.equal(outcome.plannedRuns.every(run => run.status === 'NOT_EXECUTED_DUE_TO_STOP'), true)
})

test('final sequence invalidates canary when certification identity changes before freeze', async () => {
  const calls = []
  const identities = [
    { executionIdentity: 'canary', qualificationHarness: { sha256: 'harness-a' } },
    { executionIdentity: 'changed', qualificationHarness: { sha256: 'harness-b' } },
  ]
  const outcome = await executeFinalQualificationSequence({
    automatedGatesPass: true,
    fixtureAuthorityPass: true,
    captureIdentity: async () => identities.shift(),
    runAttempt: async (matrix, ordinal, _identity, phase) => { calls.push({ matrix, ordinal, phase }); return rawPass(matrix, ordinal) },
  })
  assert.equal(calls.length, 1)
  assert.equal(outcome.canary.status, 'PASS')
  assert.equal(outcome.canaryIdentityInvalidated, true)
  assert.equal(outcome.final.primaryState, 'E')
})

test('final sequence performs exactly one canary then five minimal and five Nodus runs', async () => {
  const calls = []
  const milestones = []
  const identity = { executionIdentity: 'same', qualificationHarness: { sha256: 'same-harness' } }
  const outcome = await executeFinalQualificationSequence({
    automatedGatesPass: true,
    fixtureAuthorityPass: true,
    captureIdentity: async () => identity,
    onCanaryComplete: async () => { milestones.push('CANARY_DURABLE') },
    onIdentityFrozen: async () => { milestones.push('IDENTITY_DURABLE') },
    runAttempt: async (matrix, ordinal, _identity, phase) => {
      if (phase === 'MATRIX' && calls.length === 1) milestones.push('FIRST_MATRIX_RUN')
      calls.push({ matrix, ordinal, phase })
      return rawPass(matrix, ordinal)
    },
  })
  assert.deepEqual(calls, [
    { matrix: 'MINIMAL', ordinal: 'canary', phase: 'CANARY' },
    ...Array.from({ length: 5 }, (_, index) => ({ matrix: 'MINIMAL', ordinal: index + 1, phase: 'MATRIX' })),
    ...Array.from({ length: 5 }, (_, index) => ({ matrix: 'NODUS', ordinal: index + 1, phase: 'MATRIX' })),
  ])
  assert.equal(outcome.final.primaryState, 'A')
  assert.equal(outcome.plannedRuns.every(run => run.status === 'EXECUTED'), true)
  assert.deepEqual(milestones, ['CANARY_DURABLE', 'IDENTITY_DURABLE', 'FIRST_MATRIX_RUN'])
})

test('final sequence stops the matrix at its first invalid execution', async () => {
  const calls = []
  const identity = { executionIdentity: 'same', qualificationHarness: { sha256: 'same-harness' } }
  const outcome = await executeFinalQualificationSequence({
    automatedGatesPass: true,
    fixtureAuthorityPass: true,
    captureIdentity: async () => identity,
    runAttempt: async (matrix, ordinal, _identity, phase) => {
      calls.push({ matrix, ordinal, phase })
      if (phase === 'MATRIX') return { ...rawPass(matrix, ordinal), exitCodeObserved: false }
      return rawPass(matrix, ordinal)
    },
  })
  assert.equal(calls.length, 2)
  assert.equal(outcome.final.primaryState, 'E')
  assert.equal(outcome.plannedRuns.filter(run => run.status === 'EXECUTED').length, 1)
  assert.equal(outcome.plannedRuns.filter(run => run.status === 'NOT_EXECUTED_DUE_TO_STOP').length, 9)
})

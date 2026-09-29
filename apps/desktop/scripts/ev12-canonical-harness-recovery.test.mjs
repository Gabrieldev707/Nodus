/* global URL */
import assert from 'node:assert/strict'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { launchEv12ViaCdp } from './ev12-cdp-launch.mjs'
import {
  CANONICAL_WORKER_LAUNCHER,
  finalizeIsolatedResult,
  inspectRendererMilestone,
  runStartupWorkerAttempt,
  subclassifyStartupFailure,
  writeDurableParentResult,
} from './ev12-canonical-harness-recovery.mjs'

function fakeState() {
  return { primary: { launchConfiguration: { executablePath: 'electron.exe', args: ['desktop'], cwd: 'fixture', env: {} } } }
}

function cleanLifecycle(overrides = {}) {
  return {
    shutdownRequested: true,
    shutdownRequestedAt: '2026-09-22T00:00:00.000Z',
    shutdownRequestError: null,
    processExitEventObserved: true,
    exitCodeObserved: true,
    exitCode: 0,
    exitSignalObserved: false,
    signalCode: null,
    exitObservedAt: '2026-09-22T00:00:00.001Z',
    observationTimedOut: false,
    forcedTermination: false,
    browserCleanupError: null,
    cleanupComplete: true,
    cleanShutdownProven: true,
    ...overrides,
  }
}

function fakeApp({ closeError = null, closeResult = cleanLifecycle(), processExitCode = null } = {}) {
  let closeCalls = 0
  return {
    app: {
      endpoint: 'ws://127.0.0.1/devtools/browser/test',
      process: { pid: 42, exitCode: processExitCode, signalCode: null },
      spec: { gpuMode: 'PRODUCT_DEFAULT', env: { TEST_SECRET: 'must-not-persist', NODUS_DATA_PATH: 'fixture.sqlite' } },
      logs: () => ({ stdout: '{"event":"NODUS_DESKTOP_READY"}', stderr: '' }),
      firstWindow: async () => ({
        isClosed: () => false,
        url: () => 'file:///desktop/dist/index.html',
        evaluate: async () => ({ responsive: true, domReadyState: 'complete', preloadInitialized: true, appShellExists: true, rootChildCount: 1 }),
        on: () => undefined,
      }),
      close: async () => { closeCalls += 1; if (closeError) throw closeError; return closeResult },
    },
    closeCalls: () => closeCalls,
  }
}

test('worker is wired to the canonical CDP launcher', () => {
  assert.strictEqual(CANONICAL_WORKER_LAUNCHER, launchEv12ViaCdp)
})

test('worker calls canonical cleanup exactly once after READY', async () => {
  const fake = fakeApp()
  const result = await runStartupWorkerAttempt({
    stateFactory: async () => fakeState(),
    launcher: async () => fake.app,
    waitReady: async () => ({ observedAt: 1 }),
    processSnapshot: () => [],
    environment: {}, desktop: 'desktop', evidenceDir: 'evidence',
  })
  assert.equal(result.status, 'READY')
  assert.deepEqual(result.readinessObservation, { observedAt: 1 })
  assert.equal(fake.closeCalls(), 1)
  assert.equal(result.lifecycle.shutdownRequested, true)
  assert.equal(result.lifecycle.processExitEventObserved, true)
  assert.equal(result.lifecycle.exitCodeObserved, true)
  assert.equal(result.lifecycle.exitCode, 0)
  assert.equal(result.lifecycle.cleanShutdownProven, true)
  assert.equal(result.electron.exitCode, 0)
  assert.ok(result.timeline.findIndex(value => value.event === 'READY_AND_RENDERER_ALIVE') < result.timeline.findIndex(value => value.event === 'PROCESS_EXIT_EVENT_OBSERVED'))
  assert.deepEqual(result.canonicalLaunch.env, { keys: ['NODUS_DATA_PATH', 'TEST_SECRET'], values: { NODUS_DATA_PATH: 'fixture.sqlite', TEST_SECRET: '[REDACTED]' } })
})

test('worker preserves an exit before READY as a non-clean startup failure', async () => {
  const fake = fakeApp({
    processExitCode: 7,
    closeResult: cleanLifecycle({ exitCode: 7, cleanShutdownProven: false }),
  })
  const result = await runStartupWorkerAttempt({
    stateFactory: async () => fakeState(),
    launcher: async () => fake.app,
    waitReady: async () => { throw new Error('Electron exited before READY (7)') },
    processSnapshot: () => [],
    environment: {}, desktop: 'desktop', evidenceDir: 'evidence',
  })
  assert.equal(result.status, 'STARTUP_FAILURE')
  assert.equal(result.ready, false)
  assert.equal(result.lifecycle.processExitEventObserved, true)
  assert.equal(result.lifecycle.exitCode, 7)
  assert.equal(result.lifecycle.cleanShutdownProven, false)
})

test('worker records timeout and forced termination without promoting cleanup to clean shutdown', async () => {
  const fake = fakeApp({
    closeResult: cleanLifecycle({
      exitCodeObserved: false, exitCode: null, exitSignalObserved: true, signalCode: 'SIGTERM',
      observationTimedOut: true, forcedTermination: true, cleanShutdownProven: false,
    }),
  })
  const result = await runStartupWorkerAttempt({
    stateFactory: async () => fakeState(),
    launcher: async () => fake.app,
    waitReady: async () => ({ observedAt: 1 }),
    processSnapshot: () => [],
    environment: {}, desktop: 'desktop', evidenceDir: 'evidence',
  })
  assert.equal(result.status, 'CLEAN_SHUTDOWN_FAILURE')
  assert.equal(result.lifecycle.observationTimedOut, true)
  assert.equal(result.lifecycle.forcedTermination, true)
  assert.equal(result.lifecycle.cleanShutdownProven, false)
  assert.equal(result.cleanup.result, 'PASS')
})

test('worker preserves readiness failure evidence before cleanup', async () => {
  const fake = fakeApp()
  const error = Object.assign(new Error('readiness missing'), {
    code: 'EV12_NATIVE_READINESS_TIMEOUT',
    readinessObservation: { oracleReady: false, requiredComponents: { navigationIpcReady: false } },
  })
  const result = await runStartupWorkerAttempt({
    stateFactory: async () => fakeState(),
    launcher: async () => fake.app,
    waitReady: async () => { throw error },
    processSnapshot: () => [],
    environment: {}, desktop: 'desktop', evidenceDir: 'evidence',
  })
  assert.equal(result.status, 'STARTUP_FAILURE')
  assert.deepEqual(result.readinessObservation, error.readinessObservation)
  assert.equal(fake.closeCalls(), 1)
})

test('worker contains a Playwright rejection and cleans up once', async () => {
  const fake = fakeApp()
  const rejection = Object.assign(new Error('CDP rejected'), { launchLog: { stdout: '', stderr: 'protocol failure' } })
  const result = await runStartupWorkerAttempt({
    stateFactory: async () => fakeState(),
    launcher: async () => fake.app,
    waitReady: async () => { throw rejection },
    processSnapshot: () => [],
    environment: {}, desktop: 'desktop', evidenceDir: 'evidence',
  })
  assert.equal(result.status, 'STARTUP_FAILURE')
  assert.match(result.error.stack, /CDP rejected/u)
  assert.equal(fake.closeCalls(), 1)
})

test('worker distinguishes cleanup failure without double close', async () => {
  const fake = fakeApp({ closeError: new Error('close failed') })
  const result = await runStartupWorkerAttempt({
    stateFactory: async () => fakeState(),
    launcher: async () => fake.app,
    waitReady: async () => ({ observedAt: 1 }),
    processSnapshot: () => [],
    environment: {}, desktop: 'desktop', evidenceDir: 'evidence',
  })
  assert.equal(result.status, 'CLEAN_SHUTDOWN_FAILURE')
  assert.equal(fake.closeCalls(), 1)
})

test('parent converts fatal worker exit without artifact into HARNESS_FAILURE', () => {
  const result = finalizeIsolatedResult({ workerExitCode: 1, workerSignal: null, stdout: '', stderr: 'Assertion error', workerArtifact: null })
  assert.equal(result.status, 'HARNESS_FAILURE')
  assert.match(result.error.message, /artifact/u)
  assert.match(result.worker.stderr, /Assertion error/u)
})

test('parent durably writes HARNESS_FAILURE result', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'ev12-harness-test-'))
  const file = join(directory, 'result.json')
  await writeDurableParentResult(file, finalizeIsolatedResult({ workerExitCode: 1, workerSignal: null, stdout: '', stderr: 'Assertion error', workerArtifact: null }))
  const persisted = JSON.parse(await readFile(file, 'utf8'))
  assert.equal(persisted.status, 'HARNESS_FAILURE')
  assert.match(persisted.worker.stderr, /Assertion error/u)
})

test('subclassifies READY timeout without treating it as GPU failure', () => {
  assert.equal(subclassifyStartupFailure({ error: new Error('NODUS_DESKTOP_READY timeout'), logs: { stdout: '', stderr: 'DevTools listening' }, exitCode: null, pageCrashed: false }), 'READY_TIMEOUT')
})

test('captures renderer progress independently from the stdout READY marker', async () => {
  const page = (await fakeApp().app.firstWindow())
  const milestone = await inspectRendererMilestone(page)
  assert.equal(milestone.rendererExists, true)
  assert.equal(milestone.rendererUrl, 'file:///desktop/dist/index.html')
  assert.equal(milestone.rendererResponsive, true)
  assert.equal(milestone.domLoaded, true)
  assert.equal(milestone.preloadInitialized, true)
  assert.equal(milestone.appShellExists, true)
})

test('test-only recovery source contains no GPU-disable workaround', async () => {
  const source = await readFile(new URL('./ev12-canonical-harness-recovery.mjs', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /disableHardwareAcceleration|--disable-gpu|--disable-gpu-compositing|--disable-software-rasterizer/u)
})

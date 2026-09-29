import assert from 'node:assert/strict'
import test from 'node:test'

import { classifyStartupMatrix, normalizeMatrixRun } from './ev12-canonical-native-startup-matrix.mjs'

const ready = { FINAL_RESULT: 'READY', CLEANUP_RESULT: 'PASS', RESIDUAL_PROCESS_COUNT: 0, GPU_EXIT_COUNT: 0 }

test('requires five clean READY runs for stable startup', () => {
  assert.equal(classifyStartupMatrix(Array.from({ length: 5 }, (_, index) => ({ ...ready, RUN_ID: `run-${index + 1}` })), { pass: true }, { pass: true }), 'A. CANONICAL STARTUP STABLE')
})

test('distinguishes intermittent, blocked, harness-invalid, and host-invalid matrices', () => {
  const timeout = { ...ready, FINAL_RESULT: 'STARTUP_FAILURE', STARTUP_FAILURE_SUBCLASS: 'READY_TIMEOUT' }
  assert.equal(classifyStartupMatrix([ready, timeout], { pass: true }, { pass: true }), 'B. CANONICAL STARTUP INTERMITTENT')
  assert.equal(classifyStartupMatrix([timeout, timeout], { pass: true }, { pass: true }), 'C. CANONICAL STARTUP BLOCKED')
  assert.equal(classifyStartupMatrix([{ FINAL_RESULT: 'HARNESS_FAILURE' }, { FINAL_RESULT: 'HARNESS_FAILURE' }], { pass: true }, { pass: true }), 'D. HARNESS INVALID')
  assert.equal(classifyStartupMatrix([], { pass: false }, null), 'E. HOST INVALID')
})

test('normalizes a durable worker timeout without calling it GPU_FATAL', () => {
  const normalized = normalizeMatrixRun({
    runId: 'RUN-01', startedAt: 'start', endedAt: 'end', parentPid: 1, workerPid: 2,
    status: 'STARTUP_FAILURE', ready: false, cdpConnected: true, cdpConnectTimeMs: 12,
    readyTimeMs: null, electron: { pid: 3, exitCode: 0 }, processIds: { gpu: [4], renderer: [5], utility: [6] },
    gpu: { exitCount: 0, exitCodes: [], statusDllNotFound: false }, page: { crashed: false, errors: [], milestone: { rendererResponsive: true } },
    timeoutStage: 'READINESS_WAIT', startupSubclass: 'READY_TIMEOUT', cleanup: { called: true, count: 1, result: 'PASS' },
    residualProcessResult: { beforeCleanup: [], afterCleanup: [], zeroResidual: true },
  }, 1)
  assert.equal(normalized.FINAL_RESULT, 'STARTUP_FAILURE')
  assert.equal(normalized.STARTUP_FAILURE_SUBCLASS, 'READY_TIMEOUT')
  assert.equal(normalized.GPU_EXIT_COUNT, 0)
  assert.equal(normalized.RESIDUAL_PROCESS_COUNT, 0)
})

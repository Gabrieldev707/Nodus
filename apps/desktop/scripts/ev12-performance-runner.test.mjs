import assert from 'node:assert/strict'
import test from 'node:test'

import { runScenarioSeries } from './ev12-performance-runner.mjs'

const thresholds = { permissionCenterOpen: 250, pendingRequestRender: 250 }

function successfulAttempt(value = 100) {
  return {
    observable: true,
    metrics: { permissionCenterOpen: value, pendingRequestRender: value + 5 },
    timingMarkers: {
      permissionCenterOpen: { clockId: 'renderer-performance', t0: 10, t1: 10 + value },
      pendingRequestRender: { clockId: 'renderer-performance', t0: 20, t1: 25 + value },
    },
    measurementDecomposition: {
      permissionCenterOpen: { automationPreparationDurationMs: 40, productResponseDurationMs: value, inputDeliveryDurationMs: 5 },
    },
  }
}

test('runs one warmup and exactly five valid attempts using fresh state every time', async () => {
  const calls = []
  const states = []
  const records = []
  const adapter = async context => { calls.push(context); return successfulAttempt() }
  const result = await runScenarioSeries(adapter, {
    scenarioId: 'permission-ui', thresholds,
    createFreshState: async context => { const state = { token: `fresh-${states.length}` }; states.push({ context, state }); return state },
    appendAttempt: async record => records.push(record),
  })
  assert.equal(calls.length, 6)
  assert.equal(states.length, 6)
  assert.equal(new Set(calls.map(value => value.state.token)).size, 6)
  assert.equal(records.filter(value => value.phase === 'WARMUP').length, 1)
  assert.equal(records.filter(value => value.validity === 'VALID' && value.phase === 'MEASURED').length, 5)
  assert.equal(result.status, 'PASS')
  assert.deepEqual(result.metrics.permissionCenterOpen.samples, [100, 100, 100, 100, 100])
  assert.equal(result.validAttempts[0].measurementDecomposition.permissionCenterOpen.automationPreparationDurationMs, 40)
})

test('rejects a dispatch-boundary metric that omits its separate timing decomposition', async () => {
  let measured = 0
  const records = []
  const result = await runScenarioSeries(async context => {
    const attempt = successfulAttempt()
    if (context.phase === 'MEASURED' && measured++ === 0) delete attempt.measurementDecomposition.permissionCenterOpen
    return attempt
  }, { scenarioId: 'permission-ui', thresholds, createFreshState: async () => ({}), appendAttempt: async record => records.push(record) })
  assert.equal(records[1].validity, 'INVALID')
  assert.equal(records[1].reason, 'MEASUREMENT_DECOMPOSITION_MISSING')
  assert.equal(result.validAttempts.length, 5)
})

test('preserves invalid attempts and continues until five valid attempts exist', async () => {
  let measured = 0
  const records = []
  const result = await runScenarioSeries(async context => {
    if (context.phase === 'MEASURED' && measured++ === 0) return { observable: false, reason: 'CDP_MARKER_MISSING', raw: { retained: true } }
    return successfulAttempt()
  }, { scenarioId: 'permission-ui', thresholds, createFreshState: async () => ({}), appendAttempt: async record => records.push(record) })
  assert.equal(records.length, 7)
  assert.equal(records[1].validity, 'INVALID')
  assert.deepEqual(records[1].raw, { retained: true })
  assert.equal(result.invalidAttempts.length, 1)
  assert.equal(result.validAttempts.length, 5)
})

test('does not replace a slow valid sample and deterministically fails its metric', async () => {
  let measured = 0
  const result = await runScenarioSeries(async context => {
    if (context.phase === 'MEASURED') measured += 1
    return successfulAttempt(context.phase === 'MEASURED' && measured === 2 ? 251 : 100)
  }, { scenarioId: 'permission-ui', thresholds, createFreshState: async () => ({}) })
  assert.deepEqual(result.metrics.permissionCenterOpen.samples, [100, 251, 100, 100, 100])
  assert.equal(result.metrics.permissionCenterOpen.status, 'FAIL')
  assert.equal(result.status, 'FAIL')
})

test('invalidates cross-clock or incomplete metric evidence', async () => {
  let measured = 0
  const records = []
  const result = await runScenarioSeries(async context => {
    if (context.phase === 'MEASURED' && measured++ === 0) {
      const attempt = successfulAttempt()
      attempt.timingMarkers.permissionCenterOpen.t1ClockId = 'main-hrtime'
      return attempt
    }
    return successfulAttempt()
  }, { scenarioId: 'permission-ui', thresholds, createFreshState: async () => ({}), appendAttempt: async record => records.push(record) })
  assert.equal(records[1].validity, 'INVALID')
  assert.equal(records[1].reason, 'CROSS_CLOCK_TIMING')
  assert.equal(result.status, 'PASS')
})

test('computes recovery overhead without clamping from paired startup values', async () => {
  const result = await runScenarioSeries(async () => ({
    observable: true,
    cleanStartupMs: 420,
    recoveryStartupMs: 390,
    metrics: { activityAfterRecovery: 200 },
    timingMarkers: {
      recoveryStartupOverhead: { clockId: 'main-hrtime', t0: 0, t1: 390 },
      activityAfterRecovery: { clockId: 'renderer-performance', t0: 50, t1: 250 },
    },
    measurementDecomposition: { activityAfterRecovery: { automationPreparationDurationMs: 30, productResponseDurationMs: 200, inputDeliveryDurationMs: 4 } },
  }), { scenarioId: 'recovery', thresholds: { recoveryStartupOverhead: 500, activityAfterRecovery: 500 }, createFreshState: async () => ({}) })
  assert.deepEqual(result.metrics.recoveryStartupOverhead.samples, [-30, -30, -30, -30, -30])
  assert.equal(result.status, 'PASS')
})

test('a STOP result halts the complete series and remains unclassified', async () => {
  let calls = 0
  const result = await runScenarioSeries(async context => {
    calls += 1
    if (context.phase === 'MEASURED') return { stop: { code: 'NODUS_DESKTOP_READY_LOST', detail: 'renderer exited' }, raw: { stderr: 'preserved' } }
    return successfulAttempt()
  }, { scenarioId: 'permission-ui', thresholds, createFreshState: async () => ({}) })
  assert.equal(calls, 2)
  assert.equal(result.status, 'STOP')
  assert.equal(result.stop.code, 'NODUS_DESKTOP_READY_LOST')
})

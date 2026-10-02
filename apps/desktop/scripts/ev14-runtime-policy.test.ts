import assert from 'node:assert/strict'
import { test } from 'vitest'
import { assertExecutionGate, makeRuntimeRecord, frameMeasurement, clockMapping, mappedLatency, executeDryPlan } from './ev14-runtime-policy.ts'
import type { RuntimeInput } from './ev14-runtime-policy.ts'

const sample = { at: 0, totalCpu: 20, freeMiB: 2048, singleCpu: 5, combinedCpu: 15, gpuMax: null }
const failed = { provenance: 'SYNTHETIC' as const, samples: [{ ...sample, totalCpu: 21 }] }
const value = (interaction: string): RuntimeInput => ({ testId: 'EV14-A-RUNTIME', contractId: 'C03', origin: 'NATIVE_RUNTIME', nativeObservationBegan: true, workload: { nodes: 24, edges: 48 }, interaction, validity: { status: 'VALID_SANITY', reasons: [] }, measurement: { rawFps: 20 }, runId: 'one', cellId: '24-48-canvas', fixtureId: 'one-24-48-canvas', cleanupStatus: 'IN_PROGRESS', timestamp: '2026-10-01T00:00:00Z', output: 'docs/evidence/ev14/a/runtime/one/record.json' })

test('failure before native observation remains STATIC harness evidence with explicit blocked execution status', () => {
  const result = makeRuntimeRecord({ ...value('setup'), origin: 'STATIC_INSPECTION', nativeObservationBegan: false, validity: { status: 'BLOCKED', reasons: ['SETUP_FAILED'] } }, failed)
  assert.equal(result.EVIDENCE_LANE, 'STATIC')
  assert.equal(result.NATIVE_OBSERVATION_BEGAN, false)
  assert.equal(result.EXECUTION_STATUS, 'BLOCKED')
  assert.equal(result.EVIDENCE_PURPOSE, 'NON_ACCEPTANCE')
  assert.equal(result.evidence.verdict, 'HARNESS_SANITY_ONLY')
})

test('dispatch request alone cannot claim native observation; provisional capture is not valid', () => {
  assert.throws(() => makeRuntimeRecord({ ...value('pan'), nativeObservationBegan: false }, failed), /BOUNDARY/)
  const capture = makeRuntimeRecord({ ...value('pan'), validity: { status: 'CAPTURED', reasons: [] } }, failed)
  assert.equal(capture.EXECUTION_STATUS, 'IN_PROGRESS')
  assert.equal(capture.VALIDITY.status, 'CAPTURED')
  assert.equal(capture.CLEANUP_STATUS, 'IN_PROGRESS')
  assert.equal(capture.CELL_ID, '24-48-canvas')
})

// Break caught: failed/synthetic gate authorizes acceptance or is hidden in evidence.
test('failed gate refuses acceptance before any interaction; dry run retains failed synthetic metadata', () => {
  let dispatched = false
  assert.throws(() => { assertExecutionGate('ACCEPTANCE', failed); dispatched = true }, /HOST_GATE_BLOCKED/)
  assert.equal(dispatched, false)
  assert.doesNotThrow(() => assertExecutionGate('DRY_RUN', failed))
  const result = makeRuntimeRecord(value('pan'), failed) as unknown as Record<string, unknown>
  assert.equal(result.EVIDENCE_PURPOSE, 'NON_ACCEPTANCE')
  assert.equal(result.CLASSIFICATION, 'HARNESS_SANITY_ONLY')
  assert.equal(result.EVIDENCE_LANE, 'NATIVE')
  assert.equal(result.acceptanceEligible, false)
  assert.deepEqual(result.HOST_GATE, { ...failed, result: { verdict: 'BLOCKED', failedSample: 1, dimensions: ['totalCpu'] } })
})

test('passing synthetic or incomplete gate cannot expose an acceptance route', () => {
  assert.throws(() => assertExecutionGate('ACCEPTANCE', { provenance: 'SYNTHETIC', samples: [sample, { ...sample, at: 20000 }] }), /SYNTHETIC_GATE/)
  assert.throws(() => assertExecutionGate('ACCEPTANCE', { provenance: 'FROZEN_PREFLIGHT', samples: [sample, { ...sample, at: 20000 }] }), /ACCEPTANCE_NOT_AUTHORIZED/)
  assert.throws(() => assertExecutionGate('INVALID_MODE', failed), /MODE/)
})

test('runtime schema refuses absent lane, unregistered workload or fabricated product verdict', () => {
  assert.throws(() => makeRuntimeRecord({ ...value('pan'), origin: '' }, failed), /lane/)
  assert.throws(() => makeRuntimeRecord({ ...value('pan'), workload: { nodes: 23, edges: 48 } }, failed), /workload/)
  assert.throws(() => makeRuntimeRecord({ ...value('pan'), measurement: { productVerdict: 'PASS' } }, failed), /product verdict/)
})

test('EV4 interval statistic discards only first interval and preserves slow valid frames', () => {
  assert.deepEqual(frameMeasurement([999, 20, 20, 260]), { intervals: [20, 20, 260], frameCount: 3, rawFps: 10 })
  assert.throws(() => frameMeasurement([5, NaN, 20]), /FRAME/)
})

test('clock map is bracketing intersection and dispatch delay is included', () => {
  const map = clockMapping([{ before: 1000, renderer: 200, after: 1004 }, { before: 1010, renderer: 209, after: 1012 }])
  assert.deepEqual(map, { lower: 801, upper: 803 })
  assert.deepEqual(mappedLatency(map, 1020, 250), { lowerMs: 31, upperMs: 33, estimateMs: 32 })
  assert.throws(() => clockMapping([{ before: 5, renderer: 20, after: 4 }]), /CLOCK/)
  assert.throws(() => clockMapping([{ before: 10, renderer: 2, after: 11 }, { before: 50, renderer: 2, after: 51 }]), /CLOCK/)
})

test('invalid actual dry path is emitted once and stops without replacement or fallback', async () => {
  const emitted: string[] = [], executed: string[] = []
  const result = await executeDryPlan(['pan', 'zoom', 'palette'], async path => { executed.push(path); return { ...value(path), validity: { status: path === 'zoom' ? 'INVALID' : 'VALID_SANITY', reasons: path === 'zoom' ? ['FIXTURE_MISMATCH'] : [] } } }, async record => { emitted.push(record.interaction) })
  assert.deepEqual(executed, ['pan', 'zoom'])
  assert.deepEqual(emitted, ['pan', 'zoom'])
  assert.equal(result.status, 'BLOCKED')
  assert.deepEqual(result.skipped, ['palette'])
})

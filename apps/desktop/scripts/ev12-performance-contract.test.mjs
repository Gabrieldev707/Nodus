import test from 'node:test'
import assert from 'node:assert/strict'
import {
  EV12_PERFORMANCE_CONTRACT,
  aggregateSamples,
  assertNormalGpuLaunch,
  classifyAttempt,
  classifyMetric,
  validateExecutionEvidence,
} from './ev12-performance-contract.mjs'

test('freezes the exact EV12 protocol, scenarios, thresholds and evidence root', () => {
  assert.equal(EV12_PERFORMANCE_CONTRACT.id, 'EV12-PERMISSION-RECOVERY-BUNDLE-PERF-V1-R1')
  assert.equal(EV12_PERFORMANCE_CONTRACT.measurementContractRevision, 1)
  assert.equal(EV12_PERFORMANCE_CONTRACT.previousContractId, 'EV12-PERMISSION-RECOVERY-BUNDLE-PERF-V1')
  assert.equal(EV12_PERFORMANCE_CONTRACT.warmupsPerMetric, 1)
  assert.equal(EV12_PERFORMANCE_CONTRACT.validSamplesPerMetric, 5)
  assert.deepEqual(EV12_PERFORMANCE_CONTRACT.scenarios, [
    ['permissionEvaluation'],
    ['permissionCenterOpen', 'pendingRequestRender'],
    ['recoveryStartupOverhead', 'activityAfterRecovery'],
    ['export', 'importPreview', 'atomicImport', 'canvasAfterImport'],
  ])
  assert.deepEqual(EV12_PERFORMANCE_CONTRACT.thresholdsMs, {
    permissionEvaluation: 10,
    permissionCenterOpen: 250,
    pendingRequestRender: 250,
    recoveryStartupOverhead: 500,
    export: 1000,
    importPreview: 1000,
    atomicImport: 1500,
    canvasAfterImport: 500,
    activityAfterRecovery: 500,
  })
  assert.deepEqual(EV12_PERFORMANCE_CONTRACT.dispatchBoundaryMetrics, ['permissionCenterOpen', 'activityAfterRecovery'])
  assert.deepEqual(EV12_PERFORMANCE_CONTRACT.unchangedBoundaryMetrics, ['pendingRequestRender'])
  assert.equal(EV12_PERFORMANCE_CONTRACT.evidenceRoot, 'docs/evidence/ev12/performance-measurement-boundary-revision-1')
})

test('classifies only five individually passing valid samples as PASS', () => {
  assert.deepEqual(classifyMetric([1, 2, 3, 4, 5], 5), {
    status: 'PASS',
    samples: [1, 2, 3, 4, 5],
    aggregates: { min: 1, median: 3, max: 5, mean: 3 },
    failedSampleIndexes: [],
  })
  assert.deepEqual(aggregateSamples([9, 1, 5, 3, 7]), { min: 1, median: 5, max: 9, mean: 5 })
})

test('keeps a slow valid sample and makes one threshold miss FAIL', () => {
  const result = classifyMetric([10, 10, 10.001, 9, 8], 10)
  assert.equal(result.status, 'FAIL')
  assert.deepEqual(result.samples, [10, 10, 10.001, 9, 8])
  assert.deepEqual(result.failedSampleIndexes, [2])
})

test('rejects a missing or extra valid sample as HARNESS INVALID', () => {
  assert.throws(() => classifyMetric([1, 2, 3, 4], 10), /exactly 5 valid samples/u)
  assert.throws(() => classifyMetric([1, 2, 3, 4, 5, 6], 10), /exactly 5 valid samples/u)
})

test('does not invalidate observable performance misses', () => {
  assert.deepEqual(classifyAttempt({ observable: true, valueMs: 900, thresholdMs: 250 }), { validity: 'VALID', thresholdMet: false, reason: null })
  assert.deepEqual(classifyAttempt({ observable: false, reason: 'CLOCK_UNAVAILABLE' }), { validity: 'INVALID', thresholdMet: null, reason: 'CLOCK_UNAVAILABLE' })
})

test('rejects GPU workarounds and wrappers', () => {
  assert.doesNotThrow(() => assertNormalGpuLaunch({ args: ['--remote-debugging-port=0', 'C:/Dev/Nodus/apps/desktop'], gpuMode: 'PRODUCT_DEFAULT', instrumentation: 'RENDERER_CDP_ONLY' }))
  for (const args of [['--disable-gpu'], ['--disable-gpu-compositing'], ['--disable-software-rasterizer']]) {
    assert.throws(() => assertNormalGpuLaunch({ args, gpuMode: 'PRODUCT_DEFAULT', instrumentation: 'RENDERER_CDP_ONLY' }), /GPU workaround/u)
  }
  assert.throws(() => assertNormalGpuLaunch({ args: [], gpuMode: 'SOFTWARE', instrumentation: 'RENDERER_CDP_ONLY' }), /PRODUCT_DEFAULT/u)
  assert.throws(() => assertNormalGpuLaunch({ args: [], gpuMode: 'PRODUCT_DEFAULT', instrumentation: 'WRAPPER' }), /RENDERER_CDP_ONLY/u)
})

test('validates complete deterministic execution evidence and rejects negative cases', () => {
  const base = {
    contractId: EV12_PERFORMANCE_CONTRACT.id,
    thresholdsMs: EV12_PERFORMANCE_CONTRACT.thresholdsMs,
    fixtureHashValid: true,
    fixtureCountsValid: true,
    sampleCounts: Object.fromEntries(Object.keys(EV12_PERFORMANCE_CONTRACT.thresholdsMs).map(key => [key, 5])),
    attemptsComplete: true,
    evidenceComplete: true,
    launch: { args: [], gpuMode: 'PRODUCT_DEFAULT', instrumentation: 'RENDERER_CDP_ONLY' },
  }
  assert.equal(validateExecutionEvidence(base).status, 'PASS')
  const cases = [
    ['CONTRACT_ID_MISMATCH', { contractId: 'wrong' }],
    ['THRESHOLD_MISMATCH', { thresholdsMs: { ...base.thresholdsMs, export: 999 } }],
    ['FIXTURE_HASH_MISMATCH', { fixtureHashValid: false }],
    ['FIXTURE_COUNT_MISMATCH', { fixtureCountsValid: false }],
    ['SAMPLE_COUNT_MISMATCH', { sampleCounts: { ...base.sampleCounts, export: 4 } }],
    ['ATTEMPTS_INCOMPLETE', { attemptsComplete: false }],
    ['EVIDENCE_INCOMPLETE', { evidenceComplete: false }],
  ]
  for (const [reason, delta] of cases) assert.deepEqual(validateExecutionEvidence({ ...base, ...delta }), { status: 'HARNESS INVALID', reasons: [reason] })
  assert.deepEqual(validateExecutionEvidence({ ...base, launch: { ...base.launch, args: ['--disable-gpu'] } }), { status: 'HARNESS INVALID', reasons: ['GPU_LAUNCH_POLICY_INVALID'] })
})

export const EV12_PERFORMANCE_CONTRACT = Object.freeze({
  id: 'EV12-PERMISSION-RECOVERY-BUNDLE-PERF-V1-R1',
  previousContractId: 'EV12-PERMISSION-RECOVERY-BUNDLE-PERF-V1',
  measurementContractRevision: 1,
  harnessVersion: 'EV12-PERFORMANCE-HARNESS-V1-R1',
  fixtureVersion: 'EV12-PERFORMANCE-FIXTURE-V1',
  warmupsPerMetric: 1,
  validSamplesPerMetric: 5,
  evidenceRoot: 'docs/evidence/ev12/performance-measurement-boundary-revision-1',
  dispatchBoundaryMetrics: Object.freeze(['permissionCenterOpen', 'activityAfterRecovery']),
  unchangedBoundaryMetrics: Object.freeze(['pendingRequestRender']),
  scenarios: Object.freeze([
    Object.freeze(['permissionEvaluation']),
    Object.freeze(['permissionCenterOpen', 'pendingRequestRender']),
    Object.freeze(['recoveryStartupOverhead', 'activityAfterRecovery']),
    Object.freeze(['export', 'importPreview', 'atomicImport', 'canvasAfterImport']),
  ]),
  thresholdsMs: Object.freeze({
    permissionEvaluation: 10,
    permissionCenterOpen: 250,
    pendingRequestRender: 250,
    recoveryStartupOverhead: 500,
    export: 1000,
    importPreview: 1000,
    atomicImport: 1500,
    canvasAfterImport: 500,
    activityAfterRecovery: 500,
  }),
})

export function aggregateSamples(values) {
  if (!values.length || values.some(value => !Number.isFinite(value))) throw new Error('samples must contain finite values')
  const sorted = [...values].sort((left, right) => left - right)
  return {
    min: sorted[0],
    median: sorted[Math.floor(sorted.length / 2)],
    max: sorted.at(-1),
    mean: values.reduce((sum, value) => sum + value, 0) / values.length,
  }
}

export function classifyMetric(samples, threshold) {
  if (samples.length !== EV12_PERFORMANCE_CONTRACT.validSamplesPerMetric) throw new Error('metric requires exactly 5 valid samples')
  const failedSampleIndexes = samples.flatMap((value, index) => value > threshold ? [index] : [])
  return {
    status: failedSampleIndexes.length ? 'FAIL' : 'PASS',
    samples: [...samples],
    aggregates: aggregateSamples(samples),
    failedSampleIndexes,
  }
}

export function classifyAttempt({ observable, valueMs, thresholdMs, reason = null }) {
  if (!observable) return { validity: 'INVALID', thresholdMet: null, reason: reason ?? 'MEASUREMENT_UNOBSERVABLE' }
  if (!Number.isFinite(valueMs) || !Number.isFinite(thresholdMs)) return { validity: 'INVALID', thresholdMet: null, reason: 'CLOCK_UNAVAILABLE' }
  return { validity: 'VALID', thresholdMet: valueMs <= thresholdMs, reason: null }
}

const forbiddenGpuArguments = ['--disable-gpu', '--disable-gpu-compositing', '--disable-software-rasterizer']

export function assertNormalGpuLaunch(spec) {
  const argumentsLower = (spec?.args ?? []).map(value => String(value).toLowerCase())
  if (argumentsLower.some(value => forbiddenGpuArguments.some(flag => value === flag || value.startsWith(`${flag}=`)))) throw new Error('GPU workaround argument is forbidden')
  if (spec?.gpuMode !== 'PRODUCT_DEFAULT') throw new Error('GPU mode must be PRODUCT_DEFAULT')
  if (spec?.instrumentation !== 'RENDERER_CDP_ONLY') throw new Error('instrumentation must be RENDERER_CDP_ONLY; wrappers are forbidden')
}

const sameRecord = (left, right) => JSON.stringify(left) === JSON.stringify(right)

export function validateExecutionEvidence(input) {
  const reasons = []
  if (input.contractId !== EV12_PERFORMANCE_CONTRACT.id) reasons.push('CONTRACT_ID_MISMATCH')
  if (!sameRecord(input.thresholdsMs, EV12_PERFORMANCE_CONTRACT.thresholdsMs)) reasons.push('THRESHOLD_MISMATCH')
  if (!input.fixtureHashValid) reasons.push('FIXTURE_HASH_MISMATCH')
  if (!input.fixtureCountsValid) reasons.push('FIXTURE_COUNT_MISMATCH')
  if (Object.keys(EV12_PERFORMANCE_CONTRACT.thresholdsMs).some(metric => input.sampleCounts?.[metric] !== EV12_PERFORMANCE_CONTRACT.validSamplesPerMetric)) reasons.push('SAMPLE_COUNT_MISMATCH')
  if (!input.attemptsComplete) reasons.push('ATTEMPTS_INCOMPLETE')
  if (!input.evidenceComplete) reasons.push('EVIDENCE_INCOMPLETE')
  try { assertNormalGpuLaunch(input.launch) } catch { reasons.push('GPU_LAUNCH_POLICY_INVALID') }
  return reasons.length ? { status: 'HARNESS INVALID', reasons } : { status: 'PASS', reasons: [] }
}

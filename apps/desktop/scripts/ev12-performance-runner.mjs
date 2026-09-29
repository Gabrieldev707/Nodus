import { EV12_PERFORMANCE_CONTRACT, classifyMetric } from './ev12-performance-contract.mjs'

function normalizeMetrics(output, metricNames) {
  const metrics = { ...(output?.metrics ?? {}) }
  if (metricNames.includes('recoveryStartupOverhead') && Number.isFinite(output?.cleanStartupMs) && Number.isFinite(output?.recoveryStartupMs)) {
    metrics.recoveryStartupOverhead = output.recoveryStartupMs - output.cleanStartupMs
  }
  return metrics
}

function timingFailure(output, metricNames) {
  for (const metric of metricNames) {
    const marker = output?.timingMarkers?.[metric]
    if (!marker || !Number.isFinite(marker.t0) || !Number.isFinite(marker.t1)) return 'TIMING_MARKER_MISSING'
    const startClock = marker.t0ClockId ?? marker.clockId
    const endClock = marker.t1ClockId ?? marker.clockId
    if (!startClock || startClock !== endClock) return 'CROSS_CLOCK_TIMING'
  }
  return null
}

function normalizeAttempt(output, context, thresholds) {
  const recordedAt = new Date().toISOString()
  const base = {
    attemptId: `${context.scenarioId}-${String(context.attemptOrdinal).padStart(3, '0')}`,
    scenarioId: context.scenarioId,
    phase: context.phase,
    attemptOrdinal: context.attemptOrdinal,
    measuredOrdinal: context.measuredOrdinal,
    recordedAt,
    raw: output?.raw ?? null,
  }
  if (output?.stop) return { ...base, validity: 'STOP', reason: output.stop.code, stop: output.stop }
  if (output?.observable === false) return { ...base, validity: 'INVALID', reason: output.reason ?? 'MEASUREMENT_UNOBSERVABLE' }
  const metricNames = Object.keys(thresholds)
  const timingReason = timingFailure(output, metricNames)
  if (timingReason) return { ...base, validity: 'INVALID', reason: timingReason }
  const metrics = normalizeMetrics(output, metricNames)
  if (metricNames.some(metric => !Number.isFinite(metrics[metric]))) return { ...base, validity: 'INVALID', reason: 'METRIC_VALUE_MISSING' }
  for (const metric of metricNames.filter(name => EV12_PERFORMANCE_CONTRACT.dispatchBoundaryMetrics.includes(name))) {
    const decomposition = output?.measurementDecomposition?.[metric]
    if (!decomposition || !Number.isFinite(decomposition.automationPreparationDurationMs) || !Number.isFinite(decomposition.productResponseDurationMs) || !Number.isFinite(decomposition.inputDeliveryDurationMs)) {
      return { ...base, validity: 'INVALID', reason: 'MEASUREMENT_DECOMPOSITION_MISSING' }
    }
    if (decomposition.productResponseDurationMs !== metrics[metric]) return { ...base, validity: 'INVALID', reason: 'MEASUREMENT_DECOMPOSITION_MISMATCH' }
  }
  return { ...base, validity: 'VALID', reason: null, metrics, timingMarkers: output.timingMarkers, measurementDecomposition: output.measurementDecomposition ?? null }
}

export async function runScenarioSeries(adapter, options) {
  const { scenarioId, thresholds, createFreshState, appendAttempt = async () => {}, maxAttempts = 100 } = options
  if (typeof adapter !== 'function' || typeof createFreshState !== 'function') throw new Error('adapter and createFreshState are required')
  if (!scenarioId || !thresholds || Object.keys(thresholds).length === 0) throw new Error('scenarioId and thresholds are required')
  const attempts = []
  let attemptOrdinal = 0

  async function execute(phase, measuredOrdinal) {
    attemptOrdinal += 1
    const context = { scenarioId, phase, measuredOrdinal, attemptOrdinal }
    const state = await createFreshState(context)
    const output = await adapter({ ...context, state })
    const record = normalizeAttempt(output, context, thresholds)
    attempts.push(record)
    await appendAttempt(record)
    return record
  }

  const warmup = await execute('WARMUP', null)
  if (warmup.validity === 'STOP') return { scenarioId, status: 'STOP', stop: warmup.stop, attempts, validAttempts: [], invalidAttempts: [] }

  const validAttempts = []
  const invalidAttempts = []
  while (validAttempts.length < 5) {
    if (attemptOrdinal >= maxAttempts) return { scenarioId, status: 'HARNESS INVALID', reasons: ['MAX_ATTEMPTS_EXCEEDED'], attempts, validAttempts, invalidAttempts }
    const record = await execute('MEASURED', validAttempts.length + 1)
    if (record.validity === 'STOP') return { scenarioId, status: 'STOP', stop: record.stop, attempts, validAttempts, invalidAttempts }
    if (record.validity === 'VALID') validAttempts.push(record)
    else invalidAttempts.push(record)
  }

  const metrics = Object.fromEntries(Object.entries(thresholds).map(([metric, threshold]) => [
    metric,
    { thresholdMs: threshold, ...classifyMetric(validAttempts.map(attempt => attempt.metrics[metric]), threshold) },
  ]))
  return {
    scenarioId,
    status: Object.values(metrics).every(metric => metric.status === 'PASS') ? 'PASS' : 'FAIL',
    warmup,
    attempts,
    validAttempts,
    invalidAttempts,
    metrics,
  }
}

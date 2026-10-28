import { createHash } from 'node:crypto'

// EV14_PERFORMANCE_PROTOCOL.md: PERF-01 and Actual EV4 contract extraction.
// EV14_TEST_MATRIX.md: D01 and D02. These are acceptance schedules, never warmups.
export const D02_CELLS = Object.freeze([
  { id: 'palette-100-200', workload: { nodes: 100, edges: 200 }, interaction: 'command-palette', input: 'Control+k', lane: 'RENDERER' },
  { id: 'node-menu-100-200', workload: { nodes: 100, edges: 200 }, interaction: 'node-actions-menu', input: 'trusted-right-click', lane: 'RENDERER' },
  { id: 'palette-320-640', workload: { nodes: 320, edges: 640 }, interaction: 'command-palette', input: 'Control+k', lane: 'RENDERER' },
  { id: 'node-menu-320-640', workload: { nodes: 320, edges: 640 }, interaction: 'node-actions-menu', input: 'trusted-right-click', lane: 'RENDERER' },
].map(Object.freeze))

export const EV4_SEGMENTS = Object.freeze([
  ...[['normal', 24, 48], ['reference', 100, 200], ['stress', 320, 640]].flatMap(([label, nodes, edges]) =>
    ['pan', 'pinch-wheel-zoom', 'frame-drag-with-children'].map((interaction, index) => ({
      id: `full-1-${label}-${index + 1}`, invocation: 'full-1', workload: { label, nodes, edges }, interaction,
      expectedStateModel: 'FRESH_FIXTURE_PER_WORKLOAD_CONTINUOUS_SEGMENTS_WITH_FRAME_UNDO', thresholdFps: label === 'stress' ? 30 : 57,
    }))),
  ...['stress-1', 'stress-2', 'stress-3'].flatMap(invocation =>
    ['pan', 'pinch-wheel-zoom', 'frame-drag-with-children'].map((interaction, index) => ({
      id: `${invocation}-${index + 1}`, invocation, workload: { label: 'stress', nodes: 320, edges: 640 }, interaction,
      expectedStateModel: 'FRESH_FIXTURE_PER_WORKLOAD_CONTINUOUS_SEGMENTS_WITH_FRAME_UNDO', thresholdFps: 30,
    }))),
].map(Object.freeze))

export const REQUIRED_EVIDENCE_FIELDS = Object.freeze([
  'SERIES_ID', 'TOOLING_MANIFEST_HASH', 'TEST_ID', 'CONTRACT_ID', 'CELL_OR_SEGMENT_ID', 'WORKLOAD',
  'INTERACTION', 'EVIDENCE_LANE', 'HOST_GATE', 'VALIDITY', 'MEASUREMENT', 'THRESHOLD', 'RESULT',
  'STATE_ASSERTION', 'CLEANUP_STATUS', 'TIMESTAMP', 'OUTPUT_LOCATION',
])

const validHostSample = sample => sample?.SAMPLE_VALIDITY === 'VALID' && ['PASS', 'FAIL'].includes(sample.result)
  && ['totalCpu', 'freeMiB', 'largestUnrelatedProcessCpu', 'combinedUnrelatedProcessCpu']
    .every(key => Number.isFinite(sample[key]) && sample[key] >= 0)
  && Array.isArray(sample.processIssues) && sample.processIssues.length === 0
  && (sample.gpuStatus === 'UNAVAILABLE' || sample.gpuStatus === 'AVAILABLE' && Number.isFinite(sample.gpuMax))

export function classifyHostGate(gate) {
  const samples = gate?.samples
  if (!Array.isArray(samples) || !samples.length || samples.length > 2 || !samples.every(validHostSample)) {
    return { validity: 'INVALID', result: 'BLOCKED_BY_METHOD' }
  }
  if (gate.status === 'PASS' && samples.length === 2 && samples.every(sample => sample.result === 'PASS')) {
    return { validity: 'VALID', result: 'PASS' }
  }
  if (gate.status === 'FAIL' && (samples.length === 1 && samples[0].result === 'FAIL'
    || samples.length === 2 && samples[0].result === 'PASS' && samples[1].result === 'FAIL')) {
    return { validity: 'VALID', result: 'FAIL' }
  }
  return { validity: 'INVALID', result: 'BLOCKED_BY_METHOD' }
}

export function validateHostGateEnvelope(record) {
  if (!((record.VALIDITY === 'VALID' && ['PASS', 'FAIL'].includes(record.RESULT))
    || (record.VALIDITY === 'INVALID' && record.RESULT === 'BLOCKED_BY_METHOD'))
    || record.VALIDITY !== classifyHostGate(record.MEASUREMENT).validity
    || record.RESULT !== classifyHostGate(record.MEASUREMENT).result) {
    throw new Error('HOST_GATE_ENVELOPE_INCONSISTENT')
  }
  return record
}

export function validateEvidenceRecord(record, { attempt = false, binding, recordClass = record.RECORD_CLASS ?? 'LEGACY_HISTORICAL_RECORD' } = {}) {
  if (!['CURRENT_FORMAL_RECORD', 'LEGACY_HISTORICAL_RECORD'].includes(recordClass)) throw new Error('INVALID_RECORD_CLASS')
  if (record.RECORD_CLASS === 'CURRENT_FORMAL_RECORD' && recordClass !== 'CURRENT_FORMAL_RECORD') throw new Error('CURRENT_RECORD_CANNOT_DOWNGRADE')
  if (recordClass === 'CURRENT_FORMAL_RECORD') {
    if (!binding || !/^ev14-host-[a-f0-9]{64}$/.test(record.HOST_ID ?? '')) throw new Error('HOST_ID_UNQUALIFIED')
    for (const field of ['HOST_ID', 'FORMAL_SERIES_ID', 'TOOLING_MANIFEST_HASH', 'HEAD_COMMIT', 'HOST_METADATA_DIGEST', 'BINDING_VERSION']) {
      if (!record[field] || record[field] !== binding[field]) throw new Error('HOST_ID_UNQUALIFIED')
    }
    if (record.SERIES_ID !== binding.FORMAL_SERIES_ID) throw new Error('HOST_ID_UNQUALIFIED')
  }
  const required = attempt ? [...REQUIRED_EVIDENCE_FIELDS, 'ATTEMPT_ID'] : REQUIRED_EVIDENCE_FIELDS
  const missing = required.filter(key => record[key] === undefined || record[key] === null || record[key] === '')
  if (missing.length) throw Object.assign(new Error('EVIDENCE_SCHEMA_INCOMPLETE'), { missing })
  if (!['CAPTURED', 'VALID', 'INVALID', 'BLOCKED'].includes(record.VALIDITY)) throw new Error('INVALID_EVIDENCE_VALIDITY')
  if (!['NOT_STARTED', 'IN_PROGRESS', 'COMPLETE', 'FAILED', 'TIMED_OUT'].includes(record.CLEANUP_STATUS)) throw new Error('INVALID_CLEANUP_STATUS')
  if (record.TEST_ID === 'HOST_GATE') validateHostGateEnvelope(record)
  return record
}

export function decideD02Cell(attempts) {
  if (!Array.isArray(attempts) || attempts.length > 5) throw new Error('D02_ATTEMPT_COUNT_INVALID')
  if (attempts.some((item, index) => item.attemptId !== index + 1)) throw new Error('D02_ATTEMPT_ID_INVALID')
  if (attempts.some(item => item.validity !== 'VALID')) return { status: 'BLOCKED', reason: 'INVALID_SERIES', maxMs: null }
  if (attempts.length !== 5) return { status: 'BLOCKED', reason: 'INCOMPLETE_SERIES', maxMs: null }
  if (attempts.some(item => !Number.isFinite(item.latencyUpperMs) || item.latencyUpperMs < 0)) return { status: 'BLOCKED', reason: 'INVALID_CLOCK_BOUNDARY', maxMs: null }
  const maxMs = Math.max(...attempts.map(item => item.latencyUpperMs))
  return { status: maxMs <= 100 ? 'PASS' : 'FAIL', reason: null, maxMs }
}

export function decideEv4Segment(segment, observation) {
  if (!segment || !observation || observation.segmentId !== segment.id) throw new Error('EV4_SEGMENT_ID_MISMATCH')
  if (observation.validity !== 'VALID' || observation.stateAssertion !== 'PASS' || observation.cleanupStatus !== 'COMPLETE'
    || (segment.interaction === 'frame-drag-with-children' && observation.frameUndo !== 'PASS')) {
    return { status: 'BLOCKED', reason: 'INVALID_SEGMENT_OR_STATE', fps: null }
  }
  if (!Number.isFinite(observation.fps) || observation.fps <= 0) return { status: 'BLOCKED', reason: 'INVALID_FPS', fps: null }
  return { status: observation.fps >= segment.thresholdFps ? 'PASS' : 'FAIL', reason: null, fps: observation.fps }
}

export function safeIdentity(value) {
  if (typeof value !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) throw new Error('INVALID_SERIES_IDENTITY')
  return value
}

export function evidenceIdentity(seriesId, cellOrSegmentId, attemptId = null) {
  safeIdentity(seriesId); safeIdentity(cellOrSegmentId)
  if (attemptId !== null && (!Number.isInteger(attemptId) || attemptId < 0 || attemptId > 5)) throw new Error('INVALID_ATTEMPT_ID')
  const suffix = attemptId === null ? `cells/${cellOrSegmentId}` : `cells/${cellOrSegmentId}/attempt-${attemptId}`
  return { SERIES_ID: seriesId, CELL_OR_SEGMENT_ID: cellOrSegmentId, ATTEMPT_ID: attemptId,
    FIXTURE_ID: `${seriesId}-${cellOrSegmentId}`, EVIDENCE_DIR: suffix }
}

export function hashBytes(value) { return createHash('sha256').update(value).digest('hex') }

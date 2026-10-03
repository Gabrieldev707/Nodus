import assert from 'node:assert/strict'
import { test } from 'node:test'
import { D02_CELLS, EV4_SEGMENTS, classifyHostGate, decideD02Cell, decideEv4Segment, evidenceIdentity, validateEvidenceRecord, validateHostGateEnvelope } from './ev14-d-contract.mjs'

const hostSample = result => ({ result, SAMPLE_VALIDITY: 'VALID', totalCpu: 10, freeMiB: 4096, largestUnrelatedProcessCpu: 1, combinedUnrelatedProcessCpu: 2, gpuStatus: 'UNAVAILABLE', processIssues: [] })

test('host gate envelope accepts only coherent validity and result pairs', () => {
  const measurements = { PASS: { status: 'PASS', samples: [hostSample('PASS'), hostSample('PASS')] },
    FAIL: { status: 'FAIL', samples: [hostSample('FAIL')] }, BLOCKED_BY_METHOD: { status: 'BLOCKED', samples: [] } }
  for (const result of ['PASS', 'FAIL']) assert.doesNotThrow(() => validateHostGateEnvelope({ VALIDITY: 'VALID', RESULT: result, MEASUREMENT: measurements[result] }))
  assert.doesNotThrow(() => validateHostGateEnvelope({ VALIDITY: 'INVALID', RESULT: 'BLOCKED_BY_METHOD', MEASUREMENT: measurements.BLOCKED_BY_METHOD }))
  for (const pair of [['VALID', 'BLOCKED_BY_METHOD'], ['INVALID', 'PASS'], ['INVALID', 'FAIL']]) {
    assert.throws(() => validateHostGateEnvelope({ VALIDITY: pair[0], RESULT: pair[1], MEASUREMENT: measurements[pair[1]] }), /HOST_GATE_ENVELOPE_INCONSISTENT/)
  }
  const missing = hostSample('PASS'); delete missing.combinedUnrelatedProcessCpu
  assert.throws(() => validateHostGateEnvelope({ VALIDITY: 'VALID', RESULT: 'PASS', MEASUREMENT: { status: 'PASS', samples: [missing, hostSample('PASS')] } }), /HOST_GATE_ENVELOPE_INCONSISTENT/)
  assert.throws(() => validateHostGateEnvelope({ VALIDITY: 'VALID', RESULT: 'PASS' }), /HOST_GATE_ENVELOPE_INCONSISTENT/)
})

test('missing host metric or invalid sample cannot become a valid gate', () => {
  assert.deepEqual(classifyHostGate({ status: 'PASS', samples: [hostSample('PASS'), hostSample('PASS')] }), { validity: 'VALID', result: 'PASS' })
  assert.deepEqual(classifyHostGate({ status: 'FAIL', samples: [hostSample('FAIL')] }), { validity: 'VALID', result: 'FAIL' })
  const missing = hostSample('PASS'); delete missing.combinedUnrelatedProcessCpu
  assert.deepEqual(classifyHostGate({ status: 'PASS', samples: [missing, hostSample('PASS')] }), { validity: 'INVALID', result: 'BLOCKED_BY_METHOD' })
  assert.deepEqual(classifyHostGate({ status: 'BLOCKED', samples: [{ result: 'BLOCKED_BY_METHOD', SAMPLE_VALIDITY: 'INVALID' }] }), { validity: 'INVALID', result: 'BLOCKED_BY_METHOD' })
  assert.deepEqual(classifyHostGate({ status: 'BLOCKED', samples: [], summary: { errorType: 'ProcessQueryFailure' } }), { validity: 'INVALID', result: 'BLOCKED_BY_METHOD' })
  assert.deepEqual(classifyHostGate({ status: 'PASS', samples: [hostSample('PASS'), { ...hostSample('PASS'), SAMPLE_VALIDITY: 'INVALID' }] }), { validity: 'INVALID', result: 'BLOCKED_BY_METHOD' })
})

test('D02 schedule has four ordered distinct cells and no generic palette substitution', () => {
  assert.deepEqual(D02_CELLS.map(cell => cell.id), ['palette-100-200', 'node-menu-100-200', 'palette-320-640', 'node-menu-320-640'])
  assert.deepEqual(D02_CELLS.map(cell => cell.interaction), ['command-palette', 'node-actions-menu', 'command-palette', 'node-actions-menu'])
  assert.ok(D02_CELLS.every(cell => cell.lane === 'RENDERER'))
})

test('five valid D02 attempts use unrounded upper-bound MAX and inclusive 100ms', () => {
  const attempts = [80, 91, 99.9, 100, 75].map((latencyUpperMs, index) => ({ attemptId: index + 1, validity: 'VALID', latencyUpperMs }))
  assert.deepEqual(decideD02Cell(attempts), { status: 'PASS', reason: null, maxMs: 100 })
  attempts[2].latencyUpperMs = 100.0001
  assert.deepEqual(decideD02Cell(attempts), { status: 'FAIL', reason: null, maxMs: 100.0001 })
})

test('incomplete, invalid and late D02 results cannot decide PASS or replace an attempt', () => {
  const attempts = [1, 2, 3, 4].map(attemptId => ({ attemptId, validity: 'VALID', latencyUpperMs: 120 }))
  assert.equal(decideD02Cell(attempts).status, 'BLOCKED')
  attempts.push({ attemptId: 5, validity: 'INVALID', latencyUpperMs: 20 })
  assert.deepEqual(decideD02Cell(attempts), { status: 'BLOCKED', reason: 'INVALID_SERIES', maxMs: null })
  assert.throws(() => decideD02Cell([...attempts, { attemptId: 6, validity: 'VALID', latencyUpperMs: 1 }]), /D02_ATTEMPT_COUNT_INVALID/)
  assert.throws(() => decideD02Cell([attempts[1]]), /D02_ATTEMPT_ID_INVALID/)
})

test('EV4 historical order is full-1 9 then three stress invocations of 3', () => {
  assert.equal(EV4_SEGMENTS.length, 18)
  assert.deepEqual(EV4_SEGMENTS.map(segment => segment.invocation), [
    ...Array(9).fill('full-1'), ...Array(3).fill('stress-1'), ...Array(3).fill('stress-2'), ...Array(3).fill('stress-3'),
  ])
  assert.deepEqual(EV4_SEGMENTS.map(segment => segment.interaction), Array(6).fill(['pan', 'pinch-wheel-zoom', 'frame-drag-with-children']).flat())
  assert.deepEqual(EV4_SEGMENTS.map(segment => segment.thresholdFps), [...Array(3).fill(57), ...Array(3).fill(57), ...Array(12).fill(30)])
})

test('EV4 Frame Undo or state failure blocks even with high FPS; valid low FPS fails', () => {
  const frame = EV4_SEGMENTS[2]
  const observation = { segmentId: frame.id, validity: 'VALID', stateAssertion: 'PASS', cleanupStatus: 'COMPLETE', frameUndo: 'FAIL', fps: 90 }
  assert.equal(decideEv4Segment(frame, observation).status, 'BLOCKED')
  observation.frameUndo = 'PASS'; observation.fps = 56.999
  assert.equal(decideEv4Segment(frame, observation).status, 'FAIL')
  observation.fps = 57
  assert.equal(decideEv4Segment(frame, observation).status, 'PASS')
})

test('series, cell, attempt, fixture and evidence identity cannot collide or traverse', () => {
  const first = evidenceIdentity('formal-20261002', 'palette-100-200', 1)
  const second = evidenceIdentity('formal-20261002', 'node-menu-100-200', 1)
  assert.notEqual(first.FIXTURE_ID, second.FIXTURE_ID)
  assert.notEqual(first.EVIDENCE_DIR, second.EVIDENCE_DIR)
  assert.notEqual(first.EVIDENCE_DIR, evidenceIdentity('formal-20261002', 'palette-100-200', 2).EVIDENCE_DIR)
  assert.throws(() => evidenceIdentity('../other', 'palette-100-200', 1), /INVALID_SERIES_IDENTITY/)
})

test('evidence schema rejects missing mandatory fields and provisional valid claims', () => {
  const incomplete = { VALIDITY: 'CAPTURED', CLEANUP_STATUS: 'NOT_STARTED' }
  assert.throws(() => validateEvidenceRecord(incomplete, { attempt: true }), error => error.missing.includes('ATTEMPT_ID'))
  assert.throws(() => validateEvidenceRecord({ ...incomplete, VALIDITY: 'UNKNOWN' }), /EVIDENCE_SCHEMA_INCOMPLETE|INVALID_EVIDENCE_VALIDITY/)
})

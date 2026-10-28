import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { test } from 'node:test'
import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { boundedOperation, runFormalCore, seriesStateMachine, verifyToolingManifest } from './ev14-d-formal-core.mjs'
import { hashBytes } from './ev14-d-contract.mjs'

const roles = ['HOST_COLLECTOR', 'FORMAL_RUNNER', 'PERF_01_ADAPTER', 'EV4_ADAPTER', 'EVIDENCE_SCHEMA', 'DPR_VALIDATOR',
  'FIXTURE_READY_VALIDATOR', 'VISIBLE_SIGNAL_VALIDATOR', 'PROTOCOL', 'ACCEPTANCE_MATRIX', 'FIXTURE_DEFINITION']
const hostSample = result => ({ result, SAMPLE_VALIDITY: 'VALID', totalCpu: 10, freeMiB: 4096,
  largestUnrelatedProcessCpu: 1, combinedUnrelatedProcessCpu: 2, gpuStatus: 'UNAVAILABLE', processIssues: [] })
async function tooling() {
  const root = await mkdtemp(join(tmpdir(), 'ev14-d-formal-test-'))
  const files = []
  for (const role of roles) {
    const path = `${role.toLowerCase()}.txt`, content = Buffer.from(role)
    await writeFile(join(root, path), content)
    files.push({ role, path, sha256: hashBytes(content) })
  }
  const manifest = { files }
  return { root, manifest, manifestHash: hashBytes(Buffer.from(JSON.stringify(manifest))) }
}

function drivers(overrides = {}) {
  const records = [], calls = []
  const sink = { append: async record => { records.push(record) }, seal: async () => { calls.push('seal') } }
  const host = { run: async () => { calls.push('host'); return { status: 'PASS', samples: [hostSample('PASS'), hostSample('PASS')] } }, cancel: async () => {} }
  const perf = { prepare: async cell => { calls.push(`prepare:${cell.id}`) }, warmup: async cell => { calls.push(`warmup:${cell.id}`); return { validity: 'VALID', acceptanceAttempt: false } },
    attempt: async (cell, { identity }) => { calls.push(`attempt:${cell.id}:${identity.ATTEMPT_ID}`); return { validity: 'VALID', latencyUpperMs: 99 } },
    cleanupAttempt: async () => { calls.push('attempt-cleanup') }, cleanupCell: async () => { calls.push('cell-cleanup') }, cancel: async () => {} }
  const ev4 = { prepareWorkload: async segment => { calls.push(`workload:${segment.invocation}:${segment.workload.label}`) },
    runSegment: async segment => { calls.push(`segment:${segment.id}`); return { segmentId: segment.id, validity: 'VALID', stateAssertion: 'PASS', cleanupStatus: 'COMPLETE', frameUndo: 'PASS', fps: segment.thresholdFps } },
    cleanupWorkload: async () => { calls.push('workload-cleanup') }, cancel: async () => {} }
  return { sink, host, perf, ev4, records, calls, ...overrides }
}

async function execute(custom = {}, tool = null) {
  const d = drivers(custom)
  return { result: await runFormalCore({ seriesId: 'formal-test', ...(tool ?? await tooling()), ...d }), ...d }
}

test('terminal formal states cannot be promoted without a new series identity', async () => {
  const machine = seriesStateMachine(async () => {})
  await machine.advance('BLOCKED')
  await assert.rejects(machine.advance('COMPLETE'), /ILLEGAL_FORMAL_TRANSITION/)
})

test('tooling hash mismatch blocks before host collection or product measurement', async () => {
  const tool = await tooling()
  const path = join(tool.root, tool.manifest.files[0].path)
  const bytes = await readFile(path)
  bytes[0] ^= 1
  await writeFile(path, bytes)
  const { result, calls } = await execute({}, tool)
  assert.equal(result.state, 'BLOCKED')
  assert.match(result.stop.reason, /TOOLING_MISMATCH/)
  assert.deepEqual(calls, ['seal'])
  await assert.rejects(verifyToolingManifest(tool.root, tool.manifest), /TOOLING_MISMATCH/)
})

test('manifest cannot omit either DPR or fixture-ready validator', async () => {
  const tool = await tooling()
  for (const role of ['DPR_VALIDATOR', 'FIXTURE_READY_VALIDATOR']) {
    const manifest = { files: tool.manifest.files.filter(entry => entry.role !== role) }
    await assert.rejects(verifyToolingManifest(tool.root, manifest), new RegExp(`TOOLING_ROLE_MISSING:${role}`))
  }
})

test('first host failure stops without PERF-01 or EV4', async () => {
  const d = drivers()
  d.host.run = async () => { d.calls.push('host'); return { status: 'FAIL', samples: [hostSample('FAIL')] } }
  const tool = await tooling()
  const result = await runFormalCore({ seriesId: 'formal-test', ...tool, ...d })
  assert.equal(result.state, 'BLOCKED')
  assert.equal(result.stop.reason, 'BLOCKED_BY_BENCHMARK_ENVIRONMENT')
  assert.deepEqual(d.calls, ['host', 'seal'])
})

test('second host failure still blocks product measurement without resampling', async () => {
  const d = drivers()
  d.host.run = async () => { d.calls.push('host'); return { status: 'FAIL', samples: [hostSample('PASS'), hostSample('FAIL')] } }
  const result = await runFormalCore({ seriesId: 'formal-test', ...await tooling(), ...d })
  assert.equal(result.state, 'BLOCKED')
  assert.deepEqual(d.calls, ['host', 'seal'])
})

test('invalid first host sample seals before sample two, D02 and EV4', async () => {
  const d = drivers()
  d.host.run = async () => { d.calls.push('host'); return { status: 'BLOCKED', samples: [{ result: 'BLOCKED_BY_METHOD', SAMPLE_VALIDITY: 'INVALID' }] } }
  const result = await runFormalCore({ seriesId: 'formal-test', ...await tooling(), ...d })
  assert.equal(result.state, 'BLOCKED')
  assert.equal(result.stop.reason, 'HOST_GATE_UNQUALIFIED')
  assert.deepEqual(d.calls, ['host', 'seal'])
  assert.equal(d.records.some(record => record.kind.startsWith('D02') || record.kind.startsWith('EV4')), false)
})

test('claimed host PASS with missing metrics blocks before product measurement', async () => {
  const d = drivers()
  d.host.run = async () => { d.calls.push('host'); const incomplete = hostSample('PASS'); delete incomplete.totalCpu
    return { status: 'PASS', samples: [incomplete, hostSample('PASS')] } }
  const result = await runFormalCore({ seriesId: 'formal-test', ...await tooling(), ...d })
  assert.equal(result.state, 'BLOCKED')
  assert.equal(result.stop.reason, 'HOST_GATE_UNQUALIFIED')
  assert.deepEqual(d.calls, ['host', 'seal'])
})

test('one invalid D02 attempt stops cell and later cells, with capture before classification', async () => {
  const d = drivers()
  d.perf.attempt = async (_cell, { identity }) => { d.calls.push(`attempt:${identity.ATTEMPT_ID}`); return identity.ATTEMPT_ID === 2 ? { validity: 'INVALID', latencyUpperMs: null } : { validity: 'VALID', latencyUpperMs: 200 } }
  const tool = await tooling()
  const result = await runFormalCore({ seriesId: 'formal-test', ...tool, ...d })
  assert.equal(result.state, 'BLOCKED')
  assert.equal(result.stop.reason, 'D02_INVALID_SERIES')
  assert.deepEqual(d.calls.filter(call => call.startsWith('attempt:')), ['attempt:1', 'attempt:2'])
  assert.deepEqual(d.records.filter(record => record.kind === 'D02_CAPTURE').map(record => record.VALIDITY), ['CAPTURED', 'CAPTURED'])
  assert.equal(d.records.find(record => record.kind === 'D02_CELL').decision.maxMs, null)
  assert.equal(d.calls.some(call => call.startsWith('segment:')), false)
})

test('valid slow D02 attempt is retained and all five scheduled attempts run', async () => {
  const d = drivers()
  d.perf.attempt = async (_cell, { identity }) => { d.calls.push(`attempt:${identity.ATTEMPT_ID}`); return { validity: 'VALID', latencyUpperMs: identity.ATTEMPT_ID === 1 ? 101 : 90 } }
  const tool = await tooling()
  const result = await runFormalCore({ seriesId: 'formal-test', ...tool, ...d })
  assert.equal(result.state, 'FAILED')
  assert.equal(d.calls.filter(call => call.startsWith('attempt:')).length, 20)
  assert.equal(d.records.filter(record => record.kind === 'D02_CELL').length, 4)
  assert.equal(d.records.find(record => record.kind === 'D02_CELL').decision.maxMs, 101)
  assert.equal(d.calls.filter(call => call.startsWith('segment:')).length, 18)
})

test('EV4 invalid Frame Undo stops subsequent segments with captured evidence', async () => {
  const d = drivers()
  d.ev4.runSegment = async segment => { d.calls.push(`segment:${segment.id}`); return { segmentId: segment.id, validity: 'VALID', stateAssertion: 'PASS', cleanupStatus: 'COMPLETE', frameUndo: segment.interaction === 'frame-drag-with-children' ? 'FAIL' : 'PASS', fps: 90 } }
  const tool = await tooling()
  const result = await runFormalCore({ seriesId: 'formal-test', ...tool, ...d })
  assert.equal(result.state, 'BLOCKED')
  assert.equal(result.stop.segment, 'full-1-normal-3')
  assert.equal(d.calls.filter(call => call.startsWith('segment:')).length, 3)
  assert.equal(d.records.filter(record => record.kind === 'EV4_CAPTURE').length, 3)
  assert.equal(d.calls.at(-1), 'seal')
})

test('D02 teardown failure preserves valid capture but blocks the next cell', async () => {
  const d = drivers()
  d.perf.cleanupAttempt = async () => { d.calls.push('attempt-cleanup-failed'); throw new Error('CLOSE_FAILED') }
  const result = await runFormalCore({ seriesId: 'formal-test', ...await tooling(), ...d })
  assert.equal(result.state, 'BLOCKED')
  assert.equal(d.records.filter(record => record.kind === 'D02_CAPTURE').length, 1)
  assert.equal(d.records.find(record => record.kind === 'D02_ATTEMPT').cleanupStatus, 'FAILED')
  assert.equal(d.calls.some(call => call.includes('node-menu-100-200')), false)
})

test('valid EV4 FPS miss remains FAIL while all 18 scheduled segments finish', async () => {
  const d = drivers()
  d.ev4.runSegment = async segment => { d.calls.push(`segment:${segment.id}`); return { segmentId: segment.id, validity: 'VALID', stateAssertion: 'PASS', cleanupStatus: 'COMPLETE', frameUndo: 'PASS', fps: segment.thresholdFps - 1 } }
  const result = await runFormalCore({ seriesId: 'formal-test', ...await tooling(), ...d })
  assert.equal(result.state, 'FAILED')
  assert.equal(d.records.filter(record => record.kind === 'EV4_SEGMENT').length, 18)
  assert.equal(d.records.filter(record => record.kind === 'EV4_SEGMENT' && record.decision.status === 'FAIL').length, 18)
})

test('deadline cancellation rejects late result and does not enter next cell', async () => {
  let resolveLate, cancelled = 0
  const pending = new Promise(resolve => { resolveLate = resolve })
  await assert.rejects(boundedOperation(() => pending, { timeoutMs: 10, cancel: async () => { cancelled++ } }), /FORMAL_DEADLINE_EXPIRED/)
  resolveLate({ validity: 'VALID' })
  await Promise.resolve()
  assert.equal(cancelled, 1)
  const d = drivers()
  d.perf.attempt = async () => new Promise(() => {})
  const tool = await tooling()
  const result = await runFormalCore({ seriesId: 'formal-test', ...tool, ...d, timeoutMs: 10 })
  assert.equal(result.state, 'BLOCKED')
  assert.equal(d.calls.some(call => call.includes('palette-320-640')), false)
})

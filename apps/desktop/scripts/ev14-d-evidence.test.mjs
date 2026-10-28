import { fixtureBinding, fixtureChild } from './ev14-d-host-identity-test-fixture.mjs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createFormalEvidence as createBoundEvidence } from './ev14-d-evidence.mjs'

test('blocked host gate is durably invalid and cannot be written as valid', async () => {
  const repo = await mkdtemp(join(tmpdir(), 'ev14-d-host-envelope-'))
  const sink = await createFormalEvidence({ repo, seriesId: 'host-envelope', manifestHash: 'a'.repeat(64) })
  const record = await sink.append({ kind: 'HOST_GATE', gate: { status: 'BLOCKED', samples: [{ result: 'BLOCKED_BY_METHOD', SAMPLE_VALIDITY: 'INVALID' }] } })
  assert.equal(record.VALIDITY, 'INVALID')
  assert.equal(record.RESULT, 'BLOCKED_BY_METHOD')
  await sink.seal({ status: 'BLOCKED' })
  assert.equal(JSON.parse(await readFile(join(sink.root, '0001-host-gate.json'), 'utf8')).VALIDITY, 'INVALID')
  await assert.rejects(sink.append({ kind: 'STATE', state: 'COMPLETE' }), /SEALED_SERIES_IMMUTABLE/)
})

test('complete PASS and FAIL host samples produce valid envelopes', async () => {
  const sample = result => ({ result, SAMPLE_VALIDITY: 'VALID', totalCpu: 10, freeMiB: 4096,
    largestUnrelatedProcessCpu: 1, combinedUnrelatedProcessCpu: 2, gpuStatus: 'UNAVAILABLE', processIssues: [] })
  for (const [result, samples] of [['PASS', [sample('PASS'), sample('PASS')]], ['FAIL', [sample('FAIL')]]]) {
    const repo = await mkdtemp(join(tmpdir(), 'ev14-d-host-valid-'))
    const sink = await createFormalEvidence({ repo, seriesId: `host-${result.toLowerCase()}`, manifestHash: 'a'.repeat(64) })
    const record = await sink.append({ kind: 'HOST_GATE', gate: { status: result, samples } })
    assert.equal(record.VALIDITY, 'VALID')
    assert.equal(record.RESULT, result)
    await sink.seal({ status: 'BLOCKED' })
  }
})

test('formal evidence uses exclusive series identity, mandatory fields, durable capture and immutable seal', async () => {
  const repo = await mkdtemp(join(tmpdir(), 'ev14-d-evidence-test-'))
  const manifestHash = 'a'.repeat(64)
  const sink = await createFormalEvidence({ repo, seriesId: 'formal-test', manifestHash })
  const identity = { EVIDENCE_DIR: 'cells/palette-100-200/attempt-1', ATTEMPT_ID: 1 }
  const record = await sink.append({ kind: 'D02_CAPTURE', cell: 'palette-100-200', attemptId: 1, identity, raw: { validity: 'CAPTURED', latencyUpperMs: null }, VALIDITY: 'CAPTURED' })
  assert.equal(record.EVIDENCE_LANE, 'RENDERER')
  assert.equal(record.ATTEMPT_ID, 1)
  assert.equal(record.VALIDITY, 'CAPTURED')
  assert.equal(record.HOST_GATE, 'NOT_EXECUTED')
  assert.ok(JSON.parse(await readFile(join(sink.root, 'cells/palette-100-200/attempt-1/0001-d02-capture.json'), 'utf8')).TOOLING_MANIFEST_HASH === manifestHash)
  await assert.rejects(sink.append({ kind: 'D02_CAPTURE', cell: 'palette-100-200', attemptId: 1, identity, raw: {} }), /DUPLICATE_EVIDENCE_IDENTITY/)
  await sink.seal({ status: 'BLOCKED' })
  assert.equal(JSON.parse(await readFile(join(sink.root, 'seal.json'), 'utf8')).entries.length, 1)
  await assert.rejects(sink.append({ kind: 'STATE', state: 'COMPLETE' }), /SEALED_SERIES_IMMUTABLE/)
  await assert.rejects(createFormalEvidence({ repo, seriesId: 'formal-test', manifestHash }), /EEXIST/)
})

async function createFormalEvidence(options) {
  const binding = await fixtureBinding(options.repo, options.seriesId, options.manifestHash)
  const sink = await createBoundEvidence({...options,binding,qualification:true})
  return {...sink,append:event=>sink.append(event.kind==='HOST_GATE'?{...event,gate:{...event.gate,...fixtureChild(binding),samples:event.gate.samples.map(sample=>({...sample,...fixtureChild(binding)}))}}:event)}
}
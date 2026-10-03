import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createFormalEvidence } from './ev14-d-evidence.mjs'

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

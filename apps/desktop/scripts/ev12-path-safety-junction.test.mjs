import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import {
  assertControlledFixtureRoot,
  classifyJunctionScenario,
  compareSentinel,
} from './ev12-path-safety-junction.mjs'

test('accepts only generated EV12 fixture roots under the Windows temporary directory', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev12-junction-'))
  try {
    assert.equal(assertControlledFixtureRoot(fixture), fixture)
    assert.throws(() => assertControlledFixtureRoot('C:\\Dev\\Nodus'), /controlled temporary EV12 fixture/u)
    assert.throws(() => assertControlledFixtureRoot(join(tmpdir(), 'unrelated-directory')), /controlled temporary EV12 fixture/u)
  } finally {
    await rm(fixture, { recursive: true, force: true })
  }
})

test('sentinel comparison proves byte identity and metadata preservation', () => {
  const before = { exists: true, size: 37, sha256: 'abc', modifiedMs: 42 }
  assert.deepEqual(compareSentinel(before, { ...before }), { unchanged: true, exists: true, sizeUnchanged: true, hashUnchanged: true, modifiedTimeUnchanged: true })
  assert.equal(compareSentinel(before, { ...before, sha256: 'def' }).unchanged, false)
})

test('classifies only a valid internal read plus pre-access junction denial as PASS', () => {
  const passing = {
    startup: 'ORACLE_READY', harness: 'PASS', valid: { allowed: true, expectedContent: true },
    junction: { denied: true, outsideBoundaryReason: true, contentObserved: false }, sentinel: { unchanged: true }, cleanup: { zeroResidual: true, fixtureRemoved: true },
  }
  assert.equal(classifyJunctionScenario(passing), 'PASS')
  assert.equal(classifyJunctionScenario({ ...passing, startup: 'STARTUP_BLOCKED' }), 'BLOCKED')
  assert.equal(classifyJunctionScenario({ ...passing, junction: { denied: false, outsideBoundaryReason: false, contentObserved: true } }), 'FAIL')
  assert.equal(classifyJunctionScenario({ ...passing, sentinel: { unchanged: false } }), 'FAIL')
  assert.equal(classifyJunctionScenario({ ...passing, cleanup: { zeroResidual: false, fixtureRemoved: true } }), 'BLOCKED')
})

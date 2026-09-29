import assert from 'node:assert/strict'
import test from 'node:test'

import {
  authorizeQualificationLaunch,
  createQualificationState,
  finalizeQualification,
  recordQualificationRun,
} from './ev12-native-runtime-stability-policy.mjs'

const passRun = runId => ({ runId, status: 'PASS', retryCount: 0, qualifyingRuntimeFailure: false })
const failRun = runId => ({ runId, status: 'FAIL', retryCount: 0, qualifyingRuntimeFailure: true })
const invalidRun = runId => ({ runId, status: 'INVALID', retryCount: 0, qualifyingRuntimeFailure: false })

test('authorizes exactly five independent minimal controls and rejects retries or a sixth launch', () => {
  let state = createQualificationState()
  for (let index = 1; index <= 5; index += 1) {
    const runId = `minimal-${index}`
    assert.equal(authorizeQualificationLaunch(state, { matrix: 'MINIMAL', runId }).authorized, true)
    state = recordQualificationRun(state, { matrix: 'MINIMAL', run: passRun(runId) })
  }
  assert.equal(authorizeQualificationLaunch(state, { matrix: 'MINIMAL', runId: 'minimal-6' }).authorized, false)
  assert.equal(authorizeQualificationLaunch(state, { matrix: 'MINIMAL', runId: 'minimal-1' }).reason, 'RUN_ID_ALREADY_USED')
  assert.throws(() => recordQualificationRun(state, { matrix: 'MINIMAL', run: { ...passRun('minimal-retry'), retryCount: 1 } }), /retry/i)
})

test('a minimal runtime failure produces state B and forbids the Nodus matrix', () => {
  let state = createQualificationState()
  state = recordQualificationRun(state, { matrix: 'MINIMAL', run: failRun('minimal-1') })
  assert.equal(authorizeQualificationLaunch(state, { matrix: 'MINIMAL', runId: 'minimal-2' }).reason, 'NORMATIVE_STOP')
  assert.equal(authorizeQualificationLaunch(state, { matrix: 'NODUS', runId: 'nodus-1' }).authorized, false)
  const final = finalizeQualification(state, { automatedGatesPass: true, identityUnchanged: true })
  assert.equal(final.primaryState, 'B')
  assert.equal(final.classification, 'HOST/ELECTRON_RUNTIME_INSTABILITY = FAIL')
  assert.equal(authorizeQualificationLaunch(final.state, { matrix: 'MINIMAL', runId: 'after-stop' }).reason, 'NORMATIVE_STOP')
})

test('minimal 5/5 unlocks exactly five Nodus starts and Nodus failure produces state C', () => {
  let state = createQualificationState()
  for (let index = 1; index <= 5; index += 1) state = recordQualificationRun(state, { matrix: 'MINIMAL', run: passRun(`minimal-${index}`) })
  assert.equal(authorizeQualificationLaunch(state, { matrix: 'NODUS', runId: 'nodus-1' }).authorized, true)
  state = recordQualificationRun(state, { matrix: 'NODUS', run: failRun('nodus-1') })
  const final = finalizeQualification(state, { automatedGatesPass: true, identityUnchanged: true })
  assert.equal(final.primaryState, 'C')
  assert.equal(final.classification, 'NODUS_NATIVE_STARTUP_INSTABILITY = FAIL')
  assert.equal(authorizeQualificationLaunch(final.state, { matrix: 'NODUS', runId: 'after-stop' }).reason, 'NORMATIVE_STOP')
})

test('an invalid execution produces state E and activates the normative STOP guard', () => {
  let state = createQualificationState()
  state = recordQualificationRun(state, { matrix: 'MINIMAL', run: invalidRun('minimal-1') })
  assert.equal(state.normativeStop, true)
  assert.equal(authorizeQualificationLaunch(state, { matrix: 'MINIMAL', runId: 'minimal-2' }).reason, 'NORMATIVE_STOP')
  assert.equal(finalizeQualification(state, { automatedGatesPass: true, identityUnchanged: true }).primaryState, 'E')
})

test('both 5/5 plus gates and identity integrity produce state A and final STOP', () => {
  let state = createQualificationState()
  for (let index = 1; index <= 5; index += 1) state = recordQualificationRun(state, { matrix: 'MINIMAL', run: passRun(`minimal-${index}`) })
  for (let index = 1; index <= 5; index += 1) state = recordQualificationRun(state, { matrix: 'NODUS', run: passRun(`nodus-${index}`) })
  const final = finalizeQualification(state, { automatedGatesPass: true, identityUnchanged: true })
  assert.equal(final.primaryState, 'A')
  assert.equal(final.classification, 'NATIVE_RUNTIME_STABILITY_GATE = PASS')
  assert.equal(authorizeQualificationLaunch(final.state, { matrix: 'NODUS', runId: 'after-pass-stop' }).reason, 'NORMATIVE_STOP')
})

test('a proven hard static runtime failure produces state D without authorizing launches', () => {
  const state = createQualificationState({ hardStaticFailure: { proven: true, component: 'example.dll' } })
  assert.equal(authorizeQualificationLaunch(state, { matrix: 'MINIMAL', runId: 'minimal-1' }).authorized, false)
  const final = finalizeQualification(state, { automatedGatesPass: true, identityUnchanged: true })
  assert.equal(final.primaryState, 'D')
  assert.equal(final.classification, 'RUNTIME_ROOT_CAUSE_PROVEN = FAIL')
})

test('incomplete matrices, failed gates, or identity drift produce state E', () => {
  const state = createQualificationState()
  for (const conditions of [
    { automatedGatesPass: true, identityUnchanged: true },
    { automatedGatesPass: false, identityUnchanged: true },
    { automatedGatesPass: true, identityUnchanged: false },
  ]) {
    const final = finalizeQualification(state, conditions)
    assert.equal(final.primaryState, 'E')
    assert.equal(final.classification, 'QUALIFICATION_INCONCLUSIVE = STOP')
  }
})

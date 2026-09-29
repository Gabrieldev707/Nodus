/* global structuredClone */
export const EV12_RUNTIME_QUALIFICATION_MODE = 'EV12_NATIVE_RUNTIME_STABILITY_GATE'
export const EV12_RUNTIME_MATRIX_SIZE = 5

function cloneState(state) {
  return {
    ...state,
    minimalRuns: [...state.minimalRuns],
    nodusRuns: [...state.nodusRuns],
    usedRunIds: [...state.usedRunIds],
  }
}

export function createQualificationState({ hardStaticFailure = null } = {}) {
  return {
    authorizationMode: EV12_RUNTIME_QUALIFICATION_MODE,
    hardStaticFailure,
    minimalRuns: [],
    nodusRuns: [],
    usedRunIds: [],
    normativeStop: false,
    finalClassification: null,
  }
}

function matrixRuns(state, matrix) {
  if (matrix === 'MINIMAL') return state.minimalRuns
  if (matrix === 'NODUS') return state.nodusRuns
  return null
}

function allPassed(runs) {
  return runs.length === EV12_RUNTIME_MATRIX_SIZE && runs.every(run => run.status === 'PASS' && run.qualifyingRuntimeFailure === false && run.retryCount === 0)
}

export function authorizeQualificationLaunch(state, { matrix, runId }) {
  if (state.authorizationMode !== EV12_RUNTIME_QUALIFICATION_MODE) return { authorized: false, reason: 'AUTHORIZATION_MODE_INVALID' }
  if (state.normativeStop) return { authorized: false, reason: 'NORMATIVE_STOP' }
  if (state.hardStaticFailure?.proven === true) return { authorized: false, reason: 'HARD_STATIC_FAILURE' }
  if (!runId || state.usedRunIds.includes(runId)) return { authorized: false, reason: 'RUN_ID_ALREADY_USED' }
  const runs = matrixRuns(state, matrix)
  if (!runs) return { authorized: false, reason: 'MATRIX_INVALID' }
  if (runs.length >= EV12_RUNTIME_MATRIX_SIZE) return { authorized: false, reason: 'MATRIX_COMPLETE' }
  if (matrix === 'NODUS' && !allPassed(state.minimalRuns)) return { authorized: false, reason: 'MINIMAL_MATRIX_NOT_PASS' }
  return { authorized: true, reason: 'AUTHORIZED_EXPLICIT_QUALIFICATION_MATRIX' }
}

export function recordQualificationRun(state, { matrix, run }) {
  if (run?.retryCount !== 0) throw new Error('Runtime qualification does not authorize retry attempts')
  const authorization = authorizeQualificationLaunch(state, { matrix, runId: run?.runId })
  if (!authorization.authorized) throw new Error(`Qualification launch record rejected: ${authorization.reason}`)
  const next = cloneState(state)
  const key = matrix === 'MINIMAL' ? 'minimalRuns' : 'nodusRuns'
  next[key].push(structuredClone(run))
  next.usedRunIds.push(run.runId)
  if (run.status !== 'PASS') next.normativeStop = true
  return next
}

export function finalizeQualification(state, { automatedGatesPass, identityUnchanged }) {
  let primaryState = 'E'
  let classification = 'QUALIFICATION_INCONCLUSIVE = STOP'
  if (state.hardStaticFailure?.proven === true) {
    primaryState = 'D'
    classification = 'RUNTIME_ROOT_CAUSE_PROVEN = FAIL'
  } else if (automatedGatesPass !== true || identityUnchanged !== true || [...state.minimalRuns, ...state.nodusRuns].some(run => run.status === 'INVALID')) {
    primaryState = 'E'
    classification = 'QUALIFICATION_INCONCLUSIVE = STOP'
  } else if (state.minimalRuns.some(run => run.status === 'FAIL' && run.qualifyingRuntimeFailure === true)) {
    primaryState = 'B'
    classification = 'HOST/ELECTRON_RUNTIME_INSTABILITY = FAIL'
  } else if (allPassed(state.minimalRuns) && state.nodusRuns.some(run => run.status === 'FAIL' && run.qualifyingRuntimeFailure === true)) {
    primaryState = 'C'
    classification = 'NODUS_NATIVE_STARTUP_INSTABILITY = FAIL'
  } else if (allPassed(state.minimalRuns) && allPassed(state.nodusRuns) && automatedGatesPass === true && identityUnchanged === true) {
    primaryState = 'A'
    classification = 'NATIVE_RUNTIME_STABILITY_GATE = PASS'
  }
  const finalState = cloneState(state)
  finalState.normativeStop = true
  finalState.finalClassification = classification
  return { primaryState, classification, state: finalState }
}

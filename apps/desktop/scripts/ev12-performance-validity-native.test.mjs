/* global process */
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'

import { evaluateNonClassificatoryNativeEvidence } from './ev12-performance-validity-native.mjs'
import * as nativeValidity from './ev12-performance-validity-native.mjs'

const valid = () => ({
  nativeRunsExecuted: 1,
  retryCount: 0,
  classificatory: false,
  hostResult: 'PASS',
  residualBeforeCount: 0,
  oracle: 'EV12_COMPOSITE_EXISTING_ORACLE_V1',
  oracleReady: true,
  adapterOutputValid: true,
  collectorValidity: 'PASS',
  counterValidity: 'PASS',
  thresholdIntegrity: 'PASS',
  measurementStartedAfterReadiness: true,
  clockId: 'node-performance',
  gpuResult: 'PRODUCT_DEFAULT_NO_FATAL_EXIT',
  cleanupResult: 'PASS',
  cleanupCount: 1,
  fixtureRemoved: true,
  residualProcessCount: 0,
  launcherChanged: false,
  oracleChanged: false,
  stop: null,
})

test('one structurally valid composite-oracle measurement passes instrument validation', () => {
  assert.deepEqual(evaluateNonClassificatoryNativeEvidence(valid()), { status: 'PASS', reasons: [] })
})

test('primary material error suppresses cascade reasons for components that never started', () => {
  const input = valid()
  input.primaryError = { ERROR_TYPE: 'Error', ERROR_MESSAGE: 'CDP failed', ERROR_STAGE: 'CDP_CONNECTING' }
  input.stop = { code: 'HARNESS_MATERIAL_ERROR', detail: 'CDP failed' }
  input.nativeRunsExecuted = 0
  input.oracle = 'NOT_STARTED'; input.oracleReady = 'NOT_STARTED'; input.adapterOutputValid = false
  input.collectorValidity = 'NOT_STARTED'; input.counterValidity = 'NOT_STARTED'; input.measurementStartedAfterReadiness = 'NOT_STARTED'; input.clockId = 'NOT_OBSERVED'
  input.gpuResult = 'NOT_STARTED'; input.cleanupResult = 'NOT_STARTED'; input.cleanupCount = 0
  assert.deepEqual(evaluateNonClassificatoryNativeEvidence(input), {
    status: 'BLOCKED', reasons: ['PRIMARY_ERROR:HARNESS_MATERIAL_ERROR'],
  })
})

test('preflight block preserves the blocking reason without promoting not-started components', () => {
  const input = valid()
  input.hostResult = 'FAIL'; input.nativeRunsExecuted = 0
  input.oracle = 'NOT_STARTED'; input.oracleReady = 'NOT_STARTED'; input.adapterOutputValid = false
  input.collectorValidity = 'NOT_STARTED'; input.counterValidity = 'NOT_STARTED'; input.measurementStartedAfterReadiness = 'NOT_STARTED'; input.clockId = 'NOT_OBSERVED'
  input.gpuResult = 'NOT_STARTED'; input.cleanupResult = 'NOT_STARTED'; input.cleanupCount = 0
  assert.deepEqual(evaluateNonClassificatoryNativeEvidence(input), {
    status: 'BLOCKED', reasons: ['HOST_SANITY_FAILED'],
  })
})

for (const [name, mutate, status, reason] of [
  ['host failure', value => { value.hostResult = 'FAIL' }, 'BLOCKED', 'HOST_SANITY_FAILED'],
  ['preexisting process', value => { value.residualBeforeCount = 1 }, 'BLOCKED', 'PREEXISTING_RESIDUAL_PROCESS'],
  ['readiness loss', value => { value.oracleReady = false; value.stop = { code: 'COMPOSITE_READINESS_LOST' } }, 'BLOCKED', 'COMPOSITE_READINESS_INVALID'],
  ['run count drift', value => { value.nativeRunsExecuted = 2 }, 'FAIL', 'NATIVE_RUN_COUNT_INVALID'],
  ['classificatory result', value => { value.classificatory = true }, 'FAIL', 'VALIDATION_MUST_BE_NON_CLASSIFICATORY'],
  ['invalid adapter output', value => { value.adapterOutputValid = false }, 'FAIL', 'ADAPTER_OUTPUT_INVALID'],
  ['measurement before readiness', value => { value.measurementStartedAfterReadiness = false }, 'FAIL', 'COLLECTOR_INVALID'],
  ['cleanup repeated', value => { value.cleanupCount = 2 }, 'FAIL', 'CLEANUP_INVALID'],
  ['fixture retained', value => { value.fixtureRemoved = false }, 'FAIL', 'CLEANUP_INVALID'],
  ['material orphan', value => { value.residualProcessCount = 1 }, 'FAIL', 'MATERIAL_ORPHAN'],
  ['launcher drift', value => { value.launcherChanged = true }, 'FAIL', 'SOURCE_IDENTITY_CHANGED'],
]) test(`classifies ${name}`, () => {
  const input = valid(); mutate(input)
  const result = evaluateNonClassificatoryNativeEvidence(input)
  assert.equal(result.status, status)
  assert.ok(result.reasons.includes(reason))
})

test('first EBUSY records original cleanup error and captures before any further destructive action', async () => {
  assert.equal(typeof nativeValidity.removeControlledFixtureWithDiagnostic, 'function')
  const events = []
  const busy = Object.assign(new Error('controlled EBUSY'), { code: 'EBUSY' })
  const root = join(tmpdir(), 'nodus-ev12-permission-ui-diagnostic-test')
  const result = await nativeValidity.removeControlledFixtureWithDiagnostic({
    fixtureRoot: root,
    evidenceDir: join(root, 'evidence'),
    observability: { recordCleanupError: async error => { events.push('record'); assert.equal(error, busy) } },
    captureState: async ({ phase }) => { events.push(phase); return { file: `${phase}.json`, tree: [{ path: 'primary', type: 'directory' }] } },
    remove: async () => { events.push('remove'); throw busy },
    capture: async ({ error }) => { events.push('capture'); assert.equal(error, busy); return { file: 'snapshot.json', ownerClassification: 'UNKNOWN' } },
  })
  assert.deepEqual(events, ['PRE_DELETE_STATE', 'remove', 'record', 'POST_EBUSY_STATE', 'capture'])
  assert.equal(result.fixtureRemoved, false)
  assert.equal(result.cleanupError, busy)
  assert.equal(result.diagnostic.file, 'snapshot.json')
  assert.equal(result.diagnosticError, null)
  assert.equal(result.preDeleteState.file, 'PRE_DELETE_STATE.json')
  assert.equal(result.postEbusyState.file, 'POST_EBUSY_STATE.json')
})

test('diagnostic tool failure remains separate from original EBUSY and cannot produce PASS', async () => {
  const busy = Object.assign(new Error('original EBUSY'), { code: 'EBUSY' })
  const result = await nativeValidity.removeControlledFixtureWithDiagnostic({
    fixtureRoot: join(tmpdir(), 'nodus-ev12-permission-ui-diagnostic-failure'),
    evidenceDir: tmpdir(),
    observability: { recordCleanupError: async () => undefined },
    captureState: async ({ phase }) => ({ file: `${phase}.json`, tree: [] }),
    remove: async () => { throw busy },
    capture: async () => { throw new Error('diagnostic unavailable') },
  })
  assert.equal(result.cleanupError, busy)
  assert.equal(result.fixtureRemoved, false)
  assert.match(result.diagnosticError, /diagnostic unavailable/u)
  const native = valid()
  native.cleanupResult = 'FAIL'; native.fixtureRemoved = false; native.cleanupError = busy
  assert.equal(evaluateNonClassificatoryNativeEvidence(native).status, 'FAIL')
})

test('fixture-state snapshots capture tree types and deterministic post-EBUSY diff', async () => {
  assert.equal(typeof nativeValidity.captureFixtureState, 'function')
  assert.equal(typeof nativeValidity.diffFixtureStates, 'function')
  const root = await mkdtemp(join(tmpdir(), 'nodus-ev12-permission-ui-state-'))
  const evidenceDir = await mkdtemp(join(tmpdir(), 'nodus-ev12-permission-ui-evidence-'))
  try {
    await (await import('node:fs/promises')).mkdir(join(root, 'primary'))
    await (await import('node:fs/promises')).writeFile(join(root, 'primary', 'nodus.sqlite'), 'synthetic')
    const before = await nativeValidity.captureFixtureState({ fixtureRoot: root, evidenceDir, phase: 'PRE_DELETE_STATE', processInventory: () => [] })
    assert.deepEqual(before.tree.map(entry => [entry.path, entry.type]), [['primary', 'directory'], ['primary/nodus.sqlite', 'file']])
    await (await import('node:fs/promises')).writeFile(join(root, 'primary', 'nodus.sqlite-wal'), 'wal')
    const after = await nativeValidity.captureFixtureState({ fixtureRoot: root, evidenceDir, phase: 'POST_EBUSY_STATE', processInventory: () => [] })
    const diff = nativeValidity.diffFixtureStates(before, after)
    assert.deepEqual(diff.added, ['primary/nodus.sqlite-wal'])
    assert.deepEqual(diff.removed, [])
    assert.equal(JSON.parse(await readFile(before.file, 'utf8')).HARNESS_CWD, process.cwd())
  } finally {
    await rm(root, { recursive: true, force: true })
    await rm(evidenceDir, { recursive: true, force: true })
  }
})

test('snapshot keeps UNKNOWN without direct owner and records a directly detected known Electron PID', async () => {
  assert.equal(typeof nativeValidity.captureEbBusySnapshot, 'function')
  const root = await mkdtemp(join(tmpdir(), 'nodus-ev12-permission-ui-snapshot-'))
  try {
    const evidenceDir = join(root, 'evidence')
    const context = { electronPid: 700, rendererPids: [701], gpuPids: [702], utilityPids: [703], cdpConnected: true }
    const unknown = await nativeValidity.captureEbBusySnapshot({
      error: Object.assign(new Error('busy'), { code: 'EBUSY' }), fixtureRoot: root, evidenceDir, context,
      probe: async () => ({ status: 'NO_OWNER', processes: [], inventory: [], raw: 'no registered-file owner' }),
    })
    const unknownSnapshot = JSON.parse(await readFile(unknown.file, 'utf8'))
    assert.equal(unknownSnapshot.OWNER_CLASSIFICATION, 'UNKNOWN')
    assert.equal(unknownSnapshot.LOCK_OWNER_PID, 'UNKNOWN')
    assert.equal(unknownSnapshot.ERROR_CODE, 'EBUSY')
    assert.equal(unknownSnapshot.CDP_STATE, true)
    const known = await nativeValidity.captureEbBusySnapshot({
      error: Object.assign(new Error('busy'), { code: 'EBUSY' }), fixtureRoot: root, evidenceDir: join(root, 'known'), context,
      probe: async () => ({ status: 'PASS', processes: [{ pid: 701, process: 'electron.exe', path: 'UNKNOWN' }], inventory: [], raw: 'registered-file owner' }),
    })
    const knownSnapshot = JSON.parse(await readFile(known.file, 'utf8'))
    assert.equal(knownSnapshot.LOCK_OWNER_PID, 701)
    assert.equal(knownSnapshot.OWNER_CLASSIFICATION, 'RENDERER')
    assert.equal(knownSnapshot.LOCK_OWNER_PROCESS, 'electron.exe')
    assert.equal(knownSnapshot.LOCK_OWNER_PATH, 'UNKNOWN')
  } finally { await rm(root, { recursive: true, force: true }) }
})

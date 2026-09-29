import assert from 'node:assert/strict'
import test from 'node:test'

import { EV12_PERFORMANCE_CONTRACT } from './ev12-performance-contract.mjs'
import { evaluateHarnessValidity, summarizeAutomatedTests } from './validate-ev12-performance-harness.mjs'

const valid = () => ({
  contractId: EV12_PERFORMANCE_CONTRACT.id,
  harnessVersion: EV12_PERFORMANCE_CONTRACT.harnessVersion,
  fixtureVersion: EV12_PERFORMANCE_CONTRACT.fixtureVersion,
  thresholdsMs: { ...EV12_PERFORMANCE_CONTRACT.thresholdsMs },
  fixtureHashValid: true,
  fixtureCountsValid: true,
  materializationHashesValid: true,
  scenarioCoverageValid: true,
  samplePolicy: { warmups: 1, validSamples: 5, appendOnlyAttempts: true },
  launch: { args: ['desktop', '--user-data-dir=temp'], gpuMode: 'PRODUCT_DEFAULT', instrumentation: 'RENDERER_CDP_ONLY' },
  evidenceFields: ['contract', 'fixture', 'productSha256', 'hardware', 'launch', 'attempts', 'samples', 'result'],
  identityMatchesExecution: true,
  automatedTestResults: { status: 'PASS', exitCode: 0, failures: 0 },
  nativeValidation: {
    status: 'PASS', classificatory: false, nativeRunsExecuted: 1, retryCount: 0,
    oracle: 'EV12_COMPOSITE_EXISTING_ORACLE_V1', oracleReady: true,
    collectorValidity: 'PASS', counterValidity: 'PASS', thresholdIntegrity: 'PASS',
    measurementStartedAfterReadiness: true, clockId: 'node-performance',
    gpuResult: 'PRODUCT_DEFAULT_NO_FATAL_EXIT', hostResult: 'PASS',
    cleanupResult: 'PASS', cleanupCount: 1, fixtureRemoved: true, residualProcessCount: 0,
    productionChanged: false, launcherChanged: false, gpuPolicyChanged: false,
  },
})

test('valid canonical input is the only PASS shape', () => {
  assert.deepEqual(evaluateHarnessValidity(valid()), { status: 'PASS', reasons: [] })
})

test('automated test summary is derived from the executed node test ledger', () => {
  assert.deepEqual(summarizeAutomatedTests({ exitCode: 0, stdout: '# tests 42\n# pass 42\n# fail 0\n', stderr: '' }), {
    status: 'PASS', exitCode: 0, tests: 42, passed: 42, failures: 0,
  })
  assert.deepEqual(summarizeAutomatedTests({ exitCode: 1, stdout: '# tests 42\n# pass 41\n# fail 1\n', stderr: '' }).status, 'FAIL')
})

test('final validator reports one primary native error without promoting absent component evidence', () => {
  const input = valid()
  Object.assign(input.nativeValidation, {
    primaryError: { ERROR_TYPE: 'Error', ERROR_MESSAGE: 'material', ERROR_STAGE: 'CDP_CONNECTING' },
    stop: { code: 'HARNESS_MATERIAL_ERROR', detail: 'material' },
    nativeRunsExecuted: 0,
    oracle: 'NOT_STARTED', oracleReady: 'NOT_STARTED', collectorValidity: 'NOT_STARTED', counterValidity: 'NOT_STARTED',
    measurementStartedAfterReadiness: 'NOT_STARTED', clockId: 'NOT_OBSERVED', gpuResult: 'NOT_STARTED', cleanupResult: 'NOT_STARTED', cleanupCount: 0,
  })
  assert.deepEqual(evaluateHarnessValidity(input), {
    status: 'HARNESS INVALID', reasons: ['NATIVE_PRIMARY_ERROR:HARNESS_MATERIAL_ERROR'],
  })
})

test('final validator preserves a preflight block without promoting not-started native components', () => {
  const input = valid()
  Object.assign(input.nativeValidation, {
    status: 'BLOCKED', stop: { code: 'HOST_SANITY_FAILED', detail: 'host preflight failed' },
    hostResult: 'FAIL', nativeRunsExecuted: 0,
    oracle: 'NOT_STARTED', oracleReady: 'NOT_STARTED', collectorValidity: 'NOT_STARTED', counterValidity: 'NOT_STARTED',
    measurementStartedAfterReadiness: 'NOT_STARTED', clockId: 'NOT_OBSERVED', gpuResult: 'NOT_STARTED', cleanupResult: 'NOT_STARTED', cleanupCount: 0,
  })
  assert.deepEqual(evaluateHarnessValidity(input), {
    status: 'HARNESS INVALID', reasons: ['NATIVE_BLOCKED:HOST_SANITY_FAILED'],
  })
})

for (const [name, mutate, reason] of [
  ['fixture tamper', value => { value.fixtureHashValid = false }, 'FIXTURE_HASH_MISMATCH'],
  ['materialization hash mismatch', value => { value.materializationHashesValid = false }, 'MATERIALIZATION_HASH_MISMATCH'],
  ['threshold drift', value => { value.thresholdsMs.export = 1001 }, 'THRESHOLD_MISMATCH'],
  ['missing sample', value => { value.samplePolicy.validSamples = 4 }, 'SAMPLE_POLICY_MISMATCH'],
  ['GPU workaround', value => { value.launch.args.push('--disable-gpu') }, 'GPU_LAUNCH_POLICY_INVALID'],
  ['incomplete evidence', value => { value.evidenceFields.pop() }, 'EVIDENCE_SCHEMA_INCOMPLETE'],
  ['scenario gap', value => { value.scenarioCoverageValid = false }, 'SCENARIO_COVERAGE_MISMATCH'],
  ['identity drift', value => { value.identityMatchesExecution = false }, 'EXECUTED_IDENTITY_MISMATCH'],
  ['automated test failure', value => { value.automatedTestResults.failures = 1 }, 'AUTOMATED_TESTS_FAILED'],
  ['old readiness oracle', value => { value.nativeValidation.oracle = 'NODUS_DESKTOP_READY' }, 'COMPOSITE_ORACLE_INVALID'],
  ['missing native validation', value => { value.nativeValidation.nativeRunsExecuted = 0 }, 'NATIVE_VALIDATION_RUN_COUNT_INVALID'],
  ['classificatory validation', value => { value.nativeValidation.classificatory = true }, 'NATIVE_VALIDATION_CLASSIFICATORY'],
  ['collector starts before readiness', value => { value.nativeValidation.measurementStartedAfterReadiness = false }, 'COLLECTOR_INVALID'],
  ['counter mismatch', value => { value.nativeValidation.counterValidity = 'FAIL' }, 'COUNTER_INVALID'],
  ['cleanup repeated', value => { value.nativeValidation.cleanupCount = 2 }, 'CLEANUP_INVALID'],
  ['residual process', value => { value.nativeValidation.residualProcessCount = 1 }, 'RESIDUAL_PROCESS_FOUND'],
  ['production mutation', value => { value.nativeValidation.productionChanged = true }, 'SCOPE_INTEGRITY_FAILED'],
]) test(`rejects ${name}`, () => {
  const input = valid(); mutate(input)
  const result = evaluateHarnessValidity(input)
  assert.equal(result.status, 'HARNESS INVALID')
  assert.ok(result.reasons.includes(reason))
})

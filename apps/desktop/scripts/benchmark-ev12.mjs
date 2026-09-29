/* global process */
import { appendFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { EV12_PERFORMANCE_CONTRACT, validateExecutionEvidence } from './ev12-performance-contract.mjs'
import { EV12_FIXTURE_COUNTS, loadCanonicalFixtureArtifact } from './ev12-performance-fixture.mjs'
import { EV12_NATIVE_ADAPTERS, EV12_NATIVE_SCENARIOS, createNativeScenarioState, validateNativeAdapterOutput } from './ev12-performance-native.mjs'
import { runScenarioSeries } from './ev12-performance-runner.mjs'
import { buildIdentity, gitIdentity, hardwareIdentity, harnessIdentity, productIdentity } from './validate-ev12-performance-harness.mjs'
import { createEv12CdpLaunchSpec } from './ev12-cdp-launch.mjs'
import { createEv12LaunchConfiguration } from './ev12-native-launch-config.mjs'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const stamp = new Date().toISOString().replaceAll(':', '-')
const evidence = join(root, EV12_PERFORMANCE_CONTRACT.evidenceRoot, `performance-${stamp}`)
const attemptsPath = join(evidence, 'attempts.jsonl')
await mkdir(evidence, { recursive: true })

async function latestPassingGate(prefix) {
  const base = join(root, EV12_PERFORMANCE_CONTRACT.evidenceRoot)
  const names = (await readdir(base, { withFileTypes: true })).filter(entry => entry.isDirectory() && entry.name.startsWith(prefix)).map(entry => entry.name).sort().reverse()
  for (const name of names) {
    const path = join(base, name, 'result.json')
    try { const result = JSON.parse(await readFile(path, 'utf8')); if (result.status === 'PASS') return { path, result } } catch { continue }
  }
  return null
}

const validityGate = await latestPassingGate('harness-validity-')
const pathSafetyGate = await latestPassingGate('path-safety-')
if (!validityGate || !pathSafetyGate) {
  const result = { status: 'HARNESS INVALID', classificatory: false, reason: !validityGate ? 'HARNESS_VALIDITY_PASS_REQUIRED' : 'PATH_SAFETY_PASS_REQUIRED', evidence }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8')
  process.stdout.write(`${JSON.stringify(result)}\n`)
  process.exitCode = 1
} else {
  const fixture = await loadCanonicalFixtureArtifact()
  const product = await productIdentity(root)
  const harness = await harnessIdentity(root)
  const build = await buildIdentity(root)
  const hardware = await hardwareIdentity()
  const git = await gitIdentity(root)
  const launch = createEv12CdpLaunchSpec(createEv12LaunchConfiguration({ desktop, fixture: '<fresh-temporary-attempt-root>', environment: {} }))
  const preregistration = {
    createdAt: new Date().toISOString(), contract: EV12_PERFORMANCE_CONTRACT,
    fixture: { version: fixture.fixture.version, sha256: fixture.sha256, materializations: fixture.manifest.materializations },
    productSha256: product.sha256, harnessSha256: harness.sha256, buildSha256: build.sha256, git,
    sampling: { warmupPerScenario: 1, validSamplesPerScenario: 5, invalidAttemptsPreserved: true, slowValidSamplesReplaced: false },
    percentile: { permissionEvaluation: 'nearest-rank p95 within each fixed 40-input sample' }, normalGpuOnly: true,
    prerequisiteEvidence: { harnessValidity: validityGate.path, pathSafety: pathSafetyGate.path },
  }
  await writeFile(join(evidence, 'fixture-manifest.json'), `${JSON.stringify({ version: fixture.fixture.version, seed: fixture.fixture.seed, sha256: fixture.sha256, materializations: fixture.manifest.materializations, counts: EV12_FIXTURE_COUNTS }, null, 2)}\n`, 'utf8')
  await writeFile(join(evidence, 'product-manifest.json'), `${JSON.stringify(product, null, 2)}\n`, 'utf8')
  await writeFile(join(evidence, 'harness-manifest.json'), `${JSON.stringify(harness, null, 2)}\n`, 'utf8')
  await writeFile(join(evidence, 'build-manifest.json'), `${JSON.stringify(build, null, 2)}\n`, 'utf8')
  await writeFile(join(evidence, 'hardware.json'), `${JSON.stringify(hardware, null, 2)}\n`, 'utf8')
  await writeFile(join(evidence, 'preregistration.json'), `${JSON.stringify(preregistration, null, 2)}\n`, 'utf8')
  const scenarioResults = []
  let stop = null
  for (const definition of EV12_NATIVE_SCENARIOS) {
    if (stop) break
    const thresholds = Object.fromEntries(definition.metrics.map(metric => [metric, EV12_PERFORMANCE_CONTRACT.thresholdsMs[metric]]))
    const adapter = EV12_NATIVE_ADAPTERS[definition.id]
    const result = await runScenarioSeries(async context => {
      const output = await adapter(context.state)
      if (output.stop) return output
      const validity = validateNativeAdapterOutput(definition, output)
      return validity.valid ? output : { observable: false, reason: 'ADAPTER_OUTPUT_INVALID', raw: { validity, adapterRaw: output.raw ?? null } }
    }, {
      scenarioId: definition.id, thresholds,
      createFreshState: context => createNativeScenarioState({ definition, attemptId: `${definition.id}-${String(context.attemptOrdinal).padStart(3, '0')}`, evidenceDir: evidence, desktop, environment: process.env }),
      appendAttempt: record => appendFile(attemptsPath, `${JSON.stringify(record)}\n`, 'utf8'),
    })
    scenarioResults.push(result)
    if (result.status === 'STOP' || result.status === 'HARNESS INVALID') stop = { scenarioId: definition.id, status: result.status, ...(result.stop ? { condition: result.stop } : { reasons: result.reasons }) }
  }

  const metrics = Object.assign({}, ...scenarioResults.map(result => result.metrics ?? {}))
  const sampleCounts = Object.fromEntries(Object.entries(metrics).map(([metric, value]) => [metric, value.samples.length]))
  const invalidAttempts = scenarioResults.flatMap(result => result.invalidAttempts ?? [])
  const allAttempts = scenarioResults.flatMap(result => result.attempts ?? [])
  const executionValidity = validateExecutionEvidence({
    contractId: EV12_PERFORMANCE_CONTRACT.id, thresholdsMs: EV12_PERFORMANCE_CONTRACT.thresholdsMs,
    fixtureHashValid: true, fixtureCountsValid: true, sampleCounts,
    attemptsComplete: !stop && allAttempts.length === EV12_NATIVE_SCENARIOS.length * 6 + invalidAttempts.length,
    evidenceComplete: !stop && Object.keys(metrics).length === Object.keys(EV12_PERFORMANCE_CONTRACT.thresholdsMs).length,
    launch,
  })
  const integralStatus = stop ? stop.status : executionValidity.status !== 'PASS' ? 'HARNESS INVALID' : Object.values(metrics).every(metric => metric.status === 'PASS') ? 'PASS' : 'FAIL'
  await writeFile(join(evidence, 'samples.json'), `${JSON.stringify({ contractId: EV12_PERFORMANCE_CONTRACT.id, metrics }, null, 2)}\n`, 'utf8')
  const result = {
    status: integralStatus, classificatory: integralStatus === 'PASS' || integralStatus === 'FAIL', evidence, createdAt: new Date().toISOString(),
    contract: EV12_PERFORMANCE_CONTRACT, fixture: preregistration.fixture, productSha256: product.sha256, harnessSha256: harness.sha256, buildSha256: build.sha256, git,
    hardware,
    launch, prerequisiteEvidence: preregistration.prerequisiteEvidence, executionValidity, scenarioResults, metrics, invalidAttempts, stop,
    gpuStateInvalid: { observedAttempts: allAttempts.filter(attempt => attempt.raw?.gpuStateInvalidObserved).map(attempt => attempt.attemptId), causalInference: 'NONE', rootCause: 'UNPROVEN' },
  }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8')
  process.stdout.write(`${JSON.stringify({ status: result.status, classificatory: result.classificatory, evidence, stop, metrics: Object.fromEntries(Object.entries(metrics).map(([key, value]) => [key, value.status])) })}\n`)
  if (result.status !== 'PASS') process.exitCode = 1
}

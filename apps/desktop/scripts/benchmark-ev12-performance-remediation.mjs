/* global process */
import { createHash } from 'node:crypto'
import { appendFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { EV12_PERFORMANCE_CONTRACT, assertNormalGpuLaunch } from './ev12-performance-contract.mjs'
import { EV12_FIXTURE_COUNTS, loadCanonicalFixtureArtifact } from './ev12-performance-fixture.mjs'
import { EV12_NATIVE_ADAPTERS, EV12_NATIVE_SCENARIOS, createNativeScenarioState, validateNativeAdapterOutput } from './ev12-performance-native.mjs'
import { runScenarioSeries } from './ev12-performance-runner.mjs'
import { buildIdentity, gitIdentity, hardwareIdentity, harnessIdentity, productIdentity } from './validate-ev12-performance-harness.mjs'
import { createEv12CdpLaunchSpec } from './ev12-cdp-launch.mjs'
import { createEv12LaunchConfiguration } from './ev12-native-launch-config.mjs'

const round = Number(process.argv[2])
if (!Number.isInteger(round) || round < 1 || round > 5) throw new Error('Remediation round must be an integer from 1 to 5')
const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const evidence = join(root, 'docs/evidence/ev12/classificatory-performance-remediation', `round-${round}-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
async function runtimePackageBuildIdentity() {
  const files = []
  async function collect(path) {
    for (const item of await readdir(path, { withFileTypes: true })) {
      if (item.isDirectory()) await collect(join(path, item.name))
      else files.push(join(path, item.name))
    }
  }
  for (const item of await readdir(join(root, 'packages'), { withFileTypes: true })) {
    if (!item.isDirectory()) continue
    const dist = join(root, 'packages', item.name, 'dist')
    try { await collect(dist) } catch { /* package has no runtime dist */ }
  }
  const manifest = []
  const aggregate = createHash('sha256')
  for (const path of files.sort()) {
    const bytes = await readFile(path)
    const entry = { path: relative(root, path).replaceAll('\\', '/'), bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }
    manifest.push(entry)
    aggregate.update(`${entry.path}\0${entry.bytes}\0${entry.sha256}\n`)
  }
  return { algorithm: 'sha256-path-size-content-v1', sha256: aggregate.digest('hex'), files: manifest }
}
const fixture = await loadCanonicalFixtureArtifact()
const product = await productIdentity(root)
const harness = await harnessIdentity(root)
const build = await buildIdentity(root)
const runtimePackages = await runtimePackageBuildIdentity()
const hardware = await hardwareIdentity()
const git = await gitIdentity(root)
const launch = createEv12CdpLaunchSpec(createEv12LaunchConfiguration({ desktop, fixture: '<fresh-temporary-attempt-root>', environment: {} }))
const metricNames = ['permissionCenterOpen', 'pendingRequestRender', 'activityAfterRecovery']
const thresholds = Object.fromEntries(metricNames.map(metric => [metric, EV12_PERFORMANCE_CONTRACT.thresholdsMs[metric]]))
if (thresholds.permissionCenterOpen !== 250 || thresholds.pendingRequestRender !== 250 || thresholds.activityAfterRecovery !== 500) throw new Error('Frozen remediation threshold divergence')
const definitions = EV12_NATIVE_SCENARIOS.filter(definition => definition.id === 'permission-ui' || definition.id === 'recovery')
if (definitions.map(definition => definition.id).join(',') !== 'permission-ui,recovery') throw new Error('Frozen remediation scenario order divergence')

const preregistration = {
  createdAt: new Date().toISOString(), round, classificatory: true, originalContractId: EV12_PERFORMANCE_CONTRACT.id,
  originalFailEvidence: 'docs/evidence/ev12/native-certification-recovery/performance-2026-09-20T17-43-19.554Z/result.json',
  metricNames, thresholdsMs: thresholds, warmupPerScenario: 1, validSamplesPerScenario: 5, slowValidSamplesReplaced: false,
  fixture: { version: fixture.fixture.version, sha256: fixture.sha256, materializations: fixture.manifest.materializations },
  productSha256: product.sha256, harnessSha256: harness.sha256, buildSha256: build.sha256, runtimePackagesSha256: runtimePackages.sha256, git, hardware, launch,
}
for (const [name, data] of Object.entries({ 'preregistration.json': preregistration, 'fixture-manifest.json': { version: fixture.fixture.version, sha256: fixture.sha256, materializations: fixture.manifest.materializations, counts: EV12_FIXTURE_COUNTS }, 'product-manifest.json': product, 'harness-manifest.json': harness, 'build-manifest.json': build, 'runtime-package-build-manifest.json': runtimePackages, 'hardware.json': hardware })) {
  await writeFile(join(evidence, name), `${JSON.stringify(data, null, 2)}\n`, 'utf8')
}

const scenarioResults = []
let stop = null
for (const definition of definitions) {
  if (stop) break
  const metricThresholds = Object.fromEntries(definition.metrics.filter(metric => metricNames.includes(metric)).map(metric => [metric, thresholds[metric]]))
  const result = await runScenarioSeries(async context => {
    const output = await EV12_NATIVE_ADAPTERS[definition.id](context.state)
    if (output.stop) return output
    const validity = validateNativeAdapterOutput(definition, output)
    return validity.valid ? output : { observable: false, reason: 'ADAPTER_OUTPUT_INVALID', raw: { validity, adapterRaw: output.raw ?? null } }
  }, {
    scenarioId: definition.id, thresholds: metricThresholds,
    createFreshState: context => createNativeScenarioState({ definition, attemptId: `${definition.id}-${String(context.attemptOrdinal).padStart(3, '0')}`, evidenceDir: evidence, desktop, environment: process.env }),
    appendAttempt: record => appendFile(join(evidence, 'attempts.jsonl'), `${JSON.stringify(record)}\n`, 'utf8'),
  })
  scenarioResults.push(result)
  if (result.status === 'STOP' || result.status === 'HARNESS INVALID') stop = { scenarioId: definition.id, status: result.status, ...(result.stop ? { condition: result.stop } : { reasons: result.reasons }) }
}

const metrics = Object.assign({}, ...scenarioResults.map(result => result.metrics ?? {}))
const invalidAttempts = scenarioResults.flatMap(result => result.invalidAttempts ?? [])
const allAttempts = scenarioResults.flatMap(result => result.attempts ?? [])
const validityReasons = []
try { assertNormalGpuLaunch(launch) } catch { validityReasons.push('GPU_LAUNCH_POLICY_INVALID') }
if (!stop && allAttempts.length !== definitions.length * 6 + invalidAttempts.length) validityReasons.push('ATTEMPTS_INCOMPLETE')
if (!stop && Object.keys(metrics).length !== metricNames.length) validityReasons.push('METRICS_INCOMPLETE')
for (const metric of metricNames) if (!stop && metrics[metric]?.samples.length !== 5) validityReasons.push(`${metric}:SAMPLE_COUNT_MISMATCH`)
const executionValidity = { status: validityReasons.length ? 'HARNESS INVALID' : 'PASS', reasons: validityReasons }
const status = stop ? stop.status : executionValidity.status !== 'PASS' ? 'HARNESS INVALID' : Object.values(metrics).every(metric => metric.status === 'PASS') ? 'PASS' : 'FAIL'
await writeFile(join(evidence, 'samples.json'), `${JSON.stringify({ originalContractId: EV12_PERFORMANCE_CONTRACT.id, metrics }, null, 2)}\n`, 'utf8')
const result = { status, classificatory: status === 'PASS' || status === 'FAIL', round, evidence, createdAt: new Date().toISOString(), preregistration,
  executionValidity, scenarioResults, metrics, invalidAttempts, stop,
  gpuStateInvalid: { observedAttempts: allAttempts.filter(attempt => attempt.raw?.gpuStateInvalidObserved).map(attempt => attempt.attemptId) } }
await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8')
process.stdout.write(`${JSON.stringify({ status, round, evidence, stop, metrics: Object.fromEntries(Object.entries(metrics).map(([key, value]) => [key, value.status])) })}\n`)
if (status !== 'PASS') process.exitCode = 1

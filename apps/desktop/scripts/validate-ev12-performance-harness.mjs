/* global process */
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { cpus, freemem, hostname, platform, release, totalmem } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'

import { EV12_PERFORMANCE_CONTRACT, assertNormalGpuLaunch } from './ev12-performance-contract.mjs'
import { EV12_FIXTURE_COUNTS, loadCanonicalFixtureArtifact, validateCanonicalFixture } from './ev12-performance-fixture.mjs'
import { EV12_NATIVE_SCENARIOS } from './ev12-performance-native.mjs'
import { createEv12CdpLaunchSpec } from './ev12-cdp-launch.mjs'
import { createEv12LaunchConfiguration } from './ev12-native-launch-config.mjs'
import { runSingleNonClassificatoryNativeValidation } from './ev12-performance-validity-native.mjs'

const requiredEvidenceFields = ['contract', 'fixture', 'productSha256', 'hardware', 'launch', 'attempts', 'samples', 'result']

export function evaluateHarnessValidity(input) {
  const reasons = []
  if (input.contractId !== EV12_PERFORMANCE_CONTRACT.id) reasons.push('CONTRACT_ID_MISMATCH')
  if (input.harnessVersion !== EV12_PERFORMANCE_CONTRACT.harnessVersion || input.fixtureVersion !== EV12_PERFORMANCE_CONTRACT.fixtureVersion) reasons.push('VERSION_MISMATCH')
  if (JSON.stringify(input.thresholdsMs) !== JSON.stringify(EV12_PERFORMANCE_CONTRACT.thresholdsMs)) reasons.push('THRESHOLD_MISMATCH')
  if (!input.fixtureHashValid) reasons.push('FIXTURE_HASH_MISMATCH')
  if (!input.fixtureCountsValid) reasons.push('FIXTURE_COUNT_MISMATCH')
  if (!input.materializationHashesValid) reasons.push('MATERIALIZATION_HASH_MISMATCH')
  if (!input.scenarioCoverageValid) reasons.push('SCENARIO_COVERAGE_MISMATCH')
  if (input.samplePolicy?.warmups !== 1 || input.samplePolicy?.validSamples !== 5 || input.samplePolicy?.appendOnlyAttempts !== true) reasons.push('SAMPLE_POLICY_MISMATCH')
  try { assertNormalGpuLaunch(input.launch) } catch { reasons.push('GPU_LAUNCH_POLICY_INVALID') }
  if (!requiredEvidenceFields.every(field => input.evidenceFields?.includes(field))) reasons.push('EVIDENCE_SCHEMA_INCOMPLETE')
  if (input.identityMatchesExecution !== true) reasons.push('EXECUTED_IDENTITY_MISMATCH')
  if (input.automatedTestResults?.status !== 'PASS' || input.automatedTestResults?.exitCode !== 0 || input.automatedTestResults?.failures !== 0) reasons.push('AUTOMATED_TESTS_FAILED')
  const native = input.nativeValidation
  if (native?.primaryError) {
    reasons.push(`NATIVE_PRIMARY_ERROR:${native.stop?.code ?? 'UNCLASSIFIED'}`)
    if (native.cleanupResult === 'FAIL' && native.cleanupError) reasons.push('CLEANUP_FAILED')
    if (native.residualProcessCount !== 0) reasons.push('RESIDUAL_PROCESS_FOUND')
    if (native.productionChanged !== false || native.launcherChanged !== false || native.gpuPolicyChanged !== false) reasons.push('SCOPE_INTEGRITY_FAILED')
    return { status: 'HARNESS INVALID', reasons }
  }
  if (native?.status === 'BLOCKED') {
    reasons.push(`NATIVE_BLOCKED:${native.stop?.code ?? 'UNCLASSIFIED'}`)
    return { status: 'HARNESS INVALID', reasons }
  }
  if (native?.oracle !== 'EV12_COMPOSITE_EXISTING_ORACLE_V1' || native?.oracleReady !== true) reasons.push('COMPOSITE_ORACLE_INVALID')
  if (native?.nativeRunsExecuted !== 1 || native?.retryCount !== 0) reasons.push('NATIVE_VALIDATION_RUN_COUNT_INVALID')
  if (native?.classificatory !== false) reasons.push('NATIVE_VALIDATION_CLASSIFICATORY')
  if (native?.collectorValidity !== 'PASS' || native?.measurementStartedAfterReadiness !== true || native?.clockId !== 'node-performance') reasons.push('COLLECTOR_INVALID')
  if (native?.counterValidity !== 'PASS') reasons.push('COUNTER_INVALID')
  if (native?.thresholdIntegrity !== 'PASS') reasons.push('THRESHOLD_INTEGRITY_FAILED')
  if (native?.gpuResult !== 'PRODUCT_DEFAULT_NO_FATAL_EXIT') reasons.push('GPU_VALIDATION_FAILED')
  if (native?.hostResult !== 'PASS') reasons.push('HOST_SANITY_FAILED')
  if (native?.cleanupResult !== 'PASS' || native?.cleanupCount !== 1 || native?.fixtureRemoved !== true) reasons.push('CLEANUP_INVALID')
  if (native?.residualProcessCount !== 0) reasons.push('RESIDUAL_PROCESS_FOUND')
  if (native?.productionChanged !== false || native?.launcherChanged !== false || native?.gpuPolicyChanged !== false) reasons.push('SCOPE_INTEGRITY_FAILED')
  return reasons.length ? { status: 'HARNESS INVALID', reasons } : { status: 'PASS', reasons: [] }
}

const execFileAsync = promisify(execFile)

const automatedHarnessTestFiles = Object.freeze([
  'apps/desktop/scripts/ev12-performance-contract.test.mjs',
  'apps/desktop/scripts/ev12-performance-fixture.test.mjs',
  'apps/desktop/scripts/ev12-performance-observability.test.mjs',
  'apps/desktop/scripts/ev12-performance-runner.test.mjs',
  'apps/desktop/scripts/ev12-performance-native.test.mjs',
  'apps/desktop/scripts/ev12-performance-validity-native.test.mjs',
  'apps/desktop/scripts/validate-ev12-performance-harness.test.mjs',
  'apps/desktop/scripts/ev12-native-readiness-oracle.test.mjs',
  'apps/desktop/scripts/ev12-native-launch-config.test.mjs',
  'apps/desktop/scripts/ev12-cdp-launch.test.mjs',
  'apps/desktop/scripts/ev12-native-gpu-policy.test.mjs',
])

export function summarizeAutomatedTests({ exitCode, stdout = '', stderr = '' }) {
  const text = `${stdout}\n${stderr}`
  const count = label => Number(text.match(new RegExp(`(?:#|ℹ)\\s*${label}\\s+(\\d+)`, 'u'))?.[1] ?? 0)
  const tests = count('tests')
  const passed = count('pass')
  const failures = count('fail')
  return { status: exitCode === 0 && tests > 0 && failures === 0 && passed === tests ? 'PASS' : 'FAIL', exitCode, tests, passed, failures }
}

async function runAutomatedHarnessTests(root) {
  let exitCode = 0
  let stdout
  let stderr
  try {
    const result = await execFileAsync(process.execPath, ['--test', ...automatedHarnessTestFiles], { cwd: root, encoding: 'utf8', maxBuffer: 8_000_000 })
    stdout = result.stdout
    stderr = result.stderr
  } catch (error) {
    exitCode = Number.isInteger(error?.code) ? error.code : 1
    stdout = error?.stdout ?? ''
    stderr = error?.stderr ?? String(error)
  }
  return { ...summarizeAutomatedTests({ exitCode, stdout, stderr }), command: [process.execPath, '--test', ...automatedHarnessTestFiles], files: [...automatedHarnessTestFiles], stdout, stderr }
}

async function listFiles(path) {
  const entries = await readdir(path, { withFileTypes: true })
  const nested = await Promise.all(entries.sort((a, b) => a.name.localeCompare(b.name)).map(entry => entry.isDirectory() ? ['node_modules', 'dist', 'coverage', '.turbo'].includes(entry.name) ? [] : listFiles(join(path, entry.name)) : [join(path, entry.name)]))
  return nested.flat()
}

async function identityForFiles(root, files) {
  const manifest = []
  for (const file of [...new Set(files)].sort()) {
    const bytes = await readFile(file)
    manifest.push({ path: relative(root, file).replaceAll('\\', '/'), bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') })
  }
  const aggregate = createHash('sha256')
  for (const entry of manifest) aggregate.update(`${entry.path}\0${entry.bytes}\0${entry.sha256}\n`, 'utf8')
  return { algorithm: 'sha256-path-size-content-v1', sha256: aggregate.digest('hex'), files: manifest }
}

export async function productIdentity(root) {
  const paths = ['apps/desktop/electron', 'apps/desktop/src', 'packages']
  const files = []
  for (const path of paths) files.push(...await listFiles(join(root, path)))
  const productionFiles = files.filter(file => !/(?:^|[\\/])[^\\/]+\.(?:test|spec)\.[cm]?[jt]sx?$/u.test(file) && !/\.tsbuildinfo$/u.test(file))
  for (const path of ['package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'tsconfig.base.json', 'eslint.config.mjs']) {
    try { await readFile(join(root, path)); productionFiles.push(join(root, path)) } catch { continue }
  }
  return identityForFiles(root, productionFiles)
}

export async function productSha256(root) { return (await productIdentity(root)).sha256 }

export async function harnessIdentity(root) {
  const names = [
    'ev12-performance-contract.mjs', 'ev12-performance-fixture.mjs', 'ev12-performance-runner.mjs', 'ev12-performance-native.mjs',
    'ev12-performance-observability.mjs', 'ev12-performance-validity-native.mjs', 'ev12-fixture-handle-owner.ps1', 'diagnose-ev12-ebusy-differential.mjs', 'validate-ev12-performance-harness.mjs', 'acceptance-ev12-path-safety.mjs', 'benchmark-ev12.mjs', 'benchmark-ev12-revision-1.mjs',
    'ev12-native-readiness-oracle.mjs', 'ev12-cdp-launch.mjs', 'ev12-native-launch-config.mjs',
    ...automatedHarnessTestFiles.map(path => path.split('/').at(-1)),
  ]
  const files = names.map(name => join(root, 'apps/desktop/scripts', name))
  files.push(join(root, 'apps/desktop/fixtures/ev12-performance-v1.json'), join(root, 'apps/desktop/fixtures/ev12-performance-v1.sha256.json'), join(root, 'docs/evolution/EV12_PERFORMANCE_PROTOCOL_ADDENDUM.md'), join(root, 'docs/evolution/EV12_PERFORMANCE_MEASUREMENT_BOUNDARY_REVISION_1.md'))
  return identityForFiles(root, files)
}

export async function buildIdentity(root) {
  const files = [...await listFiles(join(root, 'apps/desktop/dist')), ...await listFiles(join(root, 'apps/desktop/dist-electron'))]
  return identityForFiles(root, files)
}

export async function gitIdentity(root) {
  try {
    const [{ stdout: head }, { stdout: status }] = await Promise.all([
      execFileAsync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8' }),
      execFileAsync('git', ['status', '--short'], { cwd: root, encoding: 'utf8', maxBuffer: 8_000_000 }),
    ])
    return { head: head.trim(), dirty: Boolean(status.trim()), statusShort: status.trim().split(/\r?\n/u).filter(Boolean) }
  } catch (error) { return { unavailable: true, error: String(error) } }
}

export async function hardwareIdentity() {
  let gpu
  let displayScaling
  try {
    const { stdout } = await execFileAsync('powershell.exe', ['-NoProfile', '-Command', 'Get-CimInstance Win32_VideoController | Select-Object Name,DriverVersion,AdapterRAM,VideoProcessor | ConvertTo-Json -Compress'], { encoding: 'utf8' })
    gpu = { value: JSON.parse(stdout.trim()) }
  } catch (error) { gpu = { unavailable: true, error: String(error) } }
  try {
    const { stdout } = await execFileAsync('powershell.exe', ['-NoProfile', '-Command', "Get-ItemProperty -LiteralPath 'HKCU:\\Control Panel\\Desktop' -Name LogPixels -ErrorAction SilentlyContinue | Select-Object LogPixels | ConvertTo-Json -Compress"], { encoding: 'utf8' })
    displayScaling = { value: stdout.trim() ? JSON.parse(stdout.trim()) : null }
  } catch (error) { displayScaling = { unavailable: true, error: String(error) } }
  return { hostname: hostname(), platform: platform(), release: release(), arch: process.arch, logicalCpuCount: cpus().length, cpuModel: cpus()[0]?.model ?? null, totalMemoryBytes: totalmem(), freeMemoryBytes: freemem(), node: process.version, gpu, displayScaling }
}

export async function runHarnessValidity() {
  const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const root = resolve(desktop, '../..')
  const stamp = new Date().toISOString().replaceAll(':', '-')
  const evidence = join(root, EV12_PERFORMANCE_CONTRACT.evidenceRoot, `harness-validity-${stamp}`)
  await mkdir(evidence, { recursive: true })
  let fixtureArtifact = null
  let fixtureError = null
  try { fixtureArtifact = await loadCanonicalFixtureArtifact() } catch (error) { fixtureError = String(error) }
  const fixtureValidation = fixtureArtifact ? validateCanonicalFixture(fixtureArtifact.fixture) : { valid: false, errors: [fixtureError] }
  const configuration = createEv12LaunchConfiguration({ desktop, fixture: join(evidence, 'nonexecuted-launch-fixture'), environment: {} })
  const launch = createEv12CdpLaunchSpec(configuration)
  const scenarioCoverageValid = JSON.stringify(EV12_NATIVE_SCENARIOS.map(value => value.metrics)) === JSON.stringify(EV12_PERFORMANCE_CONTRACT.scenarios)
  const input = {
    contractId: EV12_PERFORMANCE_CONTRACT.id,
    harnessVersion: EV12_PERFORMANCE_CONTRACT.harnessVersion,
    fixtureVersion: fixtureArtifact?.fixture.version ?? null,
    thresholdsMs: { ...EV12_PERFORMANCE_CONTRACT.thresholdsMs },
    fixtureHashValid: Boolean(fixtureArtifact),
    fixtureCountsValid: fixtureValidation.valid && Object.entries(EV12_FIXTURE_COUNTS).every(([key, count]) => fixtureArtifact.fixture[key].length === count),
    materializationHashesValid: Boolean(fixtureArtifact?.manifest.materializations?.clean && fixtureArtifact?.manifest.materializations?.recovery),
    scenarioCoverageValid,
    samplePolicy: { warmups: 1, validSamples: 5, appendOnlyAttempts: true },
    launch,
    evidenceFields: [...requiredEvidenceFields],
  }
  const productBefore = await productIdentity(root)
  const harnessBefore = await harnessIdentity(root)
  const buildBefore = await buildIdentity(root)
  const hardware = await hardwareIdentity()
  const git = await gitIdentity(root)
  const automatedTestResults = await runAutomatedHarnessTests(root)
  await writeFile(join(evidence, 'automated-tests.json'), `${JSON.stringify(automatedTestResults, null, 2)}\n`, 'utf8')
  const nativeResult = automatedTestResults.status === 'PASS'
    ? await runSingleNonClassificatoryNativeValidation({ evidenceDir: join(evidence, 'native-non-classificatory'), desktop, environment: process.env })
    : { status: 'NOT_RUN', classificatory: false, nativeRunsExecuted: 0, retryCount: 0, reasons: ['AUTOMATED_TESTS_FAILED'] }
  const product = await productIdentity(root)
  const harness = await harnessIdentity(root)
  const build = await buildIdentity(root)
  const identityMatchesExecution = productBefore.sha256 === product.sha256 && harnessBefore.sha256 === harness.sha256 && buildBefore.sha256 === build.sha256
  const nativeValidation = {
    ...nativeResult,
    productionChanged: productBefore.sha256 !== product.sha256,
    launcherChanged: nativeResult.launcherChanged ?? false,
    gpuPolicyChanged: false,
  }
  Object.assign(input, { identityMatchesExecution, automatedTestResults, nativeValidation })
  const validity = evaluateHarnessValidity(input)
  const status = validity.status === 'PASS' ? 'PASS' : nativeResult.status === 'BLOCKED' ? 'BLOCKED' : 'FAIL'
  await writeFile(join(evidence, 'product-manifest.json'), `${JSON.stringify(product, null, 2)}\n`, 'utf8')
  await writeFile(join(evidence, 'harness-manifest.json'), `${JSON.stringify(harness, null, 2)}\n`, 'utf8')
  await writeFile(join(evidence, 'build-manifest.json'), `${JSON.stringify(build, null, 2)}\n`, 'utf8')
  await writeFile(join(evidence, 'hardware.json'), `${JSON.stringify(hardware, null, 2)}\n`, 'utf8')
  const result = {
    gate: 'EV12 PERFORMANCE HARNESS VALIDITY',
    status,
    reasons: validity.reasons,
    classificatory: false,
    createdAt: new Date().toISOString(),
    evidence,
    input,
    contract: EV12_PERFORMANCE_CONTRACT,
    fixture: fixtureArtifact ? { version: fixtureArtifact.fixture.version, sha256: fixtureArtifact.sha256, materializations: fixtureArtifact.manifest.materializations, counts: EV12_FIXTURE_COUNTS } : { error: fixtureError },
    productSha256: product.sha256,
    harnessSha256: harness.sha256,
    buildSha256: build.sha256,
    git,
    hardware,
    launch,
    HARNESS_SHA256: harness.sha256,
    FIXTURE_SHA256: fixtureArtifact?.sha256 ?? null,
    PRODUCT_SHA256: product.sha256,
    BUILD_SHA256: build.sha256,
    AUTOMATED_TEST_RESULTS: automatedTestResults,
    COMPOSITE_ORACLE_RESULT: nativeValidation.oracleReady === true ? 'PASS' : 'FAIL',
    NATIVE_NON_CLASSIFICATORY_RESULT: nativeResult,
    COLLECTOR_VALIDITY: nativeValidation.collectorValidity ?? 'FAIL',
    COUNTER_VALIDITY: nativeValidation.counterValidity ?? 'FAIL',
    THRESHOLD_INTEGRITY: nativeValidation.thresholdIntegrity ?? 'FAIL',
    GPU_RESULT: nativeValidation.gpuResult ?? 'NOT_RUN',
    HOST_RESULT: nativeValidation.hostResult ?? 'NOT_RUN',
    CLEANUP_RESULT: nativeValidation.cleanupResult ?? 'NOT_RUN',
    RESIDUAL_PROCESS_COUNT: nativeValidation.residualProcessCount ?? null,
    PRODUCTION_CHANGED: nativeValidation.productionChanged,
    LAUNCHER_CHANGED: nativeValidation.launcherChanged,
    GPU_POLICY_CHANGED: nativeValidation.gpuPolicyChanged,
    CLASSIFICATION: status,
    NEXT_ALLOWED_ACTION: status === 'PASS' ? 'CLASSIFICATORY NATIVE PERFORMANCE MAY BEGIN UNDER THE 2026-09-21 HUMAN AUTHORIZATION' : 'STOP',
  }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8')
  const report = `# EV12 Performance Harness Validity\n\n- Classification: **${status}**\n- Harness SHA-256: \`${harness.sha256}\`\n- Fixture SHA-256: \`${fixtureArtifact?.sha256 ?? 'UNAVAILABLE'}\`\n- Product SHA-256: \`${product.sha256}\`\n- Build SHA-256: \`${build.sha256}\`\n- Automated tests: **${automatedTestResults.status}** (${automatedTestResults.passed}/${automatedTestResults.tests})\n- Composite oracle: **${result.COMPOSITE_ORACLE_RESULT}**\n- Native non-classificatory validation: **${nativeResult.status}**\n- Native runs: **${nativeResult.nativeRunsExecuted ?? 0}**; retries: **${nativeResult.retryCount ?? 0}**\n- Collector: **${result.COLLECTOR_VALIDITY}**; counters: **${result.COUNTER_VALIDITY}**; thresholds: **${result.THRESHOLD_INTEGRITY}**\n- GPU: **${result.GPU_RESULT}**; host: **${result.HOST_RESULT}**\n- Cleanup: **${result.CLEANUP_RESULT}**; residual processes: **${result.RESIDUAL_PROCESS_COUNT ?? 'UNAVAILABLE'}**\n- Production changed: **${result.PRODUCTION_CHANGED}**; launcher changed: **${result.LAUNCHER_CHANGED}**; GPU policy changed: **${result.GPU_POLICY_CHANGED}**\n- EV12: **FAIL / PENDING CERTIFICATION**\n- EV13: **NOT STARTED**\n- EV14: **NOT STARTED**\n- Next action: **${result.NEXT_ALLOWED_ACTION}**\n`
  await writeFile(join(evidence, 'report.md'), report, 'utf8')
  process.stdout.write(`${JSON.stringify({ gate: result.gate, status: result.status, reasons: result.reasons, evidence })}\n`)
  return result
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await runHarnessValidity()
  if (result.status !== 'PASS') process.exitCode = 1
}

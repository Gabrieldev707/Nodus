/* global process */
import { createHash } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { access, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { runIsolatedAttempt } from './ev12-canonical-harness-recovery.mjs'
import { EV12_PERFORMANCE_CONTRACT } from './ev12-performance-contract.mjs'
import { loadCanonicalFixtureArtifact } from './ev12-performance-fixture.mjs'
import {
  createQualificationState,
  finalizeQualification,
  recordQualificationRun,
} from './ev12-native-runtime-stability-policy.mjs'
import { buildIdentity, gitIdentity, hardwareIdentity, productIdentity } from './validate-ev12-performance-harness.mjs'

export const QUALIFICATION_FAILURE_PATTERN = /0xC0000135|-1073741515|STATUS_DLL_NOT_FOUND/iu
export const MINIMAL_MAIN_EXECUTION_MARKER = 'EV12_MINIMAL_MAIN_CJS_EXECUTED'

export async function proveMinimalFixtureAuthority(root) {
  const fixtureRoot = join(root, 'apps', 'desktop', 'fixtures', 'ev12-minimal-electron')
  const requiredFiles = ['package.json', 'main.cjs', 'index.html']
  const fileChecks = await Promise.all(requiredFiles.map(async file => {
    const path = join(fixtureRoot, file)
    try { await access(path); return { file, path, exists: true } } catch { return { file, path, exists: false } }
  }))
  let packageMain = null
  let resolvedEntrypoint = null
  let entrypointExists = false
  let markerDesignedByEntrypoint = false
  let authorityError = null
  try {
    const packageJson = JSON.parse(await readFile(join(fixtureRoot, 'package.json'), 'utf8'))
    packageMain = packageJson.main ?? null
    resolvedEntrypoint = packageMain ? resolve(fixtureRoot, packageMain) : null
    if (resolvedEntrypoint) {
      await access(resolvedEntrypoint)
      entrypointExists = true
      const entrypointSource = await readFile(resolvedEntrypoint, 'utf8')
      markerDesignedByEntrypoint = entrypointSource.includes(MINIMAL_MAIN_EXECUTION_MARKER)
    }
  } catch (error) { authorityError = String(error) }
  return {
    fixtureRoot,
    requiredFiles: fileChecks,
    fixtureStructure: fileChecks.every(value => value.exists) ? 'PASS' : 'FAIL',
    packageMain,
    resolvedEntrypoint,
    entrypointExists,
    packageEntrypoint: packageMain === 'main.cjs' && entrypointExists ? 'PASS' : 'FAIL',
    marker: MINIMAL_MAIN_EXECUTION_MARKER,
    markerDesignedByEntrypoint,
    entrypointExecutionProofDesign: markerDesignedByEntrypoint ? 'PASS' : 'FAIL',
    authorityError,
  }
}

function qualificationAuthoritySignals(record) {
  const signals = []
  if (record.hostSanityBefore?.pass !== true) signals.push('HOST_SANITY_BEFORE_NOT_PROVEN')
  if (record.processCreated !== true) signals.push('PROCESS_CREATION_NOT_PROVEN')
  if (!record.expectedElectronExecutable) signals.push('EXPECTED_ELECTRON_EXECUTABLE_NOT_BOUND')
  if (!record.expectedElectronRuntimeIdentity) signals.push('EXPECTED_ELECTRON_RUNTIME_IDENTITY_NOT_BOUND')
  if (record.shutdownRequested !== true) signals.push('SHUTDOWN_REQUEST_NOT_PROVEN')
  if (record.processExitEventObserved !== true) signals.push('PROCESS_EXIT_EVENT_NOT_PROVEN')
  if (record.exitCodeObserved !== true) signals.push('EXIT_CODE_NOT_PROVEN')
  if (typeof record.cleanShutdownProven !== 'boolean') signals.push('CLEAN_SHUTDOWN_STATE_NOT_RECORDED')
  if (record.matrix === 'MINIMAL') {
    if (!record.expectedFixtureIdentity) signals.push('EXPECTED_FIXTURE_IDENTITY_NOT_BOUND')
    if (record.mainCjsExecutionProven !== true) signals.push('MAIN_CJS_EXECUTION_NOT_PROVEN')
  }
  if (record.matrix === 'NODUS' && !record.expectedBuildIdentity) signals.push('EXPECTED_BUILD_IDENTITY_NOT_BOUND')
  return signals
}

export function qualificationFailureSignals(record) {
  const signals = []
  if (record.hostSanityBefore?.pass !== true) signals.push('HOST_SANITY_BEFORE_FAILED')
  if (record.processCreated !== true) signals.push('PROCESS_NOT_CREATED')
  if (record.gpu?.statusDllNotFound === true) signals.push('STATUS_DLL_NOT_FOUND')
  else if (record.gpu?.fatal === true) signals.push('GPU_FATAL_LIFECYCLE_FAILURE')
  if (record.unexpectedExit === true) signals.push('UNEXPECTED_PROCESS_EXIT')
  if (record.exitCodeObserved === true && record.exitCode !== 0) signals.push('NONZERO_EXIT_CODE')
  if (record.exitSignalObserved === true) signals.push('EXIT_SIGNAL_OBSERVED')
  if (record.forcedTermination === true) signals.push('FORCED_TERMINATION')
  if (record.cdpEndpointAvailable !== true) signals.push('CDP_ENDPOINT_NOT_AVAILABLE')
  if (record.cdpConnected !== true) signals.push('CDP_NOT_CONNECTED')
  if (record.ready !== true) signals.push('READINESS_NOT_PROVEN')
  if (record.rendererResponsive !== true) signals.push('RENDERER_NOT_RESPONSIVE')
  if (record.cleanup?.result !== 'PASS' || record.cleanup?.count !== 1) signals.push('CLEAN_SHUTDOWN_FAILED')
  else if (record.cleanShutdownProven !== true) signals.push('CLEAN_SHUTDOWN_FAILED')
  if (record.cleanup?.fixtureRemoved !== true) signals.push('FIXTURE_CLEANUP_FAILED')
  if (record.residualProcessCount !== 0) signals.push('MATERIAL_ORPHAN')
  if (record.hostSanityAfter?.pass !== true) signals.push('HOST_SANITY_AFTER_FAILED')
  return [...new Set(signals)]
}

export function classifyQualificationRun(record) {
  const authoritySignals = qualificationAuthoritySignals(record)
  if (authoritySignals.length) return {
    ...record,
    retryCount: 0,
    status: 'INVALID',
    qualifyingRuntimeFailure: false,
    failureSignals: authoritySignals,
  }
  const failureSignals = qualificationFailureSignals(record)
  return {
    ...record,
    retryCount: 0,
    status: failureSignals.length ? 'FAIL' : 'PASS',
    qualifyingRuntimeFailure: failureSignals.length > 0,
    failureSignals,
  }
}

export async function executeQualificationMatrices({
  runAttempt,
  automatedGatesPass,
  identityUnchanged,
  hardStaticFailure = null,
}) {
  let state = createQualificationState({ hardStaticFailure })
  if (!hardStaticFailure?.proven && automatedGatesPass === true && identityUnchanged === true) {
    for (let ordinal = 1; ordinal <= 5; ordinal += 1) {
      const run = classifyQualificationRun(await runAttempt('MINIMAL', ordinal))
      state = recordQualificationRun(state, { matrix: 'MINIMAL', run })
      if (state.normativeStop) break
    }
    if (state.minimalRuns.every(run => run.status === 'PASS')) {
      for (let ordinal = 1; ordinal <= 5; ordinal += 1) {
        const run = classifyQualificationRun(await runAttempt('NODUS', ordinal))
        state = recordQualificationRun(state, { matrix: 'NODUS', run })
        if (state.normativeStop) break
      }
    }
  }
  const final = finalizeQualification(state, { automatedGatesPass, identityUnchanged })
  return { state, final }
}

function plannedQualificationRuns(state) {
  const executed = new Set([...state.minimalRuns, ...state.nodusRuns].map(run => run.runId))
  return ['MINIMAL', 'NODUS'].flatMap(matrix => Array.from({ length: 5 }, (_, index) => {
    const runId = `${matrix.toLowerCase()}-${String(index + 1).padStart(2, '0')}`
    return { runId, matrix, ordinal: index + 1, status: executed.has(runId) ? 'EXECUTED' : 'NOT_EXECUTED_DUE_TO_STOP' }
  }))
}

export async function executeFinalQualificationSequence({
  runAttempt,
  captureIdentity,
  onCanaryComplete = async () => {},
  onIdentityFrozen = async () => {},
  automatedGatesPass,
  fixtureAuthorityPass,
  hardStaticFailure = null,
}) {
  let state = createQualificationState({ hardStaticFailure })
  const preflightPass = automatedGatesPass === true && fixtureAuthorityPass === true
  if (!preflightPass || hardStaticFailure?.proven === true) {
    const final = finalizeQualification(state, { automatedGatesPass: preflightPass, identityUnchanged: true })
    return { canary: null, canaryIdentity: null, frozenIdentity: null, postMatrixIdentity: null, canaryIdentityInvalidated: false, identityUnchanged: true, state, final, plannedRuns: plannedQualificationRuns(state) }
  }

  const canaryIdentity = await captureIdentity()
  const canary = classifyQualificationRun(await runAttempt('MINIMAL', 'canary', canaryIdentity, 'CANARY'))
  await onCanaryComplete({ canary, canaryIdentity })
  if (canary.status !== 'PASS') {
    const final = finalizeQualification(state, { automatedGatesPass: true, identityUnchanged: true })
    return { canary, canaryIdentity, frozenIdentity: null, postMatrixIdentity: null, canaryIdentityInvalidated: false, identityUnchanged: true, state, final, plannedRuns: plannedQualificationRuns(state) }
  }

  const frozenIdentity = await captureIdentity()
  await onIdentityFrozen(frozenIdentity)
  const canaryIdentityInvalidated = frozenIdentity.executionIdentity !== canaryIdentity.executionIdentity
    || frozenIdentity.qualificationHarness.sha256 !== canaryIdentity.qualificationHarness.sha256
  if (canaryIdentityInvalidated) {
    const final = finalizeQualification(state, { automatedGatesPass: true, identityUnchanged: false })
    return { canary, canaryIdentity, frozenIdentity, postMatrixIdentity: null, canaryIdentityInvalidated, identityUnchanged: false, state, final, plannedRuns: plannedQualificationRuns(state) }
  }

  const outcome = await executeQualificationMatrices({
    runAttempt: (matrix, ordinal) => runAttempt(matrix, ordinal, frozenIdentity, 'MATRIX'),
    automatedGatesPass: true,
    identityUnchanged: true,
    hardStaticFailure,
  })
  state = outcome.state
  const postMatrixIdentity = await captureIdentity()
  const identityUnchanged = postMatrixIdentity.executionIdentity === frozenIdentity.executionIdentity
  const final = finalizeQualification(state, { automatedGatesPass: true, identityUnchanged })
  return { canary, canaryIdentity, frozenIdentity, postMatrixIdentity, canaryIdentityInvalidated, identityUnchanged, state, final, plannedRuns: plannedQualificationRuns(state) }
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

async function fileIdentity(root, paths) {
  const files = []
  for (const path of [...new Set(paths)].sort()) {
    const bytes = await readFile(path)
    files.push({ path: relative(root, path).replaceAll('\\', '/'), bytes: bytes.length, sha256: sha256(bytes) })
  }
  const aggregate = createHash('sha256')
  for (const file of files) aggregate.update(`${file.path}\0${file.bytes}\0${file.sha256}\n`, 'utf8')
  return { algorithm: 'sha256-path-size-content-v1', sha256: aggregate.digest('hex'), files }
}

async function listFiles(path) {
  const entries = await readdir(path, { withFileTypes: true })
  const nested = await Promise.all(entries.sort((left, right) => left.name.localeCompare(right.name)).map(entry => entry.isDirectory() ? listFiles(join(path, entry.name)) : [join(path, entry.name)]))
  return nested.flat()
}

export async function qualificationHarnessIdentity(root) {
  const paths = [
    'apps/desktop/scripts/ev12-native-runtime-stability.mjs',
    'apps/desktop/scripts/ev12-native-runtime-stability.test.mjs',
    'apps/desktop/scripts/ev12-native-runtime-stability-policy.mjs',
    'apps/desktop/scripts/ev12-native-runtime-stability-policy.test.mjs',
    'apps/desktop/scripts/ev12-native-runtime-stability-worker.mjs',
    'apps/desktop/scripts/ev12-native-runtime-static-inspection.mjs',
    'apps/desktop/scripts/ev12-native-runtime-static-inspection.test.mjs',
    'apps/desktop/scripts/ev12-canonical-harness-recovery.mjs',
    'apps/desktop/scripts/ev12-canonical-harness-recovery.test.mjs',
    'apps/desktop/scripts/ev12-cdp-launch.mjs',
    'apps/desktop/scripts/ev12-cdp-launch.test.mjs',
    'apps/desktop/scripts/ev12-native-readiness-oracle.mjs',
    'apps/desktop/scripts/ev12-native-launch-config.mjs',
    'apps/desktop/scripts/ev12-performance-contract.mjs',
    'apps/desktop/scripts/ev12-performance-fixture.mjs',
    'apps/desktop/scripts/ev12-performance-native.mjs',
    'apps/desktop/fixtures/ev12-minimal-electron/main.cjs',
    'apps/desktop/fixtures/ev12-minimal-electron/index.html',
    'apps/desktop/fixtures/ev12-minimal-electron/package.json',
    'apps/desktop/fixtures/ev12-performance-v1.json',
    'apps/desktop/fixtures/ev12-performance-v1.sha256.json',
    'docs/evolution/EV12_PERFORMANCE_MEASUREMENT_BOUNDARY_REVISION_1.md',
  ].map(path => join(root, path))
  return fileIdentity(root, paths)
}

export async function freezeQualificationIdentity(root) {
  const desktop = join(root, 'apps', 'desktop')
  const electronRoot = join(desktop, 'node_modules', 'electron', 'dist')
  const electronPackage = join(desktop, 'node_modules', 'electron', 'package.json')
  const nodeExecutable = process.execPath
  const [production, build, harness, electron, node, launcher, oracle, minimalFixture, git, hardware, performanceFixture] = await Promise.all([
    productIdentity(root),
    buildIdentity(root),
    qualificationHarnessIdentity(root),
    listFiles(electronRoot).then(files => fileIdentity(root, [...files, electronPackage])),
    fileIdentity(root, [nodeExecutable]),
    fileIdentity(root, [join(desktop, 'scripts', 'ev12-cdp-launch.mjs')]),
    fileIdentity(root, [join(desktop, 'scripts', 'ev12-native-readiness-oracle.mjs')]),
    fileIdentity(root, [join(desktop, 'fixtures', 'ev12-minimal-electron', 'main.cjs'), join(desktop, 'fixtures', 'ev12-minimal-electron', 'index.html'), join(desktop, 'fixtures', 'ev12-minimal-electron', 'package.json')]),
    gitIdentity(root),
    hardwareIdentity(),
    loadCanonicalFixtureArtifact(),
  ])
  const nodePackage = JSON.parse(await readFile(join(dirname(nodeExecutable), 'node_modules', 'npm', 'package.json'), 'utf8').catch(() => '{"version":"NOT_AVAILABLE"}'))
  const components = {
    productionSha256: production.sha256,
    buildSha256: build.sha256,
    qualificationHarnessSha256: harness.sha256,
    electronRuntimeSha256: electron.sha256,
    nodeRuntimeSha256: node.sha256,
    launcherSha256: launcher.sha256,
    oracleSha256: oracle.sha256,
    performanceFixtureSha256: performanceFixture.sha256,
    nodusFixtureSha256: performanceFixture.sha256,
    minimalFixtureSha256: minimalFixture.sha256,
  }
  return {
    createdAt: new Date().toISOString(),
    sourceIdentity: sha256(JSON.stringify({ productionSha256: production.sha256, qualificationHarnessSha256: harness.sha256 })),
    executionIdentity: sha256(JSON.stringify(components)),
    components,
    production,
    build,
    qualificationHarness: harness,
    electronRuntime: { version: '44.2.0', executable: join(electronRoot, 'electron.exe'), ...electron },
    nodeRuntime: { version: process.version, npmVersion: nodePackage.version, executable: nodeExecutable, ...node },
    launcher,
    oracle,
    fixtures: {
      performance: { version: performanceFixture.fixture.version, sha256: performanceFixture.sha256, materializations: performanceFixture.manifest.materializations },
      nodus: { version: performanceFixture.fixture.version, sha256: performanceFixture.sha256, materializations: performanceFixture.manifest.materializations },
      minimal: minimalFixture,
    },
    gpuPolicy: { mode: 'PRODUCT_DEFAULT', instrumentation: 'RENDERER_CDP_ONLY', workaroundFlags: [], disableHardwareAcceleration: false },
    revision1: {
      contractId: EV12_PERFORMANCE_CONTRACT.id,
      measurementContractRevision: 1,
      semantics: 'INPUT_DISPATCH -> REQUIRED_VISIBLE_STATE',
      thresholdsMs: EV12_PERFORMANCE_CONTRACT.thresholdsMs,
    },
    lastNativeExecutionIdentity: {
      harnessSha256: '971108280fc8b5eecb8189a0eeb3ae078ff107f18ce221d46b3d1c48b8298780',
      evidence: 'docs/evidence/ev12/performance-measurement-boundary-revision-1/native-validation-recovery/recovery-2026-09-22T03-51-49.301Z/summary.json',
    },
    preQualificationLivePostReportAggregateIdentity: {
      sha256: 'a4c0ee678bcf632240b130712e71fc5c980e683ecbf2664a7b46a4182442ff12',
      nativeExecutionClaimed: false,
      evidence: 'docs/evidence/ev12/performance-measurement-boundary-revision-1/native-validation-recovery/recovery-2026-09-22T03-51-49.301Z/summary.json',
    },
    git,
    hardware,
  }
}

function scopedElectronProcesses(desktop) {
  const safeDesktop = desktop.replaceAll("'", "''")
  const script = `@(Get-CimInstance Win32_Process|Where-Object{$_.Name -eq 'electron.exe' -and ($_.ExecutablePath -like '${safeDesktop}*' -or $_.CommandLine -like '*${safeDesktop}*')}|Select-Object ProcessId,ParentProcessId,ExecutablePath,CommandLine)|ConvertTo-Json -Depth 4`
  try {
    const stdout = execFileSync('powershell.exe', ['-NoProfile', '-Command', script], { encoding: 'utf8', windowsHide: true })
    if (!stdout.trim()) return { processes: [], error: null }
    const parsed = JSON.parse(stdout)
    return { processes: Array.isArray(parsed) ? parsed : [parsed], error: null }
  } catch (error) { return { processes: [], error: String(error) } }
}

function hostSanity(desktop) {
  const child = spawnSync(process.env.ComSpec ?? 'cmd.exe', ['/d', '/c', 'exit 0'], { windowsHide: true })
  const scoped = scopedElectronProcesses(desktop)
  return {
    observedAt: new Date().toISOString(),
    trivialProcessExitCode: child.status,
    trivialProcessError: child.error ? String(child.error) : null,
    scopedElectronProcesses: scoped.processes,
    processQueryError: scoped.error,
    pass: child.status === 0 && !child.error && !scoped.error && scoped.processes.length === 0,
  }
}

export function normalizeNativeResult(matrix, ordinal, raw, hostSanityBefore, hostSanityAfter, frozenIdentity) {
  const artifact = raw.workerArtifact ?? raw
  const logs = artifact.logs ?? artifact.error?.stack ?? ''
  const logText = typeof logs === 'string' ? logs : `${logs.stdout ?? ''}\n${logs.stderr ?? ''}`
  const lifecycle = artifact.lifecycle ?? artifact.error?.launchLifecycle ?? null
  const exitCode = lifecycle ? lifecycle.exitCode : (artifact.electron?.exitCode ?? artifact.error?.launchProcess?.exitCode ?? null)
  const signalCode = lifecycle ? lifecycle.signalCode : (artifact.electron?.signalCode ?? artifact.error?.launchProcess?.signalCode ?? null)
  const processCreated = Number.isInteger(artifact.electron?.pid) || Number.isInteger(artifact.error?.launchProcess?.pid)
  return {
    runId: `${matrix.toLowerCase()}-${String(ordinal).padStart(2, '0')}`,
    matrix,
    ordinal,
    startedAt: raw.startedAt ?? artifact.startTimestamp ?? null,
    endedAt: raw.endedAt ?? artifact.endTimestamp ?? null,
    hostSanityBefore,
    processCreated,
    expectedElectronExecutable: frozenIdentity.electronRuntime.executable,
    expectedElectronRuntimeIdentity: frozenIdentity.electronRuntime.sha256,
    expectedFixtureIdentity: matrix === 'MINIMAL' ? frozenIdentity.fixtures.minimal.sha256 : null,
    expectedBuildIdentity: matrix === 'NODUS' ? frozenIdentity.build.sha256 : null,
    mainCjsExecutionProven: matrix === 'MINIMAL' ? logText.includes(MINIMAL_MAIN_EXECUTION_MARKER) : null,
    electronPid: artifact.electron?.pid ?? null,
    cdpEndpointAvailable: artifact.cdpConnected === true,
    cdpConnected: artifact.cdpConnected === true,
    compositeOracleReady: matrix === 'NODUS' ? artifact.readinessObservation?.oracleReady === true : null,
    oracle: matrix === 'NODUS' ? artifact.readinessObservation?.oracle ?? null : 'MINIMAL_ELECTRON_READY_V1',
    ready: artifact.ready === true,
    rendererResponsive: artifact.page?.milestone?.rendererResponsive === true,
    gpu: {
      fatal: artifact.gpu?.exitCount > 0 || QUALIFICATION_FAILURE_PATTERN.test(logText),
      statusDllNotFound: artifact.gpu?.statusDllNotFound === true || QUALIFICATION_FAILURE_PATTERN.test(logText),
      exitCodes: artifact.gpu?.exitCodes ?? [],
      processIds: artifact.processIds?.gpu ?? [],
    },
    unexpectedExit: artifact.status === 'STARTUP_FAILURE' && exitCode !== null,
    exitCode,
    signalCode,
    shutdownRequested: lifecycle?.shutdownRequested === true,
    processExitEventObserved: lifecycle?.processExitEventObserved === true,
    exitCodeObserved: lifecycle?.exitCodeObserved === true,
    exitSignalObserved: lifecycle?.exitSignalObserved === true,
    exitObservationTimedOut: lifecycle?.observationTimedOut === true,
    forcedTermination: lifecycle?.forcedTermination === true,
    cleanShutdownProven: lifecycle?.cleanShutdownProven === true,
    cleanup: {
      result: artifact.cleanup?.result ?? 'NOT_APPLICABLE',
      count: artifact.cleanup?.count ?? 0,
      fixtureRemoved: artifact.fixtureCleanup?.removed === true,
      fixtureCleanupError: artifact.fixtureCleanup?.error ?? null,
    },
    residualProcessCount: raw.residualProcessResult?.afterCleanup?.filter(value => Number.isInteger(value.ProcessId)).length ?? null,
    residualBeforeCleanup: raw.residualProcessResult?.beforeCleanup ?? [],
    hostSanityAfter,
    rawEvidence: `runs/${matrix.toLowerCase()}-${String(ordinal).padStart(2, '0')}/result.json`,
  }
}

export async function runNativeQualificationAttempt({ root, evidenceRoot, matrix, ordinal, frozenIdentity }) {
  const desktop = join(root, 'apps', 'desktop')
  const runId = `${matrix.toLowerCase()}-${String(ordinal).padStart(2, '0')}`
  const runDir = join(evidenceRoot, 'runs', runId)
  const before = hostSanity(desktop)
  if (!before.pass) {
    return {
      runId, matrix, ordinal, hostSanityBefore: before, processCreated: false,
      cdpEndpointAvailable: false, cdpConnected: false, ready: false, rendererResponsive: false,
      gpu: { fatal: false, statusDllNotFound: false, exitCodes: [], processIds: [] }, unexpectedExit: false,
      cleanup: { result: 'NOT_APPLICABLE', count: 0, fixtureRemoved: true }, residualProcessCount: before.scopedElectronProcesses.length,
      hostSanityAfter: before, rawEvidence: null,
    }
  }
  const raw = await runIsolatedAttempt({ evidenceDir: runDir, runId, workerScriptName: 'ev12-native-runtime-stability-worker.mjs' })
  const after = hostSanity(desktop)
  const normalized = normalizeNativeResult(matrix, ordinal, raw, before, after, frozenIdentity)
  await writeFile(join(runDir, 'qualification-run.json'), `${JSON.stringify(normalized, null, 2)}\n`, 'utf8')
  return normalized
}

export async function runNativeRuntimeStabilityGate({ evidenceRoot, automatedGatesPass = true, hardStaticFailure = null } = {}) {
  const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const root = resolve(desktop, '../..')
  const target = evidenceRoot ?? join(root, 'docs', 'evidence', 'ev12', 'native-runtime-stability', 'qualification-rerun')
  const fixtureAuthority = await proveMinimalFixtureAuthority(root)
  for (const matrix of ['minimal', 'nodus']) {
    for (let ordinal = 1; ordinal <= 5; ordinal += 1) await mkdir(join(target, 'runs', `${matrix}-${String(ordinal).padStart(2, '0')}`), { recursive: true })
  }
  await writeFile(join(target, 'fixture-authority.json'), `${JSON.stringify(fixtureAuthority, null, 2)}\n`, 'utf8')
  const fixtureAuthorityPass = fixtureAuthority.fixtureStructure === 'PASS' && fixtureAuthority.packageEntrypoint === 'PASS' && fixtureAuthority.entrypointExecutionProofDesign === 'PASS'
  if (!fixtureAuthorityPass) automatedGatesPass = false
  const frozenIdentity = await freezeQualificationIdentity(root)
  const frozenHarness = frozenIdentity.qualificationHarness
  await writeFile(join(target, 'frozen-identity.json'), `${JSON.stringify(frozenIdentity, null, 2)}\n`, 'utf8')
  const outcome = await executeQualificationMatrices({
    runAttempt: (matrix, ordinal) => runNativeQualificationAttempt({ root, evidenceRoot: target, matrix, ordinal, frozenIdentity }),
    automatedGatesPass,
    identityUnchanged: true,
    hardStaticFailure,
  })
  const afterIdentity = await freezeQualificationIdentity(root)
  const identityUnchanged = afterIdentity.executionIdentity === frozenIdentity.executionIdentity
  const final = finalizeQualification(outcome.state, { automatedGatesPass, identityUnchanged })
  const result = {
    createdAt: new Date().toISOString(),
    classificatory: true,
    qualificationOnly: true,
    performanceRunsExecuted: 0,
    frozenQualificationHarnessSha256: frozenHarness.sha256,
    frozenExecutionIdentity: frozenIdentity.executionIdentity,
    postMatrixExecutionIdentity: afterIdentity.executionIdentity,
    postMatrixQualificationHarnessSha256: afterIdentity.qualificationHarness.sha256,
    identityUnchanged,
    automatedGatesPass,
    primaryState: final.primaryState,
    classification: final.classification,
    minimalMatrix: outcome.state.minimalRuns,
    nodusMatrix: outcome.state.nodusRuns,
    normativeStop: true,
    ev12: 'FAIL / PENDING CERTIFICATION',
    ev13: 'NOT STARTED',
    ev14: 'NOT STARTED',
  }
  await writeFile(join(target, 'result.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8')
  process.stdout.write(`${JSON.stringify({ primaryState: result.primaryState, classification: result.classification, minimal: result.minimalMatrix.length, nodus: result.nodusMatrix.length, evidenceRoot: target })}\n`)
  return result
}

export async function runExitObservabilityFinalQualification({ evidenceRoot, automatedGatesPass = true, hardStaticFailure = null } = {}) {
  const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const root = resolve(desktop, '../..')
  const target = evidenceRoot ?? join(root, 'docs', 'evidence', 'ev12', 'native-runtime-stability', 'exit-observability-final-qualification')
  const fixtureAuthority = await proveMinimalFixtureAuthority(root)
  const fixtureAuthorityPass = fixtureAuthority.fixtureStructure === 'PASS'
    && fixtureAuthority.packageEntrypoint === 'PASS'
    && fixtureAuthority.entrypointExecutionProofDesign === 'PASS'

  await mkdir(join(target, 'runs', 'minimal-canary'), { recursive: true })
  for (const matrix of ['minimal', 'nodus']) {
    for (let ordinal = 1; ordinal <= 5; ordinal += 1) {
      await mkdir(join(target, 'runs', `${matrix}-${String(ordinal).padStart(2, '0')}`), { recursive: true })
    }
  }
  await writeFile(join(target, 'fixture-authority.json'), `${JSON.stringify(fixtureAuthority, null, 2)}\n`, 'utf8')

  const outcome = await executeFinalQualificationSequence({
    automatedGatesPass,
    fixtureAuthorityPass,
    hardStaticFailure,
    captureIdentity: () => freezeQualificationIdentity(root),
    onCanaryComplete: async ({ canary, canaryIdentity }) => {
      await writeFile(join(target, 'canary-identity.json'), `${JSON.stringify(canaryIdentity, null, 2)}\n`, 'utf8')
      await writeFile(join(target, 'canary-result.json'), `${JSON.stringify(canary, null, 2)}\n`, 'utf8')
    },
    onIdentityFrozen: frozenIdentity => writeFile(join(target, 'frozen-identity.json'), `${JSON.stringify(frozenIdentity, null, 2)}\n`, 'utf8'),
    runAttempt: (matrix, ordinal, frozenIdentity) => runNativeQualificationAttempt({
      root,
      evidenceRoot: target,
      matrix,
      ordinal,
      frozenIdentity,
    }),
  })

  if (outcome.postMatrixIdentity) {
    await writeFile(join(target, 'post-matrix-identity.json'), `${JSON.stringify(outcome.postMatrixIdentity, null, 2)}\n`, 'utf8')
  }
  await writeFile(join(target, 'planned-runs.json'), `${JSON.stringify(outcome.plannedRuns, null, 2)}\n`, 'utf8')

  const final = outcome.final
  const result = {
    createdAt: new Date().toISOString(),
    classificatory: true,
    qualificationOnly: true,
    canaryClassificatory: false,
    performanceRunsExecuted: 0,
    automatedGatesPass,
    fixtureAuthorityPass,
    hardStaticFailure,
    canary: outcome.canary,
    canaryIdentityInvalidated: outcome.canaryIdentityInvalidated,
    frozenExecutionIdentity: outcome.frozenIdentity?.executionIdentity ?? null,
    frozenQualificationHarnessSha256: outcome.frozenIdentity?.qualificationHarness.sha256 ?? null,
    frozenNodusFixtureSha256: outcome.frozenIdentity?.fixtures.nodus.sha256 ?? null,
    postMatrixExecutionIdentity: outcome.postMatrixIdentity?.executionIdentity ?? null,
    identityUnchanged: outcome.identityUnchanged,
    primaryState: final.primaryState,
    classification: final.classification,
    minimalMatrix: outcome.state.minimalRuns,
    nodusMatrix: outcome.state.nodusRuns,
    plannedRuns: outcome.plannedRuns,
    normativeStop: true,
    retriesAllowed: false,
    ev12: 'FAIL / PENDING CERTIFICATION',
    ev13: 'NOT STARTED',
    ev14: 'NOT STARTED',
  }
  await writeFile(join(target, 'result.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8')
  process.stdout.write(`${JSON.stringify({ primaryState: result.primaryState, classification: result.classification, canary: result.canary?.status ?? 'NOT_EXECUTED', minimal: result.minimalMatrix.length, nodus: result.nodusMatrix.length, evidenceRoot: target })}\n`)
  return result
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await runExitObservabilityFinalQualification()
  if (!['A', 'B', 'C', 'D'].includes(result.primaryState)) process.exitCode = 1
}

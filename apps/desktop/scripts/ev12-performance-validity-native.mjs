/* global process */
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { access, lstat, mkdir, readdir, readFile, readlink, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, resolve, sep } from 'node:path'

import { assertNormalGpuLaunch, EV12_PERFORMANCE_CONTRACT } from './ev12-performance-contract.mjs'
import { createPerformanceObservability, summarizeElectronProcessTree } from './ev12-performance-observability.mjs'
import {
  EV12_NATIVE_ADAPTERS,
  EV12_NATIVE_SCENARIOS,
  classifyNativeFailure,
  createNativeScenarioState,
  validateNativeAdapterOutput,
} from './ev12-performance-native.mjs'

function hostSanity() {
  const definitions = [
    { id: 'cmd', executable: 'cmd.exe', args: ['/d', '/c', 'exit', '0'] },
    { id: 'powershell', executable: 'powershell.exe', args: ['-NoProfile', '-Command', '[Environment]::Exit(0)'] },
    { id: 'node', executable: process.execPath, args: ['-e', 'process.exit(0)'] },
  ]
  return definitions.map(definition => {
    try {
      execFileSync(definition.executable, definition.args, { stdio: 'ignore', windowsHide: true, timeout: 10_000 })
      return { id: definition.id, result: 'PASS', exitCode: 0 }
    } catch (error) {
      return { id: definition.id, result: 'FAIL', exitCode: error?.status ?? null, error: String(error) }
    }
  })
}

function scopedElectronProcesses(desktop) {
  const safeDesktop = desktop.replaceAll("'", "''")
  const command = `@(Get-CimInstance Win32_Process|Where-Object{$_.Name -eq 'electron.exe' -and ($_.ExecutablePath -like '${safeDesktop}*' -or $_.CommandLine -like '*${safeDesktop}*')}|Select-Object ProcessId,ParentProcessId,ExecutablePath,CommandLine)|ConvertTo-Json -Depth 4`
  try {
    const output = execFileSync('powershell.exe', ['-NoProfile', '-Command', command], { encoding: 'utf8', windowsHide: true, timeout: 15_000 })
    if (!output.trim()) return []
    const parsed = JSON.parse(output)
    return Array.isArray(parsed) ? parsed : [parsed]
  } catch (error) {
    return [{ queryError: String(error) }]
  }
}

async function sha256(file) {
  return createHash('sha256').update(await readFile(file)).digest('hex')
}

async function pathExists(path) {
  try { await access(path); return true } catch { return false }
}

function assertControlledPerformanceRoot(candidate) {
  const fixture = resolve(candidate)
  const temporary = resolve(tmpdir())
  const comparableFixture = process.platform === 'win32' ? fixture.toLowerCase() : fixture
  const comparableTemporary = process.platform === 'win32' ? temporary.toLowerCase() : temporary
  if (!comparableFixture.startsWith(`${comparableTemporary}${sep}`) || !basename(fixture).startsWith('nodus-ev12-permission-ui-')) {
    throw new Error(`Refusing cleanup outside a controlled EV12 performance fixture: ${fixture}`)
  }
  return candidate
}

function classifyDirectOwner(owner, context) {
  if (owner.pid === context.electronPid) return 'ELECTRON_MAIN'
  if (context.rendererPids?.includes(owner.pid)) return 'RENDERER'
  if (context.gpuPids?.includes(owner.pid)) return 'GPU_PROCESS'
  if (context.utilityPids?.includes(owner.pid)) return 'UTILITY_PROCESS'
  if (owner.pid === process.pid) return 'CERTIFICATION_HARNESS'
  if (owner.parentPid === context.electronPid) return 'ELECTRON_CHILD_UNCLASSIFIED'
  return 'OTHER_PROVEN_PROCESS'
}

async function fileObservation(path) {
  try {
    const value = await stat(path)
    return { path, exists: true, bytes: value.size, modifiedAt: value.mtime.toISOString(), openHandle: 'UNKNOWN' }
  } catch (error) {
    if (error?.code === 'ENOENT') return { path, exists: false, openHandle: 'UNKNOWN' }
    return { path, exists: 'UNKNOWN', error: String(error), openHandle: 'UNKNOWN' }
  }
}

function runWindowsHandleProbe(fixtureRoot, context) {
  const script = join(resolve(import.meta.dirname), 'ev12-fixture-handle-owner.ps1')
  const knownPids = [process.pid, context.electronPid, ...context.rendererPids, ...context.gpuPids, ...context.utilityPids]
    .filter(Number.isInteger).join(',')
  const raw = execFileSync('powershell.exe', ['-NoProfile', '-File', script, '-FixturePath', fixtureRoot, '-KnownPids', knownPids], {
    encoding: 'utf8', windowsHide: true, timeout: 15_000, maxBuffer: 2_000_000,
  })
  return { ...JSON.parse(raw.trim()), raw }
}

export async function captureEbBusySnapshot({ error, fixtureRoot, evidenceDir, context = {}, probe = runWindowsHandleProbe }) {
  const target = assertControlledPerformanceRoot(fixtureRoot)
  await mkdir(evidenceDir, { recursive: true })
  const file = join(evidenceDir, 'EBUSY_DIAGNOSTIC_SNAPSHOT.json')
  const snapshot = {
    FAILURE_TIMESTAMP: new Date().toISOString(), TARGET_PATH: target, FAILING_OPERATION: 'rm recursive fixture root',
    ERROR_CODE: error?.code ?? 'UNKNOWN', ERROR_MESSAGE: error?.message ?? String(error),
    HARNESS_PID: process.pid, ELECTRON_PID: context.electronPid ?? 'UNKNOWN',
    KNOWN_CHILD_PIDS: [...(context.rendererPids ?? []), ...(context.gpuPids ?? []), ...(context.utilityPids ?? [])],
    OBSERVED_PROCESS_TREE: 'UNKNOWN',
    ELECTRON_EXIT_STATE: context.electronExitState ?? 'UNKNOWN', CDP_STATE: context.cdpConnected ?? 'UNKNOWN',
    KNOWN_OPEN_TEST_RESOURCES: (context.testResources ?? []).map(path => ({ path, openHandle: 'UNKNOWN' })),
    LOCK_OWNER_DETECTION_METHOD: 'WINDOWS_RESTART_MANAGER_REGISTERED_FILES',
    LOCK_OWNER_PID: 'UNKNOWN', LOCK_OWNER_PROCESS: 'UNKNOWN', LOCK_OWNER_EXECUTABLE: 'UNKNOWN', LOCK_OWNER_PATH: 'UNKNOWN', LOCK_OWNER_TYPE: 'UNKNOWN',
    SQLITE_STATE_IF_OBSERVABLE: await fileObservation(join(target, 'primary', 'nodus.sqlite')),
    WAL_SHM_STATE_IF_OBSERVABLE: await Promise.all(['nodus.sqlite-wal', 'nodus.sqlite-shm'].map(name => fileObservation(join(target, 'primary', name)))),
    EXTERNAL_PROCESS_OWNER_IF_PROVEN: 'UNKNOWN', OWNER_CLASSIFICATION: 'UNKNOWN', OWNER_CONFIDENCE: 'UNKNOWN',
    RAW_DIAGNOSTIC_OUTPUT: 'NOT_STARTED', DIAGNOSTIC_TOOL_ERROR: null, INVENTORY_ERROR: null,
    PRE_DELETE_STATE: context.preDeleteState ?? null, POST_EBUSY_STATE: context.postEbusyState ?? null,
    STATE_DIFF: context.stateDiff ?? null,
  }
  await writeFile(file, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8')
  try {
    const result = await probe(target, context)
    snapshot.OBSERVED_PROCESS_TREE = result.inventory ?? 'UNKNOWN'
    snapshot.RAW_DIAGNOSTIC_OUTPUT = result.raw ?? result
    if (result.status === 'ERROR') snapshot.DIAGNOSTIC_TOOL_ERROR = result.error ?? 'UNKNOWN'
    snapshot.INVENTORY_ERROR = result.inventoryError ?? null
    const owners = Array.isArray(result.processes) ? result.processes.filter(owner => Number.isInteger(owner.pid)) : []
    if (result.status === 'PASS' && owners.length === 1) {
      const owner = owners[0]
      snapshot.LOCK_OWNER_PID = owner.pid
      snapshot.LOCK_OWNER_PROCESS = owner.process ?? 'UNKNOWN'
      snapshot.LOCK_OWNER_EXECUTABLE = owner.path ?? 'UNKNOWN'
      snapshot.LOCK_OWNER_TYPE = 'REGISTERED_FILE_RESOURCE_USER'
      snapshot.OWNER_CLASSIFICATION = classifyDirectOwner(owner, context)
      snapshot.OWNER_CONFIDENCE = 'DIRECT_RESTART_MANAGER_FILE_USER'
    }
    if (owners.length > 1) snapshot.LOCK_OWNER_CANDIDATES = owners
  } catch (probeError) {
    snapshot.DIAGNOSTIC_TOOL_ERROR = String(probeError)
    snapshot.RAW_DIAGNOSTIC_OUTPUT = { stdout: probeError?.stdout ?? 'UNKNOWN', stderr: probeError?.stderr ?? 'UNKNOWN' }
  }
  await writeFile(file, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8')
  return { file, ownerClassification: snapshot.OWNER_CLASSIFICATION, diagnosticToolError: snapshot.DIAGNOSTIC_TOOL_ERROR }
}

export async function captureFixtureState({ fixtureRoot, evidenceDir, phase, context = {}, processInventory = () => [] }) {
  const target = assertControlledPerformanceRoot(fixtureRoot)
  if (!['PRE_DELETE_STATE', 'POST_EBUSY_STATE'].includes(phase)) throw new Error(`Invalid fixture snapshot phase: ${phase}`)
  const tree = []
  async function visit(directory, prefix) {
    for (const name of (await readdir(directory)).sort()) {
      const path = join(directory, name)
      const relativePath = prefix ? `${prefix}/${name}` : name
      const info = await lstat(path)
      const type = info.isSymbolicLink() ? 'symlink' : info.isDirectory() ? 'directory' : info.isFile() ? 'file' : 'other'
      const entry = { path: relativePath, type, bytes: info.size, modifiedAt: info.mtime.toISOString() }
      if (type === 'symlink') entry.linkTarget = await readlink(path)
      tree.push(entry)
      if (type === 'directory') await visit(path, relativePath)
    }
  }
  try { await visit(target, '') } catch (error) { if (error?.code !== 'ENOENT') throw error }
  const snapshot = {
    phase, capturedAt: new Date().toISOString(), fixtureRoot: target, tree,
    HARNESS_CWD: process.cwd(), ELECTRON_LAUNCH_CWD: context.electronLaunchCwd ?? 'UNKNOWN',
    ELECTRON_ACTUAL_CWD: 'UNKNOWN', ELECTRON_PID: context.electronPid ?? 'UNKNOWN',
    KNOWN_CHILD_PIDS: [...(context.rendererPids ?? []), ...(context.gpuPids ?? []), ...(context.utilityPids ?? [])],
    PROCESS_INVENTORY: await processInventory(),
  }
  await mkdir(evidenceDir, { recursive: true })
  const file = join(evidenceDir, `${phase}.json`)
  await writeFile(file, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8')
  return { ...snapshot, file }
}

export function diffFixtureStates(before, after) {
  const first = new Map(before.tree.map(entry => [entry.path, entry]))
  const last = new Map(after.tree.map(entry => [entry.path, entry]))
  const added = [...last.keys()].filter(path => !first.has(path)).sort()
  const removed = [...first.keys()].filter(path => !last.has(path)).sort()
  const changed = [...first.keys()].filter(path => last.has(path) && JSON.stringify(first.get(path)) !== JSON.stringify(last.get(path))).sort()
  return { added, removed, changed }
}

export async function removeControlledFixtureWithDiagnostic({ fixtureRoot, evidenceDir, observability, context = {}, remove = rm, capture = captureEbBusySnapshot, captureState = captureFixtureState }) {
  const target = assertControlledPerformanceRoot(fixtureRoot)
  let preDeleteState = null
  let postEbusyState = null
  let stateDiff = null
  const stateErrors = []
  try { preDeleteState = await captureState({ fixtureRoot: target, evidenceDir, phase: 'PRE_DELETE_STATE', context, processInventory: () => scopedElectronProcesses(context.desktop ?? '') }) }
  catch (error) { stateErrors.push({ phase: 'PRE_DELETE_STATE', error: String(error) }) }
  try {
    await remove(target, { recursive: true, force: true })
    return { fixtureRemoved: !(await pathExists(target)), cleanupError: null, diagnostic: null, diagnosticError: null, preDeleteState, postEbusyState, stateDiff, stateErrors }
  } catch (error) {
    await observability.recordCleanupError(error, { stage: 'FIXTURE_CLEANUP_STARTED' })
    let diagnostic = null
    let diagnosticError = null
    if (error?.code === 'EBUSY') {
      try {
        postEbusyState = await captureState({ fixtureRoot: target, evidenceDir, phase: 'POST_EBUSY_STATE', context, processInventory: () => scopedElectronProcesses(context.desktop ?? '') })
        if (preDeleteState) {
          stateDiff = diffFixtureStates(preDeleteState, postEbusyState)
          const file = join(evidenceDir, 'STATE_DIFF.json')
          await writeFile(file, `${JSON.stringify(stateDiff, null, 2)}\n`, 'utf8')
          stateDiff = { ...stateDiff, file }
        }
      } catch (stateError) { stateErrors.push({ phase: 'POST_EBUSY_STATE', error: String(stateError) }) }
      try { diagnostic = await capture({ error, fixtureRoot: target, evidenceDir, context: { ...context, preDeleteState: preDeleteState?.file ?? null, postEbusyState: postEbusyState?.file ?? null, stateDiff: stateDiff?.file ?? null } }) }
      catch (captureError) { diagnosticError = String(captureError) }
    }
    return { fixtureRemoved: false, cleanupError: error, diagnostic, diagnosticError, preDeleteState, postEbusyState, stateDiff, stateErrors }
  }
}

export function evaluateNonClassificatoryNativeEvidence(input) {
  const blocked = []
  const failed = []
  if (input.hostResult !== 'PASS') blocked.push('HOST_SANITY_FAILED')
  if (input.residualBeforeCount !== 0) blocked.push('PREEXISTING_RESIDUAL_PROCESS')
  if (!input.primaryError && input.nativeRunsExecuted === 0 && blocked.length) {
    return { status: 'BLOCKED', reasons: blocked }
  }
  if (input.primaryError) {
    blocked.push(`PRIMARY_ERROR:${input.stop?.code ?? 'UNCLASSIFIED'}`)
    if (input.cleanupResult === 'FAIL' && input.cleanupError) failed.push('CLEANUP_FAILED')
    if (input.residualProcessCount !== 0) failed.push('MATERIAL_ORPHAN')
    if (input.launcherChanged !== false || input.oracleChanged !== false) failed.push('SOURCE_IDENTITY_CHANGED')
    const reasons = [...blocked, ...failed]
    return { status: blocked.length ? 'BLOCKED' : failed.length ? 'FAIL' : 'PASS', reasons }
  }
  if (input.oracle !== 'EV12_COMPOSITE_EXISTING_ORACLE_V1' || input.oracleReady !== true) failed.push('COMPOSITE_READINESS_INVALID')
  if (input.stop) blocked.push(`STOP:${input.stop.code ?? 'UNKNOWN'}`)
  if (input.nativeRunsExecuted !== 1 || input.retryCount !== 0) failed.push('NATIVE_RUN_COUNT_INVALID')
  if (input.classificatory !== false) failed.push('VALIDATION_MUST_BE_NON_CLASSIFICATORY')
  if (input.adapterOutputValid !== true) failed.push('ADAPTER_OUTPUT_INVALID')
  if (input.collectorValidity !== 'PASS' || input.measurementStartedAfterReadiness !== true || input.clockId !== 'node-performance') failed.push('COLLECTOR_INVALID')
  if (input.counterValidity !== 'PASS') failed.push('COUNTER_INVALID')
  if (input.thresholdIntegrity !== 'PASS') failed.push('THRESHOLD_INTEGRITY_FAILED')
  if (input.gpuResult !== 'PRODUCT_DEFAULT_NO_FATAL_EXIT') failed.push('GPU_VALIDATION_FAILED')
  if (input.cleanupResult !== 'PASS' || input.cleanupCount !== 1 || input.fixtureRemoved !== true) failed.push('CLEANUP_INVALID')
  if (input.residualProcessCount !== 0) failed.push('MATERIAL_ORPHAN')
  if (input.launcherChanged !== false || input.oracleChanged !== false) failed.push('SOURCE_IDENTITY_CHANGED')
  const reasons = [...blocked, ...failed]
  return { status: blocked.length ? 'BLOCKED' : failed.length ? 'FAIL' : 'PASS', reasons }
}

export async function runSingleNonClassificatoryNativeValidation({ evidenceDir, desktop, environment = process.env }) {
  await mkdir(evidenceDir, { recursive: true })
  const observability = await createPerformanceObservability({ file: join(evidenceDir, 'native-observability.json'), scenario: 'permission-ui' })
  await observability.checkpoint('VALIDATOR_STARTED')
  const launcherPath = join(desktop, 'scripts', 'ev12-cdp-launch.mjs')
  const oraclePath = join(desktop, 'scripts', 'ev12-native-readiness-oracle.mjs')
  const sourceIdentityBefore = { launcher: await sha256(launcherPath), oracle: await sha256(oraclePath) }
  const hostBefore = hostSanity()
  const residualBefore = scopedElectronProcesses(desktop)
  await observability.checkpoint('PREFLIGHT_COMPLETED', {
    RESIDUAL_PROCESS_COUNT: residualBefore.length,
  })
  await writeFile(join(evidenceDir, 'native-preconditions.json'), `${JSON.stringify({ hostBefore, residualBefore, sourceIdentityBefore }, null, 2)}\n`, 'utf8')

  const definition = EV12_NATIVE_SCENARIOS.find(value => value.id === 'permission-ui')
  let state = null
  let output = null
  let nativeRunsExecuted = 0
  let fixtureRemoved = true
  let cleanupError = null
  let ebusyDiagnostic = null
  let diagnosticError = null
  let preDeleteState = null
  let postEbusyState = null
  let stateDiff = null
  let stateErrors = []
  let stop = null
  if (hostBefore.every(item => item.result === 'PASS') && residualBefore.length === 0) {
    try {
      await observability.checkpoint('FIXTURE_PREPARATION_STARTED')
      state = await createNativeScenarioState({ definition, attemptId: 'native-non-classificatory-001', evidenceDir, desktop, environment })
      state.observability = observability
      state.observeProcessTree = electronPid => summarizeElectronProcessTree(scopedElectronProcesses(desktop), electronPid)
      await observability.checkpoint('FIXTURE_READY')
      nativeRunsExecuted = 1
      await observability.checkpoint('SCENARIO_SELECTED')
      output = await EV12_NATIVE_ADAPTERS[definition.id](state)
      stop = output?.stop ?? null
    } catch (error) {
      await observability.recordPrimaryError(error, { stage: observability.state.LAST_SUCCESSFUL_CHECKPOINT, sourceComponent: 'native-validator' })
      stop = error?.stop ?? { code: error?.code ?? 'HARNESS_INVALID', detail: String(error) }
    } finally {
      if (state?.temporaryRoot) {
        await observability.checkpoint('FIXTURE_CLEANUP_STARTED')
        const trace = observability.snapshot()
        const removal = await removeControlledFixtureWithDiagnostic({
          fixtureRoot: state.temporaryRoot,
          evidenceDir,
          observability,
          context: {
            desktop,
            electronLaunchCwd: state.primary?.launchConfiguration?.cwd ?? join(state.temporaryRoot, 'primary'),
            electronPid: Number.isInteger(trace.ELECTRON_PID) ? trace.ELECTRON_PID : null,
            rendererPids: Array.isArray(trace.RENDERER_PIDS) ? trace.RENDERER_PIDS : [],
            gpuPids: Array.isArray(trace.GPU_PIDS) ? trace.GPU_PIDS : [],
            utilityPids: Array.isArray(trace.UTILITY_PIDS) ? trace.UTILITY_PIDS : [],
            electronExitState: { observed: trace.ELECTRON_EXIT_OBSERVED, code: trace.ELECTRON_EXIT_CODE, signal: trace.ELECTRON_SIGNAL_CODE },
            cdpConnected: trace.CDP_CONNECTED,
            testResources: [state.primary?.databasePath, state.primary?.exportPath, state.primary?.workspacePath].filter(Boolean),
          },
        })
        fixtureRemoved = removal.fixtureRemoved
        cleanupError = removal.cleanupError ? String(removal.cleanupError) : null
        ebusyDiagnostic = removal.diagnostic
        diagnosticError = removal.diagnosticError
        preDeleteState = removal.preDeleteState?.file ?? null
        postEbusyState = removal.postEbusyState?.file ?? null
        stateDiff = removal.stateDiff?.file ?? null
        stateErrors = removal.stateErrors
        if (fixtureRemoved) await observability.checkpoint('FIXTURE_CLEANUP_COMPLETED')
      }
    }
  }

  const rawRecord = output?.raw?.file ? JSON.parse(await readFile(output.raw.file, 'utf8')) : null
  const trace = observability.snapshot()
  const primaryError = trace.PRIMARY_ERROR
  const adapterValidity = output && !stop ? validateNativeAdapterOutput(definition, output) : { valid: false, status: primaryError ? 'NOT_COMPLETED' : 'NO_VALID_OUTPUT', errors: [] }
  const markers = Object.values(output?.timingMarkers ?? {})
  const clockIds = [...new Set(markers.map(marker => marker?.clockId))]
  const readyAt = rawRecord?.readyAtMonotonic
  const measurementStartedAfterReadiness = Number.isFinite(readyAt) && markers.length === definition.metrics.length && markers.every(marker => Number.isFinite(marker.t0) && marker.t0 >= readyAt)
  const counterValidity = output && Object.keys(output.metrics ?? {}).sort().join('|') === [...definition.metrics].sort().join('|') && definition.metrics.every(metric => Number.isFinite(output.metrics[metric]))
  let gpuResult = trace.GPU_RESULT
  if (output?.launch) {
    try {
      assertNormalGpuLaunch(output.launch)
      const nativeFailure = classifyNativeFailure({ stdout: rawRecord?.stdout ?? '', stderr: rawRecord?.stderr ?? '', exitCode: output.raw?.cleanup?.exitCode ?? null })
      gpuResult = nativeFailure ? nativeFailure.code : 'PRODUCT_DEFAULT_NO_FATAL_EXIT'
      stop ??= nativeFailure
      await observability.checkpoint('GPU_VALIDATION_COMPLETED', { GPU_RESULT: gpuResult })
    } catch (error) { gpuResult = 'GPU_LAUNCH_POLICY_INVALID'; stop ??= { code: 'GPU_LAUNCH_POLICY_INVALID', detail: String(error) } }
  }

  const residualAfter = scopedElectronProcesses(desktop)
  const hostAfter = hostSanity()
  await observability.checkpoint('POSTFLIGHT_COMPLETED', { RESIDUAL_PROCESS_COUNT: residualAfter.length })
  const sourceIdentityAfter = { launcher: await sha256(launcherPath), oracle: await sha256(oraclePath) }
  const finalTrace = observability.snapshot()
  const evidence = {
    nativeRunsExecuted,
    retryCount: 0,
    classificatory: false,
    hostResult: [...hostBefore, ...hostAfter].every(item => item.result === 'PASS') ? 'PASS' : 'FAIL',
    residualBeforeCount: residualBefore.length,
    oracle: output?.readinessOracle ?? rawRecord?.readiness?.oracle ?? (finalTrace.ORACLE_EVALUATION_STARTED === true ? 'EV12_COMPOSITE_EXISTING_ORACLE_V1' : 'NOT_STARTED'),
    oracleReady: rawRecord?.readiness?.oracleReady === true ? true : finalTrace.ORACLE_READY,
    primaryError: finalTrace.PRIMARY_ERROR,
    adapterOutputValid: adapterValidity.valid,
    adapterValidity,
    collectorValidity: markers.length === definition.metrics.length && clockIds.length === 1 && clockIds[0] === 'node-performance' && measurementStartedAfterReadiness ? 'PASS' : finalTrace.COLLECTOR_RESULT,
    counterValidity: counterValidity ? 'PASS' : finalTrace.COUNTER_RESULT,
    thresholdIntegrity: JSON.stringify(EV12_PERFORMANCE_CONTRACT.thresholdsMs) === JSON.stringify({ permissionEvaluation: 10, permissionCenterOpen: 250, pendingRequestRender: 250, recoveryStartupOverhead: 500, export: 1000, importPreview: 1000, atomicImport: 1500, canvasAfterImport: 500, activityAfterRecovery: 500 }) ? 'PASS' : 'FAIL',
    measurementStartedAfterReadiness: markers.length ? measurementStartedAfterReadiness : 'NOT_STARTED',
    clockId: clockIds.length === 1 ? clockIds[0] : 'NOT_OBSERVED',
    gpuResult,
    hostBefore,
    hostAfter,
    cleanupResult: finalTrace.CLEANUP_RESULT,
    cleanupCount: finalTrace.CLEANUP_COUNT,
    fixtureRemoved,
    cleanupError: finalTrace.CLEANUP_ERROR ?? cleanupError,
    ebusyDiagnostic,
    diagnosticError,
    preDeleteState,
    postEbusyState,
    stateDiff,
    stateErrors,
    residualProcessCount: residualAfter.length,
    residualAfter,
    launcherChanged: sourceIdentityBefore.launcher !== sourceIdentityAfter.launcher,
    oracleChanged: sourceIdentityBefore.oracle !== sourceIdentityAfter.oracle,
    sourceIdentityBefore,
    sourceIdentityAfter,
    stop,
    observabilityEvidence: observability.file,
    checkpointCount: finalTrace.CHECKPOINTS.length,
    measurement: output ? { scenario: definition.id, metrics: output.metrics, timingMarkers: output.timingMarkers, measurementDecomposition: output.measurementDecomposition ?? null, rawEvidence: output.raw?.file ?? null, observabilityEvidence: observability.file, classificatoryUse: 'FORBIDDEN' } : null,
  }
  const classification = evaluateNonClassificatoryNativeEvidence(evidence)
  await observability.checkpoint('VALIDATOR_COMPLETED', { VALIDATOR_EXIT_CODE: classification.status === 'PASS' ? 0 : 1, DERIVED_INVARIANTS: classification.reasons.filter(reason => !reason.startsWith('PRIMARY_ERROR:')) })
  const result = { gate: 'EV12 PERFORMANCE NATIVE NON-CLASSIFICATORY VALIDATION', createdAt: new Date().toISOString(), ...evidence, ...classification }
  await writeFile(join(evidenceDir, 'native-non-classificatory.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8')
  return result
}

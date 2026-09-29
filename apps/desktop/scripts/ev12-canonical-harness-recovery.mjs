/* global document, process, setTimeout, window */
import { spawn } from 'node:child_process'
import { execFileSync } from 'node:child_process'
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { performance } from 'node:perf_hooks'

import { EV12_NATIVE_SCENARIOS, classifyNativeFailure, createNativeScenarioState, waitForDesktopReady } from './ev12-performance-native.mjs'
import { launchEv12ViaCdp } from './ev12-cdp-launch.mjs'

export const CANONICAL_WORKER_LAUNCHER = launchEv12ViaCdp
const sleep = milliseconds => new Promise(resolveSleep => setTimeout(resolveSleep, milliseconds))

function errorRecord(error) {
  return error ? { name: error.name ?? null, message: error.message ?? String(error), stack: error.stack ?? null } : null
}

export function subclassifyStartupFailure({ error, logs = { stdout: '', stderr: '' }, exitCode = null, pageCrashed = false }) {
  const text = `${error?.message ?? ''}\n${logs.stdout ?? ''}\n${logs.stderr ?? ''}`
  if (/0xC0000135|-1073741515|STATUS_DLL_NOT_FOUND/iu.test(text)) return 'GPU_FATAL'
  if (pageCrashed || /renderer[^\n]*(?:crash|gone)/iu.test(text)) return 'RENDERER_CRASH'
  if (exitCode !== null && exitCode !== 0) return 'ELECTRON_EXIT'
  if (/websocket[^\n]*disconnect|CDP[^\n]*disconnect|code=1006/iu.test(text)) return 'CDP_DISCONNECT'
  if (/NODUS_DESKTOP_READY timeout/iu.test(text)) return 'READY_TIMEOUT'
  return 'UNKNOWN_STARTUP_FAILURE'
}

export async function inspectRendererMilestone(page) {
  if (!page || page.isClosed()) return { rendererExists: Boolean(page), rendererUrl: page?.url?.() ?? null, rendererResponsive: false, domLoaded: false, preloadInitialized: false, appShellExists: false, error: 'Renderer page missing or closed' }
  try {
    const value = await page.evaluate(() => ({
      responsive: true,
      domReadyState: document.readyState,
      preloadInitialized: Boolean(window.nodus),
      appShellExists: Boolean(document.querySelector('.workspace-shell')),
      rootChildCount: document.getElementById('root')?.childElementCount ?? 0,
    }))
    return {
      rendererExists: true,
      rendererUrl: page.url(),
      rendererResponsive: value.responsive === true,
      domReadyState: value.domReadyState,
      domLoaded: ['interactive', 'complete'].includes(value.domReadyState),
      preloadInitialized: value.preloadInitialized === true,
      appShellExists: value.appShellExists === true,
      rootChildCount: value.rootChildCount,
      error: null,
    }
  } catch (error) {
    return { rendererExists: true, rendererUrl: page.url?.() ?? null, rendererResponsive: false, domLoaded: false, preloadInitialized: false, appShellExists: false, error: String(error) }
  }
}

function captureElectronProcessSnapshot(electronPid) {
  if (!Number.isInteger(electronPid)) return []
  const script = `$rows=@(Get-CimInstance Win32_Process|Select-Object ProcessId,ParentProcessId,Name,ExecutablePath,CommandLine,CreationDate);$ids=@(${electronPid});$changed=$true;while($changed){$changed=$false;foreach($row in $rows){if($row.ParentProcessId -in $ids -and $row.ProcessId -notin $ids){$ids+=[int]$row.ProcessId;$changed=$true}}};@($rows|Where-Object{$_.ProcessId -in $ids})|ConvertTo-Json -Depth 5`
  try {
    const output = execFileSync('powershell.exe', ['-NoProfile', '-Command', script], { encoding: 'utf8', windowsHide: true })
    if (!output.trim()) return []
    const parsed = JSON.parse(output)
    return Array.isArray(parsed) ? parsed : [parsed]
  } catch (error) {
    return [{ snapshotError: String(error) }]
  }
}

function processKind(row, electronPid) {
  if (row.ProcessId === electronPid) return 'ELECTRON_MAIN'
  if (/--type=gpu-process/iu.test(row.CommandLine ?? '')) return 'GPU'
  if (/--type=renderer/iu.test(row.CommandLine ?? '')) return 'RENDERER'
  if (/--type=utility/iu.test(row.CommandLine ?? '')) return 'UTILITY'
  return 'OTHER'
}

function gpuExitCodes(stderr) {
  const matches = [...String(stderr).matchAll(/(?:GPU process[^\n]*?(?:exit_code=|exited[^\d-]*|code[=: ]+)|"type"\s*:\s*"GPU"[^\n]*?"exitCode"\s*:\s*)(-?\d+)/giu)]
  return matches.map(match => Number(match[1])).filter(Number.isFinite)
}

function sanitizeLaunchSpec(spec) {
  if (!spec) return null
  const environment = spec.env ?? {}
  const keys = Object.keys(environment).sort()
  const values = {}
  for (const key of keys) {
    if (/TOKEN|SECRET|PASSWORD|KEY/iu.test(key)) values[key] = '[REDACTED]'
    else if (/^(?:NODUS_|VITE_DEV_SERVER_URL$|ELECTRON_RUN_AS_NODE$|PROCESSOR_ARCHITECTURE$|SYSTEMROOT$|TEMP$|TMP$)/iu.test(key)) values[key] = environment[key]
  }
  return { ...spec, env: { keys, values } }
}

export async function runStartupWorkerAttempt({
  desktop,
  evidenceDir,
  environment = process.env,
  stateFactory = createNativeScenarioState,
  launcher = CANONICAL_WORKER_LAUNCHER,
  waitReady = waitForDesktopReady,
  processSnapshot = captureElectronProcessSnapshot,
  runId = 'single-native-validation',
}) {
  const timeline = []
  const startTimestamp = new Date().toISOString()
  const attemptStarted = performance.now()
  let phase = 'PREPARE'
  let app = null
  let page = null
  let primaryError = null
  let cleanupError = null
  let ready = false
  let pageCrashed = false
  let cleanupCount = 0
  let cdpConnectTime = null
  let readyTime = null
  let rendererMilestone = null
  let readinessObservation = null
  let lifecycleObservation = null
  const pageErrors = []
  const consoleErrors = []
  const processSnapshots = []
  const mark = event => timeline.push({ event, phase, at: new Date().toISOString() })
  try {
    const definition = EV12_NATIVE_SCENARIOS.find(value => value.id === 'export-import')
    const state = await stateFactory({ definition, attemptId: runId, evidenceDir, desktop, environment })
    phase = 'CANONICAL_LAUNCH'
    mark('LAUNCHER_INVOKED')
    const connectStarted = performance.now()
    app = await launcher(state.primary.launchConfiguration)
    cdpConnectTime = performance.now() - connectStarted
    phase = 'READINESS_WAIT'
    mark('CDP_CONNECTED')
    page = await app.firstWindow()
    page.on?.('pageerror', error => pageErrors.push(error.message ?? String(error)))
    page.on?.('crash', () => { pageCrashed = true })
    page.on?.('console', message => { if (message.type?.() === 'error') consoleErrors.push(message.text?.() ?? String(message)) })
    processSnapshots.push(...processSnapshot(app.process.pid))
    rendererMilestone = await inspectRendererMilestone(page)
    const readyStarted = performance.now()
    readinessObservation = await waitReady(app)
    readyTime = performance.now() - readyStarted
    ready = true
    phase = 'RENDERER_CHECK'
    if (page.isClosed()) throw new Error('Renderer page is closed after READY')
    rendererMilestone = await inspectRendererMilestone(page)
    mark('READY_AND_RENDERER_ALIVE')
  } catch (error) {
    primaryError = error
    readinessObservation = error?.readinessObservation ?? readinessObservation
    if (app) {
      processSnapshots.push(...processSnapshot(app.process.pid))
      rendererMilestone = await inspectRendererMilestone(page ?? await app.firstWindow().catch(() => null))
    }
    mark('PRIMARY_ERROR_CAUGHT')
  } finally {
    if (app) {
      phase = 'CLEANUP'
      cleanupCount += 1
      mark('CLOSE_INVOKED')
      try {
        lifecycleObservation = await app.close()
        if (lifecycleObservation?.shutdownRequested) mark('SHUTDOWN_REQUESTED')
        if (lifecycleObservation?.processExitEventObserved) mark('PROCESS_EXIT_EVENT_OBSERVED')
        if (lifecycleObservation?.forcedTermination) mark('FORCED_TERMINATION')
        if (lifecycleObservation?.observationTimedOut) mark('EXIT_OBSERVATION_TIMEOUT')
        mark(lifecycleObservation?.cleanShutdownProven ? 'CLEAN_SHUTDOWN_PROVEN' : 'CLOSE_RESOLVED_WITHOUT_CLEAN_EXIT')
      } catch (error) {
        cleanupError = error
        mark('CLOSE_ERROR_CAUGHT')
      }
    }
  }

  const logs = app?.logs?.() ?? primaryError?.launchLog ?? { stdout: '', stderr: '' }
  const exits = gpuExitCodes(logs.stderr)
  const nativeFailure = primaryError ? classifyNativeFailure({ ...logs, exitCode: app?.process?.exitCode ?? primaryError?.launchProcess?.exitCode ?? null }) : null
  let status = 'READY'
  if (primaryError && ['CANONICAL_LAUNCH', 'READINESS_WAIT', 'RENDERER_CHECK'].includes(phase === 'CLEANUP' ? timeline.findLast(value => value.event === 'PRIMARY_ERROR_CAUGHT')?.phase : phase)) status = 'STARTUP_FAILURE'
  else if (primaryError) status = 'HARNESS_FAILURE'
  else if (cleanupError || (app && lifecycleObservation?.cleanShutdownProven !== true)) status = 'CLEAN_SHUTDOWN_FAILURE'
  const uniqueProcesses = [...new Map(processSnapshots.filter(row => Number.isInteger(row.ProcessId)).map(row => [row.ProcessId, { ...row, kind: processKind(row, app?.process?.pid ?? null) }])).values()]
  const startupSubclass = status === 'STARTUP_FAILURE' ? subclassifyStartupFailure({ error: primaryError, logs, exitCode: app?.process?.exitCode ?? primaryError?.launchProcess?.exitCode ?? null, pageCrashed }) : null
  return {
    status,
    classificatory: false,
    ready,
    phaseAtEnd: phase,
    launcher: 'launchEv12ViaCdp',
    canonicalLaunch: sanitizeLaunchSpec(app?.spec ?? primaryError?.launchLog?.spec ?? null),
    cdpConnected: Boolean(app?.endpoint),
    cdpConnectTimeMs: cdpConnectTime,
    readyTimeMs: readyTime,
    readinessObservation,
    startTimestamp,
    endTimestamp: new Date().toISOString(),
    totalTimeMs: performance.now() - attemptStarted,
    electron: {
      pid: app?.process?.pid ?? primaryError?.launchProcess?.pid ?? null,
      exitCode: lifecycleObservation?.exitCode ?? primaryError?.launchLifecycle?.exitCode ?? primaryError?.launchProcess?.exitCode ?? null,
      signalCode: lifecycleObservation?.signalCode ?? primaryError?.launchLifecycle?.signalCode ?? primaryError?.launchProcess?.signalCode ?? null,
    },
    lifecycle: lifecycleObservation ?? primaryError?.launchLifecycle ?? {
      shutdownRequested: false,
      processExitEventObserved: false,
      exitCodeObserved: false,
      exitCode: null,
      exitSignalObserved: false,
      signalCode: null,
      observationTimedOut: false,
      forcedTermination: false,
      cleanupComplete: false,
      cleanShutdownProven: false,
    },
    processSnapshot: uniqueProcesses,
    processIds: {
      gpu: uniqueProcesses.filter(row => row.kind === 'GPU').map(row => row.ProcessId),
      renderer: uniqueProcesses.filter(row => row.kind === 'RENDERER').map(row => row.ProcessId),
      utility: uniqueProcesses.filter(row => row.kind === 'UTILITY').map(row => row.ProcessId),
    },
    gpu: { exitCount: exits.length, exitCodes: exits, statusDllNotFound: exits.includes(-1073741515) || /0xC0000135|STATUS_DLL_NOT_FOUND|-1073741515/iu.test(logs.stderr) },
    page: { crashed: pageCrashed, errors: pageErrors, consoleErrors, milestone: rendererMilestone },
    timeoutStage: startupSubclass === 'READY_TIMEOUT' ? 'READINESS_WAIT' : null,
    startupSubclass,
    cleanup: { called: cleanupCount > 0, count: cleanupCount, result: cleanupError ? 'FAIL' : app ? (lifecycleObservation?.cleanupComplete ? 'PASS' : 'FAIL') : 'NOT_APPLICABLE' },
    failure: nativeFailure,
    error: errorRecord(primaryError),
    cleanupError: errorRecord(cleanupError),
    timeline,
    logs,
  }
}

export function finalizeIsolatedResult({ workerExitCode, workerSignal, stdout, stderr, workerArtifact }) {
  if (!workerArtifact) return {
    status: 'HARNESS_FAILURE', classificatory: false,
    error: { message: 'Worker exited without a durable result artifact', stack: stderr || null },
    worker: { exitCode: workerExitCode, signal: workerSignal, stdout, stderr },
  }
  if (workerExitCode !== 0) return {
    status: 'HARNESS_FAILURE', classificatory: false,
    error: { message: `Worker exited ${workerExitCode ?? workerSignal} after writing an artifact`, stack: stderr || workerArtifact.error?.stack || null },
    worker: { exitCode: workerExitCode, signal: workerSignal, stdout, stderr },
    workerArtifact,
  }
  return { ...workerArtifact, worker: { exitCode: workerExitCode, signal: workerSignal, stdout, stderr } }
}

export async function writeDurableParentResult(file, result) {
  await mkdir(dirname(file), { recursive: true })
  const temporary = `${file}.tmp`
  await writeFile(temporary, `${JSON.stringify(result, null, 2)}\n`, 'utf8')
  await rename(temporary, file)
}

function queryResidualElectron(workerPid, electronPid, desktop) {
  const safeDesktop = desktop.replaceAll("'", "''")
  const ids = [workerPid, electronPid].filter(Number.isInteger).join(',') || '-1'
  const script = `$ids=@(${ids});@(Get-CimInstance Win32_Process|Where-Object{$_.Name -eq 'electron.exe' -and ($_.ParentProcessId -in $ids -or $_.ProcessId -in $ids) -and ($_.ExecutablePath -like '${safeDesktop}*' -or $_.CommandLine -like '*${safeDesktop}*')}|Select-Object ProcessId,ParentProcessId,ExecutablePath,CommandLine)|ConvertTo-Json -Depth 4`
  try {
    const output = execFileSync('powershell.exe', ['-NoProfile', '-Command', script], { encoding: 'utf8', windowsHide: true })
    if (!output.trim()) return []
    const parsed = JSON.parse(output)
    return Array.isArray(parsed) ? parsed : [parsed]
  } catch (error) {
    return [{ queryError: String(error) }]
  }
}

async function readJsonIfPresent(file) {
  try { return JSON.parse(await readFile(file, 'utf8')) } catch { return null }
}

export async function runIsolatedAttempt({ evidenceDir, runId, workerScriptName = 'ev12-canonical-startup-worker.mjs' }) {
  const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const root = resolve(desktop, '../..')
  const workerArtifactFile = join(evidenceDir, 'worker-result.json')
  const resultFile = join(evidenceDir, 'result.json')
  await mkdir(evidenceDir, { recursive: true })
  const workerScript = join(desktop, 'scripts', workerScriptName)
  const startedAt = new Date().toISOString()
  const child = spawn(process.execPath, [workerScript, workerArtifactFile, runId], { cwd: root, env: process.env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
  let stdout = ''; let stderr = ''
  child.stdout.on('data', chunk => { stdout += String(chunk) })
  child.stderr.on('data', chunk => { stderr += String(chunk) })
  const completion = await new Promise(resolveCompletion => {
    child.once('error', error => resolveCompletion({ exitCode: null, signal: null, spawnError: errorRecord(error) }))
    child.once('exit', (exitCode, signal) => resolveCompletion({ exitCode, signal, spawnError: null }))
  })
  const workerArtifact = await readJsonIfPresent(workerArtifactFile)
  const residualBeforeCleanup = queryResidualElectron(child.pid, workerArtifact?.electron?.pid ?? null, desktop)
  const cleanup = []
  for (const row of residualBeforeCleanup.filter(row => Number.isInteger(row.ProcessId))) {
    try { process.kill(row.ProcessId); cleanup.push({ pid: row.ProcessId, killed: true }) } catch (error) { cleanup.push({ pid: row.ProcessId, killed: false, error: String(error) }) }
  }
  if (cleanup.length) await sleep(500)
  const residualAfterCleanup = queryResidualElectron(child.pid, workerArtifact?.electron?.pid ?? null, desktop)
  const result = {
    ...finalizeIsolatedResult({ workerExitCode: completion.exitCode, workerSignal: completion.signal, stdout, stderr, workerArtifact }),
    runId,
    startedAt,
    endedAt: new Date().toISOString(),
    parentPid: process.pid,
    workerPid: child.pid ?? null,
    createdAt: new Date().toISOString(),
    isolation: 'ONE_NODE_WORKER_PER_NATIVE_CONTROL',
    workerScriptName,
    spawnError: completion.spawnError,
    residualProcessResult: { beforeCleanup: residualBeforeCleanup, cleanup, afterCleanup: residualAfterCleanup, zeroResidual: residualAfterCleanup.length === 0 },
    ev12: 'FAIL / PENDING CERTIFICATION', ev13: 'NOT STARTED', ev14: 'NOT STARTED',
  }
  await writeDurableParentResult(resultFile, result)
  process.stdout.write(`${JSON.stringify({ status: result.status, evidenceDir, zeroResidual: result.residualProcessResult.zeroResidual })}\n`)
  return result
}

export async function runIsolatedSingleValidation() {
  const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const root = resolve(desktop, '../..')
  const evidenceDir = join(root, 'docs', 'evidence', 'ev12', 'canonical-harness-recovery', 'single-native-validation')
  return runIsolatedAttempt({ evidenceDir, runId: 'single-native-validation' })
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await runIsolatedSingleValidation()
  if (!['READY', 'STARTUP_FAILURE'].includes(result.status)) process.exitCode = 1
}

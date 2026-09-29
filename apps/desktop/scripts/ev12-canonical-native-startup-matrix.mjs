/* global process */
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { runIsolatedAttempt, writeDurableParentResult } from './ev12-canonical-harness-recovery.mjs'

function countResidualNodusElectron(desktop) {
  const safeDesktop = desktop.replaceAll("'", "''")
  const script = `@((Get-CimInstance Win32_Process|Where-Object{$_.Name -eq 'electron.exe' -and ($_.ExecutablePath -like '${safeDesktop}*' -or $_.CommandLine -like '*${safeDesktop}*')})).Count`
  try { return { count: Number(execFileSync('powershell.exe', ['-NoProfile', '-Command', script], { encoding: 'utf8', windowsHide: true }).trim()), error: null } } catch (error) { return { count: null, error: String(error) } }
}

function hostSanity(desktop) {
  const child = spawnSync(process.env.ComSpec ?? 'cmd.exe', ['/d', '/c', 'exit 0'], { windowsHide: true })
  const residual = countResidualNodusElectron(desktop)
  return {
    timestamp: new Date().toISOString(),
    command: 'cmd.exe /d /c exit 0',
    exitCode: child.status,
    spawnError: child.error ? String(child.error) : null,
    nodusElectronResidualCount: residual.count,
    processQueryError: residual.error,
    pass: child.status === 0 && !child.error && residual.error === null && residual.count === 0,
  }
}

export function normalizeMatrixRun(result, ordinal) {
  let finalResult = ['READY', 'STARTUP_FAILURE', 'HARNESS_FAILURE', 'HOST_FAILURE'].includes(result.status) ? result.status : 'HARNESS_FAILURE'
  if (result.spawnError) finalResult = 'HOST_FAILURE'
  if (result.status === 'CLEAN_SHUTDOWN_FAILURE' || result.residualProcessResult?.beforeCleanup?.length > 0 || result.residualProcessResult?.zeroResidual === false) finalResult = 'HARNESS_FAILURE'
  return {
    RUN_ID: result.runId ?? `RUN-${String(ordinal).padStart(2, '0')}`,
    START_TIMESTAMP: result.startedAt ?? result.startTimestamp ?? null,
    END_TIMESTAMP: result.endedAt ?? result.endTimestamp ?? null,
    PARENT_PID: result.parentPid ?? null,
    WORKER_PID: result.workerPid ?? null,
    ELECTRON_PID: result.electron?.pid ?? null,
    GPU_PIDS: result.processIds?.gpu ?? [],
    RENDERER_PIDS: result.processIds?.renderer ?? [],
    UTILITY_PIDS: result.processIds?.utility ?? [],
    CDP_CONNECTED: result.cdpConnected === true,
    CDP_CONNECT_TIME_MS: result.cdpConnectTimeMs ?? null,
    NODUS_DESKTOP_READY: result.ready === true,
    READY_TIME_MS: result.readyTimeMs ?? null,
    GPU_EXIT_COUNT: result.gpu?.exitCount ?? 0,
    GPU_EXIT_CODES: result.gpu?.exitCodes ?? [],
    STATUS_DLL_NOT_FOUND: result.gpu?.statusDllNotFound === true,
    ELECTRON_EXIT_CODE: result.electron?.exitCode ?? null,
    PAGE_CRASH: result.page?.crashed === true,
    PAGE_ERRORS: result.page?.errors ?? [],
    CONSOLE_ERRORS: result.page?.consoleErrors ?? [],
    RENDERER_MILESTONE: result.page?.milestone ?? null,
    READY_SIGNAL_REGISTRATION: 'NOT_RUNTIME_OBSERVABLE; source contract inspected separately',
    TIMEOUT_STAGE: result.timeoutStage ?? null,
    STARTUP_FAILURE_SUBCLASS: finalResult === 'STARTUP_FAILURE' ? result.startupSubclass ?? 'UNKNOWN_STARTUP_FAILURE' : null,
    CLEANUP_CALLED: result.cleanup?.called === true,
    CLEANUP_COUNT: result.cleanup?.count ?? 0,
    CLEANUP_RESULT: result.cleanup?.result ?? 'UNPROVEN',
    RESIDUAL_PROCESS_COUNT: result.residualProcessResult?.afterCleanup?.length ?? null,
    RESIDUAL_BEFORE_CLEANUP: result.residualProcessResult?.beforeCleanup ?? [],
    FINAL_RESULT: finalResult,
    RAW_RESULT: `run-${String(ordinal).padStart(2, '0')}/result.json`,
  }
}

export function classifyStartupMatrix(runs, hostBefore, hostAfter) {
  if (!hostBefore?.pass || hostAfter && !hostAfter.pass || runs.some(run => run.FINAL_RESULT === 'HOST_FAILURE')) return 'E. HOST INVALID'
  if (runs.filter(run => run.FINAL_RESULT === 'HARNESS_FAILURE').length >= 2 || runs.some(run => run.FINAL_RESULT === 'HARNESS_FAILURE') && !runs.some(run => ['READY', 'STARTUP_FAILURE'].includes(run.FINAL_RESULT))) return 'D. HARNESS INVALID'
  const ready = runs.filter(run => run.FINAL_RESULT === 'READY')
  const startupFailures = runs.filter(run => run.FINAL_RESULT === 'STARTUP_FAILURE')
  if (runs.length === 5 && ready.length === 5 && runs.every(run => run.GPU_EXIT_COUNT === 0 && run.CLEANUP_RESULT === 'PASS' && run.RESIDUAL_PROCESS_COUNT === 0)) return 'A. CANONICAL STARTUP STABLE'
  if (ready.length && startupFailures.length) return 'B. CANONICAL STARTUP INTERMITTENT'
  if (!ready.length && startupFailures.length >= 2) return 'C. CANONICAL STARTUP BLOCKED'
  return runs.some(run => run.FINAL_RESULT === 'HARNESS_FAILURE') ? 'D. HARNESS INVALID' : 'C. CANONICAL STARTUP BLOCKED'
}

export async function runCanonicalNativeStartupMatrix() {
  const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const root = resolve(desktop, '../..')
  const evidenceDir = join(root, 'docs', 'evidence', 'ev12', 'canonical-native-startup-matrix')
  await mkdir(evidenceDir, { recursive: true })
  const hostBefore = hostSanity(desktop)
  const runs = []
  let stopReason = hostBefore.pass ? null : 'HOST_SANITY_BEFORE_FAILED'
  for (let ordinal = 1; ordinal <= 5 && !stopReason; ordinal += 1) {
    const runId = `RUN-${String(ordinal).padStart(2, '0')}`
    const runDir = join(evidenceDir, `run-${String(ordinal).padStart(2, '0')}`)
    const raw = await runIsolatedAttempt({ evidenceDir: runDir, runId })
    const run = normalizeMatrixRun(raw, ordinal)
    runs.push(run)
    await writeDurableParentResult(join(runDir, 'matrix-run.json'), run)
    process.stdout.write(`${JSON.stringify({ runId, result: run.FINAL_RESULT, subclass: run.STARTUP_FAILURE_SUBCLASS, ready: run.NODUS_DESKTOP_READY, cdp: run.CDP_CONNECTED, residual: run.RESIDUAL_PROCESS_COUNT })}\n`)
    if (run.RESIDUAL_BEFORE_CLEANUP.length) stopReason = 'RESIDUAL_PROCESS_OBSERVED_BEFORE_CLEANUP'
    else if (runs.filter(value => value.STATUS_DLL_NOT_FOUND).length >= 2) stopReason = 'TWO_STATUS_DLL_NOT_FOUND_GPU_FAILURES'
    else if (runs.filter(value => value.FINAL_RESULT === 'HARNESS_FAILURE').length >= 2) stopReason = 'TWO_HARNESS_FAILURES'
    else if (run.FINAL_RESULT === 'HOST_FAILURE') stopReason = 'HOST_FAILURE'
  }
  const hostAfter = hostSanity(desktop)
  if (!hostAfter.pass) stopReason ??= 'HOST_SANITY_AFTER_FAILED'
  const classification = classifyStartupMatrix(runs, hostBefore, hostAfter)
  const readyTimeoutRuns = runs.filter(run => run.STARTUP_FAILURE_SUBCLASS === 'READY_TIMEOUT')
  const rendererProgress = readyTimeoutRuns.map(run => run.RENDERER_MILESTONE)
  const markerMismatchEstablished = readyTimeoutRuns.length > 0 && rendererProgress.every(value => value?.rendererResponsive && value?.domLoaded && value?.preloadInitialized && value?.appShellExists)
  const summary = {
    STATUS: 'COMPLETE',
    CLASSIFICATION: classification,
    VALID_RUNS: runs.filter(run => ['READY', 'STARTUP_FAILURE'].includes(run.FINAL_RESULT)).length,
    READY_COUNT: runs.filter(run => run.FINAL_RESULT === 'READY').length,
    STARTUP_FAILURE_COUNT: runs.filter(run => run.FINAL_RESULT === 'STARTUP_FAILURE').length,
    HARNESS_FAILURE_COUNT: runs.filter(run => run.FINAL_RESULT === 'HARNESS_FAILURE').length,
    HOST_FAILURE_COUNT: runs.filter(run => run.FINAL_RESULT === 'HOST_FAILURE').length,
    READY_TIMEOUT_COUNT: readyTimeoutRuns.length,
    GPU_FATAL_COUNT: runs.filter(run => run.STARTUP_FAILURE_SUBCLASS === 'GPU_FATAL').length,
    '0xC0000135_COUNT': runs.filter(run => run.STATUS_DLL_NOT_FOUND).length,
    CDP_CONNECTED_COUNT: runs.filter(run => run.CDP_CONNECTED).length,
    CLEAN_SHUTDOWN_COUNT: runs.filter(run => run.CLEANUP_RESULT === 'PASS' && run.RESIDUAL_PROCESS_COUNT === 0).length,
    RESIDUAL_PROCESS_COUNT: runs.reduce((sum, run) => sum + (run.RESIDUAL_PROCESS_COUNT ?? 0), 0),
    HOST_SANITY_BEFORE: hostBefore,
    HOST_SANITY_AFTER: hostAfter,
    STOP_REASON: stopReason,
    ROOT_CAUSE: markerMismatchEstablished ? "The normal canonical EV12 environment sets NODUS_SMOKE_TEST to an empty value, while main emits NODUS_DESKTOP_READY only when that variable equals '1'. Responsive fully loaded renderer milestones show that stdout-marker absence is not equivalent to renderer startup failure." : 'UNPROVEN',
    ROOT_CAUSE_CONFIDENCE: markerMismatchEstablished ? 'HIGH_FOR_READY_TIMEOUT_ORACLE_MISMATCH; UNPROVEN_FOR_HISTORICAL_GPU_FAILURE' : 'UNPROVEN',
    NEXT_ALLOWED_ACTION: classification === 'A. CANONICAL STARTUP STABLE' ? 'EV12 NATIVE FUNCTIONAL CERTIFICATION MAY RESUME after explicit human authorization.' : 'EV12 NATIVE CERTIFICATION REMAINS BLOCKED.',
    EV12: 'FAIL / PENDING CERTIFICATION', EV13: 'NOT STARTED', EV14: 'NOT STARTED',
    RUNS: runs,
  }
  await writeDurableParentResult(join(evidenceDir, 'result.json'), summary)
  process.stdout.write(`${JSON.stringify({ classification, validRuns: summary.VALID_RUNS, ready: summary.READY_COUNT, startupFailures: summary.STARTUP_FAILURE_COUNT, harnessFailures: summary.HARNESS_FAILURE_COUNT, evidenceDir })}\n`)
  return summary
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await runCanonicalNativeStartupMatrix()
  if (result.CLASSIFICATION !== 'A. CANONICAL STARTUP STABLE') process.exitCode = 1
}

/* global process, setTimeout */
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { EV12_NATIVE_SCENARIOS, createNativeScenarioState, waitForDesktopReady } from './ev12-performance-native.mjs'
import { launchEv12ViaCdp } from './ev12-cdp-launch.mjs'

const sleep = milliseconds => new Promise(resolveSleep => setTimeout(resolveSleep, milliseconds))

function descendantSnapshot(parentPid) {
  const script = `$rows=@(Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,Name,ExecutablePath,CommandLine);$ids=@(${parentPid});$changed=$true;while($changed){$changed=$false;foreach($row in $rows){if($row.ParentProcessId -in $ids -and $row.ProcessId -notin $ids){$ids+=[int]$row.ProcessId;$changed=$true}}};@($rows|Where-Object{$_.ProcessId -in $ids})|ConvertTo-Json -Depth 4`
  try {
    const text = execFileSync('powershell.exe', ['-NoProfile', '-Command', script], { encoding: 'utf8', windowsHide: true })
    const parsed = JSON.parse(text || '[]')
    return Array.isArray(parsed) ? parsed : [parsed]
  } catch (error) {
    return [{ snapshotError: String(error) }]
  }
}

export async function runCdpAssertionDiagnostic(attempt = 1) {
  const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const root = resolve(desktop, '../..')
  const evidenceDir = join(root, 'docs', 'evidence', 'ev12', 'canonical-harness-recovery', `diagnostic-${String(attempt).padStart(2, '0')}`)
  await mkdir(evidenceDir, { recursive: true })
  const timeline = []
  let phase = 'PREPARE'
  let app = null
  let closePromise = null
  let fatal = null
  let fatalResolve
  const fatalPromise = new Promise(resolveFatal => { fatalResolve = resolveFatal })
  const mark = (event, details = {}) => timeline.push({ at: new Date().toISOString(), event, phase, ...details })
  const captureFatal = error => {
    fatal = {
      name: error?.name ?? null,
      message: error?.message ?? String(error),
      stack: error?.stack ?? null,
      phase,
      electronAlive: app ? app.process.exitCode === null : null,
      electronPid: app?.process?.pid ?? null,
      processTree: descendantSnapshot(process.pid),
    }
    mark('UNCAUGHT_EXCEPTION_CAPTURED', { message: fatal.message })
    fatalResolve({ kind: 'FATAL' })
  }
  process.setUncaughtExceptionCaptureCallback(captureFatal)

  const operation = (async () => {
    const definition = EV12_NATIVE_SCENARIOS.find(value => value.id === 'export-import')
    const state = await createNativeScenarioState({ definition, attemptId: `cdp-assertion-diagnostic-${attempt}`, evidenceDir, desktop, environment: process.env })
    phase = 'CONNECT_TARGET_DISCOVERY_PAGE_ACQUISITION'
    mark('CANONICAL_LAUNCHER_CALL', { sequence: ['spawn Electron', 'discover DevTools websocket', 'chromium.connectOverCDP', 'acquire first context', 'acquire first page'] })
    app = await launchEv12ViaCdp(state.primary.launchConfiguration)
    mark('CANONICAL_LAUNCHER_RETURNED', { electronPid: app.process.pid, cdpEndpoint: app.endpoint })
    phase = 'READINESS_WAIT'
    await waitForDesktopReady(app)
    mark('NODUS_DESKTOP_READY_OBSERVED')
    phase = 'PAGE_ACQUISITION'
    const page = await app.firstWindow()
    mark('FIRST_WINDOW_ACQUIRED', { closed: page.isClosed() })
    phase = 'CLEANUP_DISCONNECT'
    mark('CANONICAL_CLOSE_CALLED')
    closePromise = app.close()
    await closePromise
    mark('CANONICAL_CLOSE_RESOLVED', { electronExitCode: app.process.exitCode })
    phase = 'POST_CLEANUP_SETTLE'
    await sleep(2_000)
    mark('POST_CLEANUP_SETTLE_COMPLETE', { electronExitCode: app.process.exitCode })
    return { kind: 'COMPLETE' }
  })()

  let operationError = null
  let outcome
  try {
    outcome = await Promise.race([operation, fatalPromise])
  } catch (error) {
    operationError = { name: error?.name ?? null, message: error?.message ?? String(error), stack: error?.stack ?? null, phase }
    outcome = { kind: 'REJECTION' }
  }

  if (outcome.kind === 'FATAL') await sleep(250)
  if (app && !closePromise) {
    phase = 'FAILURE_CLEANUP'
    mark('CANONICAL_CLOSE_CALLED_AFTER_FAILURE')
    closePromise = app.close()
    await closePromise.catch(error => mark('CANONICAL_CLOSE_REJECTED', { message: String(error) }))
  }
  await sleep(250)
  const logs = app?.logs?.() ?? operationError?.launchLog ?? { stdout: '', stderr: '' }
  const result = {
    status: fatal || operationError ? 'HARNESS_FAILURE' : 'NO_REPRODUCTION',
    classificatory: false,
    attempt,
    versions: { node: process.version, playwright: '1.63.0', electron: '44.2.0' },
    outcome,
    fatal,
    operationError,
    phaseAtEnd: phase,
    electron: { pid: app?.process?.pid ?? null, aliveAtEnd: app ? app.process.exitCode === null : null, exitCode: app?.process?.exitCode ?? null },
    timeline,
    logs,
    processTreeAtEnd: descendantSnapshot(process.pid),
  }
  await writeFile(join(evidenceDir, 'result.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8')
  process.setUncaughtExceptionCaptureCallback(null)
  process.stdout.write(`${JSON.stringify({ status: result.status, evidenceDir, fatalPhase: fatal?.phase ?? null, electronAliveOnFatal: fatal?.electronAlive ?? null })}\n`)
  return result
}

const attempt = Number.parseInt(process.argv[2] ?? '1', 10)
const result = await runCdpAssertionDiagnostic(Number.isFinite(attempt) ? attempt : 1)
if (result.status === 'HARNESS_FAILURE') process.exitCode = 1

/* global process, setTimeout */
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { EV12_PERFORMANCE_CONTRACT } from './ev12-performance-contract.mjs'
import { EV12_NATIVE_SCENARIOS, classifyNativeFailure, createNativeScenarioState, waitForDesktopReady } from './ev12-performance-native.mjs'
import { launchEv12ViaCdp } from './ev12-cdp-launch.mjs'

export const CANONICAL_STARTUP_LAUNCHER = launchEv12ViaCdp
const STATUS_DLL_NOT_FOUND = -1073741515

const sleep = milliseconds => new Promise(resolveSleep => setTimeout(resolveSleep, milliseconds))
const quote = value => /\s|"/u.test(value) ? `"${value.replaceAll('"', '\\"')}"` : value

function safeEnvironmentRecord(environment) {
  const keys = Object.keys(environment).sort()
  const permitted = keys.filter(key => /^(?:NODUS_|VITE_DEV_SERVER_URL$|ELECTRON_RUN_AS_NODE$|PATH$|PATHEXT$|PROCESSOR_ARCHITECTURE$|SYSTEMROOT$|TEMP$|TMP$)/iu.test(key))
  const values = Object.fromEntries(permitted.map(key => [key, /TOKEN|SECRET|PASSWORD|KEY/iu.test(key) ? '[REDACTED]' : environment[key]]))
  return { keys, values, sha256: createHash('sha256').update(keys.map(key => `${key}\u0000${environment[key] ?? ''}\n`).join('')).digest('hex') }
}

function processRole(row, electronPid) {
  if (row.processId === electronPid) return 'ELECTRON_MAIN'
  if (/--type=gpu-process/iu.test(row.commandLine ?? '')) return 'GPU'
  if (/--type=renderer/iu.test(row.commandLine ?? '')) return 'RENDERER'
  if (/--type=utility/iu.test(row.commandLine ?? '')) return 'UTILITY'
  if (/crashpad/iu.test(row.name ?? '')) return 'CRASHPAD'
  return 'OTHER'
}

async function startProcessMonitor({ desktop, evidenceFile }) {
  const script = join(desktop, 'scripts', 'monitor-ev12-process-tree.ps1')
  const stopFile = `${evidenceFile}.stop`
  const child = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', script, '-RootProcessId', String(process.pid), '-StopFile', stopFile, '-OutputFile', evidenceFile], { cwd: desktop, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
  let stderr = ''
  child.stderr.on('data', chunk => { stderr += String(chunk) })
  await sleep(100)
  if (child.exitCode !== null) throw new Error(`Process monitor failed to start: ${stderr}`)
  return async () => {
    await writeFile(stopFile, 'stop\n', 'utf8')
    const deadline = Date.now() + 10_000
    while (child.exitCode === null && Date.now() < deadline) await sleep(25)
    if (child.exitCode === null) child.kill()
    if (child.exitCode !== 0) throw new Error(`Process monitor exited ${child.exitCode}: ${stderr}`)
    return JSON.parse(await readFile(evidenceFile, 'utf8'))
  }
}

async function waitForExit(child, timeoutMs = 5_000) {
  const deadline = Date.now() + timeoutMs
  while (child && child.exitCode === null && Date.now() < deadline) await sleep(20)
  return child?.exitCode ?? null
}

export async function executeCanonicalStartupAttempt({ runNumber, evidenceDir, desktop, environment = process.env, launcher = CANONICAL_STARTUP_LAUNCHER, stateFactory = createNativeScenarioState }) {
  const runDir = join(evidenceDir, `run-${String(runNumber).padStart(2, '0')}`)
  await mkdir(runDir, { recursive: true })
  const definition = EV12_NATIVE_SCENARIOS.find(value => value.id === 'export-import')
  const state = await stateFactory({ definition, attemptId: `canonical-startup-${String(runNumber).padStart(2, '0')}`, evidenceDir: runDir, desktop, environment })
  const configuration = state.primary.launchConfiguration
  const startedAt = new Date().toISOString()
  const monitorFile = join(runDir, 'process-tree.json')
  let stopMonitor
  let app = null
  let page = null
  let launchError = null
  const pageErrors = []
  let ready = false
  let rendererAlive = false
  let exitCodeBeforeClose = null
  let exitCodeAfterClose = null
  try {
    stopMonitor = await startProcessMonitor({ desktop, evidenceFile: monitorFile })
    app = await launcher(configuration)
    await waitForDesktopReady(app)
    ready = true
    page = await app.firstWindow()
    page.on('pageerror', error => pageErrors.push(error.message))
    rendererAlive = !page.isClosed()
    exitCodeBeforeClose = app.process.exitCode
  } catch (error) {
    launchError = error
    exitCodeBeforeClose = app?.process?.exitCode ?? error?.launchProcess?.exitCode ?? null
  } finally {
    await app?.close().catch(() => undefined)
    exitCodeAfterClose = await waitForExit(app?.process)
  }
  const processTree = stopMonitor ? await stopMonitor() : { observedProcesses: [], aliveAfterStop: [], instrumentationUnavailable: true }
  const electronPid = app?.process?.pid ?? launchError?.launchProcess?.pid ?? processTree.observedProcesses.find(row => /electron\.exe$/iu.test(row.name ?? '') && !/--type=/iu.test(row.commandLine ?? ''))?.processId ?? null
  const processes = processTree.observedProcesses.map(row => ({ ...row, role: processRole(row, electronPid) }))
  const logs = app?.logs?.() ?? launchError?.launchLog ?? { stdout: '', stderr: String(launchError ?? '') }
  const gpuRows = processes.filter(row => row.role === 'GPU')
  const gpuExitMatches = [...logs.stderr.matchAll(/gpu[^\n]*(?:exited|gone|exit)[^\n]*?(-?\d+)/giu)].map(match => Number(match[1])).filter(Number.isFinite)
  const dllNotFound = logs.stderr.includes(String(STATUS_DLL_NOT_FOUND)) || /0xC0000135|STATUS_DLL_NOT_FOUND/iu.test(logs.stderr) || exitCodeBeforeClose === STATUS_DLL_NOT_FOUND
  const classifiedFailure = launchError ? classifyNativeFailure({ ...logs, exitCode: exitCodeBeforeClose }) ?? { code: 'STARTUP_FAILURE', detail: String(launchError) } : null
  const electronDescendants = new Set(processes.filter(row => row.processId === electronPid || row.parentProcessId === electronPid || ['GPU', 'RENDERER', 'UTILITY', 'CRASHPAD'].includes(row.role)).map(row => row.processId))
  const orphanPids = processTree.aliveAfterStop.filter(pid => electronDescendants.has(pid))
  const shutdownClean = app ? exitCodeAfterClose === 0 && orphanPids.length === 0 : false
  const result = {
    runNumber, startedAt, endedAt: new Date().toISOString(),
    parent: { command: [process.execPath, ...process.argv].map(quote).join(' '), pid: process.pid },
    electron: { command: [configuration.executablePath, '--remote-debugging-port=0', ...configuration.args].map(quote).join(' '), pid: electronPid, executablePath: configuration.executablePath, args: ['--remote-debugging-port=0', ...configuration.args], cwd: configuration.cwd, environment: safeEnvironmentRecord(configuration.env) },
    launch: app?.spec ?? launchError?.launchLog?.spec ?? null,
    timestamps: { startedAt, endedAt: new Date().toISOString() },
    cdp: { connected: Boolean(app?.endpoint), endpoint: app?.endpoint ?? null },
    ready, rendererAlive, pageErrors,
    gpu: { pids: gpuRows.map(row => row.processId), exits: gpuExitMatches, exitCount: gpuExitMatches.length, stateInvalidObserved: /GPU state invalid/iu.test(logs.stderr), remainedUsable: ready && gpuExitMatches.length === 0 },
    electronExit: { beforeClose: exitCodeBeforeClose, afterClose: exitCodeAfterClose },
    shutdown: { clean: shutdownClean, orphanPids },
    processes, logs,
    statusDllNotFound: dllNotFound,
    failure: classifiedFailure,
    error: launchError ? { message: String(launchError), stack: launchError.stack } : null,
  }
  await writeFile(join(runDir, 'result.json'), `${JSON.stringify(result, null, 2)}\n`, 'utf8')
  return result
}

export function classifyControl(runs, hostInvalid = false) {
  if (hostInvalid) return 'D. HOST INVALID'
  if (runs.length === 5 && runs.every(run => run.ready && run.rendererAlive && run.gpu.exitCount === 0 && run.shutdown.clean)) return 'A. CANONICAL STARTUP STABLE'
  if (runs.some(run => run.ready) && runs.some(run => !run.ready || !run.shutdown.clean || run.gpu.exitCount > 0)) return 'B. CANONICAL STARTUP INTERMITTENT'
  return 'C. CANONICAL STARTUP BLOCKED'
}

export async function runCanonicalStartupControl() {
  const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const root = resolve(desktop, '../..')
  const evidenceDir = join(root, EV12_PERFORMANCE_CONTRACT.evidenceRoot, '..', 'canonical-native-startup-control')
  await mkdir(evidenceDir, { recursive: true })
  const runs = []
  let hostInvalid = false
  for (let runNumber = 1; runNumber <= 5; runNumber += 1) {
    try {
      const run = await executeCanonicalStartupAttempt({ runNumber, evidenceDir, desktop })
      runs.push(run)
      process.stdout.write(`${JSON.stringify({ run: runNumber, ready: run.ready, gpuExits: run.gpu.exitCount, statusDllNotFound: run.statusDllNotFound, shutdownClean: run.shutdown.clean })}\n`)
      if (runs.filter(value => value.statusDllNotFound).length >= 2) break
    } catch (error) {
      hostInvalid = /Process monitor failed to start|spawn/iu.test(String(error))
      runs.push({ runNumber, ready: false, rendererAlive: false, gpu: { exitCount: 0 }, shutdown: { clean: false, orphanPids: [] }, statusDllNotFound: false, harnessError: String(error) })
      if (hostInvalid) break
    }
  }
  const classification = classifyControl(runs, hostInvalid)
  const summary = {
    status: classification.startsWith('A.') ? 'PASS' : 'FAIL',
    classificatory: false,
    gate: 'EV12 CANONICAL NATIVE STARTUP CONTROL',
    createdAt: new Date().toISOString(),
    runs: runs.length,
    readyCount: runs.filter(run => run.ready).length,
    failCount: runs.filter(run => !run.ready || !run.shutdown?.clean || run.gpu?.exitCount > 0).length,
    gpuExitCount: runs.reduce((sum, run) => sum + (run.gpu?.exitCount ?? 0), 0),
    statusDllNotFoundCount: runs.filter(run => run.statusDllNotFound).length,
    cdpResults: runs.map(run => run.cdp?.connected ?? false),
    shutdownResults: runs.map(run => run.shutdown?.clean ?? false),
    orphanProcessResults: runs.map(run => run.shutdown?.orphanPids ?? []),
    classification,
    nextAllowedAction: classification.startsWith('A.') ? 'Native functional certification MAY be attempted after explicit human decision; not started.' : classification.startsWith('D.') ? 'Stop on invalid host.' : 'EV12 native certification remains blocked; do not run functional acceptance.',
    ev12: 'FAIL / PENDING CERTIFICATION', ev13: 'NOT STARTED', ev14: 'NOT STARTED',
    runResults: runs.map(run => ({ runNumber: run.runNumber, ready: run.ready, rendererAlive: run.rendererAlive, gpu: run.gpu, electronExit: run.electronExit, shutdown: run.shutdown, statusDllNotFound: run.statusDllNotFound, failure: run.failure, error: run.error ?? run.harnessError ?? null })),
  }
  await writeFile(join(evidenceDir, 'result.json'), `${JSON.stringify(summary, null, 2)}\n`, 'utf8')
  process.stdout.write(`${JSON.stringify(summary)}\n`)
  return summary
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await runCanonicalStartupControl()
  if (result.status !== 'PASS') process.exitCode = 1
}

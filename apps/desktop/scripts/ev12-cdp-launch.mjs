/* global clearTimeout, setTimeout */
import { spawn } from 'node:child_process'
import { chromium } from 'playwright'

function timeoutResult() {
  return {
    processExitEventObserved: false,
    exitCodeObserved: false,
    exitCode: null,
    exitSignalObserved: false,
    signalCode: null,
    exitObservedAt: null,
    observationTimedOut: true,
  }
}

export function createProcessExitObserver(child) {
  let observation = null
  const exitPromise = new Promise(resolveExit => {
    child.once('exit', (exitCode, signalCode) => {
      observation = {
        processExitEventObserved: true,
        exitCodeObserved: Number.isInteger(exitCode),
        exitCode: Number.isInteger(exitCode) ? exitCode : null,
        exitSignalObserved: signalCode !== null && signalCode !== undefined,
        signalCode: signalCode ?? null,
        exitObservedAt: new Date().toISOString(),
        observationTimedOut: false,
      }
      resolveExit(observation)
    })
  })
  return {
    current: () => observation,
    wait: async timeoutMs => {
      if (observation) return observation
      let deadline
      const timedOut = new Promise(resolveTimeout => { deadline = setTimeout(() => resolveTimeout(timeoutResult()), timeoutMs) })
      const result = await Promise.race([exitPromise, timedOut])
      clearTimeout(deadline)
      return result
    },
  }
}

export async function requestObservedShutdown({ child, exitObserver, page, browser, timeoutMs = 5_000 }) {
  const shutdownRequestedAt = new Date().toISOString()
  const exitObservedBeforeShutdownRequest = exitObserver.current() !== null
  let shutdownRequested = false
  let shutdownRequestError = null
  let browserCleanupError = null
  let forcedTermination = false
  try {
    if (!page?.isClosed?.()) {
      shutdownRequested = true
      await page.close({ runBeforeUnload: true })
    }
  } catch (error) { shutdownRequestError = String(error) }

  let exit = await exitObserver.wait(timeoutMs)
  const observationTimedOut = exit.observationTimedOut === true
  if (!exit.processExitEventObserved && child.exitCode === null) {
    forcedTermination = true
    child.kill()
    exit = await exitObserver.wait(timeoutMs)
  }
  try { await browser.close() } catch (error) { browserCleanupError = String(error) }
  const cleanupComplete = exit.processExitEventObserved === true && browserCleanupError === null
  return {
    shutdownRequested,
    shutdownRequestedAt,
    exitObservedBeforeShutdownRequest,
    shutdownRequestError,
    ...exit,
    observationTimedOut,
    forcedTermination,
    browserCleanupError,
    cleanupComplete,
    cleanShutdownProven: shutdownRequested === true
      && exitObservedBeforeShutdownRequest === false
      && exit.processExitEventObserved === true
      && exit.exitCodeObserved === true
      && exit.exitCode === 0
      && exit.exitSignalObserved === false
      && observationTimedOut === false
      && forcedTermination === false
      && shutdownRequestError === null,
  }
}

export function createEv12CdpLaunchSpec(configuration) {
  return {
    executablePath: configuration.executablePath,
    args: ['--remote-debugging-port=0', ...configuration.args],
    cwd: configuration.cwd,
    env: configuration.env,
    gpuMode: 'PRODUCT_DEFAULT',
    instrumentation: 'RENDERER_CDP_ONLY',
  }
}

export async function launchEv12ViaCdp(configuration, timeoutMs = 60_000) {
  const spec = createEv12CdpLaunchSpec(configuration)
  let stdout = ''; let stderr = ''
  const child = spawn(spec.executablePath, spec.args, { cwd: spec.cwd, env: spec.env, windowsHide: true })
  const exitObserver = createProcessExitObserver(child)
  child.stdout.on('data', chunk => { stdout += String(chunk) })
  child.stderr.on('data', chunk => { stderr += String(chunk) })
  try {
    const endpoint = await new Promise((resolveEndpoint, reject) => {
      const deadline = setTimeout(() => reject(new Error(`CDP endpoint timeout\n${stderr}`)), timeoutMs)
      const inspect = () => {
        const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/u)
        if (match) { clearTimeout(deadline); resolveEndpoint(match[1]) }
      }
      child.stderr.on('data', inspect)
      child.once('exit', code => { clearTimeout(deadline); reject(new Error(`Electron exited ${code}\n${stderr}`)) })
    })
    const browser = await chromium.connectOverCDP(endpoint, { timeout: timeoutMs })
    const context = browser.contexts()[0]
    if (!context) throw new Error('Electron renderer context missing')
    const page = context.pages()[0] ?? await context.waitForEvent('page', { timeout: timeoutMs })
    return {
      firstWindow: async () => page,
      close: async () => requestObservedShutdown({ child, exitObserver, page, browser }),
      process: child,
      logs: () => ({ stdout, stderr }),
      endpoint,
      spec,
    }
  } catch (error) {
    let exit = exitObserver.current()
    let forcedTermination = false
    if (!exit && child.exitCode === null) {
      forcedTermination = true
      child.kill()
    }
    if (!exit) exit = await exitObserver.wait(5_000)
    error.launchLog = { stdout, stderr, spec }
    error.launchProcess = { pid: child.pid, exitCode: exit.exitCode, signalCode: exit.signalCode }
    error.launchLifecycle = { ...exit, forcedTermination, cleanShutdownProven: false }
    throw error
  }
}

/* global setTimeout */
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { performance } from 'node:perf_hooks'

const sleep = milliseconds => new Promise(resolveSleep => setTimeout(resolveSleep, milliseconds))

function sameRendererUrl(actual, expected) {
  if (!actual || !expected) return false
  try {
    return decodeURIComponent(new URL(actual).href).toLowerCase() === decodeURIComponent(new URL(expected).href).toLowerCase()
  } catch {
    return false
  }
}

function falseRendererState(error) {
  return {
    domReadyState: null,
    runtimeName: null,
    preloadReady: false,
    appShellReady: false,
    interactionSurfaceReady: false,
    navigationIpcReady: false,
    navigationSnapshotShape: { projects: false, sessions: false, preferences: false },
    navigationError: error,
  }
}

export function expectedNativeRendererUrl(desktop) {
  return pathToFileURL(join(desktop, 'dist', 'index.html')).href
}

export async function inspectNativeReadiness(app, { expectedRendererUrl }) {
  const observedAt = new Date().toISOString()
  let page = null
  let renderer = falseRendererState(null)
  let rendererUrl = null
  let rendererClosed = true
  try {
    page = await app.firstWindow()
    rendererClosed = !page || page.isClosed()
    rendererUrl = page?.url?.() ?? null
    if (!rendererClosed) {
      renderer = await page.evaluate(async () => {
        const bridge = window.nodus
        const preloadReady = bridge?.runtime?.appName === 'Nodus' && typeof bridge.navigation?.snapshot === 'function'
        let snapshot = null
        let navigationError = null
        if (preloadReady) {
          try {
            snapshot = await bridge.navigation.snapshot()
          } catch (error) {
            navigationError = error instanceof Error ? error.message : String(error)
          }
        }
        const snapshotObject = snapshot && typeof snapshot === 'object' ? snapshot : null
        const shape = {
          projects: Array.isArray(snapshotObject?.projects),
          sessions: Array.isArray(snapshotObject?.sessions),
          preferences: Boolean(snapshotObject?.preferences && typeof snapshotObject.preferences === 'object'),
        }
        return {
          domReadyState: document.readyState,
          runtimeName: bridge?.runtime?.appName ?? null,
          preloadReady,
          appShellReady: Boolean(document.querySelector('main.workspace-shell')),
          interactionSurfaceReady: Boolean(document.querySelector('.project-header button[aria-label="Permission Center"]')),
          navigationIpcReady: shape.projects && shape.sessions && shape.preferences,
          navigationSnapshotShape: shape,
          navigationError,
        }
      })
    }
  } catch (error) {
    renderer = falseRendererState(error instanceof Error ? error.message : String(error))
  }

  const requiredComponents = {
    cdpConnected: Boolean(app.endpoint),
    mainProcessAlive: app.process?.exitCode === null,
    rendererMainFrameComplete: !rendererClosed && sameRendererUrl(rendererUrl, expectedRendererUrl) && renderer.domReadyState === 'complete',
    preloadReady: renderer.preloadReady === true,
    appShellReady: renderer.appShellReady === true,
    interactionSurfaceReady: renderer.interactionSurfaceReady === true,
    navigationIpcReady: renderer.navigationIpcReady === true,
  }
  return {
    observedAt,
    oracle: 'EV12_COMPOSITE_EXISTING_ORACLE_V1',
    expectedRendererUrl,
    rendererUrl,
    rendererClosed,
    requiredComponents,
    renderer,
    oracleReady: Object.values(requiredComponents).every(Boolean),
  }
}

function readinessError(message, code, observation, logs) {
  return Object.assign(new Error(message), { code, readinessObservation: observation, launchLog: logs })
}

export async function waitForNativeReadiness(app, {
  desktop = null,
  expectedRendererUrl = desktop ? expectedNativeRendererUrl(desktop) : null,
  timeoutMs = 60_000,
  pollIntervalMs = 25,
} = {}) {
  if (!expectedRendererUrl) throw new Error('Expected renderer URL or desktop path is required')
  const started = performance.now()
  let observation = await inspectNativeReadiness(app, { expectedRendererUrl })
  while (!observation.oracleReady && performance.now() - started < timeoutMs) {
    const logs = app.logs?.() ?? { stdout: '', stderr: '' }
    if (/0xC0000135|-1073741515|STATUS_DLL_NOT_FOUND/iu.test(`${logs.stdout}\n${logs.stderr}`)) {
      throw readinessError('Native readiness stopped by 0xC0000135 / STATUS_DLL_NOT_FOUND', 'EV12_GPU_FATAL', observation, logs)
    }
    if (app.process?.exitCode !== null) {
      throw readinessError(`Electron exited before native readiness (${app.process?.exitCode})`, 'EV12_ELECTRON_EXIT', observation, logs)
    }
    await sleep(pollIntervalMs)
    observation = await inspectNativeReadiness(app, { expectedRendererUrl })
  }
  if (observation.oracleReady) return observation
  throw readinessError('EV12 native readiness oracle timeout', 'EV12_NATIVE_READINESS_TIMEOUT', observation, app.logs?.() ?? { stdout: '', stderr: '' })
}

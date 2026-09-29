import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

import { buildAttemptEnvironment } from './ev12-performance-native.mjs'
import { inspectNativeReadiness, waitForNativeReadiness } from './ev12-native-readiness-oracle.mjs'

function pageWith(overrides = {}) {
  let evaluations = 0
  return {
    isClosed: () => false,
    url: () => 'file:///C:/desktop/dist/index.html',
    evaluate: async () => {
      evaluations += 1
      return {
        domReadyState: 'complete',
        runtimeName: 'Nodus',
        preloadReady: true,
        appShellReady: true,
        interactionSurfaceReady: true,
        navigationIpcReady: true,
        navigationSnapshotShape: { projects: true, sessions: true, preferences: true },
        navigationError: null,
        ...overrides,
      }
    },
    evaluations: () => evaluations,
  }
}

function appWith(page, overrides = {}) {
  let closes = 0
  return {
    endpoint: 'ws://127.0.0.1/devtools/browser/test',
    process: { exitCode: null },
    firstWindow: async () => page,
    logs: () => ({ stdout: '', stderr: '' }),
    close: async () => { closes += 1 },
    closes: () => closes,
    ...overrides,
  }
}

test('composite oracle proves normal renderer boot plus existing navigation IPC', async () => {
  const observation = await inspectNativeReadiness(appWith(pageWith()), { expectedRendererUrl: 'file:///C:/desktop/dist/index.html' })
  assert.equal(observation.oracleReady, true)
  assert.deepEqual(observation.requiredComponents, {
    cdpConnected: true,
    mainProcessAlive: true,
    rendererMainFrameComplete: true,
    preloadReady: true,
    appShellReady: true,
    interactionSurfaceReady: true,
    navigationIpcReady: true,
  })
})

test('oracle does not pass before renderer boot', async () => {
  const observation = await inspectNativeReadiness(appWith(pageWith({ domReadyState: 'loading' })), { expectedRendererUrl: 'file:///C:/desktop/dist/index.html' })
  assert.equal(observation.oracleReady, false)
  assert.equal(observation.requiredComponents.rendererMainFrameComplete, false)
})

test('oracle fails when shell, interaction surface, or navigation IPC is absent', async () => {
  for (const missing of [
    { appShellReady: false },
    { interactionSurfaceReady: false },
    { navigationIpcReady: false, navigationError: 'IPC rejected' },
  ]) {
    const observation = await inspectNativeReadiness(appWith(pageWith(missing)), { expectedRendererUrl: 'file:///C:/desktop/dist/index.html' })
    assert.equal(observation.oracleReady, false)
  }
})

test('waiter is condition-driven, preserves the app lifecycle, and retains timeout evidence', async () => {
  const page = pageWith({ appShellReady: false })
  const app = appWith(page)
  await assert.rejects(
    waitForNativeReadiness(app, { expectedRendererUrl: 'file:///C:/desktop/dist/index.html', timeoutMs: 5, pollIntervalMs: 1 }),
    error => {
      assert.equal(error.code, 'EV12_NATIVE_READINESS_TIMEOUT')
      assert.equal(error.readinessObservation.oracleReady, false)
      return true
    },
  )
  assert.equal(app.closes(), 0)
  assert.ok(page.evaluations() >= 1)
})

test('normal certification environment does not enable smoke lifecycle', () => {
  const environment = buildAttemptEnvironment({ base: { NODUS_SMOKE_TEST: '1' }, databasePath: 'db', exportPath: 'out', importPath: 'in', workspacePath: 'workspace' })
  assert.equal(environment.NODUS_SMOKE_TEST, '')
})

test('oracle source contains no GPU workaround or app termination', async () => {
  const source = await readFile(new URL('./ev12-native-readiness-oracle.mjs', import.meta.url), 'utf8')
  assert.doesNotMatch(source, /disableHardwareAcceleration|--disable-gpu|--disable-gpu-compositing|--disable-software-rasterizer/u)
  assert.doesNotMatch(source, /NODUS_SMOKE_TEST\s*=\s*['"]1|\.close\(|\.kill\(|app\.quit/u)
})

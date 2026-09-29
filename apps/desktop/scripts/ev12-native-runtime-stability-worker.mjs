/* global document, process */
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { runStartupWorkerAttempt, writeDurableParentResult } from './ev12-canonical-harness-recovery.mjs'
import { waitForNativeReadiness } from './ev12-native-readiness-oracle.mjs'
import { createNativeScenarioState, EV12_NATIVE_SCENARIOS } from './ev12-performance-native.mjs'

const artifactFile = process.argv[2]
const runId = process.argv[3]
if (!artifactFile || !runId) throw new Error('Worker artifact file and run id are required')
const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const minimalFixture = join(desktop, 'fixtures', 'ev12-minimal-electron')
const matrix = runId.startsWith('minimal-') ? 'MINIMAL' : 'NODUS'
let temporaryRoot = null

async function minimalStateFactory({ environment }) {
  temporaryRoot = await mkdtemp(join(tmpdir(), 'nodus-ev12-minimal-'))
  const env = { ...environment, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '' }
  delete env.ELECTRON_RUN_AS_NODE
  return {
    temporaryRoot,
    primary: {
      launchConfiguration: {
        executablePath: join(desktop, 'node_modules', 'electron', 'dist', 'electron.exe'),
        args: [minimalFixture, `--user-data-dir=${join(temporaryRoot, 'profile')}`],
        cwd: temporaryRoot,
        env,
        timeout: 60_000,
      },
    },
  }
}

async function nodusStateFactory(input) {
  const definition = EV12_NATIVE_SCENARIOS.find(value => value.id === 'export-import')
  const state = await createNativeScenarioState({ ...input, definition })
  temporaryRoot = state.temporaryRoot
  return state
}

async function waitForMinimalReadiness(app) {
  const page = await app.firstWindow()
  await page.waitForFunction(() => document.body?.dataset?.ev12MinimalReady === 'true', null, { timeout: 60_000 })
  if (app.process.exitCode !== null) throw new Error(`Minimal Electron exited before readiness (${app.process.exitCode})`)
  return {
    oracle: 'MINIMAL_ELECTRON_READY_V1',
    oracleReady: true,
    requiredComponents: { cdpConnected: Boolean(app.endpoint), mainProcessAlive: app.process.exitCode === null, rendererReady: true },
  }
}

await mkdir(dirname(artifactFile), { recursive: true })
const result = await runStartupWorkerAttempt({
  desktop,
  evidenceDir: dirname(artifactFile),
  runId,
  stateFactory: matrix === 'MINIMAL' ? minimalStateFactory : nodusStateFactory,
  waitReady: matrix === 'MINIMAL' ? waitForMinimalReadiness : app => waitForNativeReadiness(app, { desktop }),
})
let fixtureCleanup = { attempted: Boolean(temporaryRoot), removed: false, path: temporaryRoot, error: null }
if (temporaryRoot) {
  try {
    await rm(temporaryRoot, { recursive: true, force: true, maxRetries: 0 })
    fixtureCleanup.removed = true
  } catch (error) { fixtureCleanup.error = String(error) }
}
const output = { ...result, matrix, fixtureCleanup }
await writeDurableParentResult(artifactFile, output)
process.stdout.write(`${JSON.stringify({ status: output.status, matrix, artifactFile })}\n`)
if (!['READY', 'STARTUP_FAILURE'].includes(output.status)) process.exitCode = 1

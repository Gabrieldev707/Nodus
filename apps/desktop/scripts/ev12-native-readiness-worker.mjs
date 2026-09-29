/* global process */
import { mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { runStartupWorkerAttempt, writeDurableParentResult } from './ev12-canonical-harness-recovery.mjs'
import { waitForNativeReadiness } from './ev12-native-readiness-oracle.mjs'

const artifactFile = process.argv[2]
const runId = process.argv[3] ?? 'single-native-readiness-validation'
if (!artifactFile) throw new Error('Worker artifact path is required')
const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
await mkdir(dirname(artifactFile), { recursive: true })
const result = await runStartupWorkerAttempt({
  desktop,
  evidenceDir: dirname(artifactFile),
  runId,
  waitReady: app => waitForNativeReadiness(app, { desktop }),
})
await writeDurableParentResult(artifactFile, result)
process.stdout.write(`${JSON.stringify({ status: result.status, oracleReady: result.readinessObservation?.oracleReady ?? false, artifactFile })}\n`)
if (!['READY', 'STARTUP_FAILURE'].includes(result.status)) process.exitCode = 1

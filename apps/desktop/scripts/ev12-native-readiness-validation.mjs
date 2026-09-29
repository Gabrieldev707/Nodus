/* global process */
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { runIsolatedAttempt } from './ev12-canonical-harness-recovery.mjs'

export async function runSingleNativeReadinessValidation() {
  const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const root = resolve(desktop, '../..')
  const evidenceDir = join(root, 'docs', 'evidence', 'ev12', 'native-readiness-oracle', 'single-native-validation')
  return runIsolatedAttempt({
    evidenceDir,
    runId: 'single-native-readiness-validation',
    workerScriptName: 'ev12-native-readiness-worker.mjs',
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const result = await runSingleNativeReadinessValidation()
  if (result.status !== 'READY' || result.readinessObservation?.oracleReady !== true) process.exitCode = 1
}

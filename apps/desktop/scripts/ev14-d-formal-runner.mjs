/* global process, console */
import { spawn } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { createFormalEvidence } from './ev14-d-evidence.mjs'
import { createPerf01Adapter } from './ev14-d-perf01-adapter.mjs'
import { launchD02RendererCell } from './ev14-d-renderer-fixture.mjs'
import { createEv4Adapter } from './ev14-d-ev4-adapter.mjs'
import { runFormalCore } from './ev14-d-formal-core.mjs'
import { hashBytes, safeIdentity } from './ev14-d-contract.mjs'
import { qualifyFormalEnvironment } from './ev14-d-formal-environment.mjs'
import { boundedOperation, verifyToolingManifest } from './ev14-d-formal-core.mjs'
import { mkdir, open } from 'node:fs/promises'
import { assertChildBinding, boundIdentity, hostIdentity, persistHostBinding, readPhysicalHostMetadata, verifyPersistedBinding } from './ev14-d-host-identity.mjs'

const repo = resolve(import.meta.dirname, '../../..')
const collector = resolve(repo, 'apps/desktop/scripts/ev14-d-host-gate.ps1')

export async function prepareFormalExecution({ manifest, manifestHash, qualify = qualifyFormalEnvironment, create = createFormalEvidence, seriesId, root = repo, qualification = false, metadataReader = readPhysicalHostMetadata }) {
  await verifyToolingManifest(root, manifest)
  if (hashBytes(JSON.stringify(manifest)) !== manifestHash) throw new Error('APPROVED_MANIFEST_HASH_MISMATCH')
  const environment = await qualify({ root, manifest })
  let binding = null, sink = null
  if (seriesId) {
    const metadata = await metadataReader(root, environment)
    if (['4.2', '4.3'].includes(manifest.version) && hostIdentity(metadata).HOST_ID !== manifest.hostId) throw new Error('HOST_ID_UNQUALIFIED:MANIFEST_HOST')
    binding = await persistHostBinding({ root, seriesId, metadata, manifestHash, headCommit: environment.child.head,
      purpose: qualification ? 'TOOLING_QUALIFICATION' : 'FORMAL_ACCEPTANCE' })
    sink = await create({ repo: root, seriesId, manifestHash, binding, qualification })
  }
  return { environment, sink, binding }
}

export function createFormalHostDriver(environment, { environmentOnly = false, binding } = {}) {
  if (!environment?.env || !environment?.powershell) throw new Error('BLOCKED_BY_METHOD:ENVIRONMENT_NOT_QUALIFIED')
  let child = null, closePromise = null
  return {
    async run({ seriesId, signal }) {
      await verifyPersistedBinding(repo, binding)
      assertChildBinding({ ...boundIdentity(binding), FORMAL_SERIES_ID: seriesId, HEAD_COMMIT: environment.child.head }, binding)
      const childEnv = { ...environment.env, NODUS_EV14_SERIES_BINDING: JSON.stringify(binding) }
      const campaignId = `ev14-d-host-${safeIdentity(seriesId)}`
      const directory = resolve(repo, 'docs/evidence/ev14/performance', campaignId)
      const args = ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', collector,
        '-CampaignId', campaignId, '-Mode', environmentOnly ? 'TOOLING_QUALIFICATION' : 'FORMAL',
        ...(environmentOnly ? ['-EnvironmentOnly'] : [])]
      child = spawn(environment.powershell, args, { cwd: repo, env: childEnv, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
      let stdout = '', stderr = ''
      child.stdout.on('data', chunk => { stdout += chunk.toString() })
      child.stderr.on('data', chunk => { stderr += chunk.toString() })
      const abort = () => child?.kill()
      signal?.addEventListener('abort', abort, { once: true })
      closePromise = new Promise((resolveExit, reject) => { child.once('error', reject); child.once('close', resolveExit) })
      const exitCode = await closePromise
      signal?.removeEventListener('abort', abort)
      child = null
      closePromise = null
      if (environmentOnly) {
        if (exitCode !== 0) throw new Error('ENVIRONMENT_SANITY_CHILD_FAILED')
        const receipt = JSON.parse(await readFile(resolve(directory, 'environment-summary.json'), 'utf8'))
        assertChildBinding(receipt, binding)
        if (receipt.status !== 'QUALIFIED' || receipt.hostSampleStarted !== false || receipt.pathHash !== environment.child.pathHash) throw new Error('ENVIRONMENT_SANITY_UNQUALIFIED')
        return { status: 'QUALIFIED', output: directory, receipt }
      }
      let summary
      try { summary = JSON.parse(await readFile(resolve(directory, 'summary.json'), 'utf8')) }
      catch { return { ...boundIdentity(binding), status: 'BLOCKED', reason: 'HOST_SUMMARY_UNAVAILABLE', exitCode, stderr, output: directory } }
      assertChildBinding(summary, binding)
      const samples = []
      for (const id of summary.sampleIds ?? []) {
        try { const sample = JSON.parse(await readFile(resolve(directory, `host-sample-${id}.json`), 'utf8')); assertChildBinding(sample, binding); samples.push(sample) }
        catch { return { ...boundIdentity(binding), status: 'BLOCKED', reason: 'HOST_SAMPLE_UNAVAILABLE', exitCode, output: directory, summary, samples } }
      }
      const status = exitCode === 0 && summary.status === 'FORMAL_HOST_GATE_PASS' && samples.length === 2 && samples.every(sample => sample.result === 'PASS') ? 'PASS'
        : summary.status === 'FORMAL_HOST_GATE_FAIL' ? 'FAIL' : 'BLOCKED'
      return { ...boundIdentity(binding), status, exitCode, output: directory, summary, samples, collectorStdout: stdout.trim().split(/\r?\n/).at(-1) ?? '' }
    },
    async cancel() {
      if (!child) return
      const owned = child, closing = closePromise
      owned.kill()
      if (closing) await closing.catch(() => {})
      if (child === owned) child = null
      closePromise = null
    },
  }
}

async function main() {
  // Deliberately explicit entry point. This file is safe to import for tooling tests.
  const args = process.argv.slice(2)
  if (args.length !== 6 || !['--formal-series', '--qualify-host-identity'].includes(args[0]) || args[2] !== '--manifest' || args[4] !== '--approved-manifest-hash') {
    throw new Error('EV14_D_FORMAL_REQUIRES_EXPLICIT_SERIES_AND_APPROVED_MANIFEST')
  }
  const seriesId = safeIdentity(args[1])
  const manifestPath = resolve(repo, args[3])
  if (!manifestPath.startsWith(repo + '\\') && !manifestPath.startsWith(repo + '/')) throw new Error('MANIFEST_OUTSIDE_WORKSPACE')
  const manifestBytes = await readFile(manifestPath)
  const manifestHash = hashBytes(manifestBytes)
  if (manifestHash !== args[5]) throw new Error('APPROVED_MANIFEST_HASH_MISMATCH')
  const manifest = JSON.parse(manifestBytes.toString('utf8'))
  const environmentOnly = args[0] === '--qualify-host-identity'
  if (!['4.2', '4.3'].includes(manifest.version)) throw new Error('PROSPECTIVE_HOST_BINDING_REQUIRES_V4_2_OR_V4_3')
  const { environment, sink, binding } = await prepareFormalExecution({ manifest, manifestHash, seriesId, qualification: environmentOnly })
  // The renderer and native adapters also inherit this exact qualified snapshot.
  Object.assign(process.env, environment.env)
  if (environmentOnly) {
    const driver = createFormalHostDriver(environment, { environmentOnly: true, binding })
    const result = await boundedOperation(signal => driver.run({ seriesId, signal }), { timeoutMs: 60000, cancel: driver.cancel })
    await sink.append({ kind: 'PRE_HOST_BOUNDARY', ...boundIdentity(binding), state: 'QUALIFIED', detail: { synthetic: true, hostSampleStarted: false } })
    await sink.seal({ status: 'QUALIFIED_SANITY' })
    const summary = { ...boundIdentity(binding), EVIDENCE_PURPOSE: 'TOOLING_QUALIFICATION', CLASSIFICATION: 'NON_ACCEPTANCE', qualificationId: seriesId, manifestHash, hostId: binding.HOST_ID, status: result.status,
      parentPathHash: environment.parentPathHash, registeredPathHashes: environment.registeredPathHashes,
      parentEnvironment: 'QUALIFIED', childEnvironment: result.receipt, preHostBoundaryReached: true, hostSampleStarted: false, formalSeriesCreated: false, timestamp: new Date().toISOString() }
    const directory = resolve(repo, 'docs/evidence/ev14/v4/environment', seriesId)
    await mkdir(directory, { recursive: true })
    const handle = await open(resolve(directory, 'summary.json'), 'wx')
    try { await handle.writeFile(JSON.stringify(summary, null, 2) + '\n'); await handle.sync() } finally { await handle.close() }
    console.log(JSON.stringify({ status: result.status, qualificationId: seriesId, preHostBoundaryReached: true, hostSampleStarted: false, formalSeriesCreated: false, evidence: directory }))
    return
  }
  const result = await runFormalCore({ seriesId, root: repo, manifest, manifestHash, sink,
    host: createFormalHostDriver(environment, { binding }), perf: createPerf01Adapter({ launchCell: launchD02RendererCell, binding }),
    ev4: createEv4Adapter({ repo, seriesRoot: sink.root, seriesId, binding }) })
  console.log(JSON.stringify({ ...boundIdentity(binding), seriesId, evidence: sink.root, ...result }))
  if (result.state !== 'COMPLETE') process.exitCode = result.state === 'FAILED' ? 1 : 2
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) await main()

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

const repo = resolve(import.meta.dirname, '../../..')
const collector = resolve(repo, 'apps/desktop/scripts/ev14-d-host-gate.ps1')

export function createFormalHostDriver() {
  let child = null, closePromise = null
  return {
    async run({ seriesId, signal }) {
      const campaignId = `ev14-d-host-${safeIdentity(seriesId)}`
      const directory = resolve(repo, 'docs/evidence/ev14/performance', campaignId)
      const args = ['-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', collector,
        '-CampaignId', campaignId, '-Mode', 'FORMAL']
      child = spawn('powershell.exe', args, { cwd: repo, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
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
      let summary
      try { summary = JSON.parse(await readFile(resolve(directory, 'summary.json'), 'utf8')) }
      catch { return { status: 'BLOCKED', reason: 'HOST_SUMMARY_UNAVAILABLE', exitCode, stderr, output: directory } }
      const samples = []
      for (const id of summary.sampleIds ?? []) {
        try { samples.push(JSON.parse(await readFile(resolve(directory, `host-sample-${id}.json`), 'utf8'))) }
        catch { return { status: 'BLOCKED', reason: 'HOST_SAMPLE_UNAVAILABLE', exitCode, output: directory, summary, samples } }
      }
      const status = exitCode === 0 && summary.status === 'FORMAL_HOST_GATE_PASS' && samples.length === 2 && samples.every(sample => sample.result === 'PASS') ? 'PASS'
        : summary.status === 'FORMAL_HOST_GATE_FAIL' ? 'FAIL' : 'BLOCKED'
      return { status, exitCode, output: directory, summary, samples, collectorStdout: stdout.trim().split(/\r?\n/).at(-1) ?? '' }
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
  if (args.length !== 6 || args[0] !== '--formal-series' || args[2] !== '--manifest' || args[4] !== '--approved-manifest-hash') {
    throw new Error('EV14_D_FORMAL_REQUIRES_EXPLICIT_SERIES_AND_APPROVED_MANIFEST')
  }
  const seriesId = safeIdentity(args[1])
  const manifestPath = resolve(repo, args[3])
  if (!manifestPath.startsWith(repo + '\\') && !manifestPath.startsWith(repo + '/')) throw new Error('MANIFEST_OUTSIDE_WORKSPACE')
  const manifestBytes = await readFile(manifestPath)
  const manifestHash = hashBytes(manifestBytes)
  if (manifestHash !== args[5]) throw new Error('APPROVED_MANIFEST_HASH_MISMATCH')
  const manifest = JSON.parse(manifestBytes.toString('utf8'))
  const sink = await createFormalEvidence({ repo, seriesId, manifestHash })
  const result = await runFormalCore({ seriesId, root: repo, manifest, manifestHash, sink,
    host: createFormalHostDriver(), perf: createPerf01Adapter({ launchCell: launchD02RendererCell }),
    ev4: createEv4Adapter({ repo, seriesRoot: sink.root, seriesId }) })
  console.log(JSON.stringify({ seriesId, evidence: sink.root, ...result }))
  if (result.state !== 'COMPLETE') process.exitCode = result.state === 'FAILED' ? 1 : 2
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(import.meta.filename)) await main()

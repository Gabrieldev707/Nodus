import { createHash } from 'node:crypto'
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { qualifyWorkload, qualifyHostGate, runPerf01Cell, ingestCriterionResult, observeOpening } from './ev14-methods.ts'

// Deliberately no browser, Electron, shell/PTY, provider or real host sampler.
// This is NOT an acceptance executable; only synthetic methodology sanity.
if (process.argv.slice(2).join(' ') !== '--sanity-only') throw new Error('Only --sanity-only is authorized; acceptance is unavailable')
const root = resolve(fileURLToPath(new URL('../../..', import.meta.url)))
const purpose = 'NON_ACCEPTANCE / HARNESS_SANITY_ONLY'
const evidence = ingestCriterionResult('HARNESS-SANITY', 'SYNTHETIC', { origin: 'SYNTHETIC', evidenceClass: 'STATIC', purpose: 'NON_ACCEPTANCE', verdict: 'HARNESS_SANITY_ONLY', claims: [] })
const workloads = [[24, 48], [100, 200], [320, 640]].map(([nodes, edges]) => qualifyWorkload(nodes, edges))
const syntheticHost = { at: 0, totalCpu: 20, freeMiB: 2048, singleCpu: 5, combinedCpu: 15, gpuMax: 10 }
const hostCases = {
  origin: 'SYNTHETIC; NOT_HOST_PREFLIGHT',
  pass: qualifyHostGate([syntheticHost, { ...syntheticHost, at: 20000 }]),
  fail: qualifyHostGate([{ ...syntheticHost, singleCpu: 5.01 }]),
}
let ticks = 0
const boundary = await observeOpening(1, { prepare: async () => { ticks += 700 }, now: () => ticks, dispatch: async () => { ticks += 25; return true }, waitVisible: async () => { ticks += 50; return true } })
const calls: number[] = []
const invalidCase = await runPerf01Cell(async id => {
  calls.push(id)
  return { id, status: id === 2 ? 'INVALID' : 'VALID', dispatchAt: 1000, visibleAt: id === 1 ? 1140 : 1020, clock: 'same-monotonic', trusted: true, reasons: id === 2 ? ['SYNTHETIC_FOCUS_LOSS'] : [] }
})
if (invalidCase.verdict !== 'BLOCKED / INVALID_SERIES' || calls.length !== 5) throw new Error('Invalid-series sanity failed')
// Hand-specified intervals demonstrate recording, not observed renderer frames.
const syntheticFrameIntervals = [20, 20, 20, 20]
const syntheticRawFps = syntheticFrameIntervals.length * 1000 / syntheticFrameIntervals.reduce((a, b) => a + b, 0)
const hashes = await Promise.all(['apps/desktop/scripts/ev14-methods.ts', 'apps/desktop/scripts/qualify-ev14-a.ts', 'apps/desktop/scripts/ev13-e-fixture.mjs', 'apps/desktop/scripts/benchmark-ev3.mjs', 'apps/desktop/scripts/benchmark-ev4-series.mjs'].map(async path => ({ path, sha256: createHash('sha256').update(await readFile(resolve(root, path))).digest('hex') })))
const output = { purpose, evidence, acceptanceEligible: false, productVerdict: null, nativeLaunched: false, realHostPreflightExecuted: false, formalEv4SeriesExecuted: false, realPerf01CellsExecuted: false,
  workloads, selectedInteractions: workloads.map(workload => ({ nodes: workload.nodes, edges: workload.edges, selected: workload.interactionNames })), hostCases,
  syntheticBoundary: boundary, syntheticLatencyMs: boundary.visibleAt! - boundary.dispatchAt!, syntheticFrameIntervals, syntheticRawFps, syntheticInvalidCell: invalidCase, scheduledCallbackIds: calls, hashes }
const directory = resolve(root, 'docs/evidence/ev14/a')
await mkdir(directory, { recursive: true })
// wx prevents accidental overwrite/reuse of a frozen sanity identity.
await writeFile(resolve(directory, 'method-sanity-final.json'), JSON.stringify(output, null, 2) + '\n', { flag: 'wx' })
process.stdout.write(JSON.stringify({ purpose, evidenceClass: 'STATIC', workloads: workloads.map(w => [w.nodes, w.edges]), invalidCell: invalidCase.verdict, callbacks: calls, productVerdict: null, output: 'docs/evidence/ev14/a/method-sanity-final.json' }) + '\n')

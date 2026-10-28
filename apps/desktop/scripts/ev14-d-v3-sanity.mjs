/* global process, AbortController */
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { mkdir, open, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { D02_CELLS, EV4_SEGMENTS, safeIdentity } from './ev14-d-contract.mjs'
import { boundedOperation } from './ev14-d-formal-core.mjs'
import { createPerf01Adapter } from './ev14-d-perf01-adapter.mjs'
import { launchD02RendererCell } from './ev14-d-renderer-fixture.mjs'
import { createEv4Adapter } from './ev14-d-ev4-adapter.mjs'
import { sha256 } from './ev14-d-v3-portability.mjs'

const repo = resolve(import.meta.dirname, '../../..')
const [phase, hostArg, campaignFlag, campaignArg] = process.argv.slice(2)
assert(['--d02', '--ev4'].includes(phase), 'EXPECTED_D02_OR_EV4')
const continuation = campaignFlag === '--campaign' && campaignArg === 'd02-readiness-continuation-1'
assert(campaignFlag === undefined || continuation, 'UNAUTHORIZED_SANITY_CAMPAIGN')
const hostId = safeIdentity(hostArg)
const kind = phase.slice(2)
const hostRoot = resolve(repo, 'docs/evidence/ev14/v3', hostId,
  ...(continuation ? ['d02-readiness-continuation-1'] : []))
await mkdir(hostRoot, { recursive: true })
// A durable, exclusive host/phase receipt prevents a second attempt even after failure.
if (kind === 'ev4') {
  const d02 = JSON.parse(await readFile(resolve(hostRoot, 'd02-summary.json')))
  assert.equal(d02.status, 'QUALIFIED_SANITY', 'D02_NOT_QUALIFIED')
}
const runId = `v3-${kind}-${new Date().toISOString().replaceAll(/[:.]/g, '-').toLowerCase()}`
const identity = { EVIDENCE_PURPOSE: 'TOOLING_QUALIFICATION', CLASSIFICATION: 'NON_ACCEPTANCE',
  HOST_ID: hostId, RUN_ID: runId, ENVIRONMENT: kind === 'd02' ? 'RENDERER_CHROME' : 'NATIVE_ELECTRON',
  AUTHORIZATION: continuation ? 'D02_READINESS_CONTINUATION_1' : 'INITIAL_V3_MIGRATION',
  formalHostGate: 'NOT_EXECUTED', acceptanceAttempts: 0, acceptanceThresholdVerdict: null }
const entries = []
async function durable(path, value, collect = true) {
  const bytes = Buffer.from(JSON.stringify(value, null, 2) + '\n')
  const file = await open(path, 'wx')
  try { await file.writeFile(bytes); await file.sync() } finally { await file.close() }
  const receipt = { file: path.slice(repo.length + 1).replaceAll('\\', '/'), sha256: sha256(bytes), bytes: bytes.length, fsync: true }
  if (collect) entries.push(receipt)
}
await durable(resolve(hostRoot, `${kind}-started.json`), identity)
const rawRoot = resolve(repo, '.tmp/v3-private-evidence', runId)
await mkdir(rawRoot, { recursive: true })
const results = []
let status = 'QUALIFIED_SANITY', cleanupStatus = 'NOT_STARTED'
const failureOf = error => ({ name: error.name, message: error.message,
  classification: error.classification ?? 'HARNESS_FAILURE' })

if (kind === 'd02') {
  for (const cell of D02_CELLS.slice(0, 2)) {
    let sequence = 0, runtimeState, readiness, browserVersion, result, failure, interactionCleanup = 'NOT_STARTED'
    const stages = [], pageErrors = []
    const onStage = async (stage, detail) => {
      const id = ++sequence
      await durable(resolve(rawRoot, `${cell.id}-${id}-${stage}.json`), { ...identity, cell: cell.id, stage, detail })
      stages.push(stage)
    }
    const adapter = createPerf01Adapter({ launchCell: async (requested, signal) => {
      const runtime = await launchD02RendererCell(requested, signal, {
        onReadinessObservation: observation => onStage('FIXTURE_READINESS_OBSERVATION', observation),
      })
      readiness = { status: runtime.readiness.status, elapsedMs: runtime.readiness.elapsedMs,
        expected: runtime.readiness.expected, trace: runtime.readiness.trace }
      runtimeState = runtime.rendererState
      browserVersion = runtime.page.context().browser().version()
      runtime.page.on('pageerror', error => pageErrors.push(error.message))
      runtime.page.on('crash', () => pageErrors.push('PAGE_CRASH'))
      try { await onStage('FIXTURE_READY', runtimeState) }
      catch (error) { await runtime.close(); throw error }
      return runtime
    } })
    const controller = new AbortController(), signal = controller.signal
    let attempted = false
    try {
      await boundedOperation(s => adapter.prepare(cell, { signal: s }), { signal, cancel: adapter.cancel })
      attempted = true
      result = await boundedOperation(s => adapter.attempt(cell, { signal: s, onStage }), { signal, cancel: adapter.cancel })
      await durable(resolve(rawRoot, `${cell.id}-capture.json`), { ...identity, result })
    } catch (error) {
      failure = failureOf(error)
      await durable(resolve(rawRoot, `${cell.id}-failure.json`), { ...identity, failure,
        diagnostic: error.diagnostic ?? null, fixtureReadiness: error.fixtureReadiness ?? null })
      if (error.fixtureReadiness) readiness = { ...error.fixtureReadiness, last: error.fixtureReadiness.last ? {
        nodeCount: error.fixtureReadiness.last.state.renderedNodes,
        edgeCount: error.fixtureReadiness.last.state.renderedEdges,
        differences: error.fixtureReadiness.last.differences } : null }
    } finally {
      if (attempted) try { await adapter.cleanupAttempt(cell, { signal, onStage }); interactionCleanup = 'COMPLETE' }
      catch (error) { interactionCleanup = 'FAILED'; failure ??= failureOf(error) }
      try { await adapter.cleanupCell(cell, { onStage }); cleanupStatus = 'COMPLETE' }
      catch (error) { cleanupStatus = 'FAILED'; failure ??= failureOf(error) }
    }
    const qualified = result?.validity === 'VALID' && Number.isFinite(result.latencyUpperMs)
      && !failure && pageErrors.length === 0 && interactionCleanup === 'COMPLETE' && cleanupStatus === 'COMPLETE'
      && ['FIXTURE_READY', 'INPUT_DISPATCH_COMPLETED', 'INPUT_DELIVERY_OBSERVED', 'VISIBLE_SIGNAL_OBSERVED'].every(s => stages.includes(s))
    results.push({ cellId: cell.id, workload: cell.workload, interaction: cell.interaction,
      status: qualified ? 'QUALIFIED' : 'BLOCKED', runtimeState, readiness, browserVersion, stages,
      informationalLatencyUpperMs: result?.latencyUpperMs ?? null, latencyUse: 'INFORMATIONAL_ONLY',
      interactionCleanup, cleanupStatus, pageErrorCount: pageErrors.length, failure })
    if (!qualified) { status = 'BLOCKED'; break }
  }
} else {
  const segments = EV4_SEGMENTS.slice(0, 3)
  assert.deepEqual([segments[0].workload.nodes, segments[0].workload.edges], [24, 48])
  const adapter = createEv4Adapter({ repo, seriesRoot: rawRoot, seriesId: runId })
  const signal = new AbortController().signal
  let failure
  try {
    await boundedOperation(s => adapter.prepareWorkload(segments[0], { signal: s }), { signal, cancel: adapter.cancel })
    for (const segment of segments) {
      const result = await boundedOperation(s => adapter.runSegment(segment, { signal: s }), { signal, cancel: adapter.cancel })
      await durable(resolve(rawRoot, `${segment.id}-capture.json`), { ...identity, result })
      const qualified = result.validity === 'VALID' && result.stateAssertion === 'PASS'
        && result.cleanupStatus === 'COMPLETE' && (segment.interaction !== 'frame-drag-with-children' || result.frameUndo === 'PASS')
      results.push({ segmentId: segment.id, interaction: segment.interaction, workload: segment.workload,
        status: qualified ? 'QUALIFIED' : 'BLOCKED', validity: result.validity,
        fixture: result.raw.before, stateAssertion: result.stateAssertion, frameUndo: result.frameUndo,
        trustedAction: result.raw.actionObserved, cleanupStatus: result.cleanupStatus,
        errorDetail: result.raw.errorDetail, fpsUse: 'INFORMATIONAL_ONLY', thresholdVerdict: null })
      if (!qualified) { status = 'BLOCKED'; break }
    }
  } catch (error) { failure = failureOf(error); status = 'BLOCKED' }
  finally {
    try { await adapter.cleanupWorkload(`${segments[0].invocation}-${segments[0].workload.label}`); cleanupStatus = 'COMPLETE' }
    catch (error) { failure ??= failureOf(error); cleanupStatus = 'FAILED'; status = 'BLOCKED' }
  }
  if (failure) results.push({ failure })
}
const summary = { ...identity, status, results, cleanupStatus, noAutomaticRetry: true,
  measurementsUse: 'INFORMATIONAL_ONLY', rawEvidence: 'LOCAL_PRIVATE_NOT_VERSIONED' }
await durable(resolve(hostRoot, `${kind}-summary.json`), summary)
// Local seal binds durable raw captures and safe versioned summary; never version window/profile data.
await durable(resolve(rawRoot, 'seal.json'), { ...identity, status, entries, sealed: true }, false)
process.stdout.write(JSON.stringify(summary) + '\n')
if (status !== 'QUALIFIED_SANITY') process.exitCode = 1

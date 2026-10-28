/* global AbortController, process */
import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { mkdir, open } from 'node:fs/promises'
import { resolve } from 'node:path'
import { D02_CELLS } from './ev14-d-contract.mjs'
import { createPerf01Adapter } from './ev14-d-perf01-adapter.mjs'
import { launchD02RendererCell } from './ev14-d-renderer-fixture.mjs'

const runId = `renderer-sanity-${new Date().toISOString().replaceAll(/[:.]/g, '-').toLowerCase()}`
const root = resolve(import.meta.dirname, '../../../docs/evidence/ev14/d/tooling')
const runDir = resolve(root, runId)
await mkdir(root, { recursive: true })
await mkdir(runDir) // Exclusive series identity. Never resume or overwrite a prior sanity.

async function durable(path, value) {
  const bytes = Buffer.from(`${JSON.stringify(value, null, 2)}\n`)
  const handle = await open(path, 'wx')
  try { await handle.writeFile(bytes); await handle.sync() } finally { await handle.close() }
  return { bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), fsync: true }
}

const base = { EVIDENCE_PURPOSE: 'TOOLING_QUALIFICATION', CLASSIFICATION: 'NON_ACCEPTANCE',
  ENVIRONMENT: 'RENDERER_CHROME', RUN_ID: runId, formalHostGate: 'NOT_EXECUTED',
  acceptanceAttempts: 0, acceptanceThresholdVerdict: null }
await durable(resolve(runDir, 'identity.json'), base)
const results = []
let status = 'QUALIFIED_SANITY'

for (const cell of D02_CELLS.slice(0, 2)) {
  const cellDir = resolve(runDir, cell.id)
  await mkdir(cellDir)
  const identity = { ...base, CELL_ID: cell.id, FIXTURE_ID: `${runId}-${cell.id}`,
    EVIDENCE_DIR: `${runId}/${cell.id}`, WORKLOAD: cell.workload, INTERACTION: cell.interaction }
  await durable(resolve(cellDir, 'identity.json'), identity)
  const stages = [], pageErrors = []
  let sequence = 0, prepared = false, attempted = false, result = null, failure = null
  let interactionCleanupStatus = 'NOT_STARTED', cellCleanupStatus
  const onStage = async (stage, detail) => {
    const event = { ...identity, sequence: ++sequence, stage, detail }
    stages.push({ sequence, stage })
    await durable(resolve(cellDir, `stage-${String(sequence).padStart(3, '0')}.json`), event)
  }
  const adapter = createPerf01Adapter({ launchCell: async (requested, signal) => {
    const runtime = await launchD02RendererCell(requested, signal)
    runtime.page.on('pageerror', error => pageErrors.push(error.message))
    runtime.page.on('crash', () => pageErrors.push('PAGE_CRASH'))
    try { await onStage('FIXTURE_READY', { rendererState: runtime.rendererState }) }
    catch (error) { await runtime.close(); throw error }
    return runtime
  } })
  const signal = new AbortController().signal
  try {
    await adapter.prepare(cell, { signal })
    prepared = true
    attempted = true
    try { result = await adapter.attempt(cell, { signal, onStage }) }
    catch (error) {
      failure = { name: error.name, message: error.message, classification: error.classification ?? 'HARNESS_FAILURE',
        diagnostic: error.diagnostic ?? null }
    }
    if (result) await durable(resolve(cellDir, 'measurement.json'), {
      ...identity, VALIDITY: result.validity, informationalLatencyUpperMs: result.latencyUpperMs,
      measurement: result.measurement, acceptanceAttempt: false })
    else await durable(resolve(cellDir, 'failure.json'), { ...identity, failure })
  } catch (error) {
    if (!failure) failure = { name: error.name, message: error.message,
      classification: error.classification ?? 'HARNESS_FAILURE', diagnostic: error.diagnostic ?? null }
  } finally {
    if (attempted) {
      try { await adapter.cleanupAttempt(cell, { signal, onStage }); interactionCleanupStatus = 'COMPLETE' }
      catch (error) { interactionCleanupStatus = 'FAILED'; failure ??= { classification: 'CLEANUP_FAILED', message: error.message } }
    }
    try { await adapter.cleanupCell(cell, { onStage }); cellCleanupStatus = 'COMPLETE' }
    catch (error) { cellCleanupStatus = 'FAILED'; failure ??= { classification: 'CLEANUP_FAILED', message: error.message } }
  }
  const cleanupStatus = (!prepared || interactionCleanupStatus === 'COMPLETE') && cellCleanupStatus === 'COMPLETE' ? 'COMPLETE' : 'FAILED'
  const cellStatus = result?.validity === 'VALID' && Number.isFinite(result.latencyUpperMs)
    && !failure && cleanupStatus === 'COMPLETE' && pageErrors.length === 0
    && stages.some(item => item.stage === 'INPUT_DISPATCH_COMPLETED')
    && stages.some(item => item.stage === 'INPUT_DELIVERY_OBSERVED')
    && stages.some(item => item.stage === 'VISIBLE_SIGNAL_OBSERVED') ? 'QUALIFIED' : 'BLOCKED'
  const record = { ...identity, status: cellStatus, cleanupStatus, interactionCleanupStatus, cellCleanupStatus, pageErrors, stages, failure,
    latencyUpperMs: result?.latencyUpperMs ?? null, latencyUse: 'INFORMATIONAL_ONLY' }
  await durable(resolve(cellDir, 'result.json'), record)
  results.push(record)
  if (cellStatus !== 'QUALIFIED') { status = 'BLOCKED'; break }
}

await durable(resolve(runDir, 'summary.json'), { ...base, status, cells: results,
  cellOrder: results.map(item => item.CELL_ID), noAutomaticRetry: true })
process.stdout.write(`${JSON.stringify({ runDir, status, cells: results.map(({ CELL_ID, status: cellStatus,
  cleanupStatus, latencyUpperMs, failure }) => ({ CELL_ID, status: cellStatus, cleanupStatus, latencyUpperMs,
  failure: failure?.classification ?? null })) })}\n`)
if (status !== 'QUALIFIED_SANITY') process.exitCode = 1

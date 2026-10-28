/* global AbortController, process */
import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { mkdir, open, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { D02_CELLS } from './ev14-d-contract.mjs'
import { createPerf01Adapter } from './ev14-d-perf01-adapter.mjs'
import { launchD02RendererCell } from './ev14-d-renderer-fixture.mjs'

const runId = `palette-diagnostic-${new Date().toISOString().replaceAll(/[:.]/g, '-').toLowerCase()}`
const cell = D02_CELLS[0]
const diagnosticRoot = resolve(import.meta.dirname, '../../../docs/evidence/ev14/d/diagnostic')
const evidenceDir = resolve(diagnosticRoot, runId)
await mkdir(diagnosticRoot, { recursive: true })
await mkdir(evidenceDir) // A duplicate identity must fail before launching Chrome.

let sequence = 0
async function durable(name, value) {
  const bytes = Buffer.from(`${JSON.stringify(value, null, 2)}\n`)
  const path = resolve(evidenceDir, name)
  const handle = await open(path, 'wx')
  try { await handle.writeFile(bytes); await handle.sync() } finally { await handle.close() }
  return { path, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), fsync: true }
}
const identity = { EVIDENCE_PURPOSE: 'DIAGNOSTIC_OBSERVATION', CLASSIFICATION: 'NON_ACCEPTANCE',
  ENVIRONMENT: 'RENDERER_CHROME', RUN_ID: runId, CELL_ID: cell.id,
  FIXTURE_ID: `${runId}-${cell.id}`, EVIDENCE_DIR: evidenceDir,
  formalHostGate: 'NOT_EXECUTED', acceptanceAttempts: 0, acceptanceThresholdVerdict: null }
await durable('identity.json', identity)

const stages = []
const onStage = async (stage, detail) => {
  const event = { ...identity, sequence: ++sequence, stage, detail }
  stages.push(event)
  await durable(`stage-${String(sequence).padStart(3, '0')}.json`, event)
}
const pageErrors = []
const adapter = createPerf01Adapter({ diagnosticTrace: true, launchCell: async (requested, signal) => {
  const runtime = await launchD02RendererCell(requested, signal)
  runtime.page.on('pageerror', error => pageErrors.push(error.message))
  runtime.page.on('crash', () => pageErrors.push('PAGE_CRASH'))
  await onStage('FIXTURE_READY', { rendererState: runtime.rendererState })
  return runtime
} })
const signal = new AbortController().signal
let prepared = false, result = null, failure = null, observation, cleanupStatus = 'NOT_STARTED'
try {
  await adapter.prepare(cell, { signal })
  prepared = true
  try { result = await adapter.attempt(cell, { signal, onStage }) }
  catch (error) { failure = { name: error.name, message: error.message, classification: error.classification ?? null,
    diagnostic: error.diagnostic ?? null } }
  observation = result?.measurement?.observed ?? failure?.diagnostic?.observed ?? null
  // Preserve the full renderer trace before any Escape/reset or context close.
  await durable('visibility-trace.json', { ...identity, outcome: failure ? (failure.classification === 'TIMEOUT' ? 'DIAGNOSTIC_TIMEOUT' : 'DIAGNOSTIC_BLOCKED') : 'DIAGNOSTIC_VISIBLE',
    dispatch: result?.measurement?.dispatch ?? failure?.diagnostic?.dispatch ?? null,
    delivery: observation?.delivery ?? null, visible: observation?.visible ?? null,
    frames: observation?.frames ?? null, trace: observation?.trace ?? [],
    firstIdentifiedDialog: observation?.firstIdentifiedDialog ?? null,
    lastTrace: observation?.lastTrace ?? null, currentVisible: observation?.currentVisible ?? null,
    pageErrors: [...pageErrors], failure })
} catch (error) {
  if (!failure) failure = { name: error.name, message: error.message, classification: error.classification ?? null,
    diagnostic: error.diagnostic ?? null }
} finally {
  if (prepared) {
    cleanupStatus = 'IN_PROGRESS'
    try { await adapter.cleanupAttempt(cell, { signal, onStage }) }
    catch (error) { cleanupStatus = 'FAILED'; await durable('interaction-cleanup-error.json', { message: error.message }) }
    try { await adapter.cleanupCell(cell, { onStage }) }
    catch (error) { cleanupStatus = 'FAILED'; await durable('cell-cleanup-error.json', { message: error.message }) }
    if (cleanupStatus === 'IN_PROGRESS') cleanupStatus = 'COMPLETE'
  }
}
const traceBytes = await readFile(resolve(evidenceDir, 'visibility-trace.json')).catch(() => null)
const summary = { ...identity, result: failure ? (failure.classification === 'TIMEOUT' ? 'DIAGNOSTIC_TIMEOUT' : 'DIAGNOSTIC_BLOCKED') : 'DIAGNOSTIC_VISIBLE',
  failure, cleanupStatus, stages: stages.map(({ sequence: number, stage }) => ({ sequence: number, stage })),
  pageErrors, traceEvidence: traceBytes ? { bytes: traceBytes.length, sha256: createHash('sha256').update(traceBytes).digest('hex'), fsync: true } : null }
await durable('summary.json', summary)
process.stdout.write(`${JSON.stringify({ evidenceDir, result: summary.result, cleanupStatus, pageErrors, traceEvidence: summary.traceEvidence })}\n`)
if (!traceBytes || cleanupStatus !== 'COMPLETE') process.exitCode = 1

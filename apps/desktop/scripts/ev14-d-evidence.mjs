import { mkdir, open } from 'node:fs/promises'
import { Buffer } from 'node:buffer'
import { dirname, join, relative, resolve } from 'node:path'
import { D02_CELLS, EV4_SEGMENTS, classifyHostGate, hashBytes, safeIdentity, validateEvidenceRecord } from './ev14-d-contract.mjs'
import { assertChildBinding, boundIdentity, canonicalHostMetadata, verifyPersistedBinding } from './ev14-d-host-identity.mjs'

const d02ById = new Map(D02_CELLS.map(cell => [cell.id, cell]))
const ev4ById = new Map(EV4_SEGMENTS.map(segment => [segment.id, segment]))

async function writeNewDurable(path, value) {
  const bytes = Buffer.from(JSON.stringify(value, null, 2) + '\n')
  const handle = await open(path, 'wx')
  try { await handle.writeFile(bytes); await handle.sync() } finally { await handle.close() }
  return hashBytes(bytes)
}

export async function createFormalEvidence({ repo, seriesId, manifestHash, binding, qualification = false }) {
  await verifyPersistedBinding(repo, binding)
  binding = Object.freeze({ ...binding, HOST_METADATA: canonicalHostMetadata(binding.HOST_METADATA) })
  assertChildBinding({ ...boundIdentity(binding), FORMAL_SERIES_ID: seriesId, TOOLING_MANIFEST_HASH: manifestHash }, binding)
  safeIdentity(seriesId)
  if (!/^[a-f0-9]{64}$/.test(manifestHash)) throw new Error('INVALID_MANIFEST_HASH')
  const root = resolve(repo, qualification ? 'docs/evidence/ev14/v4/host-identity' : 'docs/evidence/ev14/performance/formal', seriesId)
  await mkdir(dirname(root), { recursive: true })
  await mkdir(resolve(repo, 'docs/evidence/ev14/performance/formal'), { recursive: true })
  await mkdir(root) // No reuse, no overwriting an existing series.
  let sequence = 0, sealed = false, hostGate = 'NOT_EXECUTED'
  const capturedIdentities = new Set()
  const entries = []
  const append = async event => {
    if (sealed) throw new Error('SEALED_SERIES_IMMUTABLE')
    for (const candidate of [event, event.identity, event.segment, event.gate, ...(event.gate?.samples ?? [])].filter(Boolean)) {
      for (const key of ['HOST_ID', 'FORMAL_SERIES_ID', 'TOOLING_MANIFEST_HASH', 'HEAD_COMMIT']) if (key in candidate && candidate[key] !== binding[key]) throw new Error('HOST_ID_UNQUALIFIED')
    }
    if (event.kind === 'HOST_GATE') for (const sample of event.gate?.samples ?? []) assertChildBinding(sample, binding)
    if (event.identity?.EVIDENCE_DIR && !/^cells\/[a-z0-9-]+(?:\/attempt-[1-5])?$/.test(event.identity.EVIDENCE_DIR)) throw new Error('INVALID_EVIDENCE_DIR')
    if (['D02_CAPTURE', 'EV4_CAPTURE'].includes(event.kind)) {
      const key = event.identity?.EVIDENCE_DIR
      if (!key || capturedIdentities.has(key)) throw new Error('DUPLICATE_EVIDENCE_IDENTITY')
      capturedIdentities.add(key)
    }
    const id = ++sequence
    const cellOrSegment = event.cell ?? event.segment?.id ?? event.identity?.CELL_OR_SEGMENT_ID ?? 'series'
    const d02 = d02ById.get(cellOrSegment)
    const ev4 = ev4ById.get(cellOrSegment)
    const file = `${String(id).padStart(4, '0')}-${event.kind.toLowerCase().replace(/[^a-z0-9-]/g, '-')}.json`
    const path = join(root, event.identity?.EVIDENCE_DIR ?? '', file)
    const output = relative(repo, path).replaceAll('\\', '/')
    const hostDecision = event.kind === 'HOST_GATE' ? classifyHostGate(event.gate) : null
    const validity = hostDecision?.validity ?? event.VALIDITY ?? (event.kind.endsWith('CAPTURE') ? 'CAPTURED' : event.decision?.status === 'BLOCKED' ? 'BLOCKED' : event.kind === 'STATE' && event.state === 'BLOCKED' ? 'BLOCKED' : 'VALID')
    const record = {
      ...boundIdentity(binding), RECORD_CLASS: 'CURRENT_FORMAL_RECORD',
      EVIDENCE_PURPOSE: qualification ? 'TOOLING_QUALIFICATION' : 'FORMAL_ACCEPTANCE', CLASSIFICATION: qualification ? 'NON_ACCEPTANCE' : 'FORMAL_ACCEPTANCE',
      SERIES_ID: seriesId, TOOLING_MANIFEST_HASH: manifestHash,
      TEST_ID: event.kind.startsWith('D02') ? 'D02' : event.kind.startsWith('EV4') ? 'D01' : event.kind === 'HOST_GATE' ? 'HOST_GATE' : 'EV14-D',
      CONTRACT_ID: event.kind.startsWith('D02') ? 'PERF-01' : event.kind.startsWith('EV4') ? 'EV4' : event.kind === 'HOST_GATE' ? 'EV13-E-HOST' : 'EV14-D-METHOD',
      CELL_OR_SEGMENT_ID: cellOrSegment,
      ...(event.attemptId ? { ATTEMPT_ID: event.attemptId } : event.identity?.ATTEMPT_ID ? { ATTEMPT_ID: event.identity.ATTEMPT_ID } : {}),
      WORKLOAD: d02?.workload ?? ev4?.workload ?? event.segment?.workload ?? 'N/A',
      INTERACTION: d02?.interaction ?? ev4?.interaction ?? event.segment?.interaction ?? event.kind,
      EVIDENCE_LANE: d02 ? 'RENDERER' : ev4 ? 'NATIVE' : event.kind === 'HOST_GATE' ? 'HOST' : 'METHOD',
      HOST_GATE: event.kind === 'HOST_GATE' ? event.gate?.status ?? 'UNQUALIFIED' : hostGate,
      VALIDITY: validity,
      MEASUREMENT: event.raw ?? event.observation ?? event.gate ?? event.decision
        ?? (event.kind === 'D02_ATTEMPT' ? { latencyUpperMs: event.latencyUpperMs, validity: event.validity } : null) ?? event.detail ?? 'N/A',
      THRESHOLD: d02 ? { maxMs: 100, attempts: 5 } : ev4 ? { minimumFps: ev4.thresholdFps } : 'N/A',
      RESULT: hostDecision?.result ?? event.decision?.status ?? event.gate?.status ?? event.state ?? event.raw?.validity ?? 'PENDING',
      STATE_ASSERTION: event.observation?.stateAssertion ?? 'N/A',
      CLEANUP_STATUS: event.cleanupStatus ?? event.observation?.cleanupStatus ?? 'NOT_STARTED',
      TIMESTAMP: new Date().toISOString(), OUTPUT_LOCATION: output,
      EVENT: event,
    }
    validateEvidenceRecord(record, { binding, attempt: event.kind === 'D02_CAPTURE' || event.kind === 'D02_ATTEMPT' })
    await mkdir(dirname(path), { recursive: true })
    const sha256 = await writeNewDurable(path, record)
    entries.push({ file: relative(root, path).replaceAll('\\', '/'), sha256 })
    if (event.kind === 'HOST_GATE') hostGate = event.gate?.status ?? 'UNQUALIFIED'
    return record
  }
  const seal = async (summary = {}) => {
    if (sealed) throw new Error('SERIES_ALREADY_SEALED')
    if ('HOST_ID' in summary && summary.HOST_ID !== binding.HOST_ID) throw new Error('HOST_ID_UNQUALIFIED')
    const receipt = { ...boundIdentity(binding), RECORD_CLASS: 'CURRENT_FORMAL_RECORD', EVIDENCE_PURPOSE: qualification ? 'TOOLING_QUALIFICATION' : 'FORMAL_ACCEPTANCE', CLASSIFICATION: qualification ? 'NON_ACCEPTANCE' : 'FORMAL_ACCEPTANCE', SERIES_ID: seriesId, TOOLING_MANIFEST_HASH: manifestHash, status: summary.status ?? 'UNSPECIFIED', entries, sealedAt: new Date().toISOString() }
    await writeNewDurable(join(root, 'seal.json'), receipt)
    sealed = true
    return receipt
  }
  return Object.freeze({ root, append, seal, binding, get sealed() { return sealed }, get entries() { return [...entries] } })
}

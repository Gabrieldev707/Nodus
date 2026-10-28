import { createHash } from 'node:crypto'
import { buildCanvasFixture } from './ev13-e-fixture.mjs'

// Offline methodology oracles. No application launch, provider, profiler,
// production configuration mutation or acceptance campaign is available here.
export interface Attempt {
  id: number
  status: string
  dispatchAt: number | null
  visibleAt: number | null
  clock: string
  trusted: boolean
  reasons: string[]
}
export interface Failure { path: string; signature: string }
export interface HostSample { at: number; totalCpu: number; freeMiB: number; singleCpu: number; combinedCpu: number; gpuMax: number | null }
export interface EvidenceRecord { origin: string; evidenceClass: string; purpose: string; verdict: string; claims: string[] }
export interface OpeningDriver { prepare: () => Promise<void>; now: () => number; dispatch: () => Promise<boolean>; waitVisible: () => Promise<boolean> }
export function ingestCriterionResult(criterion: string, producerMode: string, record: EvidenceRecord): EvidenceRecord {
  // This is the sole prospective criterion-ingestion boundary, not a migration
  // of frozen historical reports. Unknown criteria fail closed until registered.
  const required: Record<string, string> = {
    D01: 'NATIVE', 'C10-LOCAL_SHELL': 'NATIVE', I01: 'NATIVE', H03: 'NATIVE',
    D02: 'RENDERER', 'C10-RENDERER': 'RENDERER', I02: 'STATIC', 'HARNESS-SANITY': 'STATIC',
  }
  if (!Object.hasOwn(required, criterion)) throw new Error('Unregistered criterion; no acceptance ingestion')
  if (record.origin !== producerMode) throw new Error('Evidence origin does not match actual producer mode')
  const validated = qualifyEvidence(record)
  if (validated.origin === 'UNOBSERVED') return validated
  if (validated.evidenceClass !== required[criterion]) throw new Error(`Criterion ${criterion} requires ${required[criterion]} evidence`)
  if (criterion === 'HARNESS-SANITY' && validated.purpose !== 'NON_ACCEPTANCE') throw new Error('Sanity criterion is not acceptance')
  return validated
}
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)

export async function observeOpening(id: number, driver: OpeningDriver): Promise<Attempt> {
  let dispatchAt: number | null = null, visibleAt: number | null = null, trusted = false
  const reasons: string[] = []
  try {
    await driver.prepare()
    dispatchAt = driver.now() // BEFORE the controlling driver's input dispatch.
    trusted = await driver.dispatch()
    const visible = await driver.waitVisible() // Driver requires product open + double-rAF.
    if (visible) visibleAt = driver.now()
    else reasons.push('VISIBLE_RESPONSE_UNOBSERVED')
    if (!trusted) reasons.push('UNTRUSTED_DISPATCH')
    if (!finite(dispatchAt) || !finite(visibleAt) || visibleAt < dispatchAt) reasons.push('INVALID_CLOCK_BOUNDARY')
  } catch { reasons.push('HARNESS_FAILURE') }
  return { id, status: reasons.length ? 'INVALID' : 'VALID', dispatchAt, visibleAt, clock: 'same-monotonic', trusted, reasons }
}

export function classifyPerf01(attempts: readonly Attempt[]) {
  if (attempts.length > 5) throw new RangeError('Only five scheduled attempts; no replacement')
  if (attempts.some((attempt, index) => attempt.id !== index + 1)) throw new Error('Invalid scheduled attempt identity/order')
  const valid = attempts.filter(attempt => attempt.status === 'VALID' && attempt.trusted === true && attempt.clock === 'same-monotonic'
    && Array.isArray(attempt.reasons) && attempt.reasons.length === 0 && finite(attempt.dispatchAt) && finite(attempt.visibleAt) && attempt.visibleAt >= attempt.dispatchAt)
  if (attempts.length !== 5 || valid.length !== 5) return { verdict: 'BLOCKED / INVALID_SERIES', maxLatencyMs: null, validAttempts: valid.length, scheduledAttempts: attempts.length }
  const maxLatencyMs = Math.max(...valid.map(attempt => attempt.visibleAt! - attempt.dispatchAt!))
  return { verdict: maxLatencyMs <= 100 ? 'PASS' : 'FAIL', maxLatencyMs, validAttempts: 5, scheduledAttempts: 5 }
}

export async function runPerf01Cell(driver: (id: number) => Promise<Attempt>) {
  const attempts: Attempt[] = []
  // Only these five identities are ever scheduled. Invalid attempts are not
  // replaced. The callback owns settling/clock observation; it must not retry.
  for (let id = 1; id <= 5; id++) {
    let attempt: Attempt
    try { attempt = await driver(id) }
    catch { attempt = { id, status: 'INVALID', dispatchAt: null, visibleAt: null, clock: 'same-monotonic', trusted: false, reasons: ['HARNESS_FAILURE'] } }
    if (attempt.id !== id) throw new Error('Invalid scheduled attempt identity/order')
    attempts.push(structuredClone(attempt))
  }
  return { ...classifyPerf01(attempts), attempts }
}

export function qualifyEvidence(record: EvidenceRecord): EvidenceRecord {
  const lanes: Record<string, string> = { NATIVE_RUNTIME: 'NATIVE', OFFLINE_RENDERER: 'RENDERER', INJECTED_RUNTIME: 'SURROGATE', BOUNDED_RUNTIME: 'BOUNDED_SANITY', STATIC_INSPECTION: 'STATIC', SYNTHETIC: 'STATIC', UNOBSERVED: 'UNMEASURED' }
  if (!lanes[record.origin] || lanes[record.origin] !== record.evidenceClass) throw new Error('Invalid evidence lane promotion')
  if (!['NON_ACCEPTANCE', 'ACCEPTANCE'].includes(record.purpose)) throw new Error('Invalid evidence purpose')
  if (record.claims.some(claim => /provider/i.test(claim))) throw new Error('Real provider certification is outside EV14-A')
  if (record.claims.length) throw new Error('Unsupported certification claim; use criterion-scoped evidence, not promotion')
  if ((record.purpose === 'NON_ACCEPTANCE' || record.origin === 'SYNTHETIC') && record.verdict !== 'HARNESS_SANITY_ONLY') throw new Error('A non-acceptance result cannot certify the product')
  if (record.origin === 'SYNTHETIC' && record.purpose !== 'NON_ACCEPTANCE') throw new Error('Synthetic evidence is non-acceptance only')
  if (record.origin === 'UNOBSERVED' && record.verdict !== 'UNMEASURED') throw new Error('Unobserved evidence cannot certify the product')
  if (!['HARNESS_SANITY_ONLY', 'PASS', 'FAIL', 'BLOCKED', 'UNMEASURED'].includes(record.verdict)) throw new Error('Invalid evidence verdict')
  return structuredClone(record)
}

export function compareBaseline(expected: readonly Failure[], observed: readonly Failure[]) {
  const index = (rows: readonly Failure[]) => {
    const entries = new Map<string, string>()
    for (const row of rows) {
      const key = row.path.replaceAll('\\', '/')
      if (!key || !row.signature || entries.has(key)) throw new Error('Empty or duplicate baseline path/signature')
      entries.set(key, row.signature)
    }
    return entries
  }
  const baseline = index(expected), current = index(observed)
  const known = [...current.keys()].filter(key => baseline.get(key) === current.get(key)).sort()
  const added = [...current.keys()].filter(key => !baseline.has(key)).sort()
  const resolved = [...baseline.keys()].filter(key => !current.has(key)).sort()
  const signatureChanged = [...current.keys()].filter(key => baseline.has(key) && baseline.get(key) !== current.get(key)).sort()
  return { known, added, resolved, signatureChanged }
}

export function qualifyWorkload(nodeCount: number, edgeCount: number) {
  if (![[24, 48], [100, 200], [320, 640]].some(([n, e]) => n === nodeCount && e === edgeCount)) throw new Error('Unsupported frozen workload')
  const graph = buildCanvasFixture(nodeCount, edgeCount)
  const nodes = new Set(graph.nodes.map(node => node.id))
  const pairs = new Set(graph.connections.map(edge => `${edge.sourceNodeId}:${edge.targetNodeId}`))
  if (nodes.size !== nodeCount || graph.connections.length !== edgeCount || pairs.size !== edgeCount || graph.connections.some(edge => !nodes.has(edge.sourceNodeId) || !nodes.has(edge.targetNodeId) || edge.sourceNodeId === edge.targetNodeId)) throw new Error('Invalid fixture counts/edge identity')
  const frameChildren = graph.structure.nodes.filter(node => node.frameId === graph.frameId).length
  if (frameChildren !== 6 || graph.structure.frames.length !== 1) throw new Error('Invalid fixture Frame membership')
  return { nodes: nodes.size, edges: edgeCount, types: [...new Set(graph.nodes.map(node => node.type))].sort(), frameChildren,
    interactionNames: ['pan', 'pinch-wheel-zoom', 'frame-drag-with-children'], fixtureSha256: createHash('sha256').update(JSON.stringify(graph)).digest('hex') }
}

export function qualifyHostGate(samples: readonly HostSample[]) {
  if (samples.length > 2) throw new Error('Only two host samples; no retry-until-pass')
  for (let index = 0; index < samples.length; index++) {
    const sample = samples[index]
    const dimensions = (['totalCpu', 'freeMiB', 'singleCpu', 'combinedCpu'] as const).filter(key => !finite(sample[key]) || sample[key] < 0
      || (key === 'freeMiB' ? sample[key] < 2048 : sample[key] > ({ totalCpu: 20, singleCpu: 5, combinedCpu: 15 } as const)[key])) as string[]
    if (sample.gpuMax !== null && (!finite(sample.gpuMax) || sample.gpuMax < 0 || sample.gpuMax > 10)) dimensions.push('gpuMax')
    if (!finite(sample.at) || (index === 1 && sample.at - samples[0].at < 20000)) dimensions.push('sampleInterval')
    if (dimensions.length) return { verdict: 'BLOCKED', failedSample: index + 1, dimensions }
  }
  return samples.length === 2 ? { verdict: 'PASS', samples: 2 } : { verdict: 'BLOCKED', failedSample: null, dimensions: ['requiredTwoSamples'] }
}

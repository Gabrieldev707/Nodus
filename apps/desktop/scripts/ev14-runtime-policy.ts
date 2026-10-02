import { qualifyHostGate, qualifyEvidence, qualifyWorkload } from './ev14-methods.ts'
import type { HostSample } from './ev14-methods.ts'

export interface HostGateInput { provenance: 'SYNTHETIC' | 'FROZEN_PREFLIGHT'; samples: HostSample[] }
export interface RuntimeInput { testId: string; contractId: string; origin: string; nativeObservationBegan?: boolean; workload: { nodes: number; edges: number }; interaction: string; validity: { status: string; reasons: string[] }; measurement: Record<string, unknown>; runId: string; cellId: string; fixtureId: string; cleanupStatus: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETE' | 'FAILED' | 'TIMED_OUT'; timestamp: string; output: string }
export interface ClockSample { before: number; renderer: number; after: number }
export function assertExecutionGate(mode: string, gate: HostGateInput): void {
  const result = qualifyHostGate(gate.samples)
  if (mode === 'DRY_RUN') return
  if (mode !== 'ACCEPTANCE') throw new Error('INVALID_MODE')
  if (result.verdict !== 'PASS') throw new Error('HOST_GATE_BLOCKED')
  if (gate.provenance !== 'FROZEN_PREFLIGHT') throw new Error('SYNTHETIC_GATE_CANNOT_AUTHORIZE_ACCEPTANCE')
  throw new Error('ACCEPTANCE_NOT_AUTHORIZED_IN_EV14_A')
}
export function makeRuntimeRecord(input: RuntimeInput, gate: HostGateInput) {
  const lanes: Record<string, string> = { NATIVE_RUNTIME: 'NATIVE', OFFLINE_RENDERER: 'RENDERER', INJECTED_RUNTIME: 'SURROGATE', BOUNDED_RUNTIME: 'BOUNDED_SANITY', STATIC_INSPECTION: 'STATIC', UNOBSERVED: 'UNMEASURED' }
  if (!Object.hasOwn(lanes, input.origin)) throw new Error('Missing or unknown evidence lane')
  qualifyWorkload(input.workload.nodes, input.workload.edges)
  if (!input.testId || !input.contractId || !input.runId || !input.cellId || !input.fixtureId || !input.timestamp || !input.output || !input.interaction || !input.cleanupStatus) throw new Error('Incomplete runtime identity')
  if (Object.keys(input.measurement).some(key => /verdict/i.test(key))) throw new Error('Dry run cannot carry a product verdict')
  if (!['CAPTURED', 'VALID_SANITY', 'INVALID', 'BLOCKED'].includes(input.validity.status) || (['INVALID', 'BLOCKED'].includes(input.validity.status) && !input.validity.reasons.length)) throw new Error('Invalid runtime validity')
  if (input.origin === 'NATIVE_RUNTIME' && input.nativeObservationBegan !== true) throw new Error('NATIVE_OBSERVATION_BOUNDARY_NOT_REACHED')
  if (input.origin !== 'NATIVE_RUNTIME' && input.nativeObservationBegan === true) throw new Error('NATIVE_OBSERVATION_ORIGIN_MISMATCH')
  const evidence = qualifyEvidence({ origin: input.origin, evidenceClass: lanes[input.origin], purpose: 'NON_ACCEPTANCE', verdict: 'HARNESS_SANITY_ONLY', claims: [] })
  return { evidence, NATIVE_OBSERVATION_BEGAN: input.nativeObservationBegan === true, EXECUTION_STATUS: input.validity.status === 'VALID_SANITY' ? 'OBSERVED' : input.validity.status === 'CAPTURED' ? 'IN_PROGRESS' : 'BLOCKED', TEST_ID: input.testId, CONTRACT_ID: input.contractId, EVIDENCE_LANE: lanes[input.origin], EVIDENCE_PURPOSE: 'NON_ACCEPTANCE', CLASSIFICATION: 'HARNESS_SANITY_ONLY',
    acceptanceEligible: false, VALIDITY: structuredClone(input.validity), HOST_GATE: { ...structuredClone(gate), result: qualifyHostGate(gate.samples) }, WORKLOAD: input.workload, INTERACTION: input.interaction,
    MEASUREMENT: structuredClone(input.measurement), RUN_ID: input.runId, CELL_ID: input.cellId, FIXTURE_ID: input.fixtureId, CLEANUP_STATUS: input.cleanupStatus, TIMESTAMP: input.timestamp, OUTPUT_LOCATION: input.output }
}
export function frameMeasurement(input: number[]) {
  const intervals = input.slice(1)
  if (!intervals.length || intervals.some(value => !Number.isFinite(value) || value <= 0)) throw new Error('INVALID_FRAME_INTERVALS')
  return { intervals, frameCount: intervals.length, rawFps: intervals.length * 1000 / intervals.reduce((a, b) => a + b, 0) }
}
export function clockMapping(samples: ClockSample[]): { lower: number; upper: number } {
  if (!samples.length || samples.some(sample => ![sample.before, sample.renderer, sample.after].every(Number.isFinite) || sample.after < sample.before)) throw new Error('INVALID_CLOCK_SAMPLE')
  const lower = Math.max(...samples.map(sample => sample.before - sample.renderer))
  const upper = Math.min(...samples.map(sample => sample.after - sample.renderer))
  if (lower > upper) throw new Error('CLOCK_MAPPING_DRIFT_OR_INVALID')
  return { lower, upper }
}
export function mappedLatency(map: { lower: number; upper: number }, dispatch: number, visible: number) {
  const lowerMs = visible + map.lower - dispatch, upperMs = visible + map.upper - dispatch
  if (![map.lower, map.upper, dispatch, visible].every(Number.isFinite) || map.lower > map.upper || lowerMs < 0) throw new Error('INVALID_CLOCK_BOUNDARY')
  return { lowerMs, upperMs, estimateMs: (lowerMs + upperMs) / 2 }
}
export async function executeDryPlan(paths: string[], run: (path: string) => Promise<RuntimeInput>, emit: (value: RuntimeInput) => Promise<void>) {
  const records: RuntimeInput[] = []
  if (new Set(paths).size !== paths.length) throw new Error('Duplicate scheduled path')
  for (const path of paths) {
    const record = await run(path)
    await emit(record) // Preserve invalid evidence BEFORE STOP; never replace.
    records.push(record)
    if (record.validity.status !== 'VALID_SANITY') return { status: 'BLOCKED', records, skipped: paths.slice(records.length) }
  }
  return { status: 'QUALIFIED_SANITY', records, skipped: [] }
}

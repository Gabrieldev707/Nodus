import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { test } from 'vitest'
import { classifyPerf01, runPerf01Cell, qualifyEvidence, compareBaseline, qualifyWorkload, qualifyHostGate, observeOpening, ingestCriterionResult } from './ev14-methods.ts'

// A wrong completeness branch, wrong clock/threshold or evidence-lane promotion
// must fail these tests. Expected values are hand-derived, not from the oracle.
const valid = (id: number, ms: number) => ({ id, status: 'VALID', dispatchAt: 1000, visibleAt: 1000 + ms, clock: 'same-monotonic', trusted: true, reasons: [] })
const invalid = (id: number) => ({ ...valid(id, 10), status: 'INVALID', reasons: ['FOCUS_LOST'] })

test('dispatch transport belongs to latency while locator preparation does not', async () => {
  let clock = 0
  const markers: string[] = []
  const sample = await observeOpening(1, {
    prepare: async () => { clock += 700; markers.push('prepare') }, now: () => clock,
    dispatch: async () => { markers.push('dispatch'); clock += 25; return true },
    waitVisible: async () => { markers.push('visible'); clock += 50; return true },
  })
  assert.deepEqual(markers, ['prepare', 'dispatch', 'visible'])
  assert.equal(sample.dispatchAt, 700); assert.equal(sample.visibleAt, 775)
  assert.equal(sample.status, 'VALID')
})

test('a slow complete five-attempt cell fails using maximum, not median', () => {
  assert.deepEqual(classifyPerf01([valid(1, 20), valid(2, 30), valid(3, 40), valid(4, 50), valid(5, 101)]), { verdict: 'FAIL', maxLatencyMs: 101, validAttempts: 5, scheduledAttempts: 5 })
})
test('inclusive 100ms maximum passes only a complete valid cell', () => {
  assert.deepEqual(classifyPerf01([valid(1, 20), valid(2, 100), valid(3, 30), valid(4, 40), valid(5, 50)]), { verdict: 'PASS', maxLatencyMs: 100, validAttempts: 5, scheduledAttempts: 5 })
})
test('invalid completeness dominates a remaining 140ms observation', () => {
  assert.deepEqual(classifyPerf01([valid(1, 140), invalid(2), valid(3, 20), valid(4, 30), valid(5, 40)]), { verdict: 'BLOCKED / INVALID_SERIES', maxLatencyMs: null, validAttempts: 4, scheduledAttempts: 5 })
})
test('four values cannot be adjudicated and a sixth replacement is rejected', () => {
  assert.equal((classifyPerf01([valid(1, 10), valid(2, 20), valid(3, 30), valid(4, 40)]) as {verdict:string}).verdict, 'BLOCKED / INVALID_SERIES')
  assert.throws(() => classifyPerf01(Array.from({ length: 6 }, (_, i) => valid(i + 1, 10))), /five scheduled/)
})
test('duplicate attempt identity cannot manufacture five valid runs', () => {
  assert.throws(() => classifyPerf01([valid(1, 10), valid(1, 20), valid(3, 30), valid(4, 40), valid(5, 50)]), /attempt identity/)
})
test('missing dispatch, untrusted input, clock mismatch or negative timing is invalid', () => {
  for (const mutation of [{ dispatchAt: null }, { trusted: false }, { clock: 'mixed' }, { visibleAt: 900 }]) {
    const attempts = [valid(1, 20), { ...valid(2, 30), ...mutation }, valid(3, 40), valid(4, 50), valid(5, 60)]
    assert.equal((classifyPerf01(attempts) as {verdict:string}).verdict, 'BLOCKED / INVALID_SERIES')
  }
})
test('fixed schedule records invalid attempt and never calls replacement six', async () => {
  const called: number[] = []
  const result = await runPerf01Cell(async (id: number) => { called.push(id); return id === 2 ? invalid(id) : valid(id, 20) })
  assert.deepEqual(called, [1, 2, 3, 4, 5])
  assert.equal((result as {verdict:string}).verdict, 'BLOCKED / INVALID_SERIES')
  assert.equal((result as {attempts:unknown[]}).attempts.length, 5)
})
test('renderer and synthetic evidence cannot emit native certification', () => {
  for (const origin of ['OFFLINE_RENDERER', 'SYNTHETIC']) assert.throws(() => qualifyEvidence({ origin, evidenceClass: 'NATIVE', purpose: 'NON_ACCEPTANCE', verdict: 'HARNESS_SANITY_ONLY', claims: [] }), /evidence lane/)
})
test('synthetic sanity cannot emit product PASS or provider qualification', () => {
  assert.throws(() => qualifyEvidence({ origin: 'SYNTHETIC', evidenceClass: 'STATIC', purpose: 'NON_ACCEPTANCE', verdict: 'PASS', claims: [] }), /non-acceptance/)
  assert.throws(() => qualifyEvidence({ origin: 'OFFLINE_RENDERER', evidenceClass: 'RENDERER', purpose: 'ACCEPTANCE', verdict: 'PASS', claims: ['PROVIDER_CERTIFIED'] }), /provider/)
})
test('valid renderer result preserves renderer classification', () => {
  const input = { origin: 'OFFLINE_RENDERER', evidenceClass: 'RENDERER', purpose: 'ACCEPTANCE', verdict: 'PASS', claims: [] }
  assert.deepEqual(qualifyEvidence(input), input)
})
test('baseline set detects swapped path even when counts are equal', () => {
  const expected = [{ path: 'a.test.mjs', signature: 'NO_SUITE' }, { path: 'b.test.mjs', signature: 'NO_SUITE' }]
  const observed = [{ path: 'a.test.mjs', signature: 'NO_SUITE' }, { path: 'c.test.mjs', signature: 'NO_SUITE' }]
  assert.deepEqual(compareBaseline(expected, observed), { known: ['a.test.mjs'], added: ['c.test.mjs'], resolved: ['b.test.mjs'], signatureChanged: [] })
})
test('baseline set reports signature changes separately and rejects duplicate paths', () => {
  assert.deepEqual(compareBaseline([{ path: 'a.test.mjs', signature: 'NO_SUITE' }], [{ path: 'a.test.mjs', signature: 'TIMEOUT' }]), { known: [], added: [], resolved: [], signatureChanged: ['a.test.mjs'] })
  assert.throws(() => compareBaseline([], [{ path: 'a', signature: 'X' }, { path: 'a', signature: 'X' }]), /duplicate/)
})
test('actual deterministic fixture constructs all three exact six-type workloads', () => {
  for (const [nodes, edges] of [[24, 48], [100, 200], [320, 640]]) {
    const result = qualifyWorkload(nodes, edges) as {nodes:number;edges:number;types:string[];frameChildren:number;interactionNames:string[]}
    assert.equal(result.nodes, nodes); assert.equal(result.edges, edges)
    assert.deepEqual(result.types, ['BROWSER', 'CONVERSATION', 'DIAGRAM', 'FILES', 'NOTE', 'TERMINAL'])
    assert.equal(result.frameChildren, 6)
    assert.deepEqual(result.interactionNames, ['pan', 'pinch-wheel-zoom', 'frame-drag-with-children'])
  }
})
test('host gate stops on first failure and requires two separated passing samples', () => {
  const s = { at: 0, totalCpu: 20, freeMiB: 2048, singleCpu: 5, combinedCpu: 15, gpuMax: 10 }
  assert.deepEqual(qualifyHostGate([{ ...s, totalCpu: 20.01 }]), { verdict: 'BLOCKED', failedSample: 1, dimensions: ['totalCpu'] })
  assert.deepEqual(qualifyHostGate([s, { ...s, at: 20000 }]), { verdict: 'PASS', samples: 2 })
  assert.equal((qualifyHostGate([s, { ...s, at: 19999 }]) as {verdict:string}).verdict, 'BLOCKED')
})

test('fixture hashes are deterministic and unsupported cardinalities are rejected', () => {
  assert.deepEqual(qualifyWorkload(320, 640), qualifyWorkload(320, 640))
  assert.throws(() => qualifyWorkload(300, 640), /frozen workload/)
})

test('criterion ingestion refuses renderer PASS for mandatory native coverage', () => {
  const renderer = { origin: 'OFFLINE_RENDERER', evidenceClass: 'RENDERER', purpose: 'ACCEPTANCE', verdict: 'PASS', claims: [] }
  for (const criterion of ['D01', 'C10-LOCAL_SHELL', 'I01', 'H03']) {
    assert.throws(() => ingestCriterionResult(criterion, 'OFFLINE_RENDERER', renderer), /requires NATIVE/)
  }
  assert.deepEqual(ingestCriterionResult('C10-RENDERER', 'OFFLINE_RENDERER', renderer), renderer)
  assert.throws(() => ingestCriterionResult('D01', 'OFFLINE_RENDERER', { ...renderer, origin: 'NATIVE_RUNTIME', evidenceClass: 'NATIVE' }), /producer mode/)
  assert.throws(() => ingestCriterionResult('UNKNOWN', 'OFFLINE_RENDERER', renderer), /Unregistered criterion/)
  assert.throws(() => ingestCriterionResult('toString', 'UNOBSERVED', { origin: 'UNOBSERVED', evidenceClass: 'UNMEASURED', purpose: 'ACCEPTANCE', verdict: 'UNMEASURED', claims: [] }), /Unregistered criterion/)
})

test('unknown lanes, surrogate PTY promotion and unobserved PASS are rejected', () => {
  assert.throws(() => qualifyEvidence({ origin: 'INJECTED_RUNTIME', evidenceClass: 'NATIVE', purpose: 'ACCEPTANCE', verdict: 'PASS', claims: [] }), /lane promotion/)
  assert.throws(() => qualifyEvidence({ origin: 'UNKNOWN', evidenceClass: 'STATIC', purpose: 'ACCEPTANCE', verdict: 'PASS', claims: [] }), /lane promotion/)
  assert.throws(() => qualifyEvidence({ origin: 'UNOBSERVED', evidenceClass: 'UNMEASURED', purpose: 'ACCEPTANCE', verdict: 'PASS', claims: [] }), /Unobserved/)
})

test('host missing required telemetry blocks, optional GPU absence is not zero', () => {
  const sample = { at: 0, totalCpu: 20, freeMiB: 2048, singleCpu: 5, combinedCpu: 15, gpuMax: null }
  assert.equal(qualifyHostGate([sample, { ...sample, at: 20000 }]).verdict, 'PASS')
  for (const key of ['totalCpu', 'freeMiB', 'singleCpu', 'combinedCpu'] as const) {
    assert.equal(qualifyHostGate([{ ...sample, [key]: NaN }]).verdict, 'BLOCKED')
  }
  assert.equal(qualifyHostGate([{ ...sample, freeMiB: 2047.99 }]).verdict, 'BLOCKED')
})

test('historical durable sanity retains exact source identity independently of checkout EOL', () => {
  const root = new URL('../../../', import.meta.url)
  const sanity = JSON.parse(readFileSync(new URL('docs/evidence/ev14/a/method-sanity-final.json', root), 'utf8'))
  assert.equal(sanity.acceptanceEligible, false)
  assert.equal(sanity.productVerdict, null)
  assert.equal(sanity.nativeLaunched, false)
  assert.equal(sanity.realHostPreflightExecuted, false)
  assert.equal(sanity.evidence.evidenceClass, 'STATIC')
  assert.equal(sanity.purpose, 'NON_ACCEPTANCE / HARNESS_SANITY_ONLY')
  assert.deepEqual(sanity.scheduledCallbackIds, [1, 2, 3, 4, 5])
  // This immutable old-host receipt used mixed LF/CRLF. Reconstruct its explicit
  // byte convention, never replace its hashes with the prospective V3 identity.
  const historicalCrlf = new Set([
    'apps/desktop/scripts/ev13-e-fixture.mjs',
    'apps/desktop/scripts/benchmark-ev3.mjs',
    'apps/desktop/scripts/benchmark-ev4-series.mjs',
  ])
  for (const source of sanity.hashes as { path: string; sha256: string }[]) {
    const lf = readFileSync(new URL(source.path, root), 'utf8').replaceAll('\r\n', '\n')
    const historicalBytes = historicalCrlf.has(source.path) ? lf.replaceAll('\n', '\r\n') : lf
    assert.equal(createHash('sha256').update(historicalBytes).digest('hex'), source.sha256)
  }
})

test('sanity CLI refuses acceptance before writing or launching anything', () => {
  const evidence = new URL('../../../docs/evidence/ev14/a/method-sanity.json', import.meta.url)
  const before = readFileSync(evidence)
  const execution = spawnSync(process.execPath, [new URL('./qualify-ev14-a.ts', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1'), '--acceptance'], { encoding: 'utf8' })
  assert.notEqual(execution.status, 0)
  assert.match(execution.stderr, /acceptance is unavailable/)
  assert.deepEqual(readFileSync(evidence), before)
})

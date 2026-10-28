/* global AbortController */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildCanvasFixture } from './ev13-e-fixture.mjs'
import { assessFixtureReady } from './ev14-d-fixture-ready.mjs'
import { expectedD02Fixture, waitForD02Ready } from './ev14-d-d02-ready.mjs'

const graph = buildCanvasFixture(100, 200)
const expected = expectedD02Fixture(graph)
const snapshot = (nodes = 100, edges = 200) => ({ renderedNodes: nodes, renderedEdges: edges,
  canvas: { nodes: graph.nodes, connections: graph.connections },
  structure: { structure: graph.structure } })

test('D02 rejects zero/partial edges and wrong nodes; exact graph requires Frame and six relations', () => {
  for (const [nodes, edges] of [[100, 0], [100, 199], [99, 200], [101, 200]]) {
    assert.equal(assessFixtureReady(snapshot(nodes, edges), expected).ready, false)
  }
  assert.equal(expected.frameChildren.length, 6)
  assert.equal(assessFixtureReady(snapshot(), expected).ready, true)
  assert.equal(assessFixtureReady({ ...snapshot(), structure: { structure: { ...graph.structure, frames: [] } } }, expected).ready, false)
  assert.equal(assessFixtureReady({ ...snapshot(), canvas: { nodes: graph.nodes, connections: [] } }, expected).ready, false)
})

test('input eligibility follows READY, never nodes-only or partial edge snapshots', async () => {
  const observations = [], inputs = [], readings = [snapshot(100, 0), snapshot(100, 125), snapshot()]
  const ready = await waitForD02Ready(async () => {
    assert.deepEqual(inputs, [])
    return readings.shift()
  }, graph, { pollMs: 0, timeoutMs: 1000, onObservation: async value => observations.push(value) })
  assert.equal(ready.status, 'READY')
  inputs.push('eligible-dispatch')
  assert.deepEqual(observations.map(x => x.edgeCount), [0, 125, 200])
  assert(observations.every(x => x.fixtureEdges === 200 && x.frameCount === 1 && x.requiredRelationCount === 6))
})

test('timeout persists last partial fixture and blocks the input continuation', async () => {
  let inputs = 0, error
  try {
    await waitForD02Ready(async () => snapshot(100, 0), graph, { timeoutMs: 10, pollMs: 1 })
    inputs++
  } catch (caught) { error = caught }
  assert.equal(inputs, 0)
  assert.equal(error.classification, 'FIXTURE_NOT_READY / BLOCKED_BY_METHOD')
  assert.equal(error.fixtureReadiness.last.state.renderedNodes, 100)
  assert.equal(error.fixtureReadiness.last.state.renderedEdges, 0)
  assert(error.fixtureReadiness.elapsedMs >= 10)
})

test('late edge completion after timeout cannot revive READY, emit traces or enable input', async () => {
  let resolveLate, inputs = 0
  const observed = [], late = new Promise(resolve => { resolveLate = resolve })
  await assert.rejects(waitForD02Ready(() => late, graph, { timeoutMs: 10,
    onObservation: async value => observed.push(value) }).then(() => inputs++), /FIXTURE_READY_TIMEOUT/)
  resolveLate(snapshot())
  await late
  await Promise.resolve()
  assert.equal(inputs, 0)
  assert.deepEqual(observed, [])
})

test('cancellation even on exact READY snapshot prevents eligibility', async () => {
  const controller = new AbortController()
  let inputs = 0
  await assert.rejects(waitForD02Ready(async () => {
    controller.abort()
    return snapshot()
  }, graph, { signal: controller.signal }).then(() => inputs++), /FIXTURE_READY_CANCELLED/)
  assert.equal(inputs, 0)
})

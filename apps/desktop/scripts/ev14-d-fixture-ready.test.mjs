/* global AbortController */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { assessFixtureReady, waitForFixtureReady } from './ev14-d-fixture-ready.mjs'

const expected = { nodes: 24, edges: 48, frameId: 'frame-1', frameChildren: ['a', 'b'] }
const state = ({ renderedNodes = 24, renderedEdges = 48, persistedEdges = 48, children = ['a', 'b'], frame = true } = {}) => ({
  renderedNodes, renderedEdges,
  canvas: { nodes: Array(24), connections: Array(persistedEdges) },
  structure: { structure: { frames: frame ? [{ id: 'frame-1' }] : [], nodes: children.map(id => ({ id, frameId: 'frame-1' })) } },
})

test('fixture readiness requires exact rendered and persisted graph and Frame relations', () => {
  assert.equal(assessFixtureReady(state({ renderedEdges: 0 }), expected).ready, false)
  assert.equal(assessFixtureReady(state({ renderedEdges: 23 }), expected).ready, false)
  assert.equal(assessFixtureReady(state({ persistedEdges: 47 }), expected).ready, false)
  assert.equal(assessFixtureReady(state({ children: ['a'] }), expected).ready, false)
  assert.equal(assessFixtureReady(state({ frame: false }), expected).ready, false)
  assert.equal(assessFixtureReady(state(), expected).ready, true)
})

test('observable readiness advances from absent edges to complete graph without accepting a partial state', async () => {
  const readings = [state({ renderedEdges: 0 }), state({ renderedEdges: 47 }), state()]
  let calls = 0
  const result = await waitForFixtureReady(async () => { calls++; return readings.shift() }, expected, { timeoutMs: 1000, pollMs: 0 })
  assert.equal(result.ready, true)
  assert.equal(calls, 3)
})

test('fixture timeout retains last partial state and a late completion cannot revive it', async () => {
  let resolveLate
  const pending = new Promise(resolve => { resolveLate = resolve })
  await assert.rejects(waitForFixtureReady(() => pending, expected, { timeoutMs: 10, pollMs: 0 }), error => error.message === 'FIXTURE_READY_TIMEOUT')
  resolveLate(state())
  await Promise.resolve()
  assert.equal(assessFixtureReady(state({ renderedEdges: 0 }), expected).ready, false)
})

test('global cancellation stops fixture readiness', async () => {
  const controller = new AbortController()
  let calls = 0
  await assert.rejects(waitForFixtureReady(async () => {
    calls++
    controller.abort()
    return state({ renderedEdges: 0 })
  }, expected, { signal: controller.signal, timeoutMs: 1000, pollMs: 0 }), /FIXTURE_READY_CANCELLED/)
  assert.equal(calls, 1)
})

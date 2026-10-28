import { waitForFixtureReady } from './ev14-d-fixture-ready.mjs'

export const D02_READINESS_TIMEOUT_MS = 15000

export function expectedD02Fixture(graph) {
  return { nodes: graph.nodes.length, edges: graph.connections.length, frameId: graph.frameId,
    frameChildren: graph.structure.nodes.filter(node => node.frameId === graph.frameId).map(node => node.id) }
}

// Reuse the qualified exact counts/relations/deadline oracle, without changing EV4.
// The trace includes fixture completion only, never an input or acceptance latency.
export async function waitForD02Ready(readSnapshot, graph, { signal,
  timeoutMs = D02_READINESS_TIMEOUT_MS, pollMs = 50, onObservation = async () => {} } = {}) {
  const expected = expectedD02Fixture(graph), started = Date.now(), trace = []
  let active = true
  try {
    const result = await waitForFixtureReady(async () => {
      const state = await readSnapshot()
      if (active && !signal?.aborted) {
        const structure = state?.structure?.structure
        const observation = { sequence: trace.length + 1, timestamp: new Date().toISOString(),
          elapsedMs: Date.now() - started, nodeCount: state?.renderedNodes ?? null,
          edgeCount: state?.renderedEdges ?? null, fixtureNodes: state?.canvas?.nodes?.length ?? null,
          fixtureEdges: state?.canvas?.connections?.length ?? null,
          frameCount: structure?.frames?.length ?? null,
          requiredRelationCount: structure?.nodes?.filter(node => node.frameId === expected.frameId
            && expected.frameChildren.includes(node.id)).length ?? null }
        trace.push(observation)
      }
      return state
    }, expected, { signal, timeoutMs, pollMs })
    if (signal?.aborted) throw new Error('FIXTURE_READY_CANCELLED')
    if (Date.now() - started >= timeoutMs) throw new Error('FIXTURE_READY_TIMEOUT')
    active = false
    for (const observation of trace) await onObservation(observation)
    return { status: 'READY', elapsedMs: Date.now() - started, expected, trace, result }
  } catch (error) {
    active = false
    error.classification = 'FIXTURE_NOT_READY / BLOCKED_BY_METHOD'
    error.fixtureReadiness = { status: 'BLOCKED', reason: error.message,
      elapsedMs: Date.now() - started, timeoutMs, expected, trace, last: error.last ?? null }
    for (const observation of trace) await onObservation(observation)
    throw error
  } finally { active = false }
}

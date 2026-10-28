/* global setTimeout, clearTimeout */
import { setTimeout as delay } from 'node:timers/promises'

export function assessFixtureReady(state, expected) {
  const structure = state?.structure?.structure
  const nodes = structure?.nodes ?? []
  const frames = structure?.frames ?? []
  const children = nodes.filter(node => node.frameId === expected.frameId).map(node => node.id)
  const requiredChildren = expected.frameChildren ?? []
  const differences = {}
  const check = (name, actual, wanted) => { if (actual !== wanted) differences[name] = { expected: wanted, actual } }
  check('renderedNodes', state?.renderedNodes, expected.nodes)
  check('renderedEdges', state?.renderedEdges, expected.edges)
  check('persistedNodes', state?.canvas?.nodes?.length, expected.nodes)
  check('persistedEdges', state?.canvas?.connections?.length, expected.edges)
  check('framePresent', frames.some(frame => frame.id === expected.frameId), true)
  check('frameChildren', children.length, requiredChildren.length)
  for (const id of requiredChildren) check(`child:${id}`, children.includes(id), true)
  return { ready: Object.keys(differences).length === 0, differences }
}

export async function waitForFixtureReady(readSnapshot, expected, { signal, timeoutMs = 15000, pollMs = 50 } = {}) {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0 || !Number.isFinite(pollMs) || pollMs < 0) throw new Error('FIXTURE_READY_DEADLINE_INVALID')
  const deadline = Date.now() + timeoutMs
  let last = null
  while (true) {
    if (signal?.aborted) throw Object.assign(new Error('FIXTURE_READY_CANCELLED'), { last })
    const remaining = deadline - Date.now()
    if (remaining <= 0) throw Object.assign(new Error('FIXTURE_READY_TIMEOUT'), { last })
    let timer, onAbort
    const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('FIXTURE_READY_TIMEOUT')), remaining) })
    const abort = new Promise((_, reject) => {
      if (signal?.aborted) reject(new Error('FIXTURE_READY_CANCELLED'))
      else if (signal) { onAbort = () => reject(new Error('FIXTURE_READY_CANCELLED')); signal.addEventListener('abort', onAbort, { once: true }) }
    })
    let state
    try { state = await Promise.race([readSnapshot(), timeout, abort]) }
    catch (error) { throw Object.assign(error, { last }) }
    finally { clearTimeout(timer); if (onAbort) signal.removeEventListener('abort', onAbort) }
    last = { state, ...assessFixtureReady(state, expected) }
    if (last.ready) return last
    const waitMs = Math.min(pollMs, Math.max(0, deadline - Date.now()))
    if (waitMs) await delay(waitMs, undefined, { signal }).catch(error => { throw Object.assign(new Error('FIXTURE_READY_CANCELLED'), { cause: error, last }) })
  }
}

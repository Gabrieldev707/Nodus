/* global AbortController, setTimeout, clearTimeout */
import { Buffer } from 'node:buffer'
import { readFile } from 'node:fs/promises'
import { isAbsolute, resolve, sep } from 'node:path'
import { D02_CELLS, EV4_SEGMENTS, classifyHostGate, decideD02Cell, decideEv4Segment, evidenceIdentity, hashBytes, safeIdentity } from './ev14-d-contract.mjs'
import { verifyV3RuntimeIdentity } from './ev14-d-v3-runtime.mjs'
import { assertChildBinding, boundIdentity, verifyPersistedBinding } from './ev14-d-host-identity.mjs'

const TRANSITIONS = Object.freeze({
  CREATED: ['PREFLIGHT', 'BLOCKED'], PREFLIGHT: ['HOST_GATE', 'BLOCKED'], HOST_GATE: ['PERF_01', 'BLOCKED'],
  PERF_01: ['EV4', 'BLOCKED', 'FAILED'], EV4: ['SEALING', 'BLOCKED', 'FAILED'], SEALING: ['COMPLETE', 'BLOCKED', 'FAILED'],
  COMPLETE: [], BLOCKED: [], FAILED: [],
})

export function seriesStateMachine(emit) {
  let state = 'CREATED'
  const history = [state]
  return {
    get state() { return state }, get history() { return [...history] },
    async advance(next, detail = {}, { record = true } = {}) {
      if (!TRANSITIONS[state].includes(next)) throw new Error(`ILLEGAL_FORMAL_TRANSITION:${state}->${next}`)
      const previous = state
      if (record) await emit({ kind: 'STATE', previous, state: next, detail, timestamp: new Date().toISOString() })
      state = next
      history.push(next)
    },
  }
}

export async function verifyToolingManifest(root, manifest) {
  if (!manifest || !Array.isArray(manifest.files) || !manifest.files.length) throw new Error('TOOLING_MANIFEST_INCOMPLETE')
  const seen = new Set()
  for (const entry of manifest.files) {
    if (!entry.path || !/^[a-f0-9]{64}$/.test(entry.sha256) || seen.has(entry.path) || entry.path.includes('..') || isAbsolute(entry.path)) throw new Error('TOOLING_MANIFEST_INVALID')
    seen.add(entry.path)
    const target = resolve(root, entry.path)
    if (!target.startsWith(resolve(root) + sep)) throw new Error('TOOLING_MANIFEST_INVALID')
    let bytes
    try { bytes = await readFile(target) } catch { throw new Error(`TOOLING_MISSING:${entry.path}`) }
    if (hashBytes(bytes) !== entry.sha256) throw new Error(`TOOLING_MISMATCH:${entry.path}`)
  }
  for (const role of ['HOST_COLLECTOR', 'FORMAL_RUNNER', 'PERF_01_ADAPTER', 'EV4_ADAPTER', 'EVIDENCE_SCHEMA',
    'DPR_VALIDATOR', 'FIXTURE_READY_VALIDATOR', 'VISIBLE_SIGNAL_VALIDATOR', 'PROTOCOL', 'ACCEPTANCE_MATRIX']) {
    if (!manifest.files.some(entry => entry.role === role)) throw new Error(`TOOLING_ROLE_MISSING:${role}`)
  }
  if (!manifest.files.some(entry => entry.role === 'FIXTURE_DEFINITION')) throw new Error('TOOLING_ROLE_MISSING:FIXTURE_DEFINITION')
  if (['4.2', '4.3'].includes(manifest.version)) {
    for (const role of ['HOST_ID_AUTHORITY', 'HOST_METADATA_READER', 'HOST_ID_PROPAGATION_TEST', 'HOST_ID_PROTOCOL']) if (!manifest.files.some(entry => entry.role === role)) throw new Error(`TOOLING_ROLE_MISSING:${role}`)
    if (!/^ev14-host-[a-f0-9]{64}$/.test(manifest.hostId ?? '')) throw new Error('HOST_ID_UNQUALIFIED')
  }
  if (manifest.version === '4.3') for (const role of ['PROCESS_PROVENANCE_SCHEMA', 'PROCESS_PROVENANCE_TEST', 'PROCESS_PROVENANCE_SANITY', 'PROCESS_PROVENANCE_PROTOCOL', 'GIT_RESOLUTION', 'GIT_RESOLUTION_TEST', 'GIT_RESOLUTION_PROTOCOL']) {
    if (!manifest.files.some(entry => entry.role === role)) throw new Error(`TOOLING_ROLE_MISSING:${role}`)
  }
  if (['EV14-D-TOOLING-MANIFEST-3', 'EV14-D-TOOLING-MANIFEST-4'].includes(manifest.schema)) await verifyV3RuntimeIdentity(root, manifest.runtimeIdentity)
  return true
}

export async function boundedOperation(operation, { signal, timeoutMs = 120000, cancel = async () => {} } = {}) {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) throw new Error('INVALID_DEADLINE')
  if (signal?.aborted) throw new Error('FORMAL_CANCELLED')
  const controller = new AbortController()
  let terminal = false, timer
  const onAbort = () => controller.abort(signal.reason ?? new Error('FORMAL_CANCELLED'))
  const externallyAborted = new Promise((_, reject) => {
    const fail = () => reject(controller.signal.reason)
    if (controller.signal.aborted) fail()
    else controller.signal.addEventListener('abort', fail, { once: true })
  })
  signal?.addEventListener('abort', onAbort, { once: true })
  if (signal?.aborted) onAbort()
  const timeout = new Promise((_, reject) => { timer = setTimeout(() => { controller.abort(new Error('FORMAL_DEADLINE_EXPIRED')); reject(new Error('FORMAL_DEADLINE_EXPIRED')) }, timeoutMs) })
  try {
    const value = await Promise.race([operation(controller.signal), timeout, externallyAborted])
    if (controller.signal.aborted) throw controller.signal.reason
    terminal = true
    return value
  } catch (error) {
    terminal = true
    controller.abort(error)
    await cancel().catch(() => {})
    throw error
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
    // A rejected or late operation cannot publish through the caller after this returns.
    if (!terminal) controller.abort(new Error('FORMAL_TERMINATED'))
  }
}

export async function runFormalCore({ seriesId, root, manifest, manifestHash, sink, host, perf, ev4, signal, timeoutMs = 120000 }) {
  const binding = sink?.binding
  if (['4.2', '4.3'].includes(manifest.version) || binding) {
    await verifyPersistedBinding(root, binding)
    assertChildBinding({ ...boundIdentity(binding), FORMAL_SERIES_ID: seriesId, TOOLING_MANIFEST_HASH: manifestHash }, binding)
  }
  const attributed = value => binding ? Object.freeze({ ...value, ...boundIdentity(binding) }) : value
  safeIdentity(seriesId)
  if (!sink || !host || !perf || !ev4) throw new Error('FORMAL_DRIVER_MISSING')
  const machine = seriesStateMachine(value => sink.append(value))
  const assertLive = () => { if (signal?.aborted || ['BLOCKED', 'FAILED', 'COMPLETE'].includes(machine.state)) throw new Error('FORMAL_TERMINATED') }
  let stop = null
  let performanceFailure = false
  const block = async detail => {
    stop = detail
    if (machine.state !== 'BLOCKED') await machine.advance('BLOCKED', detail)
    await sink.seal({ status: 'BLOCKED', reason: detail.reason })
    return { ...attributed({}), state: machine.state, history: machine.history, stop }
  }
  try {
    await machine.advance('PREFLIGHT')
    await verifyToolingManifest(root, manifest)
    if (manifestHash !== hashBytes(Buffer.from(JSON.stringify(manifest)))) throw new Error('TOOLING_MANIFEST_HASH_MISMATCH')
    await machine.advance('HOST_GATE')
    const gate = await boundedOperation(childSignal => host.run({ seriesId, binding, signal: childSignal }), { signal, timeoutMs, cancel: host.cancel })
    await sink.append({ kind: 'HOST_GATE', gate })
    const hostDecision = classifyHostGate(gate)
    if (hostDecision.result !== 'PASS') {
      return await block({ reason: hostDecision.result === 'FAIL' ? 'BLOCKED_BY_BENCHMARK_ENVIRONMENT' : 'HOST_GATE_UNQUALIFIED' })
    }
    await machine.advance('PERF_01')
    for (const definition of D02_CELLS) {
      const cell = attributed(definition)
      if (binding) assertChildBinding(cell, binding)
      assertLive()
      const identity = attributed(evidenceIdentity(seriesId, cell.id))
      const stageFor = stageIdentity => (stage, detail) => sink.append({ kind: 'D02_STAGE', cell: cell.id, identity: stageIdentity,
        stage, detail, VALIDITY: 'CAPTURED' })
      const attempts = []
      let prepared = false
      let cellCleanupError = null
      const cellExpiresAt = Date.now() + timeoutMs
      const withinCell = (operation, cancel = perf.cancel) => {
        const remaining = cellExpiresAt - Date.now()
        if (remaining <= 0) throw new Error('FORMAL_DEADLINE_EXPIRED')
        return boundedOperation(operation, { signal, timeoutMs: remaining, cancel })
      }
      try {
        await withinCell(childSignal => perf.prepare(cell, { identity, signal: childSignal }))
        prepared = true
        const warmup = await withinCell(childSignal => perf.warmup(cell, { identity, signal: childSignal, onStage: stageFor(identity) }))
        await sink.append({ kind: 'D02_WARMUP', cell: cell.id, identity, raw: warmup, acceptanceAttempt: false })
        if (warmup?.validity !== 'VALID') throw new Error('D02_WARMUP_INVALID')
        for (let attemptId = 1; attemptId <= 5; attemptId++) {
          assertLive()
          const attemptIdentity = attributed(evidenceIdentity(seriesId, cell.id, attemptId))
          if (binding) assertChildBinding(attemptIdentity, binding)
          let raw, cleanupStatus = 'NOT_STARTED'
          try {
            raw = await withinCell(childSignal => perf.attempt(cell, { identity: attemptIdentity, signal: childSignal,
              onStage: stageFor(attemptIdentity) }))
            await sink.append({ kind: 'D02_CAPTURE', cell: cell.id, attemptId, identity: attemptIdentity, raw, VALIDITY: 'CAPTURED' })
          } catch (error) {
            raw = { validity: 'INVALID', reason: error.message, latencyUpperMs: null }
            await sink.append({ kind: 'D02_CAPTURE', cell: cell.id, attemptId, identity: attemptIdentity, raw, VALIDITY: 'CAPTURED' })
          } finally {
            try { await withinCell(childSignal => perf.cleanupAttempt(cell, { identity: attemptIdentity, signal: childSignal,
              onStage: stageFor(attemptIdentity) })); cleanupStatus = 'COMPLETE' }
            catch (error) { cleanupStatus = /DEADLINE/.test(error.message) ? 'TIMED_OUT' : 'FAILED' }
          }
          const classified = { attemptId, validity: cleanupStatus === 'COMPLETE' ? raw.validity : 'INVALID', latencyUpperMs: raw.latencyUpperMs, cleanupStatus }
          attempts.push(classified)
          await sink.append({ kind: 'D02_ATTEMPT', cell: cell.id, identity: attemptIdentity, ...classified })
          if (classified.validity !== 'VALID') break
        }
      } finally {
        if (prepared) await boundedOperation(childSignal => perf.cleanupCell(cell, { identity, signal: childSignal, onStage: stageFor(identity) }),
          { signal, timeoutMs: Math.min(15000, Math.max(1, cellExpiresAt - Date.now())), cancel: perf.cancel })
          .catch(async error => { cellCleanupError = error; await sink.append({ kind: 'D02_CELL_CLEANUP', cell: cell.id, status: 'FAILED', reason: error.message }) })
      }
      if (cellCleanupError) return await block({ reason: 'D02_CELL_CLEANUP_FAILED', cell: cell.id })
      const decision = decideD02Cell(attempts)
      await sink.append({ kind: 'D02_CELL', cell: cell.id, identity, decision, attempts: attempts.length })
      if (decision.status === 'BLOCKED') return await block({ reason: 'D02_INVALID_SERIES', cell: cell.id })
      if (decision.status === 'FAIL') performanceFailure = true
    }
    await machine.advance('EV4')
    let currentWorkload = null
    let workloadCleanupError = null
    try {
      for (const definition of EV4_SEGMENTS) {
        const segment = attributed(definition)
        if (binding) assertChildBinding(segment, binding)
        assertLive()
        const workloadId = `${segment.invocation}-${segment.workload.label}`
        if (workloadId !== currentWorkload) {
          if (currentWorkload) await boundedOperation(() => ev4.cleanupWorkload(currentWorkload), { signal, timeoutMs: 15000, cancel: ev4.cancel })
          await boundedOperation(childSignal => ev4.prepareWorkload(segment, { signal: childSignal }), { signal, timeoutMs, cancel: ev4.cancel })
          currentWorkload = workloadId
        }
        const identity = attributed(evidenceIdentity(seriesId, segment.id))
        let observation
        try { observation = await boundedOperation(childSignal => ev4.runSegment(segment, { identity, signal: childSignal }), { signal, timeoutMs, cancel: ev4.cancel }) }
        catch (error) { observation = { segmentId: segment.id, validity: 'INVALID', stateAssertion: 'BLOCKED', cleanupStatus: 'FAILED', fps: null, error: error.message } }
        await sink.append({ kind: 'EV4_CAPTURE', identity, segment, observation, VALIDITY: 'CAPTURED' })
        const decision = decideEv4Segment(segment, observation)
        await sink.append({ kind: 'EV4_SEGMENT', identity, decision })
        if (decision.status === 'BLOCKED') { stop = { reason: 'EV4_INVALID_SEGMENT', segment: segment.id }; break }
        if (decision.status === 'FAIL') performanceFailure = true
      }
    } finally { if (currentWorkload) await boundedOperation(() => ev4.cleanupWorkload(currentWorkload), { signal, timeoutMs: 15000, cancel: ev4.cancel })
      .catch(async error => { workloadCleanupError = error; await sink.append({ kind: 'EV4_CLEANUP', status: 'FAILED', reason: error.message }) }) }
    if (workloadCleanupError) throw new Error('EV4_WORKLOAD_CLEANUP_FAILED')
    if (stop) return await block(stop)
    await machine.advance('SEALING')
    const finalState = performanceFailure ? 'FAILED' : 'COMPLETE'
    await sink.seal({ status: finalState })
    await machine.advance(finalState, {}, { record: false })
    return { ...attributed({}), state: machine.state, history: machine.history, stop: null }
  } catch (error) {
    stop = { reason: error?.message ?? 'FORMAL_METHOD_FAILURE' }
    if (!['BLOCKED', 'FAILED', 'COMPLETE'].includes(machine.state)) {
      try { return await block(stop) } catch { return { ...attributed({}), state: 'BLOCKED', history: machine.history, stop: { ...stop, evidenceSeal: 'FAILED' } } }
    }
    return { ...attributed({}), state: machine.state, history: machine.history, stop }
  }
}

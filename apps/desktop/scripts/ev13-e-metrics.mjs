const percentile = (sorted, portion) => sorted[Math.max(0, Math.ceil(sorted.length * portion) - 1)] ?? null

const windowReasons = (before, after) => {
  const reasons = []
  if (!before?.visible || !after?.visible || (after?.visibilityInterruptions ?? 0) > (before?.visibilityInterruptions ?? 0)) reasons.push('WINDOW_HIDDEN')
  if (!before?.focused || !after?.focused || (after?.focusInterruptions ?? 0) > (before?.focusInterruptions ?? 0)) reasons.push('FOCUS_LOST')
  if ((before?.pageErrors ?? 0) > 0 || (after?.pageErrors ?? 0) > 0) reasons.push('PAGE_ERROR')
  if (before?.crashed || after?.crashed) reasons.push('PROCESS_CRASH')
  return reasons
}

export function classifyFrames({ frames, before, after, expected, transitionObserved }) {
  const reasonCodes = windowReasons(before, after)
  if (before?.fixtureNodes !== expected.nodes || after?.fixtureNodes !== expected.nodes || before?.fixtureEdges !== expected.edges || after?.fixtureEdges !== expected.edges) reasonCodes.push('FIXTURE_MISMATCH')
  if (!transitionObserved) reasonCodes.push('NO_TRANSITION')
  const frameTimes = frames.slice(1).map((value, index) => value - frames[index])
  if (frameTimes.length < 20) reasonCodes.push('MISSING_FRAMES')
  if (frameTimes.some(value => !Number.isFinite(value) || value <= 0 || value > 250)) reasonCodes.push('TIMER_DISCONTINUITY')
  const elapsed = frames.at(-1) - frames[0]
  const rawFps = frameTimes.length && Number.isFinite(elapsed) && elapsed > 0 ? frameTimes.length * 1000 / elapsed : null
  const sorted = [...frameTimes].sort((a, b) => a - b)
  const valid = reasonCodes.length === 0
  return {
    status: valid ? 'VALID' : 'INVALID', reasonCodes, fps: valid ? rawFps : null, rawFps,
    frameTimes, medianFrameMs: valid ? percentile(sorted, .5) : null,
    p95FrameMs: valid ? percentile(sorted, .95) : null,
    maxFrameMs: valid ? sorted.at(-1) ?? null : null,
    framesOver33Ms: valid ? frameTimes.filter(value => value > 33.34).length : null,
  }
}

export function classifyLatency({ inputAt, visibleAt, before, after, expected }) {
  const reasonCodes = windowReasons(before, after)
  if (expected && (before?.fixtureNodes !== expected.nodes || after?.fixtureNodes !== expected.nodes || before?.fixtureEdges !== expected.edges || after?.fixtureEdges !== expected.edges)) reasonCodes.push('FIXTURE_MISMATCH')
  if (!Number.isFinite(inputAt) || !Number.isFinite(visibleAt) || visibleAt < inputAt) reasonCodes.push('INPUT_BOUNDARY_UNOBSERVED')
  const rawLatencyMs = Number.isFinite(inputAt) && Number.isFinite(visibleAt) ? visibleAt - inputAt : null
  const valid = reasonCodes.length === 0
  return { status: valid ? 'VALID' : 'INVALID', reasonCodes, latencyMs: valid ? rawLatencyMs : null, rawLatencyMs }
}

export function summarize(attempts, field) {
  const values = attempts.filter(attempt => attempt.status === 'VALID' && Number.isFinite(attempt[field])).map(attempt => attempt[field]).sort((a, b) => a - b)
  return {
    validRuns: values.length, invalidRuns: attempts.length - values.length,
    median: percentile(values, .5), p95: percentile(values, .95),
    min: values[0] ?? null, max: values.at(-1) ?? null,
  }
}

export function isolationDelta(before, after, { affectedNodeIds = [] } = {}) {
  const changed = (kind) => Object.keys(before[kind]).filter(id => Number.isFinite(after[kind][id]) && after[kind][id] > before[kind][id])
  const changedNodes = changed('nodes')
  const affected = new Set(affectedNodeIds)
  return {
    surfaceRenders: after.surface - before.surface,
    changedNodes,
    unrelatedNodes: changedNodes.filter(id => !affected.has(id)),
    changedEdges: changed('edges'),
  }
}

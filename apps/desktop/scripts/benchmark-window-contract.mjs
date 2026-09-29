const sameRect = (actual, expected) => actual && expected
  && actual.x === expected.x
  && actual.y === expected.y
  && actual.width === expected.width
  && actual.height === expected.height

export function classifyWindowState(state, expected, { requireFocus }) {
  const reasons = []
  const os = state?.os ?? {}
  const native = state?.native ?? {}
  const renderer = state?.renderer ?? {}
  const surface = renderer.surface ?? {}
  const viewport = renderer.viewport ?? {}

  if (!os.exists) reasons.push('OS_WINDOW_MISSING')
  if (!os.visible) reasons.push('OS_WINDOW_HIDDEN')
  if (os.minimized) reasons.push('OS_WINDOW_MINIMIZED')
  if (requireFocus && !os.targetIsForeground) reasons.push('OS_FOREGROUND_MISMATCH')
  if (!sameRect(os.bounds, expected.osBounds ?? expected.bounds)) reasons.push('OS_WINDOW_BOUNDS_CHANGED')
  if (!native.exists) reasons.push('WINDOW_MISSING')
  if (native.destroyed) reasons.push('WINDOW_DESTROYED')
  if (!native.visible) reasons.push('WINDOW_HIDDEN')
  if (native.minimized) reasons.push('WINDOW_MINIMIZED')
  if (requireFocus && !native.focused) reasons.push('WINDOW_UNFOCUSED')
  if (!sameRect(native.bounds, expected.bounds)) reasons.push('WINDOW_BOUNDS_CHANGED')
  if (!renderer.responsive) reasons.push('RENDERER_UNRESPONSIVE')
  if (renderer.readyState !== 'complete') reasons.push('RENDERER_NOT_READY')
  if (renderer.visibilityState !== 'visible') reasons.push('DOCUMENT_HIDDEN')
  if (requireFocus && !renderer.hasFocus) reasons.push('DOCUMENT_UNFOCUSED')
  if (viewport.width !== expected.viewport.width || viewport.height !== expected.viewport.height) reasons.push('VIEWPORT_CHANGED')
  if (viewport.devicePixelRatio !== expected.viewport.devicePixelRatio) reasons.push('DPR_CHANGED')
  if (!surface.exists || !surface.active) reasons.push('SURFACE_INACTIVE')
  if (!sameRect(surface.bounds, expected.surfaceBounds)) reasons.push('SURFACE_BOUNDS_CHANGED')

  return { valid: reasons.length === 0, reasonCodes: reasons }
}

export function classifyMeasurement({ before, checkpoints, after, expected, rawFps, requireFocus }) {
  const reasonCodes = []
  for (const state of [before, ...checkpoints, after]) {
    for (const reason of classifyWindowState(state, expected, { requireFocus }).reasonCodes) {
      if (!reasonCodes.includes(reason)) reasonCodes.push(reason)
    }
  }
  const valid = reasonCodes.length === 0
  return {
    status: valid ? 'PERFORMANCE_VALID' : 'BENCHMARK_INVALID',
    valid,
    reasonCodes,
    fps: valid ? rawFps : null,
    rawFps,
  }
}

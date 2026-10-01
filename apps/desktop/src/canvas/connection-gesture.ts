export interface ConnectionGestureNode {
  readonly id: string
  readonly position: Readonly<{ x: number; y: number }>
  readonly size: Readonly<{ width: number; height: number }>
}

export interface AcquiredConnectionTarget {
  readonly id: string
  readonly screenPoint: Readonly<{ x: number; y: number }>
  readonly distancePx: number
}

export interface ConnectionGestureState {
  readonly phase: 'IDLE' | 'DRAGGING'
  readonly sourceId: string | null
  readonly pointer: Readonly<{ x: number; y: number }> | null
  readonly acquiredTargetId: string | null
  readonly snapPoint: Readonly<{ x: number; y: number }> | null
}

export function connectionPreviewPath(
  source: Readonly<{ x: number; y: number }>,
  target: Readonly<{ x: number; y: number }> | null,
  occlusions: readonly Readonly<{ x: number; y: number; width: number; height: number }>[] = [],
): string {
  if (!target) return ''
  const start = source
  const end = target
  const direction = end.x >= start.x ? 1 : -1
  const blockers = occlusions.filter(rect => {
    const contains = (point: Readonly<{ x: number; y: number }>) => point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height
    if (contains(start) || contains(end) || start.x === end.x) return false
    const centerX = rect.x + rect.width / 2
    const progress = (centerX - start.x) / (end.x - start.x)
    if (progress <= 0 || progress >= 1) return false
    const pathY = start.y + (end.y - start.y) * progress
    return pathY >= rect.y && pathY <= rect.y + rect.height
  })
  if (blockers.length) {
    const clearance = 18; const curve = 36
    const left = Math.min(...blockers.map(rect => rect.x)); const right = Math.max(...blockers.map(rect => rect.x + rect.width))
    const routeY = Math.min(...blockers.map(rect => rect.y)) - clearance
    const entry = direction > 0 ? left - clearance : right + clearance
    const exit = direction > 0 ? right + clearance : left - clearance
    return `M ${start.x} ${start.y} C ${start.x + curve * direction} ${start.y} ${entry - curve * direction} ${routeY} ${entry} ${routeY} L ${exit} ${routeY} C ${exit + curve * direction} ${routeY} ${end.x - curve * direction} ${end.y} ${end.x} ${end.y}`
  }
  const control = Math.min(80, Math.max(36, Math.abs(end.x - start.x) / 2))
  return `M ${start.x} ${start.y} C ${start.x + control * direction} ${start.y} ${end.x - control * direction} ${end.y} ${end.x} ${end.y}`
}

export function connectionPreviewOcclusionRect(
  surface: Readonly<{ left: number; top: number }>,
  node: Readonly<{ left: number; top: number; right: number; bottom: number }>,
) {
  return { x: node.left - surface.left - 1, y: node.top - surface.top - 1, width: node.right - node.left + 2, height: node.bottom - node.top + 2 }
}

export function sameConnectionOcclusions(
  previous: readonly Readonly<{ x: number; y: number; width: number; height: number }>[],
  next: readonly Readonly<{ x: number; y: number; width: number; height: number }>[],
): boolean {
  return previous.length === next.length && previous.every((rect, index) => {
    const candidate = next[index]
    return candidate?.x === rect.x && candidate.y === rect.y && candidate.width === rect.width && candidate.height === rect.height
  })
}

export function acquireConnectionTarget(input: Readonly<{
  sourceId: string
  pointer: Readonly<{ x: number; y: number }>
  nodes: readonly ConnectionGestureNode[]
  viewport: Readonly<{ x: number; y: number; zoom: number }>
  radiusPx: number
  compatible: (sourceId: string, targetId: string) => boolean
}>): AcquiredConnectionTarget | null {
  const candidates = input.nodes.flatMap(node => {
    if (node.id === input.sourceId) return []
    const screenPoint = {
      x: node.position.x * input.viewport.zoom + input.viewport.x,
      y: (node.position.y + node.size.height / 2) * input.viewport.zoom + input.viewport.y,
    }
    const distancePx = Math.hypot(input.pointer.x - screenPoint.x, input.pointer.y - screenPoint.y)
    return distancePx <= input.radiusPx && input.compatible(input.sourceId, node.id) ? [{ id: node.id, screenPoint, distancePx }] : []
  })
  candidates.sort((a, b) => a.distancePx - b.distancePx || a.id.localeCompare(b.id))
  return candidates[0] ?? null
}

export function beginConnectionGesture(sourceId: string): ConnectionGestureState {
  return { phase: 'DRAGGING', sourceId, pointer: null, acquiredTargetId: null, snapPoint: null }
}

export function updateConnectionGesture(state: ConnectionGestureState, pointer: Readonly<{ x: number; y: number }>, target: AcquiredConnectionTarget | null): ConnectionGestureState {
  if (state.phase !== 'DRAGGING' || !state.sourceId) return state
  return { ...state, pointer, acquiredTargetId: target?.id ?? null, snapPoint: target?.screenPoint ?? null }
}

export function clearConnectionGesture(): ConnectionGestureState {
  return { phase: 'IDLE', sourceId: null, pointer: null, acquiredTargetId: null, snapPoint: null }
}

import { describe, expect, it } from 'vitest'

import { acquireConnectionTarget, beginConnectionGesture, clearConnectionGesture, connectionPreviewOcclusionRect, connectionPreviewPath, sameConnectionOcclusions, updateConnectionGesture } from './connection-gesture.js'

const nodes = [
  { id: 'source', position: { x: 0, y: 0 }, size: { width: 200, height: 100 } },
  { id: 'near-a', position: { x: 300, y: 0 }, size: { width: 200, height: 100 } },
  { id: 'near-b', position: { x: 300, y: 140 }, size: { width: 200, height: 100 } },
  { id: 'distant', position: { x: 1000, y: 0 }, size: { width: 200, height: 100 } },
]

describe('forgiving deterministic connection gesture', () => {
  it('acquires the nearest compatible node within a screen-space radius', () => {
    const target = acquireConnectionTarget({ sourceId: 'source', pointer: { x: 292, y: 70 }, nodes, viewport: { x: 0, y: 0, zoom: 1 }, radiusPx: 64, compatible: (_source, id) => id !== 'near-b' })
    expect(target).toEqual({ id: 'near-a', screenPoint: { x: 300, y: 50 }, distancePx: expect.closeTo(21.54, 1) })
  })

  it('never acquires self, incompatible, or distant nodes', () => {
    expect(acquireConnectionTarget({ sourceId: 'source', pointer: { x: 20, y: 20 }, nodes, viewport: { x: 0, y: 0, zoom: 1 }, radiusPx: 64, compatible: () => true })).toBeNull()
    expect(acquireConnectionTarget({ sourceId: 'source', pointer: { x: 300, y: 50 }, nodes, viewport: { x: 0, y: 0, zoom: 1 }, radiusPx: 64, compatible: () => false })).toBeNull()
    expect(acquireConnectionTarget({ sourceId: 'source', pointer: { x: 700, y: 400 }, nodes, viewport: { x: 0, y: 0, zoom: 1 }, radiusPx: 64, compatible: () => true })).toBeNull()
  })

  it('keeps acquisition radius in screen pixels at zoom in and zoom out', () => {
    expect(acquireConnectionTarget({ sourceId: 'source', pointer: { x: 145, y: 25 }, nodes, viewport: { x: 0, y: 0, zoom: .5 }, radiusPx: 64, compatible: () => true })?.id).toBe('near-a')
    expect(acquireConnectionTarget({ sourceId: 'source', pointer: { x: 592, y: 100 }, nodes, viewport: { x: 0, y: 0, zoom: 2 }, radiusPx: 64, compatible: () => true })?.id).toBe('near-a')
  })

  it('tracks pan translation and current node geometry without stale targets', () => {
    expect(acquireConnectionTarget({ sourceId: 'source', pointer: { x: 410, y: 130 }, nodes, viewport: { x: 110, y: 80, zoom: 1 }, radiusPx: 20, compatible: () => true })?.id).toBe('near-a')
    const moved = nodes.map(node => node.id === 'near-a' ? { ...node, position: { x: 520, y: 240 } } : node)
    expect(acquireConnectionTarget({ sourceId: 'source', pointer: { x: 410, y: 130 }, nodes: moved, viewport: { x: 110, y: 80, zoom: 1 }, radiusPx: 20, compatible: () => true })).toBeNull()
    expect(acquireConnectionTarget({ sourceId: 'source', pointer: { x: 630, y: 370 }, nodes: moved, viewport: { x: 110, y: 80, zoom: 1 }, radiusPx: 20, compatible: () => true })?.id).toBe('near-a')
  })

  it('uses stable id ordering when overlapping compatible targets are equally near', () => {
    const overlapping = [...nodes, { id: 'near-0', position: { x: 300, y: 0 }, size: { width: 200, height: 100 } }]
    expect(acquireConnectionTarget({ sourceId: 'source', pointer: { x: 300, y: 50 }, nodes: overlapping, viewport: { x: 0, y: 0, zoom: 1 }, radiusPx: 64, compatible: () => true })?.id).toBe('near-0')
  })

  it('checks compatibility only for geometrically nearby targets in a large workspace', () => {
    const large = Array.from({ length: 320 }, (_, index) => ({ id: `n${index}`, position: { x: index * 350, y: 0 }, size: { width: 200, height: 100 } }))
    let compatibilityChecks = 0
    const target = acquireConnectionTarget({ sourceId: 'n0', pointer: { x: 350, y: 50 }, nodes: large, viewport: { x: 0, y: 0, zoom: 1 }, radiusPx: 64, compatible: () => { compatibilityChecks++; return true } })
    expect(target?.id).toBe('n1')
    expect(compatibilityChecks).toBe(1)
  })

  it('clears source, pointer and acquired target after cancellation', () => {
    const active = updateConnectionGesture(beginConnectionGesture('source'), { x: 300, y: 50 }, { id: 'near-a', screenPoint: { x: 300, y: 50 }, distancePx: 0 })
    expect(active).toMatchObject({ sourceId: 'source', acquiredTargetId: 'near-a', phase: 'DRAGGING' })
    expect(clearConnectionGesture()).toEqual({ phase: 'IDLE', sourceId: null, pointer: null, acquiredTargetId: null, snapPoint: null })
  })

  it('starts sequential gestures from clean state', () => {
    const first = updateConnectionGesture(beginConnectionGesture('source'), { x: 300, y: 50 }, { id: 'near-a', screenPoint: { x: 300, y: 50 }, distancePx: 0 })
    expect(first.acquiredTargetId).toBe('near-a')
    const second = beginConnectionGesture('near-a')
    expect(second).toEqual({ phase: 'DRAGGING', sourceId: 'near-a', pointer: null, acquiredTargetId: null, snapPoint: null })
  })

  it('anchors preview endpoints to handle centers and routes a stable curve', () => {
    expect(connectionPreviewPath({ x: 200, y: 50 }, { x: 300, y: 90 })).toBe('M 200 50 C 250 50 250 90 300 90')
  })

  it('routes acquired and zoomed screen points without converting them twice', () => {
    const acquired = acquireConnectionTarget({ sourceId: 'source', pointer: { x: 592, y: 100 }, nodes, viewport: { x: 0, y: 0, zoom: 2 }, radiusPx: 64, compatible: () => true })
    expect(acquired?.screenPoint).toEqual({ x: 600, y: 100 })
    expect(connectionPreviewPath({ x: 400, y: 100 }, acquired?.screenPoint ?? null)).toBe('M 400 100 C 480 100 520 100 600 100')
  })

  it('routes the temporary preview above an intervening card instead of resembling two attached edges', () => {
    expect(connectionPreviewPath(
      { x: 200, y: 100 },
      { x: 600, y: 100 },
      [{ x: 330, y: 40, width: 140, height: 120 }],
    )).toBe('M 200 100 C 236 100 276 22 312 22 L 488 22 C 524 22 564 100 600 100')
  })

  it('returns no preview path after target cleanup', () => {
    expect(connectionPreviewPath({ x: 200, y: 50 }, null)).toBe('')
  })

  it('maps node bounds into the preview mask with a one-pixel bleed guard', () => {
    expect(connectionPreviewOcclusionRect(
      { left: 100, top: 50 },
      { left: 500, top: 250, right: 800, bottom: 460 },
    )).toEqual({ x: 399, y: 199, width: 302, height: 212 })
  })
  it('reuses occlusion state only when every measured rectangle is unchanged', () => {
    const first = [{ x: 1, y: 2, width: 3, height: 4 }, { x: 5, y: 6, width: 7, height: 8 }]
    expect(sameConnectionOcclusions(first, first.map(rect => ({ ...rect })))).toBe(true)
    expect(sameConnectionOcclusions(first, [{ ...first[0]!, width: 4 }, first[1]!])).toBe(false)
    expect(sameConnectionOcclusions(first, first.slice(0, 1))).toBe(false)
  })
})

import { describe, expect, it } from 'vitest'
import { classifyFrames, classifyLatency, summarize, isolationDelta } from './ev13-e-metrics.mjs'

const state = { visible: true, focused: true, fixtureNodes: 320, fixtureEdges: 640, pageErrors: 0, crashed: false }

describe('EV13-E measurement validity', () => {
  it('reports a valid 60 Hz interaction with raw frame-time distribution', () => {
    const frames = Array.from({ length: 91 }, (_, index) => index * (1000 / 60))
    const result = classifyFrames({ frames, before: state, after: state, expected: { nodes: 320, edges: 640 }, transitionObserved: true })
    expect(result.status).toBe('VALID')
    expect(result.fps).toBeCloseTo(60, 5)
    expect(result.frameTimes).toHaveLength(90)
    expect(result.p95FrameMs).toBeCloseTo(1000 / 60, 5)
  })

  it('withholds FPS when the window lost focus even if raw frames look fast', () => {
    const frames = Array.from({ length: 91 }, (_, index) => index * 10)
    const result = classifyFrames({ frames, before: state, after: { ...state, focused: false }, expected: { nodes: 320, edges: 640 }, transitionObserved: true })
    expect(result.status).toBe('INVALID')
    expect(result.reasonCodes).toContain('FOCUS_LOST')
    expect(result.fps).toBeNull()
    expect(result.rawFps).toBeCloseTo(100, 5)
  })

  it('invalidates transient focus loss even if both endpoint checks are focused', () => {
    const frames = Array.from({ length: 91 }, (_, index) => index * (1000 / 60))
    const result = classifyFrames({ frames, before: state, after: { ...state, focusInterruptions: 1 }, expected: { nodes: 320, edges: 640 }, transitionObserved: true })
    expect(result.reasonCodes).toContain('FOCUS_LOST')
    expect(result.fps).toBeNull()
  })

  it('invalidates a transient hidden interval and renderer error', () => {
    const frames = Array.from({ length: 91 }, (_, index) => index * (1000 / 60))
    const result = classifyFrames({ frames, before: state, after: { ...state, visibilityInterruptions: 1, pageErrors: 1 }, expected: { nodes: 320, edges: 640 }, transitionObserved: true })
    expect(result.reasonCodes).toEqual(expect.arrayContaining(['WINDOW_HIDDEN', 'PAGE_ERROR']))
    expect(result.fps).toBeNull()
  })

  it('invalidates a shortened fixture, missing transition and timer discontinuity', () => {
    const frames = [0, ...Array.from({ length: 40 }, (_, index) => (index + 1) * 16), 1000]
    const result = classifyFrames({ frames, before: { ...state, fixtureEdges: 639 }, after: state, expected: { nodes: 320, edges: 640 }, transitionObserved: false })
    expect(result.status).toBe('INVALID')
    expect(result.reasonCodes).toEqual(expect.arrayContaining(['FIXTURE_MISMATCH', 'NO_TRANSITION', 'TIMER_DISCONTINUITY']))
    expect(result.fps).toBeNull()
  })

  it('does not promote unobserved input or hidden-window latency', () => {
    expect(classifyLatency({ inputAt: null, visibleAt: 150, before: state, after: state }).status).toBe('INVALID')
    const hidden = classifyLatency({ inputAt: 100, visibleAt: 120, before: state, after: { ...state, visible: false } })
    expect(hidden.latencyMs).toBeNull()
    expect(hidden.rawLatencyMs).toBe(20)
    expect(hidden.reasonCodes).toContain('WINDOW_HIDDEN')
  })

  it('withholds a fast latency when the workload shrinks during the action', () => {
    const result = classifyLatency({ inputAt: 100, visibleAt: 120, before: state, after: { ...state, fixtureNodes: 319 }, expected: { nodes: 320, edges: 640 } })
    expect(result.status).toBe('INVALID')
    expect(result.reasonCodes).toContain('FIXTURE_MISMATCH')
    expect(result.latencyMs).toBeNull()
  })

  it('aggregates only valid attempts and retains invalid count', () => {
    expect(summarize([{ status: 'VALID', fps: 30 }, { status: 'INVALID', fps: null, rawFps: 120 }, { status: 'VALID', fps: 40 }, { status: 'VALID', fps: 50 }], 'fps')).toEqual({ validRuns: 3, invalidRuns: 1, median: 40, p95: 50, min: 30, max: 50 })
  })

  it('counts unrelated node and edge rerenders by identity', () => {
    const before = { surface: 2, nodes: { a: 3, b: 5 }, edges: { e1: 2 } }
    const after = { surface: 3, nodes: { a: 4, b: 5 }, edges: { e1: 3 } }
    expect(isolationDelta(before, after, { affectedNodeIds: ['a'] })).toEqual({ surfaceRenders: 1, changedNodes: ['a'], unrelatedNodes: [], changedEdges: ['e1'] })
  })
})

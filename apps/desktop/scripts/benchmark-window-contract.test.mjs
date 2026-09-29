import { describe, expect, it } from 'vitest'
import { classifyMeasurement, classifyWindowState } from './benchmark-window-contract.mjs'
import { parseWin32Json } from './benchmark-window-observer.mjs'

const bounds = { x: 10, y: 20, width: 1440, height: 920 }
const surfaceBounds = { x: 240, y: 64, width: 1200, height: 856 }
const expected = {
  bounds,
  viewport: { width: 1442, height: 912, devicePixelRatio: 1.25 },
  surfaceBounds,
}

const validState = () => ({
  os: {
    exists: true,
    visible: true,
    minimized: false,
    targetIsForeground: true,
    bounds: { ...bounds },
  },
  native: {
    exists: true,
    destroyed: false,
    visible: true,
    minimized: false,
    focused: true,
    bounds: { ...bounds },
  },
  renderer: {
    responsive: true,
    readyState: 'complete',
    visibilityState: 'visible',
    hasFocus: true,
    viewport: { width: 1442, height: 912, devicePixelRatio: 1.25 },
    surface: { exists: true, active: true, bounds: { ...surfaceBounds } },
  },
})

describe('benchmark window validity contract', () => {
  it('parses Win32 diagnostics when a foreign window title contains literal control characters', () => {
    const input = '{"before":{"foregroundTitle":"Batman\u0007HBO"},"after":{"foregroundTitle":"plain"}}'
    expect(parseWin32Json(input)).toEqual({
      before: { foregroundTitle: 'Batman HBO' },
      after: { foregroundTitle: 'plain' },
    })
  })

  it('accepts a stable native window, renderer, viewport and active surface', () => {
    expect(classifyWindowState(validState(), expected, { requireFocus: true })).toEqual({
      valid: true,
      reasonCodes: [],
    })
  })

  it.each([
    ['WINDOW_MISSING', state => { state.native.exists = false }],
    ['WINDOW_HIDDEN', state => { state.native.visible = false }],
    ['WINDOW_MINIMIZED', state => { state.native.minimized = true }],
    ['WINDOW_UNFOCUSED', state => { state.native.focused = false }],
    ['WINDOW_BOUNDS_CHANGED', state => { state.native.bounds.width -= 1 }],
    ['OS_WINDOW_MISSING', state => { state.os.exists = false }],
    ['OS_WINDOW_HIDDEN', state => { state.os.visible = false }],
    ['OS_WINDOW_MINIMIZED', state => { state.os.minimized = true }],
    ['OS_FOREGROUND_MISMATCH', state => { state.os.targetIsForeground = false }],
    ['OS_WINDOW_BOUNDS_CHANGED', state => { state.os.bounds.width -= 1 }],
    ['RENDERER_UNRESPONSIVE', state => { state.renderer.responsive = false }],
    ['DOCUMENT_HIDDEN', state => { state.renderer.visibilityState = 'hidden' }],
    ['DOCUMENT_UNFOCUSED', state => { state.renderer.hasFocus = false }],
    ['VIEWPORT_CHANGED', state => { state.renderer.viewport.height -= 1 }],
    ['DPR_CHANGED', state => { state.renderer.viewport.devicePixelRatio = 1 }],
    ['SURFACE_INACTIVE', state => { state.renderer.surface.active = false }],
    ['SURFACE_BOUNDS_CHANGED', state => { state.renderer.surface.bounds.width -= 1 }],
  ])('reports %s deterministically', (reason, mutate) => {
    const state = validState()
    mutate(state)
    expect(classifyWindowState(state, expected, { requireFocus: true })).toMatchObject({
      valid: false,
      reasonCodes: expect.arrayContaining([reason]),
    })
  })

  it('marks the whole measurement BENCHMARK_INVALID and withholds FPS after any invalid checkpoint', () => {
    const invalidCheckpoint = validState()
    invalidCheckpoint.native.minimized = true
    const result = classifyMeasurement({
      before: validState(),
      checkpoints: [validState(), invalidCheckpoint, validState()],
      after: validState(),
      expected,
      rawFps: 12.34,
      requireFocus: true,
    })

    expect(result).toEqual({
      status: 'BENCHMARK_INVALID',
      valid: false,
      reasonCodes: ['WINDOW_MINIMIZED'],
      fps: null,
      rawFps: 12.34,
    })
  })

  it('exposes FPS only when every observed state is valid', () => {
    expect(classifyMeasurement({
      before: validState(),
      checkpoints: [validState()],
      after: validState(),
      expected,
      rawFps: 58.75,
      requireFocus: true,
    })).toEqual({
      status: 'PERFORMANCE_VALID',
      valid: true,
      reasonCodes: [],
      fps: 58.75,
      rawFps: 58.75,
    })
  })
})

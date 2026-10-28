import { test, expect } from 'vitest'
import { assertCanvasState, samePositions, stateDelta } from './ev14-canvas-observation.mjs'

const snapshot = (dx = 0, dy = 0) => ({ source: 'MOUNTED_PRODUCT_DOM', canvasMounted: true, focused: true, visible: true,
  items: [{ id: 'f', kind: 'frame', x: 48 + dx, y: 32 + dy }, ...Array.from({ length: 6 }, (_, index) => ({ id: `c${index}`, kind: 'nodus', x: 80 + index * 350 + dx, y: 80 + dy }))] })
const children = Array.from({ length: 6 }, (_, index) => `c${index}`)

test('runtime projection requires every mounted Frame and child coordinate', () => {
  expect(assertCanvasState(snapshot(), 'f', children)).toEqual(snapshot())
  expect(() => assertCanvasState({ ...snapshot(), items: snapshot().items.slice(0, 6) }, 'f', children)).toThrow('IDENTITY')
  const broken = snapshot(); broken.items[2].x = NaN
  expect(() => assertCanvasState(broken, 'f', children)).toThrow('UNOBSERVABLE')
  expect(() => assertCanvasState({ ...snapshot(), focused: false }, 'f', children)).toThrow('NOT_OBSERVABLE')
})

test('observed geometry compares all seven items and catches partial Undo', () => {
  expect(stateDelta(snapshot(), snapshot(38, 28))).toHaveLength(7)
  expect(stateDelta(snapshot(), snapshot(38, 28)).every(item => item.dx === 38 && item.dy === 28)).toBe(true)
  expect(samePositions(snapshot(), snapshot())).toBe(true)
  const partial = snapshot(); partial.items[3].x += 38
  expect(samePositions(snapshot(), partial)).toBe(false)
})

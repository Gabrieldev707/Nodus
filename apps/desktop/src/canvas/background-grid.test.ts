import { expect, it } from 'vitest'
import { backgroundGridGap, backgroundDotSize } from './background-grid.js'
it('bounds visible background density at overview while staying aligned to world grid multiples', () => {
  expect(backgroundGridGap(1)).toBe(24)
  expect(backgroundGridGap(.5)).toBe(24)
  expect(backgroundGridGap(.25)).toBe(48)
  expect(backgroundGridGap(.125)).toBe(96)
  expect(backgroundGridGap(.05)).toBe(384)
  for (const zoom of [.05, .1, .2, .4, .8, 1, 2.2]) {
    expect(backgroundGridGap(zoom) * zoom).toBeGreaterThanOrEqual(12)
    expect(Number.isInteger(backgroundGridGap(zoom) / 24)).toBe(true)
  }
})

it('keeps dots one CSS pixel wide through the supported zoom range without changing world geometry', () => {
  for (const zoom of [.05, .1, .25, .5, 1, 2.2]) expect(backgroundDotSize(zoom) * zoom).toBeCloseTo(1)
})

import { describe, expect, it } from 'vitest'
import { tabKeyIndex } from './keyboard.js'

describe('tab keyboard navigation', () => {
  it('wraps arrow navigation and supports Home/End without stealing unrelated keys', () => {
    expect(tabKeyIndex('ArrowRight', 2, 3)).toBe(0)
    expect(tabKeyIndex('ArrowLeft', 0, 3)).toBe(2)
    expect(tabKeyIndex('Home', 2, 3)).toBe(0)
    expect(tabKeyIndex('End', 0, 3)).toBe(2)
    expect(tabKeyIndex('Tab', 1, 3)).toBe(null)
    expect(tabKeyIndex('Enter', 1, 3)).toBe(null)
    expect(tabKeyIndex('ArrowRight', 0, 0)).toBe(null)
  })
})

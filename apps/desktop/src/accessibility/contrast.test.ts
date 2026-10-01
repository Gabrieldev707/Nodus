import { describe, expect, it } from 'vitest'
import { themePalettes } from '../../electron/shared/theme-palette.js'

function luminance(hex: string) {
  const channels = [1, 3, 5].map(offset => parseInt(hex.slice(offset, offset + 2), 16) / 255)
    .map(value => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)
  return channels[0]! * 0.2126 + channels[1]! * 0.7152 + channels[2]! * 0.0722
}
function ratio(a: string, b: string) {
  const first = luminance(a); const second = luminance(b)
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05)
}

describe.each(Object.entries(themePalettes))('%s accessibility contrast', (_theme, palette) => {
  it('ordinary text and semantic operational text retain AA across reading surfaces', () => {
    for (const text of [palette.text, palette['text-secondary'], palette['text-muted'], palette.running, palette.waiting, palette.blocked, palette.failed]) {
      for (const background of [palette.background, palette.surface, palette['surface-secondary']]) {
        expect(ratio(text, background)).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
  it('focus and meaningful control boundaries remain perceivable at 3:1', () => {
    for (const background of [palette.background, palette.surface, palette['surface-secondary']]) {
      expect(ratio(palette.text, background)).toBeGreaterThanOrEqual(3)
      expect(ratio(palette['border-strong'], background)).toBeGreaterThanOrEqual(3)
    }
  })
})

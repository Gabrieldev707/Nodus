import { describe, expect, it } from 'vitest'
import { defaultAppearance, readAppearance, resolveTheme, saveAppearance } from './appearance.js'

function storage(initial: Record<string, string> = {}) {
  const values = new Map(Object.entries(initial))
  return { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => { values.set(key, value) } }
}

describe('Appearance preference contract', () => {
  it('starts following OS with Graphite dark and Comfortable density', () => {
    expect(readAppearance(storage()).settings).toMatchObject({ version: 1, appearance: 'SYSTEM', darkTone: 'GRAPHITE', density: 'COMFORTABLE', uiFont: 'GEIST', monoFont: 'JETBRAINS_MONO' })
  })
  it.each([
    ['LIGHT', 'TRUE_BLACK', true, 'light'], ['DARK', 'GRAPHITE', false, 'graphite'],
    ['DARK', 'TRUE_BLACK', false, 'true-black'], ['SYSTEM', 'GRAPHITE', true, 'graphite'],
    ['SYSTEM', 'TRUE_BLACK', true, 'true-black'], ['SYSTEM', 'TRUE_BLACK', false, 'light'],
  ] as const)('resolves %s / %s with OS dark=%s', (appearance, darkTone, osDark, want) => {
    expect(resolveTheme({ ...defaultAppearance, appearance, darkTone }, osDark)).toBe(want)
  })
  it('migrates legacy themes without deleting the old preference', () => {
    const old = storage({ 'nodus-theme': 'dark' })
    expect(readAppearance(old).settings).toMatchObject({ appearance: 'DARK', darkTone: 'TRUE_BLACK' })
    expect(readAppearance(storage({ 'nodus-theme': 'light' })).settings.appearance).toBe('LIGHT')
    expect(old.getItem('nodus-theme')).toBe('dark')
  })
  it('roundtrips settings and strips unknown properties', () => {
    const local = storage()
    const settings = { ...defaultAppearance, density: 'SPACIOUS' as const, uiFont: 'SYSTEM' as const }
    expect(saveAppearance(local, settings)).toBeNull()
    expect(readAppearance(local).settings).toEqual(settings)
    local.setItem('nodus-appearance-v1', JSON.stringify({ ...settings, script: 'untrusted' }))
    expect(readAppearance(local).settings).not.toHaveProperty('script')
  })
  it.each(['{', 'null', '{"version":2}', '{"version":1,"density":"GIANT"}'])('recovers invalid stored data %s', (value) => {
    const result = readAppearance(storage({ 'nodus-appearance-v1': value }))
    expect(result.settings).toEqual(defaultAppearance)
    expect(result.persistenceError).not.toBeNull()
  })
  it('survives denied reads and reports failed writes', () => {
    const denied = { getItem: () => { throw new Error('denied') }, setItem: () => { throw new Error('quota') } }
    expect(readAppearance(denied).settings).toEqual(defaultAppearance)
    expect(readAppearance(denied).persistenceError).not.toBeNull()
    expect(saveAppearance(denied, defaultAppearance)).not.toBeNull()
  })
})

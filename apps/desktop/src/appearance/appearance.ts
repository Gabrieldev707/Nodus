import { themePalettes, windowChromeHeight, type ResolvedTheme } from '../../electron/shared/theme-palette.js'

export interface AppearanceSettings {
  version: 1; appearance: 'LIGHT' | 'DARK' | 'SYSTEM'; darkTone: 'GRAPHITE' | 'TRUE_BLACK';
  density: 'COMPACT' | 'COMFORTABLE' | 'SPACIOUS'; uiFont: 'GEIST' | 'SYSTEM'; monoFont: 'JETBRAINS_MONO' | 'SYSTEM'
}
function choice<Value extends string>(value: unknown, allowed: readonly Value[]): Value {
  if (typeof value !== 'string' || !allowed.includes(value as Value)) throw new Error('Invalid appearance value')
  return value as Value
}
function parseAppearance(value: unknown): AppearanceSettings {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Invalid appearance record')
  const input = value as Record<string, unknown>
  if (input['version'] !== 1) throw new Error('Unsupported appearance version')
  return {
    version: 1, appearance: choice(input['appearance'], ['LIGHT', 'DARK', 'SYSTEM'] as const),
    darkTone: choice(input['darkTone'], ['GRAPHITE', 'TRUE_BLACK'] as const),
    density: choice(input['density'], ['COMPACT', 'COMFORTABLE', 'SPACIOUS'] as const),
    uiFont: choice(input['uiFont'], ['GEIST', 'SYSTEM'] as const),
    monoFont: choice(input['monoFont'], ['JETBRAINS_MONO', 'SYSTEM'] as const),
  }
}
export const defaultAppearance: Readonly<AppearanceSettings> = Object.freeze({ version: 1, appearance: 'SYSTEM', darkTone: 'GRAPHITE', density: 'COMFORTABLE', uiFont: 'GEIST', monoFont: 'JETBRAINS_MONO' })
export const appearanceStorageKey = 'nodus-appearance-v1'
type PreferenceStorage = Pick<Storage, 'getItem' | 'setItem'>
export function readAppearance(storage: PreferenceStorage): { settings: AppearanceSettings; persistenceError: string | null } {
  try {
    const saved = storage.getItem(appearanceStorageKey)
    if (saved !== null) return { settings: parseAppearance(JSON.parse(saved)), persistenceError: null }
    const legacy = storage.getItem('nodus-theme')
    return { settings: { ...defaultAppearance, ...(legacy === 'light' ? { appearance: 'LIGHT' as const } : legacy === 'dark' ? { appearance: 'DARK' as const, darkTone: 'TRUE_BLACK' as const } : {}) }, persistenceError: null }
  } catch { return { settings: { ...defaultAppearance }, persistenceError: 'Saved appearance could not be read. Defaults are active.' } }
}
export function saveAppearance(storage: PreferenceStorage, settings: AppearanceSettings): string | null {
  try { storage.setItem(appearanceStorageKey, JSON.stringify(parseAppearance(settings))); return null }
  catch { return 'Appearance changed for this window but could not be saved.' }
}
export function resolveTheme(settings: AppearanceSettings, osDark: boolean): ResolvedTheme {
  if (settings.appearance === 'LIGHT' || (settings.appearance === 'SYSTEM' && !osDark)) return 'light'
  return settings.darkTone === 'TRUE_BLACK' ? 'true-black' : 'graphite'
}
export function applyAppearance(root: HTMLElement, settings: AppearanceSettings, osDark: boolean): ResolvedTheme {
  const theme = resolveTheme(settings, osDark)
  root.dataset['theme'] = theme
  root.dataset['density'] = settings.density.toLowerCase()
  root.dataset['uiFont'] = settings.uiFont.toLowerCase()
  root.dataset['monoFont'] = settings.monoFont.toLowerCase()
  root.style.colorScheme = theme === 'light' ? 'light' : 'dark'
  root.style.setProperty('--chrome-height', `${windowChromeHeight}px`)
  for (const [key, value] of Object.entries(themePalettes[theme])) root.style.setProperty(`--${key}`, value)
  return theme
}
// Getting localStorage itself can throw in a restricted profile.
export const browserPreferenceStorage: PreferenceStorage = {
  getItem: (key) => window.localStorage.getItem(key),
  setItem: (key, value) => window.localStorage.setItem(key, value),
}

import { afterEach, describe, expect, it } from 'vitest'
import en from './en.json'
import pt from './pt-BR.json'
import { detectLocale, formatMessage, getLocale, initializeLocalePreference, localePersistenceFailed, localePersistencePending, LOCALE_STORAGE_KEY, plural, productLabel, readLocalePreference, setLocalePreference } from './i18n.js'

afterEach(() => { setLocalePreference('system') })
describe('interface locale boundary', () => {
  it('translates controlled Handoff warnings without changing unknown content', async () => {
    await setLocalePreference('pt-BR')
    expect(productLabel('Uses saved context only. Confirmation captures this snapshot without dispatch.')).toBe('Usa apenas contexto salvo. A confirmação captura esta prévia sem enviá-la.')
    expect(productLabel('No executor profile is selected for this capture.')).toBe('Nenhum perfil de executor está selecionado para esta captura.')
    expect(productLabel('User note: ação')).toBe('User note: ação')
  })
  it('hydrates the native owner and waits for confirmed writes; failures are visible', async () => {
    await initializeLocalePreference({ localePreference: async () => 'pt-BR', saveLocalePreference: async () => {} })
    expect(getLocale()).toBe('pt-BR')
    let confirm: (() => void) | undefined
    const pending = setLocalePreference('en', { localePreference: async () => 'pt-BR', saveLocalePreference: () => new Promise<void>(resolve => { confirm = resolve }) })
    expect(localePersistencePending()).toBe(true)
    confirm!(); await pending
    expect(localePersistencePending()).toBe(false); expect(localePersistenceFailed()).toBe(false)
    await setLocalePreference('pt-BR', { localePreference: async () => 'en', saveLocalePreference: async () => { throw new Error('blocked') } })
    expect(localePersistencePending()).toBe(false); expect(localePersistenceFailed()).toBe(true)
  })
  it('selects supported system languages and falls back to English', () => {
    expect(detectLocale(['pt-BR', 'en-US'])).toBe('pt-BR')
    expect(detectLocale(['pt-PT'])).toBe('pt-BR')
    for (const language of ['en-GB', 'fr-FR', '']) expect(detectLocale([language])).toBe('en')
    expect(detectLocale([])).toBe('en')
  })
  it('ignores corrupt, obsolete or unavailable preference storage', () => {
    expect(readLocalePreference({ getItem: () => 'pt-BR' })).toBe('pt-BR')
    expect(readLocalePreference({ getItem: () => '{broken' })).toBe('system')
    expect(readLocalePreference({ getItem: () => { throw new Error('blocked') } })).toBe('system')
    expect(readLocalePreference(null)).toBe('system')
    expect(LOCALE_STORAGE_KEY).toBe('nodus.locale.v1')
  })
  it('requires complete locale parity and equal interpolation fields', () => {
    expect(Object.keys(pt).sort()).toEqual(Object.keys(en).sort())
    for (const key of Object.keys(en) as Array<keyof typeof en>) {
      expect(pt[key].trim(), key).not.toBe('')
      expect([...pt[key].matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort(), key).toEqual([...en[key].matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort())
    }
  })
  it('falls back to English and interpolates literal content without HTML or recursive evaluation', () => {
    expect(formatMessage('settings.language', {}, 'pt-BR', {})).toBe('Language')
    const version = '<script>{version}</script>'
    expect(formatMessage('settings.version', { version }, 'pt-BR')).toBe('Nodus ' + version + ' · produto local')
  })
  it('uses locale plural rules and preserves exact identifier parameters', () => {
    setLocalePreference('pt-BR')
    expect(getLocale()).toBe('pt-BR')
    expect(plural('counts.filesChanged', 1)).toBe('1 arquivo alterado')
    expect(plural('counts.filesChanged', 2)).toBe('2 arquivos alterados')
    setLocalePreference('en')
    expect(plural('counts.filesChanged', 0)).toBe('0 files changed')
    expect(formatMessage('settings.version', { version: '0.0.1' })).toContain('0.0.1')
  })
  it('keeps the product catalogs free of Unicode replacement characters and accidental control characters', () => {
    for (const [locale, catalog] of Object.entries({ en, pt })) for (const [key, value] of Object.entries(catalog)) { expect([...value].some(char => { const code = char.codePointAt(0)!; return code === 0xfffd || code < 32 && ![9,10,13].includes(code) }), locale + ':' + key).toBe(false) }
    expect(formatMessage('uc.builderNext', {}, 'pt-BR')).toContain('Aplicar um Path não o executa')
  })
})

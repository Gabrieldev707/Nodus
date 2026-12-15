import { architectureLabelsPtBR } from './architecture-labels.js'
import { useSyncExternalStore } from 'react'
import en from './en.json'
import ptBR from './pt-BR.json'
import { ADVANCED_STORAGE_KEY, plainLanguage, readAdvancedMode } from './plain-language.js'

export type Locale = 'en' | 'pt-BR'
export type LocalePreference = Locale | 'system'
export type MessageKey = keyof typeof en
type Parameters = Readonly<Record<string, string | number | undefined>>
export const LOCALE_STORAGE_KEY = 'nodus.locale.v1'
const listeners = new Set<() => void>()

export function detectLocale(languages: readonly string[]): Locale {
  return languages[0]?.toLowerCase().startsWith('pt') ? 'pt-BR' : 'en'
}
export function readLocalePreference(storage: Pick<Storage, 'getItem'> | null): LocalePreference {
  try { const value = storage?.getItem(LOCALE_STORAGE_KEY); return value === 'en' || value === 'pt-BR' ? value : 'system' } catch { return 'system' }
}
const storage = () => { try { return typeof localStorage === 'undefined' ? null : localStorage } catch { return null } }
let preference = readLocalePreference(storage())
const systemLocale = () => detectLocale(typeof window === 'undefined' || typeof navigator === 'undefined' ? ['en'] : navigator.languages)
export const getLocale = (): Locale => preference === 'system' ? systemLocale() : preference
export const getLocalePreference = () => preference
let advancedMode = readAdvancedMode(storage())
/** Modo avançado: mostra os termos técnicos originais (Handoff, Path, Blueprint…) e detalhes como hashes e plataforma. */
export const getAdvancedMode = () => advancedMode
export function setAdvancedMode(value: boolean): void {
  advancedMode = value
  try { const target = storage(); if (value) target?.setItem(ADVANCED_STORAGE_KEY, '1'); else target?.removeItem(ADVANCED_STORAGE_KEY) } catch { /* preferência só da sessão */ }
  changed()
}
let persistenceError = false
let persistencePending = false
export const localePersistenceFailed = () => persistenceError
export const localePersistencePending = () => persistencePending
interface LocalePort { localePreference(): Promise<LocalePreference>; saveLocalePreference(value: LocalePreference): Promise<void> }
const nativeLocale = (): LocalePort | undefined => typeof window === 'undefined' ? undefined : window.nodus?.appearance
const changed = () => {
  if (typeof document !== 'undefined') document.documentElement.lang = getLocale()
  for (const listener of listeners) listener()
}
export async function initializeLocalePreference(port: LocalePort | undefined = nativeLocale()): Promise<void> {
  if (!port) return
  try { const value = await port.localePreference(); preference = ['en', 'pt-BR', 'system'].includes(value) ? value : 'system' } catch { preference = 'system'; persistenceError = true }
  changed()
}
export async function setLocalePreference(value: LocalePreference, port: LocalePort | undefined = nativeLocale()): Promise<void> {
  if (!['en', 'pt-BR', 'system'].includes(value)) return
  preference = value; persistenceError = false; persistencePending = true; changed()
  try {
    if (port) await port.saveLocalePreference(value)
    else {
      const target = storage()
      if (!target) throw new Error('Storage unavailable')
      if (value === 'system') target.removeItem(LOCALE_STORAGE_KEY)
      else target.setItem(LOCALE_STORAGE_KEY, value)
    }
  } catch { persistenceError = true }
  persistencePending = false
  changed()
}
export function useLocale(): Locale {
  // A preference revision also updates System vs explicit selection when the
  // resolved locale stays the same. It never remounts content/state owners.
  useSyncExternalStore(listener => { listeners.add(listener); return () => listeners.delete(listener) }, () => `${preference}:${getLocale()}:${persistenceError}:${persistencePending}:${advancedMode}`, () => 'system:en:false:false:false')
  return getLocale()
}
export function formatMessage(key: MessageKey, parameters: Parameters = {}, locale: Locale = getLocale(), catalog: Partial<Record<MessageKey, string>> = ptBR): string {
  const raw = locale === 'pt-BR' ? catalog[key] ?? en[key] : en[key]
  const pattern = locale === 'pt-BR' && !advancedMode && raw ? plainLanguage(raw) : raw
  return (pattern ?? key).replace(/\{(\w+)\}/g, (token, name: string) => parameters[name] === undefined ? token : String(parameters[name]))
}
export const t = formatMessage
const keysByEnglish = new Map(Object.entries(en).map(([key, value]) => [value, key as MessageKey]))
const canvasFlowLabels:Readonly<Record<string,string>>={...architectureLabelsPtBR,"Implement with a Canvas agent":"Implementar com um agente no Canvas","Choose Codex or Claude Code and an execution profile inside this Canvas block. Select context, review the task and permissions, then start deliberately. Connections never trigger execution.":"Escolha Codex ou Claude Code e um perfil neste bloco do Canvas. Selecione o contexto, revise a tarefa e as permissões e inicie quando estiver pronto. As conexões não iniciam execução."}

/** For known product labels only; never apply to user content or identifiers. */
export function productLabel(english: string | null): string {
  if(english&&getLocale()==='pt-BR'&&canvasFlowLabels[english])return canvasFlowLabels[english]!

  if (english === null) return ''
  const key = keysByEnglish.get(english)
  return key ? t(key) : english
}
export function enumLabel(value: string): string {
  const key = `enum.${value}` as MessageKey
  return key in en ? t(key) : value
}
export function plural(key: 'counts.selected' | 'counts.filesChanged' | 'counts.reconciled', count: number, parameters: Parameters = {}): string {
  const category = new Intl.PluralRules(getLocale()).select(count)
  const selected = `${key}.${category}` as MessageKey
  return t(selected in en ? selected : `${key}.other` as MessageKey, { ...parameters, count })
}
if (typeof window !== 'undefined') {
  window.addEventListener('languagechange', changed)
  window.addEventListener('storage', event => { if (!nativeLocale() && (event.key === LOCALE_STORAGE_KEY || event.key === null)) { preference = readLocalePreference(storage()); persistenceError = false; changed() } })
  changed()
}

/** Notification bodies are built from parts joined by " · " (project name, short English phrases); translate each known part. */
export function notificationText(text: string): string { return text.split(' · ').map(part => productLabel(part)).join(' · ') }

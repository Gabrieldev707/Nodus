import { t } from './i18n.js'

const ipcPrefix = /^(?:[A-Za-z]*Error: )?Error invoking remote method '[^']+': (?:[A-Za-z]*Error: )?/u
const systemCodes = ['ENOENT', 'EACCES', 'EPERM', 'EBUSY', 'EEXIST', 'ENOSPC', 'ETIMEDOUT', 'ECONNREFUSED', 'ENOTFOUND'] as const
type SystemCode = typeof systemCodes[number]

/**
 * Turns an internal error or reason into text a person can read: drops Electron's IPC wrapper,
 * hides validation dumps and system error codes, and never shows raw paths from those codes.
 */
export function friendlyText(raw: string): string {
  const text = raw.replace(ipcPrefix, '').trim()
  if (!text) return ''
  if (/^FLOW_INPUT_CHANGED/u.test(text)) return t('flow.inputChanged')
  if (/^FLOW_EXECUTION_ACTIVE/u.test(text)) return t('flow.executionActive')
  if (/^FLOW_PREVIEW_(CHANGED|EXPIRED)/u.test(text)) return t('flow.previewChanged')
  if (/^FLOW_ANALYSIS_UNAVAILABLE/u.test(text)) return t('flow.analysisUnavailable')
  if (/^FLOW_(NO_PROFILE|AGENT_NOT_CONFIGURED|REVIEW_PROFILE)/u.test(text)) return t('flow.chooseProfile')
  if (text === 'TRASH_PERMANENTLY_DELETED') return t('trash.staleSnapshot')
  if (/^[[{]/u.test(text)) {
    try { JSON.parse(text); return t('errors.invalidInput') } catch { /* not a structured dump */ }
  }
  const code = /\b(E[A-Z]{3,})\b/u.exec(text)?.[1]
  if (code && (systemCodes as readonly string[]).includes(code)) return t(`errors.${code as SystemCode}`)
  return text.replace(/^[A-Z][A-Z0-9_]{3,}: /u, '')
}

export function userMessage(error: Error): string {
  return friendlyText(error.message) || t('errors.generic')
}

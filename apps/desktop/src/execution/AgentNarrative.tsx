import { SafeAgentMarkdown } from './SafeAgentMarkdown.js'
import type { AgentResponse } from '@nodus/domain'
import { t, useLocale } from '../i18n/i18n.js'
/** Rich text is restricted to the primary Agent surface; legacy Result views remain unchanged. */
export function AgentNarrative({ response, primary = false }: { readonly response: AgentResponse | null | undefined; readonly primary?: boolean }) {
  useLocale()
  if (!response) return null
  if (primary) return <section aria-label={t('as.narrative')}><SafeAgentMarkdown text={response.text} />{response.partial ? <small>{t('as.partial')}</small> : null}{response.truncated ? <small>{t('as.bounded')}</small> : null}</section>
  return <section className="run-workspace__artifact" aria-label={t('as.narrative')}><h3>{t('as.narrative')}</h3><pre tabIndex={0}>{response.text.slice(0, 8192)}</pre>{response.partial ? <p>{t('as.partial')}</p> : null}{response.truncated || response.text.length > 8192 ? <p>{t('as.bounded')}</p> : null}</section>
}

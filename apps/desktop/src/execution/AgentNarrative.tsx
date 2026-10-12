import type { AgentResponse } from '@nodus/domain'
import { t, useLocale } from '../i18n/i18n.js'
/** React text rendering only: no Markdown HTML, links/actions, or second-model summary. */
export function AgentNarrative({ response, primary = false }: { readonly response: AgentResponse | null | undefined; readonly primary?: boolean }) {
  const locale = useLocale()
  if (!response) return null
  if (primary) return <section aria-label={t('as.narrative')}><div className="agent-task-response">{response.text.slice(0,12000)}</div>{response.text.length > 12000 ? <details><summary>{locale === 'pt-BR' ? 'Ler resposta completa' : 'Read full response'}</summary><div className="agent-task-response">{response.text}</div></details> : null}{response.partial ? <small>{t('as.partial')}</small> : null}{response.truncated ? <small>{t('as.bounded')}</small> : null}</section>
  return <section className="run-workspace__artifact" aria-label={t('as.narrative')}><h3>{t('as.narrative')}</h3><pre tabIndex={0}>{response.text.slice(0, 8192)}</pre>{response.partial ? <p>{t('as.partial')}</p> : null}{response.truncated || response.text.length > 8192 ? <p>{t('as.bounded')}</p> : null}</section>
}

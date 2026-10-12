import type { AgentResponse } from '@nodus/domain'
import { t } from '../i18n/i18n.js'
/** React text rendering only: no Markdown HTML, links/actions, or second-model summary. */
export function AgentNarrative({ response }: { readonly response: AgentResponse | null | undefined }) {
  if (!response) return null
  return <section className="run-workspace__artifact" aria-label={t('as.narrative')}><h3>{t('as.narrative')}</h3><pre tabIndex={0}>{response.text.slice(0, 8192)}</pre>{response.partial ? <p>{t('as.partial')}</p> : null}{response.truncated || response.text.length > 8192 ? <p>{t('as.bounded')}</p> : null}</section>
}

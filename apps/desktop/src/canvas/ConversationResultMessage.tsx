import { useEffect, useState } from 'react'
import type { Source } from '@nodus/domain'
import type { StructuredRunDetail } from '@nodus/orchestration'
import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import { AgentNarrative } from '../execution/AgentNarrative.js'
import { runPresentation } from '../execution/run-presentation.js'

/** Presentation from authoritative Run detail; original captured Source stays intact. */
export function ConversationResultMessage({ source, onUse }: { source: Source; onUse: () => void }) {
 const locale = useLocale()
 const [detail,setDetail] = useState<StructuredRunDetail | null>(null)
 useEffect(() => {
  let current=true
  if (source.locator.runId && window.nodus) void window.nodus.execution.runDetail(source.projectId,source.locator.runId).then(value=>{if(current)setDetail(value)},()=>{if(current)setDetail(null)})
  return ()=>{current=false}
 },[source.projectId,source.locator.runId])
 const view=detail ? runPresentation(detail) : null
 return <article className="conversation-focus__message conversation-focus__message--result"><small>{t('ct.executor')} · {String(source.metadata['executorId'])} · <time dateTime={source.createdAt}>{new Date(source.createdAt).toLocaleString(locale)}</time></small><div className="conversation-focus__text"><strong>{view?.headline ?? t('ct.resultFallback')}</strong>{view ? <p>{view.metric}{view.reason ? ' · '+view.reason : ''}</p> : null}</div><AgentNarrative response={detail?.agentResponse} />{detail?.run.agentSessionId ? <Button variant="secondary" onClick={() => window.dispatchEvent(new CustomEvent('nodus:agent-session-open',{ detail: { projectId: source.projectId,sessionId: detail.run.agentSessionId } }))}>{locale === 'pt-BR' ? 'Abrir sessão do agente' : 'Open agent session'}</Button> : null}<details className="conversation-result"><summary>{t('ct.provenance')}</summary><p>{t('ui.executor_output_added_explicitly_excluded_from_future_handof_3ef215')}</p><pre tabIndex={0}>{source.payload ?? t('ct.resultFallback')}</pre></details><Button variant="ghost" type="button" onClick={onUse}>{t('ui.use_result_for_next_handoff_e3a8ff')}</Button></article>
}

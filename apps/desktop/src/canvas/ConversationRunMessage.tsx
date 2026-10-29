import { useState } from 'react'
import type { Source } from '@nodus/domain'
import type { StructuredRunDetail } from '@nodus/orchestration'
import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import { runPresentation } from '../execution/run-presentation.js'
import { friendlyText } from '../i18n/user-message.js'

export function ConversationRunMessage({detail, objective, source, onUse, onCorrection, onRefresh}: { detail: StructuredRunDetail; objective?: string | undefined; source?: Source | undefined; onUse: (source: Source) => void; onCorrection: () => void; onRefresh: () => void }) {
 useLocale()
 const view = runPresentation(detail)
 const [error,setError] = useState<string | null>(null), [stopping,setStopping] = useState(false)
 const stop = async () => {
  if(stopping)return
  setStopping(true);setError(null)
  try { await window.nodus!.environment.stop(detail.run.projectId,detail.run.terminalSessionId);onRefresh() } catch(cause){setError(friendlyText(String(cause)))}finally{setStopping(false)}
 }
 return <article className="conversation-run-card" tabIndex={-1} data-state={view.status} data-run-id={detail.run.id}>
 <header><strong role="status">{view.headline}</strong><small>{view.duration}</small></header>
 <p className="conversation-run-card__objective">{objective}</p><p>{view.model} · {view.reasoning}</p><p>{view.metric}</p>
 {view.reason ? <p>{friendlyText(view.reason)}</p> : null}
 {!view.active && !detail.result ? <p role="status">{t('loop.finalizing')}</p> : null}
 {detail.result ? <p>{detail.result.testResults ? t('loop.testEvidence') : t('loop.notValidated')}</p> : null}
 <div className="conversation-run-card__actions">
 {view.active ? <Button variant="destructive" type="button" disabled={stopping} onClick={()=>void stop()}>{stopping ? t('loop.stopping') : t('ui.stop_cae7d5')}</Button> : <Button variant="secondary" type="button" onClick={onCorrection}>{t('loop.continue')}</Button>}
 {source ? <Button variant="ghost" type="button" onClick={()=>onUse(source)}>{t('ui.use_result_for_next_handoff_e3a8ff')}</Button> : null}
 <Button variant="ghost" type="button" onClick={()=>window.dispatchEvent(new CustomEvent('nodus:run-details',{detail:{projectId:detail.run.projectId,handle:{runId:detail.run.id,handoffId:detail.run.handoffId,terminalSessionId:detail.run.terminalSessionId}}}))}>{t('loop.viewResult')}</Button>
 </div>
 <details><summary>{t('ct.provenance')}</summary><dl><dt>Run</dt><dd>{detail.run.id}</dd><dt>Handoff</dt><dd>{detail.run.handoffId}</dd><dt>{t('ui.observed_changes_4e87b8')}</dt><dd>{detail.result?.changedFiles.map(path=><div key={path}><code>{path}</code></div>)}</dd></dl>{detail.result?.testResults ? <pre>{JSON.stringify(detail.result.testResults,null,2)}</pre> : null}{source ? <pre tabIndex={0}>{source.payload}</pre> : null}</details>
 {error ? <p role="alert">{error}</p> : null}
 </article>
}

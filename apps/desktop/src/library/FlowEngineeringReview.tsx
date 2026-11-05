import { useEffect, useRef, useState } from 'react'
import type { StructuredRunPreview } from '@nodus/orchestration'
import { libraryText } from '@nodus/domain'
import type { FlowStepView } from '@nodus/core'
import { useSessionContext } from '../navigation/SessionContext.js'
import { Button } from '../appearance/Button.js'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { getLocale, t, useLocale } from '../i18n/i18n.js'
import { userMessage } from '../i18n/user-message.js'
import { structuredRunApproval, withReviewedApproval } from '../permissions/reviewed-operation.js'

type Profile = Awaited<ReturnType<NonNullable<Window['nodus']>['execution']['profiles']>>[number]
type Prepared = { preview: StructuredRunPreview; nodeId: string; purpose: 'ANALYZE' | 'IMPLEMENT' }

/** Preparing never dispatches work; the reviewed preview is bound to its step by Core. */
export function FlowEngineeringReview({ projectId, pathId, step, canImplement, onRefresh }: { projectId: string; pathId: string; step: FlowStepView | null; canImplement: (step: FlowStepView) => boolean; onRefresh: () => void }) {
  useLocale()
  const continuity = useSessionContext()
  const locale = getLocale() === 'pt-BR' ? 'pt-BR' : 'en'
  const [profiles, setProfiles] = useState<Profile[]>([]), [profileId, setProfileId] = useState('')
  const [prepared, setPrepared] = useState<Prepared | null>(null), [resultOpen, setResultOpen] = useState(false)
  const [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null)
  const inFlight = useRef(false)
  useEffect(() => {
    let active = true
    void window.nodus!.execution.profiles(projectId).then(all => {
      if (!active) return
      const eligible = all.filter(profile => profile.executorId === 'codex' || profile.executorId === 'claude')
      setProfiles(eligible); setProfileId(eligible.find(profile => profile.sandboxMode === 'read-only')?.id ?? eligible[0]?.id ?? '')
    }).catch(cause => { if (active) setError(cause instanceof Error ? userMessage(cause) : t('errors.generic')) })
    return () => { active = false }
  }, [projectId])
  useEffect(() => { setResultOpen(false); setError(null) }, [step?.nodeId])
  const perform = async (action: () => Promise<void>) => {
    if (inFlight.current) return
    inFlight.current = true; setBusy(true); setError(null)
    try { await action() } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t('errors.generic')) }
    finally { inFlight.current = false; setBusy(false); onRefresh() }
  }
  if (!step) return null
  const active = step.execution?.status === 'STARTING' || step.execution?.status === 'RUNNING'
  const prepare = (purpose: 'ANALYZE' | 'IMPLEMENT') => perform(async () => {
    await continuity?.flush?.()
    const preview = await window.nodus!.library.flowPreview(projectId, pathId, step.nodeId, purpose === 'ANALYZE' ? profileId || null : null, locale, purpose)
    setPrepared({ preview, nodeId: step.nodeId, purpose })
  })
  const start = () => perform(async () => {
    if (!prepared) return
    const { preview, nodeId } = prepared
    // A cancelled/failed approval must be prepared again: Core owns single-use attempts.
    setPrepared(null)
    const handle = await withReviewedApproval(window.nodus!.permissions, [structuredRunApproval(projectId, preview.executionConfig.executorId, preview.previewId)], () => window.nodus!.library.flowStart(projectId, pathId, nodeId, preview.previewId))
    window.dispatchEvent(new CustomEvent('nodus:run-details', { detail: { projectId, handle } }))
  })
  const execution = step.execution
  return <>
    <details className="flow-run__engineering" key={step.nodeId} open={step.status === 'WAITING_APPROVAL'}>
      <summary>{t('flow.engineering')} · {libraryText(step.title, locale)}</summary>
      {step.method ? <dl><dt>{t('flow.question')}</dt><dd>{step.method.question[locale]}</dd><dt>{t('flow.delivery')}</dt><dd>{step.method.delivery[locale]}</dd><dt>{t('flow.acceptance')}</dt><dd>{step.method.acceptance[locale]}</dd></dl> : null}
      <p>{t('flow.recorded')}</p>
      <label>{t('flow.profile')}<select value={profileId} disabled={busy || active} onChange={event => setProfileId(event.target.value)}>{profiles.map(profile => <option key={profile.id} value={profile.id}>{profile.name}</option>)}</select></label>
      {!profiles.length ? <p>{t('flow.chooseProfile')}</p> : null}
      <div className="flow-run__actions">
        <Button type="button" variant="secondary" disabled={busy || active || !profileId} onClick={() => void prepare('ANALYZE')}>{t('flow.analyze')}</Button>
        {step.status === 'WAITING_APPROVAL' && canImplement(step) ? <Button type="button" variant="primary" disabled={busy || active} onClick={() => void prepare('IMPLEMENT')}>{t('flow.approveRun')}</Button> : null}
        {execution?.output ? <Button type="button" variant="secondary" onClick={() => setResultOpen(true)}>{t(execution.purpose === 'ANALYZE' ? 'flow.analysisResult' : 'flow.result')}</Button> : null}
      </div>
    </details>
    {error ? <p role="alert">{error}</p> : null}
    {prepared ? <NavigationDialog family="execution" size="L" title={t('flow.review')} onClose={() => { if (!busy) setPrepared(null) }}>
      {prepared.purpose === 'ANALYZE' ? <p>{t('flow.readOnly')}</p> : null}
      <p>{prepared.preview.executorLabel} · {prepared.preview.profileName} · {prepared.preview.executionConfig.sandboxMode} · {prepared.preview.executionConfig.permissionMode}</p>
      <p>{prepared.preview.scope.workspacePath}</p>
      <pre className="flow-review__payload" tabIndex={0}>{prepared.preview.instruction}</pre>
      <details><summary>{t('ui.exact_compiled_payload_d9214a')}</summary><pre className="flow-review__payload" tabIndex={0}>{prepared.preview.snapshot.serialization}</pre></details>
      <Button variant="ghost" type="button" disabled={busy} onClick={() => setPrepared(null)}>{t('ui.cancel_19766e')}</Button>
      <Button variant="primary" type="button" disabled={busy} onClick={() => void start()}>{t('flow.startReviewed')}</Button>
    </NavigationDialog> : null}
    {resultOpen && execution?.output ? <NavigationDialog family="execution" size="L" title={t(execution.purpose === 'ANALYZE' ? 'flow.analysisResult' : 'flow.result')} onClose={() => { if (!busy) setResultOpen(false) }}>
      <pre className="flow-review__payload" tabIndex={0}>{execution.output}</pre>
      {step.type === 'NOTE' && execution.purpose === 'ANALYZE' ? <p>{t('flow.applyWarning')}</p> : <p>{t('flow.recorded')}</p>}
      {error ? <p role="alert">{error}</p> : null}
      <Button variant="ghost" type="button" disabled={busy} onClick={() => setResultOpen(false)}>{t('ui.cancel_19766e')}</Button>
      {step.type === 'NOTE' && execution.purpose === 'ANALYZE' && execution.status === 'COMPLETED' ? <Button variant="primary" type="button" disabled={busy} onClick={() => void perform(async () => {
        await continuity?.flush?.()
        await window.nodus!.library.flowApplyAnalysis(projectId, pathId, step.nodeId)
        window.dispatchEvent(new CustomEvent('nodus:note-saved', { detail: { projectId, nodeId: step.nodeId } }))
        setResultOpen(false)
      })}>{t('flow.applyAnalysis')}</Button> : null}
    </NavigationDialog> : null}
  </>
}

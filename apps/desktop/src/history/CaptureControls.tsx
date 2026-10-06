import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import { useEffect, useRef, useState } from 'react'
import type { ArchiveCaptureInput, CapturePolicy } from '@nodus/domain'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'

const policyKeys = { OFF: 'hp.captureOff', ASK: 'hp.captureAsk', ALWAYS: 'hp.captureAlways' } as const
const policyLabel = (policy: CapturePolicy) => t(policyKeys[policy])
export function CapturePolicyControl() {
  useLocale()

  const [policy, setPolicy] = useState<CapturePolicy | null>(null); const [error, setError] = useState('')
  useEffect(() => { void window.nodus?.archive.policy().then(setPolicy).catch(() => setError(t("ui.capture_settings_unavailable_891173"))) }, [])
  return <div className="history-policy"><label>{t("ui.history_capture_policy_8f81ff")}<select aria-label={t("ui.history_capture_policy_8f81ff")} value={policy ?? 'OFF'} disabled={!policy} onChange={event => { const next = event.target.value as CapturePolicy; void window.nodus?.archive.setPolicy(next).then(setPolicy).catch(() => setError(t("ui.policy_was_not_saved_df005c"))) }}>{Object.keys(policyKeys).map(value => <option key={value} value={value}>{policyLabel(value as CapturePolicy)}</option>)}</select></label><small>{t("ui.global_setting_default_off_eligible_activity_means_an_explic_4d910d")}</small>{error ? <p role="alert">{error}</p> : null}</div>
}
export function ConversationArchiveCapture({ projectId, nodeId, provider, content, eligibleEvent }: { projectId: string; nodeId: string; provider: string; content: string; eligibleEvent: string }) {
  useLocale()

  const [policy, setPolicy] = useState<CapturePolicy | null>(null); const [status, setStatus] = useState(t('ui.not_archived_9ab5e4')); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const [ask, setAsk] = useState<ArchiveCaptureInput | null>(null)
  useEffect(() => { setStatus(t("ui.not_archived_9ab5e4")) }, [content,provider])
  const previous = useRef(eligibleEvent)
  const pending = useRef<ArchiveCaptureInput | null>(null)
  useEffect(() => { void window.nodus?.archive.policy().then(setPolicy).catch(() => setError(t("ui.history_capture_unavailable_67ec3a"))) }, [])
  const input = (mode: 'EXPLICIT' | 'ELIGIBLE_LOCAL_EVENT'): ArchiveCaptureInput => ({ requestId: crypto.randomUUID(), projectId, originNodeId: nodeId, title: t("ui.value_capture_2ecb61", { value0: provider === 'manual' ? t('hp.localConversation') : provider }), sourceKind: provider === 'chatgpt' ? 'CHATGPT_WEB' : provider === 'claude' ? 'CLAUDE_WEB' : provider === 'gemini' ? 'GEMINI_WEB' : 'NODUS_CONVERSATION', providerId: ['chatgpt','claude','gemini'].includes(provider) ? provider as 'chatgpt' | 'claude' | 'gemini' : null, content, captureMethod: 'EXPLICIT_USER_PASTE', mode })
  const save = async (value: ArchiveCaptureInput) => {
    if (!window.nodus) return
    setBusy(true); setError(''); pending.current = value
    try {
      const result = await window.nodus.archive.capture(value)
      if (result.status === 'ASK_REQUIRED') { setAsk(value); setStatus(t("ui.not_archived_awaiting_your_choice_fce3c9")) }
      else { setAsk(null); pending.current = null; setStatus(result.status === 'CAPTURED' ? t('hp.capturedInHistory') : t('ui.not_archived_9ab5e4')) }
      setPolicy(await window.nodus.archive.policy())
    } catch { setError(t("ui.history_capture_failed_your_local_content_remains_available__02cf38")) }
    finally { setBusy(false) }
  }
  useEffect(() => {
    if (eligibleEvent === previous.current) return
    previous.current = eligibleEvent
    if (eligibleEvent && content.trim()) void save(input('ELIGIBLE_LOCAL_EVENT'))
  }, [eligibleEvent])
  return <div className="conversation-history-capture"><small>{policy ? policyLabel(policy) : t("ui.loading_capture_policy_244da1")} · <span role="status">{status}</span></small><Button variant="secondary" actionIcon="save" type="button" disabled={busy || !content.trim()} onClick={() => void save(input('EXPLICIT'))}>{t("ui.save_to_history_12abfe")}</Button>{error ? <><small role="alert">{error}</small><Button variant="secondary" type="button" disabled={busy} onClick={() => { if (pending.current) void save(pending.current) }}>{t("ui.retry_archive_0e8aad")}</Button></> : null}{ask ? <NavigationDialog size="S" family="history" title={t("ui.save_this_capture_to_history_b01d96")} onClose={() => void save({ ...ask, decision: false })}><p>{t("ui.save_the_explicit_local_excerpt_as_an_immutable_historical_r_7f2b34")}</p><Button variant="primary" actionIcon="save" type="button" disabled={busy} onClick={() => void save({ ...ask, decision: true })}>{t("ui.save_capture_c44da1")}</Button><Button variant="secondary" type="button" disabled={busy} onClick={() => void save({ ...ask, decision: false })}>{t("ui.do_not_archive_756eea")}</Button></NavigationDialog> : null}</div>
}

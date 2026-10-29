import { ExecutorGlyph } from '../icons.js'
import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import type { StructuredRunDetail, StructuredRunHandle } from '@nodus/orchestration'
import { CircleAlert, CircleCheck, ExternalLink, FileCode2, Files, LoaderCircle, MessageSquareText, ScrollText, Square, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { AgentNarrative } from './AgentNarrative.js'
import { runPresentation } from './run-presentation.js'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { userMessage } from '../i18n/user-message.js'

export function RunWorkspace({ projectId, handle, onClose, onOpenEnvironment, onOpenNode }: {
  readonly projectId: string
  readonly handle: StructuredRunHandle
  readonly onClose: () => void
  readonly onOpenEnvironment: () => void
  readonly onOpenNode: (nodeId: string) => void
}) {
  useLocale()

  const [detail, setDetail] = useState<StructuredRunDetail | null>(null)
  const [log, setLog] = useState<Awaited<ReturnType<NonNullable<Window['nodus']>['environment']['log']>> | null>(null)
  const [logPending, setLogPending] = useState(false)
  const [diff, setDiff] = useState<string | null>(null)
  const [conversationText, setConversationText] = useState<string | null>(null)
  const [conversationTargets, setConversationTargets] = useState<Array<{ id: string; title: string }> | null>(null)
  const [targetId, setTargetId] = useState(''), [adding, setAdding] = useState(false)
  const addingGuard = useRef(false)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(Date.now())
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    const origin = document.activeElement
    const frame = requestAnimationFrame(() => panel.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true }))
    return () => {
      cancelAnimationFrame(frame)
      if (origin instanceof HTMLElement && origin.isConnected && origin.tabIndex >= 0 && origin.getClientRects().length > 0 && !origin.closest('[inert]')) origin.focus({ preventScroll: true })
      else document.querySelector<HTMLButtonElement>(`.project-header button[aria-label="${t('ui.commands_b269dc')}"]`)?.focus({ preventScroll: true })
    }
  }, [handle.runId])
  const refresh = useCallback(async () => {
    if (!window.nodus) return
    try { setDetail(await window.nodus.execution.runDetail(projectId, handle.runId)); setError(null) }
    catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.run_state_could_not_be_loaded_5b9a6b")) }
  }, [handle.runId, projectId])
  useEffect(() => { void refresh(); const id = window.setInterval(() => { setTick(Date.now()); void refresh() }, 1000); return () => window.clearInterval(id) }, [refresh])
  const presentation = useMemo(() => detail ? runPresentation(detail, tick) : null, [detail, tick])
  const openNodeType = async (type: 'FILES' | 'CONVERSATION') => {
    const snapshot = await window.nodus!.canvas.snapshot(projectId)
    const node = snapshot.nodes.find(item => item.type === type)
    if (!node) throw new Error(`${type.toLowerCase()} node is no longer available`)
    onOpenNode(node.id)
  }
  const prepareConversation = async () => {
    try { setConversationText(await window.nodus!.execution.formatRunResult(projectId, handle.runId)); const snapshot = await window.nodus!.canvas.snapshot(projectId); const targets = snapshot.nodes.filter(node => node.type === 'CONVERSATION').map(node => ({ id: node.id, title: String(node.configuration['title'] ?? 'Conversation') })); setConversationTargets(targets); setTargetId(targets[0]?.id ?? '') }
    catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.conversation_result_could_not_be_prepared_81e90b")) }
  }
  const addToConversation = async () => {
    if (addingGuard.current || !targetId) return
    addingGuard.current = true; setAdding(true)
    try { await window.nodus!.execution.addResultToConversation(projectId, handle.runId, targetId); window.dispatchEvent(new CustomEvent('nodus:conversation-result')); setConversationTargets(null); onOpenNode(targetId); onClose() }
    catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.result_could_not_be_added_1c0922")) }
    finally { addingGuard.current = false; setAdding(false) }
  }
  const readLog = async () => {
    if (!window.nodus || logPending) return
    setLogPending(true); setError(null)
    try { setLog(await window.nodus.environment.log(projectId, handle.terminalSessionId)) }
    catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t('ui.log_unavailable_adee0f')) }
    finally { setLogPending(false) }
  }
  const openDiff = () => void window.nodus!.execution.runDiff(projectId, handle.runId).then(setDiff).catch(cause => setError(cause instanceof Error ? userMessage(cause) : t("ui.diff_unavailable_ac50c6")))
  const failed = presentation?.status === 'FAILED' || presentation?.status === 'INTERRUPTED' || presentation?.status === 'TIMEOUT'

  return <aside ref={panel} className="run-workspace" aria-label={t("ui.run_workspace_730e76")} onKeyDown={event => {
    if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); event.stopPropagation(); onClose() }
  }}>
    <header><div className="run-workspace__identity">{detail && ['codex', 'claude', 'shell', 'api'].includes(detail.run.adapterId) ? <ExecutorGlyph executor={detail.run.adapterId as 'codex' | 'claude' | 'shell' | 'api'} size={24} /> : null}<span><small>{t("ui.run_00d60e")}</small><strong>{presentation?.executor ?? t('polish.loading')}</strong></span></div><Button variant="icon" type="button" aria-label={t("ui.close_run_workspace_0b31aa")} onClick={onClose}><X /></Button></header>
    {presentation && detail ? <>
      <section className="run-workspace__primary" data-state={presentation.status}>
        <div className="run-workspace__status-icon" aria-hidden="true">{presentation.status === 'COMPLETED' ? <CircleCheck /> : failed ? <CircleAlert /> : <LoaderCircle className={presentation.status === 'RUNNING' || presentation.status === 'STARTING' ? 'run-spinner' : undefined} />}</div>
        <div><h2><span role="status" aria-atomic="true">{presentation.headline}</span></h2><p className="run-workspace__metric">{presentation.metric}</p>{presentation.reason ? <p className="run-workspace__reason">{presentation.reason}</p> : presentation.active ? <p>{t("ui.execution_is_in_progress_c6487a")}</p> : null}</div>
      </section>
      <p className="inspector-hint">{presentation.active ? t("uc.runningNext") : failed ? t("uc.failureNext") : t("uc.completeNext")}</p>
      <div className="run-workspace__facts"><div><dt>{t("ui.model_5e2c61")}</dt><dd>{presentation.model}</dd></div><div><dt>{t("ui.reasoning_d8211e")}</dt><dd>{presentation.reasoning}</dd></div><div><dt>{t("ui.run_00d60e")}</dt><dd><code>{detail.run.id.slice(0, 8)}</code></dd></div></div>
      <div className="run-workspace__actions run-workspace__actions--primary">
        {presentation.actions.includes('VIEW_DIFF') ? <Button variant="ghost" type="button" onClick={openDiff}><FileCode2 />{t("ui.view_changes_f65ed2")}</Button> : null}
        {presentation.actions.includes('CONTINUE_IN_CONVERSATION') ? <Button variant="secondary" type="button" onClick={() => void prepareConversation()}><MessageSquareText />{t("ui.add_result_to_conversation_72a5e9")}</Button> : null}
        {failed && presentation.actions.includes('VIEW_LOG') ? <Button variant="ghost" type="button" disabled={logPending} onClick={() => void readLog()}><ScrollText />{t("ui.view_error_dcfb19")}</Button> : null}
        {presentation.actions.includes('OPEN_TERMINAL') ? <Button variant="ghost" type="button" onClick={onOpenEnvironment}><ExternalLink />{t("ui.open_terminal_ae088e")}</Button> : null}
        {presentation.actions.includes('STOP') ? <Button variant="destructive" className="run-workspace__stop" type="button" onClick={() => void window.nodus!.environment.stop(projectId, handle.terminalSessionId).then(refresh).catch(cause => setError(cause instanceof Error ? userMessage(cause) : t("ui.run_could_not_be_stopped_713372")))}><Square />{t("ui.stop_cae7d5")}</Button> : null}
      </div>
      <AgentNarrative response={detail.agentResponse} />
      <details className="run-workspace__details"><summary>{t("ui.details_45989d")}</summary>
        <dl className="run-workspace__facts"><div><dt>{t("ui.profile_d696a3")}</dt><dd>{presentation.profile}</dd></div><div><dt>{t("ui.model_5e2c61")}</dt><dd>{presentation.model}</dd></div><div><dt>{t("ui.reasoning_d8211e")}</dt><dd>{presentation.reasoning}</dd></div><div><dt>{t("ui.duration_4fc52a")}</dt><dd>{presentation.duration}</dd></div><div><dt>{t("ui.context_a6e600")}</dt><dd>{detail.context ? t('polish.itemsBytes', { items: detail.context.itemCount, bytes: detail.context.bytes.toLocaleString() }) : t("ui.persisted_with_handoff_a7f740")}</dd></div><div><dt>{t("ui.run_00d60e")}</dt><dd><code>{detail.run.id}</code></dd></div><div><dt>{t("ui.exit_code_ccc6eb")}</dt><dd>{detail.result?.exitCode ?? t('polish.unavailable')}</dd></div></dl>
        {typeof detail.run.metadata['failureReason'] === 'string' ? <p><strong>{t('uc.rawReason')}</strong> <code>{detail.run.metadata['failureReason']}</code></p> : null}
        {detail.result ? <section className="run-workspace__result"><h3>{t("ui.observed_changes_4e87b8")}</h3><p>{detail.result.changedFiles.length ? t('polish.changedFiles', { count: detail.result.changedFiles.length }) : detail.run.metadata['gitObservationAvailable'] === true ? t("ui.no_changed_files_observed_009831") : t('uc.changesUnreported')}</p>{detail.result.changedFiles.length ? <ul>{detail.result.changedFiles.map(file => <li key={file}><code>{file}</code></li>)}</ul> : null}</section> : null}
        <div className="run-workspace__actions run-workspace__actions--secondary">
          {presentation.actions.includes('OPEN_FILES') ? <Button variant="ghost" type="button" onClick={() => void openNodeType('FILES').catch(cause => setError(cause instanceof Error ? userMessage(cause) : t("ui.files_unavailable_2c0cd8")))}><Files />{t("ui.open_files_6e60f9")}</Button> : null}
          {!failed && presentation.actions.includes('VIEW_LOG') ? <Button variant="ghost" type="button" disabled={logPending} onClick={() => void readLog()}><ScrollText />{t("ui.view_log_a76646")}</Button> : null}
        </div>
      </details>
      {log ? <section className="run-workspace__artifact" aria-label={t("ui.terminal_log_f6595e")}><header><h3>{t("ui.terminal_log_f6595e")}</h3><Button variant="ghost" type="button" onClick={() => setLog(null)}>{t("ui.close_log_fbddd3")}</Button></header><pre>{log.content || t("uc.logEmpty")}</pre><p>{log.truncated ? t("ui.showing_the_bounded_tail_of_value_bytes_16aed4", { value0: log.bytes.toLocaleString() }) : t("uc.logBytes", { count: log.bytes })}</p></section> : null}
      {diff !== null ? <section className="run-workspace__artifact"><header><h3>{t("ui.deterministic_diff_96d6e8")}</h3><Button variant="ghost" type="button" onClick={() => setDiff(null)}>{t("ui.close_7d9eb7")}</Button></header><pre>{diff || t('polish.diffEmpty')}</pre></section> : null}
      {conversationText !== null ? <section className="run-workspace__artifact"><header><h3>{t("ui.deterministic_conversation_result_a18cd7")}</h3><Button variant="ghost" type="button" onClick={() => setConversationText(null)}>{t("ui.close_7d9eb7")}</Button></header><pre>{conversationText}</pre><Button variant="ghost" actionIcon="copy" type="button" onClick={() => void navigator.clipboard.writeText(conversationText)}>{t("ui.copy_result_c46797")}</Button></section> : null}
    </> : <p role="status">{t("ui.loading_run_e49441")}</p>}
    {error ? <p className="inspector-error" role="alert">{error}</p> : null}
    {conversationTargets ? <NavigationDialog size="M" family="execution" title={t("ui.add_result_to_conversation_72a5e9")} onClose={() => { if (!adding) setConversationTargets(null) }}><p>{t("ui.save_this_observed_value_result_as_local_context_in_one_conv_5e62bd", { value0: detail?.run.adapterId })}</p><label>{t("ui.conversation_ccca18")}<select aria-label={t("ui.result_conversation_a1a96b")} value={targetId} onChange={event => setTargetId(event.target.value)} disabled={adding}>{conversationTargets.map(node => <option key={node.id} value={node.id}>{node.title} · {node.id.slice(0, 8)}</option>)}</select></label><pre tabIndex={0}>{conversationText}</pre><Button variant="primary" actionIcon="add" type="button" disabled={adding || !targetId} onClick={() => void addToConversation()}>{t("ui.add_local_result_66494b")}</Button><Button variant="ghost" type="button" disabled={adding} onClick={() => setConversationTargets(null)}>{t("ui.cancel_19766e")}</Button></NavigationDialog> : null}
  </aside>
}

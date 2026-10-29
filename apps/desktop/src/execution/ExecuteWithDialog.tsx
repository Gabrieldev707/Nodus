import { IdentitySelect } from '../appearance/IdentitySelect.js'
import { IdentityLabel } from '../appearance/IdentityLabel.js'
import { Button } from '../appearance/Button.js'
import { enumLabel, t, useLocale } from '../i18n/i18n.js'
import type { StructuredRunHandle, StructuredRunSource, StructuredRunPreview } from '@nodus/orchestration'
import { useEffect, useMemo, useRef, useState } from 'react'

import { ProfileEditor } from '../context/ContextInspector.js'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { PermissionRequests } from '../permissions/PermissionCenter.js'
import { ExecutorGlyph } from '../icons.js'
import { availableRunProfiles, executorChoices, type ExecutionCatalog, type PrimaryExecutorId } from './run-presentation.js'
import { userMessage } from '../i18n/user-message.js'
import { friendlyText } from '../i18n/user-message.js'

export interface ExecuteWithSource {
  readonly agentSessionId?: string
  readonly profileId?: string
  readonly executorId?: 'codex' | 'claude'
  /** UI-only completion ownership; never part of the execution source sent to IPC. */
  readonly onStarted?: () => void
  readonly source: StructuredRunSource
  readonly instruction: string
  readonly label: string
}

export function ExecuteWithDialog({ projectId, request, onClose, onStarted, inline = false }: {
  readonly inline?: boolean
  readonly projectId: string
  readonly request: ExecuteWithSource
  readonly onClose: () => void
  readonly onStarted: (handle: StructuredRunHandle) => void
}) {
  const pt = useLocale() === 'pt-BR'

  const [profiles, setProfiles] = useState<Awaited<ReturnType<NonNullable<Window['nodus']>['execution']['profiles']>>>([])
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [catalog, setCatalog] = useState<ExecutionCatalog>([])
  const [executorId, setExecutorId] = useState<PrimaryExecutorId>('codex')
  const [profileId, setProfileId] = useState('')
  const [editingProfile, setEditingProfile] = useState(false)
  const [instruction, setInstruction] = useState(request.instruction)
  const [resumeRunId, setResumeRunId] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<StructuredRunPreview | null>(null)
  const starting = useRef(false)
  const options = useMemo(() => availableRunProfiles(profiles, catalog), [profiles, catalog])
  const choices = useMemo(() => executorChoices(profiles, catalog), [profiles, catalog])
  const compatibleProfiles = options.filter(item => item.profile.executorId === executorId)
  const selected = options.find(item => item.profile.id === profileId)

  useEffect(() => {
    let active = true
    if (!window.nodus) return
    void Promise.all([window.nodus.execution.profiles(projectId), window.nodus.execution.catalog()]).then(([nextProfiles, nextCatalog]) => {
      if (!active) return
      setProfiles(nextProfiles); setCatalog(nextCatalog); setCatalogLoading(false)
      const preferred = executorChoices(nextProfiles, nextCatalog).find(item => item.state === 'AVAILABLE')
      setExecutorId(request.executorId ?? preferred?.id ?? 'codex')
      setProfileId(request.profileId ?? preferred?.profileId ?? '')
    }).catch(cause => { if (active) { setCatalogLoading(false); setError(cause instanceof Error ? userMessage(cause) : t("ui.execution_choices_could_not_be_loaded_fd1589")) } })
    return () => { active = false }
  }, [projectId])

  const chooseExecutor = (value: PrimaryExecutorId) => {
    const choice = choices.find(item => item.id === value)
    setPreview(null); setEditingProfile(false); setResumeRunId(''); setExecutorId(value); setProfileId(choice?.profileId ?? ''); setError(choice?.unavailableReason ?? null)
  }
  const prepare = async () => {
    if (!window.nodus || !profileId || !instruction.trim()) return
    setPending(true); setError(null)
    try {
      setPreview(await window.nodus.execution.previewRun({ projectId, profileId, source: request.source, instruction, ...(request.agentSessionId ? { agentSessionId: request.agentSessionId } : {}), ...(resumeRunId.trim() ? { resumeRunId: resumeRunId.trim() } : {}) }))
    }
    catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.run_could_not_be_started_f02bed")) }
    finally { setPending(false) }
  }
  const start = async () => {
    if (!window.nodus || !preview || starting.current) return
    starting.current = true; setPending(true); setError(null)
    try {
      let settled = false
      const running = window.nodus.execution.startRun(projectId, preview.previewId).finally(() => { settled = true })
      // "Run with …" after reviewing the exact contract is the consent: grant that one dispatch request, once, no lasting rule.
      for (let attempt = 0; attempt < 40 && !settled; attempt++) {
        const request = (await window.nodus.permissions.snapshot(projectId)).pending.find(item => item.resource === `executor:${executorId}`)
        if (request) { await window.nodus.permissions.resolve({ requestId: request.id, decision: 'ALLOW', persistScope: null }); break }
        await new Promise(resolve => setTimeout(resolve, 150))
      }
      onStarted(await running); onClose()
    }
    catch (cause) { setPreview(null); setError(cause instanceof Error ? userMessage(cause) : t("ui.run_could_not_start_prepare_a_new_preview_0d187d")) }
    finally { starting.current = false; setPending(false) }
  }

  const content = <>
    <p className="run-launcher__source">{t("ui.context_source_8db15e")}{' '}<strong>{request.label}</strong></p>
    {!inline || !preview ? <div className="executor-card-grid" aria-label={t("ui.choose_an_executor_f6e4e4")}>{choices.map(choice => <Button variant="ghost" aria-pressed={executorId === choice.id} className="executor-card" data-state={choice.state} disabled={pending || catalogLoading || Boolean(request.agentSessionId)} key={choice.id} onClick={() => chooseExecutor(choice.id)} type="button"><ExecutorGlyph executor={choice.id} size={24} /><strong>{choice.label}</strong><span>{choice.provider}</span>{catalogLoading ? <small role="status">{t("uc.detectingExecutor")}</small> : choice.state === 'UNAVAILABLE' ? <small>{t("ui.unavailable_ca1844")}</small> : null}</Button>)}</div> : null}
    {selected && (!inline || !preview) ? <p className="execution-config-summary" role="status"><strong>{t("hp.executionSettings")}</strong>{" · "}<IdentityLabel identity={selected.profile.executorId} label={selected.label}/>{" · "}{selected.profile.executorId === "shell" ? t("uc.notApplicable") : selected.profile.model ?? t("uc.cliUnreported")}{" · "}{selected.profile.executorId === "shell" ? t("uc.notApplicable") : selected.profile.reasoningMode ? enumLabel(selected.profile.reasoningMode) : t("uc.effortUnreported")}</p> : null}
    {!inline || !preview ? <label className="run-launcher__instruction">{t("ui.instruction_112f3c")}<textarea placeholder={t('placeholder.ExecuteWithDialog_87_0')} aria-label={t("ui.run_instruction_ebb2a1")} disabled={pending || request.source.kind === 'HANDOFF'} value={instruction} onChange={event => { setPreview(null); setInstruction(event.target.value) }} /></label> : null}
    {['codex','claude'].includes(executorId) && !request.agentSessionId ? <details><summary>{executorId === 'claude' ? (pt ? 'Continuar sessão oficial do Claude Code' : 'Continue official Claude Code session') : t("ui.official_codex_continuation_d93813")}</summary><p>{t("ui.leave_empty_for_a_new_session_from_compiled_context_to_resum_7d3e27")}</p><label>{t("ui.previous_nodus_run_e2b2fd")}<input placeholder={t('placeholder.ExecuteWithDialog_88_0')} aria-label={t("ui.previous_nodus_run_for_official_resume_772442")} disabled={pending} value={resumeRunId} onChange={event => { setPreview(null); setResumeRunId(event.target.value) }} /></label></details> : <p>{t("ui.continuation_uses_a_new_session_from_compiled_context_no_off_54870b")}</p>}
    {preview ? <p role="status">{preview.continuation ? preview.continuation.vendor === 'claude' ? (pt ? 'Retomada oficial do Claude Code: ' : 'Official Claude Code resume: ') + preview.continuation.vendorSessionId : t("ui.official_codex_resume_value_prior_history_retained_by_the_ve_a63558", { value0: preview.continuation.vendorSessionId }) : executorId === 'codex' ? t("ui.new_official_codex_session_the_cli_persists_its_history_for__3ea165") : executorId === 'claude' ? (pt ? 'Nova sessão oficial do Claude Code a partir do contexto revisado.' : 'New official Claude Code session from reviewed context.') : t("ui.new_session_from_compiled_context_2905ba")} {t("ui.execution_deadline_10_minutes_dc2e62")}</p> : null}
    {selected ? <details className="run-launcher__advanced"><summary>{t("ui.advanced_9f088d")}</summary><p>{t('uc.projectProfileScope')}</p>{editingProfile ? <ProfileEditor key={selected.profile.id} projectId={projectId} profile={selected.profile} catalog={catalog.filter(entry => ['codex','claude','shell'].includes(entry.capabilities.adapterId))} onSaved={saved => { setProfiles(prior => [...prior.filter(item => item.id !== saved.id), saved]); setProfileId(saved.id); setExecutorId(saved.executorId as PrimaryExecutorId); setPreview(null); setEditingProfile(false) }} onDeleted={() => { setPreview(null); setProfileId(''); setEditingProfile(false); void window.nodus!.execution.profiles(projectId).then(setProfiles).catch(cause => setError(friendlyText(String(cause)))) }} onError={setError} /> : <Button variant="secondary" type="button" disabled={pending} onClick={() => { setPreview(null); setEditingProfile(true) }}>{t('uc.editProjectProfile')}</Button>}<label>{t("ui.execution_profile_9ab814")}<IdentitySelect label={t('ui.run_profile_89a99e')} disabled={pending||Boolean(request.agentSessionId)} value={profileId} onChange={value=>{setPreview(null);setProfileId(value)}} options={compatibleProfiles.map(item=>({value:item.profile.id,label:item.profile.name,identity:item.profile.executorId}))}/></label><dl className="run-launcher__summary"><div><dt>{t("ui.model_5e2c61")}</dt><dd>{selected.profile.executorId === 'shell' ? t("uc.notApplicable") : selected.profile.model ?? t("uc.cliUnreported")}</dd></div><div><dt>{t("ui.scope_b073f6")}</dt><dd>{t("ui.current_project_workspace_43695f")}</dd></div><div><dt>{t("ui.permissions_abccc7")}</dt><dd>{selected.profile.permissionMode ?? t("uc.profileDefault")}</dd></div></dl></details> : null}
    {preview ? <section className="execution-preview" aria-label={t("ui.handoff_preview_e5b9ad")}><h3><IdentityLabel identity={executorId} label={t("ui.review_before_run_be4877")}/></h3>{preview.executionContract ? <p>{t('as.contract')} <code>{preview.executionContract.sha256}</code><br />{t('as.contextBoundary')}<br />{t('as.policy')} {preview.executionContract.contract.permissions.effectiveSandbox} · {preview.executionContract.contract.permissions.approvalPolicy} · {t('as.network')}</p> : null}<p>{t("ui.target_value_value_f860ba", { value0: preview.executorLabel, value1: preview.profileName })}</p><dl className="run-launcher__summary"><div><dt>{t("ui.model_5e2c61")}</dt><dd>{preview.executionConfig.executorId === 'shell' ? t("uc.notApplicable") : preview.executionConfig.model ?? t("uc.cliUnreported")}</dd></div><div><dt>{t("ui.reasoning_d8211e")}</dt><dd>{preview.executionConfig.executorId === 'shell' ? t("uc.notApplicable") : preview.executionConfig.reasoningMode ? enumLabel(preview.executionConfig.reasoningMode) : t("uc.effortUnreported")}</dd></div><div><dt>{t("ui.permissions_abccc7")}</dt><dd>{preview.executionConfig.permissionMode ?? t("uc.profileDefault")}</dd></div></dl><p>{t("ui.working_directory_e6a57e")}{' '}<code>{preview.scope.workspacePath}</code></p><p>{t("ui.included_value_items_value_bytes_value_estimated_tokens_7e5ae8", { value0: preview.context.itemCount, value1: preview.context.bytes, value2: preview.context.estimatedTokens })}</p><ul>{preview.snapshot.manifest.items.map(item => <li key={item.contextItemId}>{item.sourceType} · {item.pathOrUrl ?? item.sourceId} · {item.inclusionReason}</li>)}</ul><details><summary>{t("ui.excluded_context_36a116")}</summary><p>{t("ui.all_other_project_files_conversations_provider_history_and_p_7533f1")}</p><ul>{preview.excluded.map((item, index) => <li key={index}>{item.label} · {friendlyText(item.reason)}</li>)}</ul></details><details><summary>{t("ui.exact_compiled_payload_d9214a")}</summary><pre tabIndex={0}>{preview.snapshot.serialization}</pre></details><details><summary>{t("ui.manifest_and_integrity_hash_6559fd")}</summary><pre>{JSON.stringify(preview.snapshot.manifest, null, 2)}</pre></details><p>{t("ui.instruction_value_96bf14", { value0: preview.instruction })}</p><p>{executorId === 'shell' ? t("ui.terminal_runs_the_instruction_as_a_shell_command_context_is__e13ed4") : t("ui.the_official_executor_receives_this_instruction_and_compiled_2c3c14")}</p><Button variant="secondary" type="button" disabled={pending} onClick={() => void start()}>{pending ? t("ui.starting_82b936") : t("ui.run_with_value_aeb653", { value0: preview.executorLabel })}</Button><Button variant="ghost" actionIcon="back" type="button" disabled={pending} onClick={() => setPreview(null)}>{t("ui.back_76900f")}</Button></section> : <Button variant="primary" className="inspector-primary" disabled={pending || editingProfile || !profileId || !instruction.trim()} onClick={() => void prepare()} type="button">{pending ? t("ui.preparing_74a6b5") : t("ui.preview_handoff_704609")}</Button>}
    <Button variant="ghost" type="button" disabled={pending} onClick={onClose}>{t("ui.cancel_19766e")}</Button>
    {pending && preview ? <PermissionRequests projectId={projectId} compact /> : null}
    {error ? <p className="inspector-error" role="alert">{error}</p> : null}
  </>
  return inline ? <section className="conversation-execution-review" aria-label={t('ui.execute_with_661d5b')}><header><h3>{t('ui.review_before_run_be4877')}</h3></header>{content}</section> : <NavigationDialog size="L" family="execution" title={t('ui.execute_with_661d5b')} onClose={() => { if (!pending) onClose() }}>{content}</NavigationDialog>
}

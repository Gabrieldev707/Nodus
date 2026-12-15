import { IdentityLabel } from '../appearance/IdentityLabel.js'
import { Button } from '../appearance/Button.js'
import { t, useLocale, getAdvancedMode } from '../i18n/i18n.js'

const platformName = (platform: string) => { const key = `env.platform.${platform}` as Parameters<typeof t>[0]; const text = t(key); return text === key ? platform : text }
const shellName = (shell: string) => /powershell|pwsh/i.test(shell) ? t('env.shell.powershell') : /cmd(\.exe)?$/i.test(shell) ? t('env.shell.cmd') : shell.split(/[\\/]/).pop() ?? shell
import type { ActivityCategory, EnvironmentSnapshot, ManagedProcessInfo, ManagedProcessLog } from '@nodus/domain'
import { Activity, Boxes, FolderGit2 } from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { tabKeyIndex } from '../accessibility/keyboard.js'
import { StatusLabel } from '../appearance/StatusLabel.js'
import { userMessage } from '../i18n/user-message.js'


type Tab = 'overview' | 'processes' | 'activity'
const ACTIVITY_PAGE_SIZE = 100
const categories: readonly ('ALL' | ActivityCategory)[] = ['ALL', 'PROJECT', 'CANVAS', 'PROCESS', 'EXECUTION', 'CONTEXT', 'BROWSER', 'RESOURCE']
const duration = (ms: number | null) => ms === null ? 'Unavailable' : ms < 60_000 ? `${Math.floor(ms / 1000)} s` : `${Math.floor(ms / 60_000)} min`
const memory = (bytes: number | null) => bytes === null ? 'Unavailable' : `${(bytes / 1048576).toFixed(1)} MiB`
const short = (value: string | null) => value ? value.slice(0, 10) : 'Unavailable'

function ProcessActions({ projectId, process, pending, onAction, onOpenNode, onLog }: {
  readonly projectId: string; readonly process: ManagedProcessInfo; readonly pending: boolean
  readonly onAction: (action: 'interrupt' | 'stop', process: ManagedProcessInfo) => void
  readonly onOpenNode: (nodeId: string) => void; readonly onLog: (process: ManagedProcessInfo) => void
}) {
  useLocale()

  return <div className="environment-actions" data-project-id={projectId}>
    {process.canOpenTerminal && process.nodeId ? <Button variant="ghost" type="button" disabled={pending} onClick={() => onOpenNode(process.nodeId!)}>{t("ui.open_terminal_ae088e")}</Button> : null}
    <Button variant="secondary" type="button" disabled={!process.canInterrupt || pending} title={process.kind === 'BROWSER' ? t("ui.browser_sessions_do_not_support_interruption_a9d41c") : process.canInterrupt ? t("ui.send_ctrl_c_to_this_managed_terminal_7a313b") : t("ui.this_terminal_is_not_live_6b8d83")} onClick={() => onAction('interrupt', process)}>{t("ui.interrupt_b62523")}</Button>
    <Button variant="destructive" actionIcon="stop" type="button" disabled={!process.canStop || pending} onClick={() => onAction('stop', process)}>{t("ui.stop_cae7d5")}</Button>
    <Button variant="ghost" actionIcon="preview" type="button" disabled={!process.logAvailable || pending} title={process.logAvailable ? t("ui.read_the_bounded_local_terminal_log_tail_414c43") : t("ui.no_terminal_log_is_available_for_this_session_5785f7")} onClick={() => onLog(process)}>{t("ui.view_log_a76646")}</Button>
  </div>
}

export function EnvironmentPanel({ projectId, initialTab, highlightActivityId, onClose, onOpenNode }: { readonly projectId: string; readonly initialTab?: Tab; readonly highlightActivityId?: string | null; readonly onClose: () => void; readonly onOpenNode: (nodeId: string) => void }) {
  const locale = useLocale()

  const [tab, setTab] = useState<Tab>(initialTab ?? 'overview'); const [snapshot, setSnapshot] = useState<EnvironmentSnapshot | null>(null)
  const tabId = useId()
  const tabs: readonly Tab[] = ['overview', 'processes', 'activity']
  const [initialActivity, setInitialActivity] = useState<EnvironmentSnapshot['activity'] | null>(null)
  const [category, setCategory] = useState<'ALL' | ActivityCategory>('ALL'); const [error, setError] = useState<string | null>(null)
  const [activityLimit, setActivityLimit] = useState(ACTIVITY_PAGE_SIZE)
  const [processScope, setProcessScope] = useState<'ALL' | 'LIVE' | 'TERMINAL' | 'BROWSER'>('ALL')
  const [pending, setPending] = useState<string | null>(null); const [log, setLog] = useState<ManagedProcessLog | null>(null)
  const refresh = useCallback(async () => {
    try { if (!window.nodus) throw new Error('Local Environment service unavailable'); setSnapshot(await window.nodus.environment.snapshot(projectId)); setError(null) }
    catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.environment_unavailable_2ccc3d")) }
  }, [projectId])
  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => {
    if (initialTab !== 'activity' || !window.nodus) return
    let active = true
    void window.nodus.environment.activity(projectId).then(items => { if (active) setInitialActivity(items) }).catch(cause => { if (active) setError(cause instanceof Error ? userMessage(cause) : t("ui.activity_unavailable_4a902e")) })
    return () => { active = false }
  }, [initialTab, projectId])
  const action = async (name: 'interrupt' | 'stop', process: ManagedProcessInfo) => {
    setPending(process.sessionId); setError(null)
    try { await window.nodus!.environment[name](projectId, process.sessionId); await refresh() }
    catch (cause) { setError(cause instanceof Error ? userMessage(cause) : `Could not ${name} the managed process`) }
    finally { setPending(null) }
  }
  const readLog = async (process: ManagedProcessInfo) => {
    setPending(process.sessionId); setError(null)
    try { setLog(await window.nodus!.environment.log(projectId, process.sessionId)) }
    catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.log_unavailable_adee0f")) }
    finally { setPending(null) }
  }
  const activitySource = snapshot?.activity ?? initialActivity
  const activity = useMemo(() => activitySource?.filter(item => category === 'ALL' || item.category === category) ?? [], [activitySource, category])
  const visibleActivity = useMemo(() => activity.slice(0, activityLimit), [activity, activityLimit])
  const processes = useMemo(() => snapshot?.processes.filter(item => processScope === 'ALL' || processScope === 'LIVE' && item.canStop || item.kind === processScope) ?? [], [snapshot, processScope])
  return <NavigationDialog size="L" family="environment" title={t("ui.project_environment_25d944")} onClose={onClose}>
    <div className="environment-tabs" role="tablist" aria-label={t("ui.project_environment_sections_f39f46")} onKeyDown={event => {
      const next = tabKeyIndex(event.key, tabs.indexOf(tab), tabs.length)
      if (next === null) return
      event.preventDefault(); event.stopPropagation(); setTab(tabs[next]!); (event.currentTarget.children[next] as HTMLElement).focus()
    }}>
      {tabs.map(value => <Button variant="ghost" type="button" key={value} id={`${tabId}-${value}`} role="tab" aria-controls={`${tabId}-panel`} tabIndex={tab === value ? 0 : -1} aria-selected={tab === value} onClick={() => setTab(value)}>{value === 'overview' ? <FolderGit2 aria-hidden="true" /> : value === 'processes' ? <Boxes aria-hidden="true" /> : <Activity aria-hidden="true" />}{value === 'overview' ? t("ui.overview_d4b1ea") : value === 'processes' ? t("ui.processes_4a81a7") : t("ui.activity_38da15")}{value === 'processes' ? <span>{snapshot?.processes.filter(item => item.canStop).length ?? 0}</span> : null}</Button>)}
    </div>
    <div role="tabpanel" id={`${tabId}-panel`} aria-labelledby={`${tabId}-${tab}`} tabIndex={0}>
    {error ? <p role="alert" className="inspector-error">{error}</p> : null}
    {!snapshot && !initialActivity ? <p role="status">{t("ui.reading_project_environment_f7c958")}</p> : null}
    {snapshot && tab === 'overview' ? <div className="environment-overview">
      <Button className="environment-agent-shortcut" variant="secondary" onClick={() => { onClose(); window.dispatchEvent(new CustomEvent('nodus:agent-session-open',{ detail: { projectId } })) }}><span className="agent-provider-links">{locale==='pt-BR'?'Agentes':'Agents'} · <IdentityLabel identity="codex" label="Codex"/> / <IdentityLabel identity="claude" label="Claude Code"/></span></Button>
      <section><h3>{t("ui.workspace_87bb59")}</h3><dl><div><dt>{t("ui.path_62fa5a")}</dt><dd><code>{snapshot.project.workspacePath}</code></dd></div><div><dt>{t("ui.platform_c78ffe")}</dt><dd>{getAdvancedMode() ? snapshot.platform : platformName(snapshot.platform)}</dd></div><div><dt>{t("ui.shell_a73328")}</dt><dd>{getAdvancedMode() ? <code>{snapshot.shell}</code> : shellName(snapshot.shell)}</dd></div></dl></section>
      <section><h3>{t("ui.repository_13d6ff")}</h3>{snapshot.git.available ? <dl><div><dt>{t("ui.root_44cb00")}</dt><dd><code>{snapshot.git.root}</code></dd></div><div><dt>{t("ui.branch_52656e")}</dt><dd>{snapshot.git.branch ?? 'Detached HEAD'}</dd></div>{getAdvancedMode() ? <div><dt>{t("ui.revision_2e516d")}</dt><dd><code>{short(snapshot.git.revision)}</code></dd></div> : null}<div><dt>{t("ui.changes_bbd4b6")}</dt><dd>{snapshot.git.changedFiles}</dd></div></dl> : <p>{t("ui.git_repository_information_is_unavailable_for_this_workspace_b049cd")}</p>}</section>
      <section><h3>{t("ui.execution_a45cd4")}</h3><ul className="environment-adapters">{snapshot.adapters.map(adapter => <li key={adapter.id}><span><strong><IdentityLabel identity={adapter.id} label={adapter.label}/></strong><small>{adapter.version}</small></span><StatusLabel value={adapter.state} />{adapter.reason ? <small>{adapter.reason}</small> : null}</li>)}</ul><p>{t(snapshot.profiles.length === 1 ? 'env.profiles.one' : 'env.profiles.other', { count: snapshot.profiles.length })}</p>
        <h4>{t("ui.recent_runs_53972e")}</h4><ol className="environment-runs">{snapshot.runs.slice(0, 8).map(run => <li key={run.id}><span><strong><IdentityLabel identity={run.executorId}/></strong><small>{getAdvancedMode() ? <code>{run.id.slice(0, 8)}</code> : null}{run.executionConfig ? t("ui.profile_value_vvalue_314041", { value0: run.executionConfig.profileId.slice(0, 8), value1: run.executionConfig.profileVersion }) : t("ui.no_profile_snapshot_fc2314")}</small></span><StatusLabel value={run.status} /><small>{duration(run.durationMs)} {t("ui.process_67ed89")}{' '}{run.liveProcess ? t("ui.live_247610") : run.processState?.toLowerCase() ?? 'unavailable'} {t("ui.result_b24e48")}{' '}{run.resultStatus?.toLowerCase() ?? 'pending'}</small>{run.targetNodeId ? <Button variant="ghost" type="button" onClick={() => onOpenNode(run.targetNodeId!)}>{t("ui.open_source_note_42264c")}</Button> : null}</li>)}</ol>{!snapshot.runs.length ? <p>{t("ui.no_run_history_for_this_project_e946a4")}</p> : null}
      </section>
    </div> : null}
    {snapshot && tab === 'processes' ? <section className="environment-processes" aria-label={t("ui.background_processes_73ca26")}>
      <header><div><h3>{t("ui.background_processes_73ca26")}</h3><p>{t("ui.only_processes_owned_by_nodus_are_listed_resource_counters_c_961945")}</p></div><div className="environment-process-controls"><label>{t("ui.show_0df6f1")}<select aria-label={t("ui.process_filter_7d233e")} value={processScope} onChange={event => setProcessScope(event.target.value as typeof processScope)}><option value="ALL">{t("ui.all_b5c7ae")}</option><option value="LIVE">{t("ui.live_35e0d0")}</option><option value="TERMINAL">{t("ui.terminal_d0cda4")}</option><option value="BROWSER">{t("ui.browser_141038")}</option></select></label><Button variant="ghost" actionIcon="refresh" type="button" onClick={() => void refresh()}>{t("ui.refresh_0e9161")}</Button></div></header>
      {log ? <section className="environment-log" aria-label={t("ui.terminal_log_f6595e")}><header><h3>{t("ui.terminal_log_f6595e")}{' '}<code>{log.sessionId.slice(0, 8)}</code></h3><Button variant="ghost" type="button" onClick={() => setLog(null)}>{t("ui.close_log_fbddd3")}</Button></header><pre>{log.content || 'Log is empty.'}</pre><p>{log.truncated ? t("ui.showing_the_bounded_tail_of_value_bytes_16aed4", { value0: log.bytes.toLocaleString() }) : `${log.bytes.toLocaleString()} bytes.`}</p></section> : <>
        <div className="environment-process-list">{processes.map(process => <article key={process.sessionId}>
          <header><span><strong>{process.kind === 'TERMINAL' ? t("ui.terminal_e0926f") : t("ui.browser_d31de1")}</strong><code>{process.sessionId.slice(0, 8)}</code></span><StatusLabel value={process.state} /></header>
          <dl><div><dt>{t("ui.pid_3f302a")}</dt><dd>{process.processId ?? 'Unavailable'}</dd></div><div><dt>{t("ui.duration_4fc52a")}</dt><dd>{duration(process.runtimeMs)}</dd></div><div><dt>{t("ui.ram_bf4b0c")}</dt><dd>{memory(process.ramBytes)}</dd></div><div><dt>{t("ui.peak_a57fee")}</dt><dd>{memory(process.peakRamBytes)}</dd></div><div><dt>{t("ui.cpu_db9a4c")}</dt><dd>{process.cpuPercent === null ? t("ui.unavailable_ca1844") : `${process.cpuPercent.toFixed(1)}%`}</dd></div><div><dt>{t("ui.runs_848f54")}</dt><dd>{process.runIds.length}</dd></div></dl>
          <ProcessActions projectId={projectId} process={process} pending={pending === process.sessionId} onAction={(name, item) => void action(name, item)} onOpenNode={onOpenNode} onLog={item => void readLog(item)} />
        </article>)}</div>{!processes.length ? <p>{t("ui.no_managed_process_history_matches_this_filter_408138")}</p> : null}
      </>}
    </section> : null}
    {activitySource && tab === 'activity' ? <section className="environment-activity" aria-label={t("ui.project_activity_845fde")}>
      <header><div><h3>{t("ui.activity_38da15")}</h3><p>{t("ui.durable_project_history_terminal_output_is_kept_in_logs_not__bd37e9")}</p></div><label>{t("ui.category_292c06")}<select value={category} onChange={event => { setCategory(event.target.value as typeof category); setActivityLimit(ACTIVITY_PAGE_SIZE) }}>{categories.map(item => <option key={item}>{item}</option>)}</select></label></header>
      <ol>{visibleActivity.map(item => <li key={item.id} data-notification-target={item.id === highlightActivityId}><time dateTime={item.occurredAt}>{new Date(item.occurredAt).toLocaleString()}</time><span><strong>{item.summary}</strong><small>{item.category.toLowerCase()} · {item.entityType}{item.entityId ? t("ui.value_940234", { value0: item.entityId.slice(0, 8) }) : ''}</small></span>{item.targetNodeId ? <Button variant="ghost" type="button" onClick={() => onOpenNode(item.targetNodeId!)}>{t("ui.open_in_canvas_e38503")}</Button> : <small>{t("ui.historical_record_080ca5")}</small>}</li>)}</ol>
      {!activity.length ? <p>{t("ui.no_activity_matches_this_category_31ea0f")}</p> : null}
      {activity.length ? <footer className="environment-activity-footer"><span role="status">{t("ui.showing_value_of_value_events_7b1fed", { value0: visibleActivity.length, value1: activity.length })}</span>{visibleActivity.length < activity.length ? <Button variant="secondary" type="button" onClick={() => setActivityLimit(limit => Math.min(limit + ACTIVITY_PAGE_SIZE, activity.length))}>{t("ui.show_value_more_8af6fc", { value0: Math.min(ACTIVITY_PAGE_SIZE, activity.length - visibleActivity.length) })}</Button> : null}</footer> : null}
    </section> : null}
    </div>
  </NavigationDialog>
}

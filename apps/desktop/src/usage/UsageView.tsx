import { OperationalUsage } from './OperationalUsage.js'
import '../onboarding/frontend-closure.css'
import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import type { ContextUsageTotals, UsageSnapshot } from '@nodus/domain'
import { ArrowLeft, CircleGauge } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { StatusLabel } from '../appearance/StatusLabel.js'

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const memory = (bytes: number | null) => bytes === null ? '—' : `${number.format(bytes / 1048576)} MiB`
const duration = (ms: number | null) => ms === null ? '—' : ms < 60000 ? `${Math.floor(ms / 1000)} s` : `${Math.floor(ms / 60000)} min`

function ContextRow({ project, label, value }: { readonly project: string; readonly label: string; readonly value: ContextUsageTotals }) {
  return <tr><th scope="row">{project}<span className="usage-detail">{label}</span></th><td>{value.handoffs}</td><td>{value.items}</td><td>{value.files}</td><td>{number.format(value.characters)}</td><td>{number.format(value.bytes)}</td><td>{value.estimatedTokens === null ? '—' : number.format(value.estimatedTokens)}</td></tr>
}

export function UsageView({ onCanvas, projectId }: { readonly onCanvas: () => void; readonly projectId?: string | null }) {
  useLocale()

  const [snapshot, setSnapshot] = useState<UsageSnapshot | null>(null)
  const [scope, setScope] = useState(projectId ?? 'ALL')
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { setScope(projectId ?? 'ALL') }, [projectId])
  useEffect(() => {
    let disposed = false
    let timer: number | undefined
    const refresh = async () => {
      try {
        if (!window.nodus) throw new Error('Local Usage service unavailable')
        const value = await window.nodus.usage.snapshot()
        if (!disposed) { setSnapshot(value); setError(null) }
      } catch (cause) { if (!disposed) setError(cause instanceof Error ? cause.message : t("ui.usage_unavailable_1efdde")) }
      finally { if (!disposed) timer = window.setTimeout(() => void refresh(), 5000) }
    }
    void refresh()
    return () => { disposed = true; window.clearTimeout(timer) }
  }, [])
  const sessions = useMemo(() => snapshot?.sessions.filter(row => scope === 'ALL' || row.projectId === scope) ?? [], [snapshot, scope])
  const runs = useMemo(() => snapshot?.runs.filter(row => scope === 'ALL' || row.projectId === scope) ?? [], [snapshot, scope])
  const context = useMemo(() => snapshot?.context.filter(row => scope === 'ALL' || row.projectId === scope) ?? [], [snapshot, scope])
  const projects = useMemo(() => snapshot?.context.map(row => ({ id: row.projectId, name: row.projectName })) ?? [], [snapshot])
  return <section className="usage-view" aria-label={t("ui.local_usage_2ab94d")}>
    <div className="usage-toolbar"><span><CircleGauge size={17} />{t("ui.local_measurements_62cb6a")}</span><label>{t("ui.project_985959")}<select aria-label={t("ui.project_985959")} value={scope} onChange={event => setScope(event.target.value)}><option value="ALL">{t("ui.all_projects_4b8727")}</option>{projects.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label><Button variant="ghost" onClick={onCanvas} type="button"><ArrowLeft size={14} />{t("ui.back_to_canvas_7fd47e")}</Button></div>
    {error ? <p role="alert" className="inspector-error">{error}</p> : null}
    {snapshot ? <OperationalUsage rows={snapshot.activity ?? []} project={scope} /> : null}
    <p>{t("fc.resourcesHelp")}</p>
    <section aria-labelledby="process-heading">
      <h2 id="process-heading">{t("ui.managed_processes_b38c87")}</h2>
      <p>{t("ui.root_terminal_and_browser_renderer_processes_only_child_proc_7254ea")}</p>
      {!snapshot ? <p role="status">{t("ui.reading_local_counters_8118c5")}</p> : <>
        <div className="usage-table-scroll"><table className="usage-table"><thead><tr><th scope="col">{t("ui.session_6959b4")}</th><th scope="col">{t("ui.state_a3b50c")}</th><th scope="col">{t("ui.pid_3f302a")}</th><th scope="col">{t("ui.runtime_109311")}</th><th scope="col">{t("ui.ram_bf4b0c")}</th><th scope="col">{t("ui.sampled_peak_afa692")}</th><th scope="col">{t("ui.cpu_db9a4c")}</th></tr></thead><tbody>
          {sessions.map((row) => <tr key={row.sessionId} data-session-id={row.sessionId}>
            <th scope="row">{row.projectName}<span className="usage-detail">{row.kind === 'BROWSER' ? t("ui.browser_d31de1") : t("ui.terminal_e0926f")} <code title={row.sessionId}>{row.sessionId.slice(0, 8)}</code></span></th>
            <td><StatusLabel value={row.state} /></td><td>{row.processId ?? '—'}</td><td>{duration(row.runtimeMs)}</td><td>{memory(row.ramBytes)}</td><td>{memory(row.peakRamBytes)}</td><td>{row.cpuPercent === null ? '—' : `${number.format(row.cpuPercent)}%`}</td>
          </tr>)}
          {!sessions.length ? <tr><td colSpan={7}>{t("ui.no_managed_sessions_in_this_scope_open_a_browser_or_terminal_99e5b1")}</td></tr> : null}
        </tbody></table></div>
        <p className="usage-sampled">{t("ui.sampled_value_updates_every_5_seconds_while_open_db1cfa", { value0: new Date(snapshot.sampledAt).toLocaleTimeString() })}</p>
        <details className="usage-method"><summary>{t("ui.process_measurement_notes_ffeef0")}</summary><p>{t("ui.cpu_is_normalized_to_logical_cpu_capacity_its_first_sample_i_235378")}</p></details>
        {!snapshot.metricsAvailable && sessions.some((row) => row.processId !== null) ? <p className="usage-footnote">{t("ui.process_counters_are_unavailable_on_this_host_or_for_this_sa_9893c7")}</p> : null}
      </>}
    </section>
    <section aria-labelledby="runs-heading">
      <h2 id="runs-heading">{t("ui.run_history_addf32")}</h2>
      <p>{t("ui.exact_local_lifecycle_counts_and_observed_duration_from_pers_259ee1")}</p>
      <div className="usage-table-scroll"><table className="usage-table"><thead><tr><th scope="col">{t("ui.project_executors_0d1006")}</th><th scope="col">{t("ui.total_c9b3c3")}</th><th scope="col">{t("ui.active_923406")}</th><th scope="col">{t("ui.completed_22a970")}</th><th scope="col">{t("ui.failed_031a8f")}</th><th scope="col">{t("ui.interrupted_132d12")}</th><th scope="col">{t("ui.observed_duration_c61ae0")}</th></tr></thead><tbody>
        {runs.map(row => <tr key={row.projectId}><th scope="row">{row.projectName}<span className="usage-detail">{row.executors.join(', ') || t('fc.noExecutor')}</span></th><td>{row.total}</td><td>{row.active}</td><td>{row.completed}</td><td>{row.failed}</td><td>{row.interrupted}</td><td>{duration(row.durationMs)}</td></tr>)}
        {!runs.length ? <tr><td colSpan={7}>{t("ui.no_run_history_in_this_scope_f08016")}</td></tr> : null}
      </tbody></table></div>
      <details className="usage-method"><summary>{t("ui.run_measurement_notes_70c7b0")}</summary><p>{t("ui.active_duration_ends_at_the_sample_timestamp_completed_faile_2ab1fd")}</p></details>
    </section>
    <section aria-labelledby="context-heading">
      <h2 id="context-heading">{t("ui.context_transfers_af7136")}</h2>
      <p>{t("ui.prepared_includes_saved_handoffs_transferred_counts_only_han_e019c9")}</p>
      <div className="usage-table-scroll"><table className="usage-table"><thead><tr><th scope="col">{t("ui.project_context_d556e3")}</th><th scope="col">{t("ui.handoffs_29f217")}</th><th scope="col">{t("ui.items_fb8e7a")}</th><th scope="col">{t("ui.files_abc7e9")}</th><th scope="col">{t("ui.characters_6fac39")}</th><th scope="col">{t("ui.utf_8_bytes_473f9a")}</th><th scope="col" title={t("ui.estimatedtokens_heuristic_not_provider_billing_8b0d7d")}>{t("ui.estimated_tokens_4db775")}</th></tr></thead><tbody>
        {context.flatMap((row) => [<ContextRow key={`${row.projectId}-prepared`} project={row.projectName} label={t("ui.prepared_37932e")} value={row.prepared} />, <ContextRow key={`${row.projectId}-sent`} project={row.projectName} label={t("ui.transferred_950abf")} value={row.transferred} />])}
      </tbody></table></div>
      <details className="usage-method"><summary>{t("ui.context_measurement_notes_347a17")}</summary><p>{t("ui.content_payload_only_serialization_wrappers_and_instructions_4828af")}</p></details>
    </section>
  </section>
}

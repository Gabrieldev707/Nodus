import { OperationalUsage } from './OperationalUsage.js'
import './usage.css'
import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import type { ContextUsageTotals, UsageSnapshot } from '@nodus/domain'
import { ArrowLeft } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { StatusLabel } from '../appearance/StatusLabel.js'
import { userMessage } from '../i18n/user-message.js'

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const memory = (bytes: number | null) => bytes === null ? '—' : `${number.format(bytes / 1048576)} MiB`
const duration = (ms: number | null) => ms === null ? '—' : ms < 60000 ? `${Math.floor(ms / 1000)} s` : `${Math.floor(ms / 60000)} min`

function ContextRow({ project, label, value, columns }: { readonly project: string; readonly label: string; readonly value: ContextUsageTotals; readonly columns: readonly string[] }) {
  return <tr><th scope="row" data-label={columns[0]}>{project}<span className="usage-detail">{label}</span></th><td data-label={columns[1]} className="usage-number">{value.handoffs}</td><td data-label={columns[2]} className="usage-number">{value.items}</td><td data-label={columns[3]} className="usage-number">{value.files}</td><td data-label={columns[4]} className="usage-number">{number.format(value.characters)}</td><td data-label={columns[5]} className="usage-number">{number.format(value.bytes)}</td><td data-label={columns[6]} className="usage-number">{value.estimatedTokens === null ? '—' : number.format(value.estimatedTokens)}</td></tr>
}

export function UsageView({ onCanvas, projectId }: { readonly onCanvas: () => void; readonly projectId?: string | null }) {
  const pt = useLocale() === 'pt-BR', label = (en: string, br: string) => pt ? br : en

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
      } catch (cause) { if (!disposed) setError(cause instanceof Error ? userMessage(cause) : t("ui.usage_unavailable_1efdde")) }
      finally { if (!disposed) timer = window.setTimeout(() => void refresh(), 5000) }
    }
    void refresh()
    return () => { disposed = true; window.clearTimeout(timer) }
  }, [])
  const sessions = useMemo(() => snapshot?.sessions.filter(row => scope === 'ALL' || row.projectId === scope) ?? [], [snapshot, scope])
  const runs = useMemo(() => snapshot?.runs.filter(row => scope === 'ALL' || row.projectId === scope) ?? [], [snapshot, scope])
  const context = useMemo(() => snapshot?.context.filter(row => scope === 'ALL' || row.projectId === scope) ?? [], [snapshot, scope])
  const projects = useMemo(() => snapshot?.context.map(row => ({ id: row.projectId, name: row.projectName })) ?? [], [snapshot])
  const processColumns = [t("ui.session_6959b4"), t("ui.state_a3b50c"), t("ui.pid_3f302a"), t("ui.runtime_109311"), t("ui.ram_bf4b0c"), t("ui.sampled_peak_afa692"), t("ui.cpu_db9a4c")]
  const runColumns = [t("ui.project_executors_0d1006"), t("ui.total_c9b3c3"), t("ui.active_923406"), t("ui.completed_22a970"), t("ui.failed_031a8f"), t("ui.interrupted_132d12"), t("ui.observed_duration_c61ae0")]
  const contextColumns = [t("ui.project_context_d556e3"), t("ui.handoffs_29f217"), t("ui.items_fb8e7a"), t("ui.files_abc7e9"), t("ui.characters_6fac39"), t("ui.utf_8_bytes_473f9a"), t("ui.estimated_tokens_4db775")]
  return <section className="usage-view" aria-label={t("ui.local_usage_2ab94d")}>
    <header className="usage-header">
      <p>{label('Measured on this device. Nothing is requested from external accounts.', 'Medido neste dispositivo. Nada é consultado em contas externas.')}</p>
      <div className="usage-header-actions">
        <label className="usage-field">{t("ui.project_985959")}<select aria-label={t("ui.project_985959")} value={scope} onChange={event => setScope(event.target.value)}><option value="ALL">{t("ui.all_projects_4b8727")}</option>{projects.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
        <Button variant="ghost" onClick={onCanvas} type="button"><ArrowLeft size={14} />{t("ui.back_to_canvas_7fd47e")}</Button>
      </div>
    </header>
    {error ? <p role="alert" className="inspector-error">{error}</p> : null}
    {snapshot ? <OperationalUsage rows={snapshot.activity ?? []} project={scope} /> : <p role="status">{t("ui.reading_local_counters_8118c5")}</p>}

    <section className="usage-card" aria-labelledby="process-heading">
      <header><h2 id="process-heading">{t("ui.managed_processes_b38c87")}</h2><p>{label('Terminals and browsers Nodus started. Updates every 5 seconds while this screen is open.', 'Terminais e navegadores iniciados pelo Nodus. Atualiza a cada 5 segundos enquanto esta tela está aberta.')}</p></header>
      {snapshot ? <>
        <table className="usage-table"><thead><tr>{processColumns.map((column, index) => <th scope="col" key={column} className={index > 1 ? 'usage-number' : undefined}>{column}</th>)}</tr></thead><tbody>
          {sessions.map((row) => <tr key={row.sessionId} data-session-id={row.sessionId}>
            <th scope="row" data-label={processColumns[0]}>{row.projectName}<span className="usage-detail">{row.kind === 'BROWSER' ? t("ui.browser_d31de1") : t("ui.terminal_e0926f")} <code title={row.sessionId}>{row.sessionId.slice(0, 8)}</code></span></th>
            <td data-label={processColumns[1]}><StatusLabel value={row.state} /></td><td data-label={processColumns[2]} className="usage-number">{row.processId ?? '—'}</td><td data-label={processColumns[3]} className="usage-number">{duration(row.runtimeMs)}</td><td data-label={processColumns[4]} className="usage-number">{memory(row.ramBytes)}</td><td data-label={processColumns[5]} className="usage-number">{memory(row.peakRamBytes)}</td><td data-label={processColumns[6]} className="usage-number">{row.cpuPercent === null ? '—' : `${number.format(row.cpuPercent)}%`}</td>
          </tr>)}
          {!sessions.length ? <tr className="usage-empty-row"><td colSpan={7}>{t("ui.no_managed_sessions_in_this_scope_open_a_browser_or_terminal_99e5b1")}</td></tr> : null}
        </tbody></table>
        {!snapshot.metricsAvailable && sessions.some((row) => row.processId !== null) ? <p className="usage-footnote">{t("ui.process_counters_are_unavailable_on_this_host_or_for_this_sa_9893c7")}</p> : null}
        <details className="usage-method"><summary>{label('How this is measured', 'Como medimos')}</summary><p>{t("ui.root_terminal_and_browser_renderer_processes_only_child_proc_7254ea")}</p><p>{t("ui.cpu_is_normalized_to_logical_cpu_capacity_its_first_sample_i_235378")}</p><p>{t("ui.sampled_value_updates_every_5_seconds_while_open_db1cfa", { value0: new Date(snapshot.sampledAt).toLocaleTimeString() })}</p></details>
      </> : null}
    </section>

    <section className="usage-card" aria-labelledby="runs-heading">
      <header><h2 id="runs-heading">{t("ui.run_history_addf32")}</h2><p>{label('How many runs started, finished, failed or were interrupted.', 'Quantas execuções começaram, terminaram, falharam ou foram interrompidas.')}</p></header>
      <table className="usage-table"><thead><tr>{runColumns.map((column, index) => <th scope="col" key={column} className={index > 0 ? 'usage-number' : undefined}>{column}</th>)}</tr></thead><tbody>
        {runs.map(row => <tr key={row.projectId}><th scope="row" data-label={runColumns[0]}>{row.projectName}<span className="usage-detail">{row.executors.join(', ') || t('fc.noExecutor')}</span></th><td data-label={runColumns[1]} className="usage-number">{row.total}</td><td data-label={runColumns[2]} className="usage-number">{row.active}</td><td data-label={runColumns[3]} className="usage-number">{row.completed}</td><td data-label={runColumns[4]} className="usage-number">{row.failed}</td><td data-label={runColumns[5]} className="usage-number">{row.interrupted}</td><td data-label={runColumns[6]} className="usage-number">{duration(row.durationMs)}</td></tr>)}
        {!runs.length ? <tr className="usage-empty-row"><td colSpan={7}>{t("ui.no_run_history_in_this_scope_f08016")}</td></tr> : null}
      </tbody></table>
      <details className="usage-method"><summary>{label('How this is measured', 'Como medimos')}</summary><p>{t("ui.exact_local_lifecycle_counts_and_observed_duration_from_pers_259ee1")}</p><p>{t("ui.active_duration_ends_at_the_sample_timestamp_completed_faile_2ab1fd")}</p></details>
    </section>

    <section className="usage-card" aria-labelledby="context-heading">
      <header><h2 id="context-heading">{t("ui.context_transfers_af7136")}</h2><p>{label('Context prepared in Handoffs and how much of it was actually sent.', 'Contexto preparado em Handoffs e quanto dele foi realmente enviado.')}</p></header>
      <table className="usage-table"><thead><tr>{contextColumns.map((column, index) => <th scope="col" key={column} className={index > 0 ? 'usage-number' : undefined} title={index === 6 ? t("ui.estimatedtokens_heuristic_not_provider_billing_8b0d7d") : undefined}>{column}</th>)}</tr></thead><tbody>
        {context.flatMap((row) => [<ContextRow key={`${row.projectId}-prepared`} project={row.projectName} label={t("ui.prepared_37932e")} value={row.prepared} columns={contextColumns} />, <ContextRow key={`${row.projectId}-sent`} project={row.projectName} label={t("ui.transferred_950abf")} value={row.transferred} columns={contextColumns} />])}
        {!context.length ? <tr className="usage-empty-row"><td colSpan={7}>{t('fc.usageEmpty')}</td></tr> : null}
      </tbody></table>
      <details className="usage-method"><summary>{label('How this is measured', 'Como medimos')}</summary><p>{t("ui.prepared_includes_saved_handoffs_transferred_counts_only_han_e019c9")}</p><p>{t("ui.content_payload_only_serialization_wrappers_and_instructions_4828af")}</p></details>
    </section>
  </section>
}

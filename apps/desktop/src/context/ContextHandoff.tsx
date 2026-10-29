import { Button } from '../appearance/Button.js'
import { t, useLocale, productLabel } from '../i18n/i18n.js'
import type { Connection, Handoff, Node } from '@nodus/domain'
import type { ContextSnapshot } from '@nodus/orchestration'
import { useCallback, useEffect, useState } from 'react'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { SourcePanel } from './SourcePanel.js'
import { contextPreviewText, NODUS_SOURCE_DRAG_TYPE, parseSourceDrag } from './source-model.js'
import type { ExecuteWithSource } from '../execution/ExecuteWithDialog.js'
import { handoffExecutionEntry } from '../execution/execution-entry.js'
import { userMessage } from '../i18n/user-message.js'
import { enumLabel } from '../i18n/i18n.js'
import { friendlyText } from '../i18n/user-message.js'

interface ContextHandoffProps {
  readonly projectId: string
  readonly nodeId: string
  readonly availableDestinations?: readonly Pick<Node, 'id' | 'type'>[] | undefined
  readonly onConnectionChanged?: ((connection: Connection) => void) | undefined
  readonly onExecute?: ((request: ExecuteWithSource) => void) | undefined
}

export function ContextHandoff({ projectId, nodeId, availableDestinations, onConnectionChanged, onExecute }: ContextHandoffProps) {
  useLocale()

  const [destinations, setDestinations] = useState<readonly Pick<Node, 'id' | 'type'>[]>([])
  const [destination, setDestination] = useState('')
  const [instruction, setInstruction] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<Awaited<ReturnType<NonNullable<Window['nodus']>['context']['createHandoff']>> | null>(null)
  const [preview, setPreview] = useState<Awaited<ReturnType<NonNullable<Window['nodus']>['context']['previewHandoff']>> | null>(null)
  const [sourceIds, setSourceIds] = useState<readonly string[]>([])
  const [useSources, setUseSources] = useState(false)
  const selectionChanged = useCallback((ids: readonly string[]) => { setSourceIds(ids); if (ids.length) setUseSources(true); setPreview(null) }, [])
  const [sourceRefresh, setSourceRefresh] = useState(0)
  const [sourceDropStatus, setSourceDropStatus] = useState('')
  const [history, setHistory] = useState<readonly Handoff[]>([])
  const [historyView, setHistoryView] = useState<{ handoff: Handoff; snapshot: ContextSnapshot } | null>(null)
  const [exactItem, setExactItem] = useState<number | null>(null)
  const loadHistory = useCallback(async () => {
    if (!window.nodus) return
    try { setHistory(await window.nodus.context.listHandoffs(projectId)) }
    catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.handoff_history_could_not_be_loaded_06b096")) }
  }, [projectId])
  useEffect(() => { void loadHistory() }, [loadHistory])
  useEffect(() => {
    if (availableDestinations) {
      setDestinations(availableDestinations)
      setDestination((current) => availableDestinations.some((node) => node.id === current) ? current : availableDestinations[0]?.id ?? '')
      return
    }
    if (!window.nodus) return
    let active = true
    void window.nodus.canvas.snapshot(projectId).then((snapshot) => {
      if (!active) return
      const ids = new Set(snapshot.connections.flatMap((connection) => {
        if (!connection.capabilities.includes('HANDOFF') || connection.contextPolicy['explicit'] !== true) return []
        if (connection.sourceNodeId === nodeId && connection.direction !== 'REVERSE') return [connection.targetNodeId]
        if (connection.targetNodeId === nodeId && connection.direction !== 'FORWARD') return [connection.sourceNodeId]
        return []
      }))
      const targets = snapshot.nodes.filter((node) => ids.has(node.id))
      setDestinations(targets); setDestination(targets[0]?.id ?? '')
    }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? userMessage(cause) : t("ui.connections_unavailable_ce56d1")) })
    return () => { active = false }
  }, [availableDestinations, nodeId, projectId])
  const create = async () => {
    if (!window.nodus || pending) return
    setPending(true); setError(null)
    try {
      setPreview(await window.nodus.context.previewHandoff({ projectId, nodeId, destinationNodeId: destination, instruction, ...(useSources ? { sourceIds: [...sourceIds] } : {}) }))
    } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.handoff_could_not_be_created_820a83")) }
    finally { setPending(false) }
  }
  const confirm = async () => {
    if (!preview || pending) return
    setPending(true); setError(null)
    try {
      const connectionId = preview.connectionId
      const created = await window.nodus!.context.confirmHandoff({ projectId, previewId: preview.previewId })
      setResult(created); setPreview(null); await loadHistory()
      if (onConnectionChanged) {
        try {
          const snapshot = await window.nodus!.canvas.snapshot(projectId)
          const connection = snapshot.connections.find((candidate) => candidate.id === connectionId)
          if (!connection) throw new Error('Connection disappeared after Handoff creation')
          onConnectionChanged(connection)
        } catch { setError(t("ui.local_handoff_created_but_the_connection_status_could_not_re_a026b4")) }
      }
    }
    catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.handoff_confirmation_failed_dd8246")) }
    finally { setPending(false) }
  }
  return <section className="context-handoff" aria-label={t("ui.context_handoff_95df6c")} data-source-drop-status={sourceDropStatus} onDragOver={event => {
    if (event.dataTransfer.types.includes(NODUS_SOURCE_DRAG_TYPE)) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy' }
  }} onDrop={event => {
    const parsed = parseSourceDrag(event.dataTransfer.getData(NODUS_SOURCE_DRAG_TYPE), projectId)
    if (!parsed || !window.nodus) return
    event.preventDefault(); event.stopPropagation()
    void window.nodus.context.setSourceSelected(projectId, parsed.sourceId, true).then(() => {
      setSourceDropStatus(t("ui.source_value_added_to_this_handoff_context_0adf6f", { value0: parsed.sourceId }))
      setSourceRefresh(value => value + 1)
    }).catch(() => setSourceDropStatus(t("ui.source_drop_rejected_80d64c")))
  }}>
    <label className="field-label">{t("ui.context_selection_631ddf")}<select aria-label={t("ui.handoff_context_selection_081f67")} value={useSources ? 'sources' : 'surface'} onChange={event => { setUseSources(event.target.value === 'sources'); setPreview(null) }}><option value="surface">{t("ui.saved_context_from_this_surface_496865")}</option><option value="sources">{t("ui.explicitly_selected_project_sources_00af39")}</option></select></label>
    <SourcePanel onSelectionChanged={selectionChanged} projectId={projectId} refreshToken={sourceRefresh} />
    <h3>{t("ui.handoff_f89e2d")}</h3>
    <p className="inspector-hint">{t("ui.capture_saved_context_only_nothing_is_sent_or_executed_6da059")}</p>
    {sourceDropStatus ? <p className="inspector-hint" role="status">{sourceDropStatus}</p> : null}
    {destinations.length ? <>
      <label className="field-label">{t("ui.destination_293d40")}<select value={destination} onChange={(event) => setDestination(event.target.value)}>
        {destinations.map((node) => <option key={node.id} value={node.id}>{node.type.toLowerCase()} · {node.id.slice(0, 8)}</option>)}
      </select></label>
      <label className="field-label">{t("ui.instruction_112f3c")}<textarea placeholder={t('placeholder.ContextHandoff_112_0')} aria-label={t("ui.handoff_instruction_e53a54")} value={instruction} onChange={(event) => setInstruction(event.target.value)} /></label>
      <Button variant="primary" className="inspector-primary" disabled={pending || !instruction.trim()} onClick={() => void create()} type="button">{pending ? t("ui.preparing_preview_215803") : t("ui.handoff_preview_e5b9ad")}</Button>
    </> : <p className="inspector-hint">{t("ui.connect_this_node_to_a_destination_to_prepare_a_handoff_9bc15c")}</p>}
    {error ? <p className="inspector-error" role="alert">{error}</p> : null}
    {preview ? <NavigationDialog size="L" family="execution" title={t("ui.handoff_preview_e5b9ad")} onClose={() => { if (!pending) setPreview(null) }}>
      <p>{t("ui.destination_value_value_53d75a", { value0: preview.destination.kind.toLowerCase(), value1: preview.destination.id })}</p><p>{t("ui.executor_profile_no_dispatch_profile_assigned_this_action_pr_8b442f")}</p>
      <p>{t("ui.estimated_context_value_estimatedtokens_this_is_a_local_esti_311cd3", { value0: preview.snapshot.metrics.estimatedTokens.toLocaleString() })}</p>
      <p>{preview.snapshot.metrics.characters.toLocaleString()} {t("ui.chars_a356f7")}{' '}{preview.snapshot.metrics.bytes.toLocaleString()} {t("ui.bytes_9ec239")}{' '}{preview.snapshot.items.length} {t("ui.items_872641")}{' '}{preview.snapshot.manifest.items.filter(item => item.sourceType === 'FILE').length} {t("ui.files_reused_unavailable_4aaeb6")}{' '}{preview.excluded.length} {t("ui.omitted_f34912")}</p>
      <h3>{t("ui.included_ba829a")}</h3><p>{t("ui.instruction_value_chars_a50e91", { value0: preview.instruction.length })}</p>
      {preview.snapshot.items.map((item, index) => { const manifest = preview.snapshot.manifest.items[index]; return <details key={item.id}><summary>✓ {manifest?.sourceType.toLowerCase().replaceAll('_', ' ') ?? item.type.toLowerCase()} · {item.bytes} {t("ui.bytes_277089")}</summary><pre>{contextPreviewText(item.content)}</pre><dl><dt>{t("ui.origin_d3e1c5")}</dt><dd>{manifest?.origin}</dd><dt>{t("ui.path_url_dd70d3")}</dt><dd>{manifest?.pathOrUrl ?? 'n/a'}</dd><dt>{t("ui.revision_2e516d")}</dt><dd>{manifest?.gitRevision ?? 'n/a'}</dd><dt>{t("ui.range_5de74a")}</dt><dd>{manifest?.selectedRange ? t("ui.lvalue_lvalue_f2e625", { value0: manifest.selectedRange.startLine, value1: manifest.selectedRange.endLine }) : t("ui.full_source_f8650f")}</dd><dt>{t("ui.captured_8a03fa")}</dt><dd>{manifest?.capturedAt ?? 'At preview'}</dd><dt>{t("ui.hash_a91069")}</dt><dd><code>{manifest?.sha256}</code></dd><dt>{t("ui.trust_ade924")}</dt><dd>{manifest?.trust === 'UNTRUSTED_DATA' ? t("ui.untrusted_data_never_executed_079171") : t("ui.trusted_local_data_e4fd44")}</dd><dt>{t("ui.included_because_2a0ca9")}</dt><dd>{manifest?.inclusionReason}</dd></dl></details> })}
      <h3>{t("ui.excluded_context_36a116")}</h3>{preview.excluded.length ? preview.excluded.map(item => <p key={item.id}>{enumLabel(item.type)} · {friendlyText(item.reason)}</p>) : <p>{t("ui.no_selected_saved_items_excluded_c92641")}</p>}
      {preview.warnings.map(warning => <p key={warning}>{productLabel(warning)}</p>)}<p>{t("ui.instruction_value_96bf14", { value0: preview.instruction })}</p><p>{t("ui.confirmation_preserves_exactly_these_captured_bytes_nothing__d8eaf9")}</p>
      {error ? <p role="alert">{error}</p> : null}<Button variant="secondary" type="button" disabled={pending} onClick={() => setPreview(null)}>{t("ui.edit_context_3b290b")}</Button><Button variant="ghost" type="button" disabled={pending} onClick={() => setPreview(null)}>{t("ui.cancel_19766e")}</Button><Button variant="secondary" aria-label={t("ui.create_local_handoff_003119")} type="button" disabled={pending} onClick={() => void confirm()}>{t("uc.captureLocal")}</Button>
    </NavigationDialog> : null}
    {result ? <div className="handoff-receipt" role="status">
      <strong>{t("ui.local_snapshot_ready_value_items_896fbf", { value0: result.snapshot.items.length })}</strong><p>{t("uc.nextReview")}</p>
      <code>{result.handoff.id}</code>
      <Button variant="secondary" type="button" onClick={() => { setExactItem(null); setHistoryView({ handoff: result.handoff, snapshot: result.snapshot }) }}>{t("ui.inspect_captured_context_1c111e")}</Button>
      {onExecute && handoffExecutionEntry(result.handoff) ? <Button variant="primary" type="button" onClick={() => onExecute(handoffExecutionEntry(result.handoff)!)}>{t("ui.execute_with_661d5b")}</Button> : null}
    </div> : null}
    <details className="handoff-history"><summary>{t("ui.historical_handoffs_value_bf2ff9", { value0: history.length })}</summary>{history.length ? <ul>{history.map(handoff => <li key={handoff.id}><span><code>{handoff.id.slice(0, 8)}</code><small>{handoff.createdAt} · {handoff.status.toLowerCase()}</small></span><Button variant="ghost" type="button" onClick={() => { void window.nodus!.context.handoffSnapshot(projectId, handoff.id).then(snapshot => { setExactItem(null); setHistoryView({ handoff, snapshot }) }).catch(cause => setError(cause instanceof Error ? userMessage(cause) : t("ui.historical_snapshot_could_not_be_opened_5ae157"))) }}>{t("ui.open_captured_context_0fc8ba")}</Button>{onExecute && handoffExecutionEntry(handoff) ? <Button variant="secondary" type="button" onClick={() => onExecute(handoffExecutionEntry(handoff)!)}>{t("ui.execute_with_661d5b")}</Button> : null}</li>)}</ul> : <p className="inspector-hint">{t("ui.no_captured_handoffs_in_this_project_8e2f5c")}</p>}</details>
    {historyView ? <NavigationDialog size="L" family="execution" title={t("ui.historical_handoff_context_099b6a")} onClose={() => { setHistoryView(null); setExactItem(null) }}>
      <p><code>{historyView.handoff.id}</code> · {historyView.handoff.status.toLowerCase()} · {historyView.handoff.createdAt}</p>
      <p>{historyView.snapshot.metrics.itemCount} {t("ui.items_872641")}{' '}{historyView.snapshot.metrics.characters.toLocaleString()} {t("ui.chars_a356f7")}{' '}{historyView.snapshot.metrics.bytes.toLocaleString()} {t("ui.bytes_abd99a")}{historyView.snapshot.metrics.estimatedTokens.toLocaleString()} {t("ui.estimatedtokens_2ef6fa")}</p>
      <p>{t("ui.immutable_serialization_hash_89a4bd")}{' '}<code>{historyView.snapshot.manifest.serializationSha256}</code></p>
      <ul className="handoff-history-items">{historyView.snapshot.items.map((item, index) => { const manifest = historyView.snapshot.manifest.items[index]; return <li key={item.id}><span>{manifest?.sourceType.toLowerCase().replaceAll('_', ' ') ?? item.type.toLowerCase()} · {item.bytes} {t("ui.bytes_9ec239")}{' '}<code>{manifest?.sha256}</code></span><Button variant="ghost" actionIcon="preview" type="button" onClick={() => setExactItem(index)}>{t("ui.view_exact_content_75e7bb")}</Button></li> })}</ul>
      {exactItem !== null && historyView.snapshot.items[exactItem] ? <pre data-exact-snapshot-item="true">{historyView.snapshot.items[exactItem]!.content}</pre> : <p>{t("ui.select_an_item_to_load_its_exact_persisted_content_9c5ad0")}</p>}
    </NavigationDialog> : null}
  </section>
}

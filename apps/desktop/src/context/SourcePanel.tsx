import { Button } from '../appearance/Button.js'
import { t, useLocale, productLabel } from '../i18n/i18n.js'
import type { CreateSourceInput, Source, SourceInspection, SourceType } from '@nodus/domain'
import { ExternalLink, GripVertical, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { describeSource, NODUS_SOURCE_DRAG_TYPE, sourceDragPayload } from './source-model.js'
import { ResearchFindings } from './ResearchFindings.js'
import { userMessage } from '../i18n/user-message.js'

const types: readonly SourceType[] = [
  'FILE', 'FOLDER', 'NOTE', 'DIAGRAM', 'GIT_STATUS', 'GIT_DIFF', 'GIT_COMMIT', 'RUN_RESULT',
  'CONVERSATION_SELECTION', 'WEB_SOURCE', 'DOCUMENTATION_URL', 'REPOSITORY_REFERENCE', 'EXTERNAL_INTEGRATION',
]

const sourceOrigins: Readonly<Record<SourceType, string>> = {
  FILE: 'workspace', FOLDER: 'workspace', NOTE: 'note', DIAGRAM: 'diagram',
  GIT_STATUS: 'repository', GIT_DIFF: 'repository', GIT_COMMIT: 'repository', RUN_RESULT: 'run',
  CAPTURED_TRANSCRIPT_SELECTION: 'archive', CONVERSATION_SELECTION: 'conversation', WEB_SOURCE: 'browser', DOCUMENTATION_URL: 'documentation',
  REPOSITORY_REFERENCE: 'repository', EXTERNAL_INTEGRATION: 'external',
}
const sourceStates: Readonly<Record<SourceInspection['status'], string>> = {
  AVAILABLE: 'Available', CHANGED: 'Changed since capture', MISSING: 'Origin missing',
  TOO_LARGE: 'Too large', CORRUPT: 'Corrupt',
}
const originFor = (type: SourceType) => sourceOrigins[type]

function inputFor(projectId: string, type: SourceType, reference: string, content: string, startLine: string, endLine: string): CreateSourceInput {
  const locator: Record<string, unknown> = {}
  if (type === 'FILE' || type === 'FOLDER') locator['path'] = reference
  else if (type === 'NOTE') locator['noteId'] = reference
  else if (type === 'DIAGRAM') locator['diagramId'] = reference
  else if (type === 'RUN_RESULT') locator['runId'] = reference
  else if (type === 'GIT_COMMIT') locator['revision'] = reference
  else if (type === 'WEB_SOURCE' || type === 'DOCUMENTATION_URL') locator['url'] = reference
  else if (type === 'CONVERSATION_SELECTION' || type === 'REPOSITORY_REFERENCE' || type === 'EXTERNAL_INTEGRATION') locator['reference'] = reference
  if (type === 'EXTERNAL_INTEGRATION') locator['integrationKind'] = 'generic'
  if (type === 'FILE' && startLine && endLine) locator['range'] = { startLine: Number(startLine), endLine: Number(endLine) }
  const requiresContent = ['CONVERSATION_SELECTION', 'WEB_SOURCE', 'EXTERNAL_INTEGRATION'].includes(type)
  return {
    projectId, type, origin: originFor(type), locator, metadata: {}, selected: true,
    ...(requiresContent || content ? { content } : {}),
  } as CreateSourceInput
}

export function SourcePanel({ projectId, onSelectionChanged, refreshToken = 0 }: { readonly projectId: string; readonly onSelectionChanged?: (sourceIds: readonly string[]) => void; readonly refreshToken?: number }) {
  useLocale()

  const [sources, setSources] = useState<readonly Source[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [research, setResearch] = useState(false)
  const [type, setType] = useState<SourceType>('FILE')
  const [reference, setReference] = useState('')
  const [content, setContent] = useState('')
  const [startLine, setStartLine] = useState('')
  const [endLine, setEndLine] = useState('')
  const [detail, setDetail] = useState<{ inspection: SourceInspection; preview: string | null } | null>(null)
  const selectedIds = useMemo(() => sources.filter((source) => source.selected).map((source) => source.id), [sources])
  useEffect(() => { onSelectionChanged?.(selectedIds) }, [onSelectionChanged, selectedIds])
  const load = useCallback(async () => {
    if (!window.nodus) return
    setLoading(true)
    try { setSources(await window.nodus.context.listSources(projectId)); setError(null) }
    catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.sources_could_not_be_loaded_76c01d")) }
    finally { setLoading(false) }
  }, [projectId])
  useEffect(() => { void load() }, [load, refreshToken])
  useEffect(() => {
    const changed = (event: Event) => { if ((event as CustomEvent<{ projectId: string }>).detail?.projectId === projectId) void load() }
    window.addEventListener('nodus:sources-changed', changed)
    return () => window.removeEventListener('nodus:sources-changed', changed)
  }, [load, projectId])
  const add = async () => {
    if (!window.nodus) return
    try {
      await window.nodus.context.createSource(inputFor(projectId, type, reference, content, startLine, endLine))
      setReference(''); setContent(''); setStartLine(''); setEndLine(''); setAdding(false); await load()
    } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.source_could_not_be_added_00aaf9")) }
  }
  const toggle = async (source: Source) => {
    if (!window.nodus) return
    try { await window.nodus.context.setSourceSelected(projectId, source.id, !source.selected); await load() }
    catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.source_selection_could_not_be_changed_c2c89a")) }
  }
  const remove = async (source: Source) => {
    if (!window.nodus) return
    try { await window.nodus.context.removeSource(projectId, source.id); if (detail?.inspection.source.id === source.id) setDetail(null); await load() }
    catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.source_could_not_be_removed_04cd2b")) }
  }
  const inspect = async (source: Source, openOrigin = false) => {
    if (!window.nodus) return
    try {
      const [inspection, compilation] = await Promise.all([
        window.nodus.context.inspectSource(projectId, source.id),
        openOrigin ? window.nodus.context.compileSources(projectId, [source.id]) : Promise.resolve(null),
      ])
      const current = compilation?.selections[0]?.content ?? null
      setDetail({ inspection, preview: current === null ? null : current.length > 50_000 ? `${current.slice(0, 50_000)}\n… preview truncated` : current })
    } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.source_could_not_be_inspected_99347d")) }
  }
  const needsReference = !['GIT_STATUS', 'GIT_DIFF'].includes(type)
  const needsContent = ['CONVERSATION_SELECTION', 'WEB_SOURCE', 'EXTERNAL_INTEGRATION'].includes(type)
  return <section className="source-panel" aria-label={t("ui.project_sources_ea6847")}>
    <header><span><strong>{t("ui.sources_caf85b")}</strong><small>{selectedIds.length}/{sources.length} {t("ui.selected_d7cbbb")}</small></span><span><Button variant="icon" aria-label={t("ui.refresh_sources_e8b8ae")} onClick={() => void load()} type="button"><RefreshCw size={13} /></Button><Button variant="secondary" onClick={() => setAdding(value => !value)} type="button"><Plus size={13} />{t("ui.add_9fd728")}</Button></span></header>
    <p className="inspector-hint">{t("ui.context_is_compiled_from_explicit_sources_membership_never_d_112cf5")}</p>
    <Button variant="secondary" type="button" onClick={() => setResearch(true)}>{t("ui.research_findings_2ba7ac")}</Button>
    {error ? <p className="inspector-error" role="alert">{error}</p> : null}
    {adding ? <div className="source-add-form">
      <label className="field-label">{t("ui.type_baaddf")}<select aria-label={t("ui.source_type_24e59f")} value={type} onChange={event => setType(event.target.value as SourceType)}>{types.map(value => <option key={value} value={value}>{value.replaceAll('_', ' ').toLowerCase()}</option>)}</select></label>
      {needsReference ? <label className="field-label">{t("ui.origin_reference_d15efd")}<input aria-label={t("ui.source_origin_reference_410be6")} value={reference} onChange={event => setReference(event.target.value)} placeholder={type === 'FILE' || type === 'FOLDER' ? t('placeholder.projectPath') : type.includes('URL') || type === 'WEB_SOURCE' ? t('placeholder.webAddress') : t('ui.stable_id_or_reference_017ff1')} /></label> : null}
      {type === 'FILE' ? <div className="source-range"><label>{t("ui.start_line_4fd59b")}<input placeholder={t('placeholder.SourcePanel_112_0')} aria-label={t('ui.start_line_4fd59b')} type="number" min={1} step={1} autoComplete="off" inputMode="numeric" value={startLine} onChange={event => setStartLine(event.target.value)} /></label><label>{t("ui.end_line_fb1081")}<input placeholder={t('placeholder.SourcePanel_112_1')} aria-label={t('ui.end_line_fb1081')} type="number" min={1} step={1} autoComplete="off" inputMode="numeric" value={endLine} onChange={event => setEndLine(event.target.value)} /></label></div> : null}
      {needsContent || type === 'DOCUMENTATION_URL' ? <label className="field-label">{t("ui.captured_data_1d2997")}<textarea placeholder={t('placeholder.SourcePanel_113_0')} aria-label={t("ui.source_captured_data_a93634")} value={content} onChange={event => setContent(event.target.value)} /></label> : null}
      <div className="source-actions"><Button variant="ghost" onClick={() => setAdding(false)} type="button">{t("ui.cancel_19766e")}</Button><Button variant="primary" actionIcon="add" className="inspector-primary" disabled={needsReference && !reference.trim() || needsContent && !content.trim()} onClick={() => void add()} type="button">{t("ui.add_source_0f0d18")}</Button></div>
    </div> : null}
    {loading ? <p className="inspector-empty">{t("ui.loading_sources_0932cd")}</p> : sources.length === 0 ? <p className="inspector-empty">{t("ui.no_sources_yet_add_a_workspace_git_result_conversation_or_we_6b7860")}</p> : <ul className="source-list">{sources.map(source => {
      const description = describeSource(source)
      const kindLabel = source.type === 'CONVERSATION_SELECTION' ? t('polish.conversationSelection') : source.type === 'RUN_RESULT' ? t('polish.runResult') : productLabel(description.kind)
      const machineReference = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}(?::[0-9a-f-]{36})?$/i.test(source.locator.reference ?? '')
      const displayTitle = typeof source.metadata['title'] === 'string' && source.metadata['title'].trim() ? source.metadata['title'] : source.locator.path || source.locator.url || (source.locator.reference && !machineReference) ? description.title : kindLabel
      return <li draggable key={source.id} onDragStart={event => { event.dataTransfer.effectAllowed = 'copy'; event.dataTransfer.setData(NODUS_SOURCE_DRAG_TYPE, sourceDragPayload(source)) }}>
        <GripVertical aria-hidden="true" size={14} />
        <label><input checked={source.selected} onChange={() => void toggle(source)} type="checkbox" /><span><strong>{displayTitle}</strong><small>{kindLabel} · {productLabel(description.reference)}</small></span></label>
        <Button variant="ghost" aria-label={t("ui.inspect_value_29d232", { value0: displayTitle })} onClick={() => void inspect(source)} type="button">{t("ui.details_45989d")}</Button>
        <Button variant="icon" aria-label={t("ui.open_origin_value_23a9c9", { value0: displayTitle })} onClick={() => void inspect(source, true)} type="button"><ExternalLink size={13} /></Button>
        <Button variant="icon" aria-label={t("ui.remove_value_3028bf", { value0: displayTitle })} onClick={() => void remove(source)} type="button"><Trash2 size={13} /></Button>
      </li>
    })}</ul>}
    {detail ? <details className="source-detail" open><summary>{t("ui.source_provenance_cfcf1c")}</summary>{(() => { const view = describeSource(detail.inspection.source); return <>
      <dl><dt>{t("ui.source_0e570c")}</dt><dd>{view.title}</dd><dt>{t("ui.type_baaddf")}</dt><dd>{productLabel(view.kind)}</dd><dt>{t("ui.origin_d3e1c5")}</dt><dd>{view.origin}</dd><dt>{t("ui.state_a3b50c")}</dt><dd>{productLabel(sourceStates[detail.inspection.status])}</dd><dt>{t("ui.trust_ade924")}</dt><dd>{productLabel(view.trust)}</dd><dt>{t("ui.reference_71bf90")}</dt><dd>{productLabel(view.reference)}</dd><dt>{t("ui.range_5de74a")}</dt><dd>{view.range ?? 'Full source'}</dd><dt>{t("ui.size_1af851")}</dt><dd>{detail.inspection.currentBytes ?? detail.inspection.source.baselineBytes ?? 'Unavailable'} {t("ui.bytes_277089")}</dd><dt>{t("polish.sourceId")}</dt><dd><code>{detail.inspection.source.id}</code></dd><dt>{t("ui.hash_a91069")}</dt><dd><code>{detail.inspection.currentSha256 ?? detail.inspection.source.baselineSha256 ?? 'Unavailable'}</code></dd><dt>{t("ui.captured_8a03fa")}</dt><dd>{detail.inspection.source.createdAt}</dd></dl>
      {detail.inspection.status === 'MISSING' ? <p className="inspector-error">{t("ui.the_live_origin_is_missing_historical_handoffs_remain_unchan_472343")}</p> : detail.inspection.status === 'CHANGED' ? <p className="inspector-hint">{t("ui.changed_since_source_capture_a_new_handoff_will_snapshot_the_adb753")}</p> : null}
      {detail.preview !== null ? <pre>{detail.preview}</pre> : null}
    </> })()}</details> : null}
    {research ? <ResearchFindings projectId={projectId} sources={sources} onClose={() => setResearch(false)} /> : null}
  </section>
}

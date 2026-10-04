import type { CreateSourceInput, Source, SourceInspection, SourceType } from '@nodus/domain'
import { ExternalLink, GripVertical, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { describeSource, NODUS_SOURCE_DRAG_TYPE, sourceDragPayload } from './source-model.js'
import { ResearchFindings } from './ResearchFindings.js'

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
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Sources could not be loaded') }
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
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Source could not be added') }
  }
  const toggle = async (source: Source) => {
    if (!window.nodus) return
    try { await window.nodus.context.setSourceSelected(projectId, source.id, !source.selected); await load() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Source selection could not be changed') }
  }
  const remove = async (source: Source) => {
    if (!window.nodus) return
    try { await window.nodus.context.removeSource(projectId, source.id); if (detail?.inspection.source.id === source.id) setDetail(null); await load() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Source could not be removed') }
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
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Source could not be inspected') }
  }
  const needsReference = !['GIT_STATUS', 'GIT_DIFF'].includes(type)
  const needsContent = ['CONVERSATION_SELECTION', 'WEB_SOURCE', 'EXTERNAL_INTEGRATION'].includes(type)
  return <section className="source-panel" aria-label="Project Sources">
    <header><span><strong>Sources</strong><small>{selectedIds.length}/{sources.length} selected</small></span><span><button aria-label="Refresh Sources" onClick={() => void load()} type="button"><RefreshCw size={13} /></button><button onClick={() => setAdding(value => !value)} type="button"><Plus size={13} />Add</button></span></header>
    <p className="inspector-hint">Context is compiled from explicit Sources. Membership never dispatches.</p>
    <button type="button" onClick={() => setResearch(true)}>Research findings</button>
    {error ? <p className="inspector-error" role="alert">{error}</p> : null}
    {adding ? <div className="source-add-form">
      <label className="field-label">Type<select aria-label="Source type" value={type} onChange={event => setType(event.target.value as SourceType)}>{types.map(value => <option key={value} value={value}>{value.replaceAll('_', ' ').toLowerCase()}</option>)}</select></label>
      {needsReference ? <label className="field-label">Origin reference<input aria-label="Source origin reference" value={reference} onChange={event => setReference(event.target.value)} placeholder={type === 'FILE' || type === 'FOLDER' ? 'project/relative/path' : type.includes('URL') || type === 'WEB_SOURCE' ? 'https://…' : 'stable id or reference'} /></label> : null}
      {type === 'FILE' ? <div className="source-range"><label>Start line<input inputMode="numeric" value={startLine} onChange={event => setStartLine(event.target.value)} /></label><label>End line<input inputMode="numeric" value={endLine} onChange={event => setEndLine(event.target.value)} /></label></div> : null}
      {needsContent || type === 'DOCUMENTATION_URL' ? <label className="field-label">Captured data<textarea aria-label="Source captured data" value={content} onChange={event => setContent(event.target.value)} /></label> : null}
      <div className="source-actions"><button onClick={() => setAdding(false)} type="button">Cancel</button><button className="inspector-primary" disabled={needsReference && !reference.trim() || needsContent && !content.trim()} onClick={() => void add()} type="button">Add Source</button></div>
    </div> : null}
    {loading ? <p className="inspector-empty">Loading Sources…</p> : sources.length === 0 ? <p className="inspector-empty">No Sources yet. Add a workspace, Git, result, conversation or web reference.</p> : <ul className="source-list">{sources.map(source => {
      const description = describeSource(source)
      return <li draggable key={source.id} onDragStart={event => { event.dataTransfer.effectAllowed = 'copy'; event.dataTransfer.setData(NODUS_SOURCE_DRAG_TYPE, sourceDragPayload(source)) }}>
        <GripVertical aria-hidden="true" size={14} />
        <label><input checked={source.selected} onChange={() => void toggle(source)} type="checkbox" /><span><strong>{description.title}</strong><small>{description.kind} · {description.reference}</small></span></label>
        <button aria-label={`Inspect ${description.title}`} onClick={() => void inspect(source)} type="button">Details</button>
        <button aria-label={`Open origin ${description.title}`} onClick={() => void inspect(source, true)} type="button"><ExternalLink size={13} /></button>
        <button aria-label={`Remove ${description.title}`} onClick={() => void remove(source)} type="button"><Trash2 size={13} /></button>
      </li>
    })}</ul>}
    {detail ? <details className="source-detail" open><summary>Source provenance</summary>{(() => { const view = describeSource(detail.inspection.source); return <>
      <dl><dt>Source</dt><dd>{view.title}</dd><dt>Type</dt><dd>{view.kind}</dd><dt>Origin</dt><dd>{view.origin}</dd><dt>State</dt><dd>{sourceStates[detail.inspection.status]}</dd><dt>Trust</dt><dd>{view.trust}</dd><dt>Reference</dt><dd>{view.reference}</dd><dt>Range</dt><dd>{view.range ?? 'Full source'}</dd><dt>Size</dt><dd>{detail.inspection.currentBytes ?? detail.inspection.source.baselineBytes ?? 'Unavailable'} bytes</dd><dt>Hash</dt><dd><code>{detail.inspection.currentSha256 ?? detail.inspection.source.baselineSha256 ?? 'Unavailable'}</code></dd><dt>Captured</dt><dd>{detail.inspection.source.createdAt}</dd></dl>
      {detail.inspection.status === 'MISSING' ? <p className="inspector-error">The live origin is missing. Historical Handoffs remain unchanged.</p> : detail.inspection.status === 'CHANGED' ? <p className="inspector-hint">Changed since Source capture. A new Handoff will snapshot the current content explicitly.</p> : null}
      {detail.preview !== null ? <pre>{detail.preview}</pre> : null}
    </> })()}</details> : null}
    {research ? <ResearchFindings projectId={projectId} sources={sources} onClose={() => setResearch(false)} /> : null}
  </section>
}

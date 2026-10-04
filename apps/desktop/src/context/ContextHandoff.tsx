import type { Connection, Handoff, Node } from '@nodus/domain'
import type { ContextSnapshot } from '@nodus/orchestration'
import { useCallback, useEffect, useState } from 'react'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { SourcePanel } from './SourcePanel.js'
import { contextPreviewText, NODUS_SOURCE_DRAG_TYPE, parseSourceDrag } from './source-model.js'
import type { ExecuteWithSource } from '../execution/ExecuteWithDialog.js'
import { handoffExecutionEntry } from '../execution/execution-entry.js'

interface ContextHandoffProps {
  readonly projectId: string
  readonly nodeId: string
  readonly availableDestinations?: readonly Pick<Node, 'id' | 'type'>[] | undefined
  readonly onConnectionChanged?: ((connection: Connection) => void) | undefined
  readonly onExecute?: ((request: ExecuteWithSource) => void) | undefined
}

export function ContextHandoff({ projectId, nodeId, availableDestinations, onConnectionChanged, onExecute }: ContextHandoffProps) {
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
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Handoff history could not be loaded') }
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
    }).catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Connections unavailable') })
    return () => { active = false }
  }, [availableDestinations, nodeId, projectId])
  const create = async () => {
    if (!window.nodus || pending) return
    setPending(true); setError(null)
    try {
      setPreview(await window.nodus.context.previewHandoff({ projectId, nodeId, destinationNodeId: destination, instruction, ...(useSources ? { sourceIds: [...sourceIds] } : {}) }))
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Handoff could not be created') }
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
        } catch { setError('Local Handoff created, but the Connection status could not refresh. Reopen the Canvas to refresh it.') }
      }
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Handoff confirmation failed') }
    finally { setPending(false) }
  }
  return <section className="context-handoff" aria-label="Context Handoff" data-source-drop-status={sourceDropStatus} onDragOver={event => {
    if (event.dataTransfer.types.includes(NODUS_SOURCE_DRAG_TYPE)) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy' }
  }} onDrop={event => {
    const parsed = parseSourceDrag(event.dataTransfer.getData(NODUS_SOURCE_DRAG_TYPE), projectId)
    if (!parsed || !window.nodus) return
    event.preventDefault(); event.stopPropagation()
    void window.nodus.context.setSourceSelected(projectId, parsed.sourceId, true).then(() => {
      setSourceDropStatus(`Source ${parsed.sourceId} added to this Handoff context`)
      setSourceRefresh(value => value + 1)
    }).catch(() => setSourceDropStatus('Source drop rejected'))
  }}>
    <label className="field-label">Context selection<select aria-label="Handoff context selection" value={useSources ? 'sources' : 'surface'} onChange={event => { setUseSources(event.target.value === 'sources'); setPreview(null) }}><option value="surface">Saved context from this surface</option><option value="sources">Explicitly selected project Sources</option></select></label>
    <SourcePanel onSelectionChanged={selectionChanged} projectId={projectId} refreshToken={sourceRefresh} />
    <h3>Handoff</h3>
    <p className="inspector-hint">Capture saved context only. Nothing is sent or executed.</p>
    {sourceDropStatus ? <p className="inspector-hint" role="status">{sourceDropStatus}</p> : null}
    {destinations.length ? <>
      <label className="field-label">Destination<select value={destination} onChange={(event) => setDestination(event.target.value)}>
        {destinations.map((node) => <option key={node.id} value={node.id}>{node.type.toLowerCase()} · {node.id.slice(0, 8)}</option>)}
      </select></label>
      <label className="field-label">Instruction<textarea aria-label="Handoff instruction" value={instruction} onChange={(event) => setInstruction(event.target.value)} /></label>
      <button className="inspector-primary" disabled={pending || !instruction.trim()} onClick={() => void create()} type="button">{pending ? 'Preparing preview' : 'Handoff Preview'}</button>
    </> : <p className="inspector-hint">Connect this node to a destination to prepare a Handoff.</p>}
    {error ? <p className="inspector-error" role="alert">{error}</p> : null}
    {preview ? <NavigationDialog title="Handoff Preview" onClose={() => { if (!pending) setPreview(null) }}>
      <p>Destination: {preview.destination.kind.toLowerCase()} · {preview.destination.id}</p><p>Executor profile: no dispatch profile assigned. This action prepares a local Handoff only.</p>
      <p>Estimated context: ~{preview.snapshot.metrics.estimatedTokens.toLocaleString()} estimatedTokens. This is a local estimate, never provider usage.</p>
      <p>{preview.snapshot.metrics.characters.toLocaleString()} chars · {preview.snapshot.metrics.bytes.toLocaleString()} bytes · {preview.snapshot.items.length} items · {preview.snapshot.manifest.items.filter(item => item.sourceType === 'FILE').length} files · reused unavailable · {preview.excluded.length} omitted</p>
      <h3>Included</h3><p>✓ instruction · {preview.instruction.length} chars</p>
      {preview.snapshot.items.map((item, index) => { const manifest = preview.snapshot.manifest.items[index]; return <details key={item.id}><summary>✓ {manifest?.sourceType.toLowerCase().replaceAll('_', ' ') ?? item.type.toLowerCase()} · {item.bytes} bytes</summary><pre>{contextPreviewText(item.content)}</pre><dl><dt>Origin</dt><dd>{manifest?.origin}</dd><dt>Path/URL</dt><dd>{manifest?.pathOrUrl ?? 'n/a'}</dd><dt>Revision</dt><dd>{manifest?.gitRevision ?? 'n/a'}</dd><dt>Range</dt><dd>{manifest?.selectedRange ? `L${manifest.selectedRange.startLine}–L${manifest.selectedRange.endLine}` : 'Full source'}</dd><dt>Captured</dt><dd>{manifest?.capturedAt ?? 'At preview'}</dd><dt>Hash</dt><dd><code>{manifest?.sha256}</code></dd><dt>Trust</dt><dd>{manifest?.trust === 'UNTRUSTED_DATA' ? 'Untrusted data — never executed' : 'Trusted local data'}</dd><dt>Included because</dt><dd>{manifest?.inclusionReason}</dd></dl></details> })}
      <h3>Excluded context</h3>{preview.excluded.length ? preview.excluded.map(item => <p key={item.id}>{item.type.toLowerCase()} · {item.reason}</p>) : <p>No selected saved items excluded.</p>}
      {preview.warnings.map(warning => <p key={warning}>{warning}</p>)}<p>Instruction: {preview.instruction}</p><p>Confirmation preserves exactly these captured bytes. Nothing is sent or executed.</p>
      {error ? <p role="alert">{error}</p> : null}<button type="button" disabled={pending} onClick={() => setPreview(null)}>Edit Context</button><button type="button" disabled={pending} onClick={() => setPreview(null)}>Cancel</button><button aria-label="Create local Handoff" type="button" disabled={pending} onClick={() => void confirm()}>Send</button>
    </NavigationDialog> : null}
    {result ? <div className="handoff-receipt" role="status">
      <strong>Local snapshot ready · {result.snapshot.items.length} items</strong>
      <code>{result.handoff.id}</code>
      <button type="button" onClick={() => { setExactItem(null); setHistoryView({ handoff: result.handoff, snapshot: result.snapshot }) }}>Inspect captured context</button>
      {onExecute && handoffExecutionEntry(result.handoff) ? <button type="button" onClick={() => onExecute(handoffExecutionEntry(result.handoff)!)}>Execute with...</button> : null}
    </div> : null}
    <details className="handoff-history"><summary>Historical Handoffs ({history.length})</summary>{history.length ? <ul>{history.map(handoff => <li key={handoff.id}><span><code>{handoff.id.slice(0, 8)}</code><small>{handoff.createdAt} · {handoff.status.toLowerCase()}</small></span><button type="button" onClick={() => { void window.nodus!.context.handoffSnapshot(projectId, handoff.id).then(snapshot => { setExactItem(null); setHistoryView({ handoff, snapshot }) }).catch(cause => setError(cause instanceof Error ? cause.message : 'Historical snapshot could not be opened')) }}>Open captured context</button>{onExecute && handoffExecutionEntry(handoff) ? <button type="button" onClick={() => onExecute(handoffExecutionEntry(handoff)!)}>Execute with...</button> : null}</li>)}</ul> : <p className="inspector-hint">No captured Handoffs in this project.</p>}</details>
    {historyView ? <NavigationDialog title="Historical Handoff Context" onClose={() => { setHistoryView(null); setExactItem(null) }}>
      <p><code>{historyView.handoff.id}</code> · {historyView.handoff.status.toLowerCase()} · {historyView.handoff.createdAt}</p>
      <p>{historyView.snapshot.metrics.itemCount} items · {historyView.snapshot.metrics.characters.toLocaleString()} chars · {historyView.snapshot.metrics.bytes.toLocaleString()} bytes · ~{historyView.snapshot.metrics.estimatedTokens.toLocaleString()} estimatedTokens</p>
      <p>Immutable serialization hash: <code>{historyView.snapshot.manifest.serializationSha256}</code></p>
      <ul className="handoff-history-items">{historyView.snapshot.items.map((item, index) => { const manifest = historyView.snapshot.manifest.items[index]; return <li key={item.id}><span>{manifest?.sourceType.toLowerCase().replaceAll('_', ' ') ?? item.type.toLowerCase()} · {item.bytes} bytes · <code>{manifest?.sha256}</code></span><button type="button" onClick={() => setExactItem(index)}>View exact content</button></li> })}</ul>
      {exactItem !== null && historyView.snapshot.items[exactItem] ? <pre data-exact-snapshot-item="true">{historyView.snapshot.items[exactItem]!.content}</pre> : <p>Select an item to load its exact persisted content.</p>}
    </NavigationDialog> : null}
  </section>
}

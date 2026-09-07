import type { Diagram, DiagramEdge, DiagramElement, Node, Note, WorkspaceEntry } from '@nodus/domain'
import {
  CheckSquare, ChevronRight, File, Folder, Plus, Save, Square, Trash2, X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { NodeTypeIcon } from '../icons.js'
import { ContextHandoff } from './ContextHandoff.js'
import { checklistItems, nextDiagramElementId, reconcileSavedDraft } from './context-model.js'
import { useSessionContext } from '../navigation/SessionContext.js'

interface InspectorProps {
  readonly projectId: string
  readonly node: Pick<Node, 'id' | 'type'>
  readonly onClose: () => void
}

function InspectorFrame({ node, projectId, onClose, children }: InspectorProps & { readonly children: React.ReactNode }) {
  return (
    <aside className="context-inspector" aria-label={`${node.type.toLowerCase()} inspector`}>
      <header className="context-inspector__header">
        <span><NodeTypeIcon type={node.type} /><strong>{node.type.charAt(0) + node.type.slice(1).toLowerCase()}</strong></span>
        <button aria-label="Close inspector" className="inspector-icon-button" onClick={onClose} type="button"><X size={16} /></button>
      </header>
      {children}
      <ContextHandoff projectId={projectId} nodeId={node.id} />
    </aside>
  )
}

function FileTree({ entries, pending, onToggle }: {
  readonly entries: readonly WorkspaceEntry[]
  readonly pending: string | null
  readonly onToggle: (entry: WorkspaceEntry) => void
}) {
  return <ul className="file-tree">{entries.map((entry) => (
    <li key={entry.path}>
      {entry.kind === 'DIRECTORY' ? (
        <details open>
          <summary><ChevronRight size={13} /><Folder size={14} /><span>{entry.name}</span></summary>
          <FileTree entries={entry.children} pending={pending} onToggle={onToggle} />
        </details>
      ) : (
        <label className="file-entry">
          <input checked={entry.selected} disabled={pending !== null} onChange={() => onToggle(entry)} type="checkbox" />
          <File size={14} /><span>{entry.name}</span>
          {entry.gitStatus !== 'CLEAN' ? <small>{entry.gitStatus.toLowerCase()}</small> : null}
        </label>
      )}
    </li>
  ))}</ul>
}

function FilesInspector({ projectId, node, onClose }: InspectorProps) {
  const [entries, setEntries] = useState<readonly WorkspaceEntry[]>([])
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const load = useCallback(async () => {
    if (!window.nodus) return
    try { setEntries(await window.nodus.context.filesSnapshot(projectId, node.id)); setError(null) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Files could not be loaded') }
  }, [node.id, projectId])
  useEffect(() => { void load() }, [load])
  const selected = useMemo(() => {
    const count = (items: readonly WorkspaceEntry[]): number => items.reduce((sum, item) => sum + (item.selected ? 1 : 0) + count(item.children), 0)
    return count(entries)
  }, [entries])
  const toggle = async (entry: WorkspaceEntry) => {
    if (!window.nodus) return
    setPending(entry.path)
    try {
      await window.nodus.context.setFileSelection({ projectId, nodeId: node.id, path: entry.path, selected: !entry.selected })
      await load()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Selection could not be changed') }
    finally { setPending(null) }
  }
  return <InspectorFrame node={node} projectId={projectId} onClose={onClose}>
    <div className="inspector-meta"><span>Workspace files</span><strong>{selected} selected</strong></div>
    {error ? <p className="inspector-error" role="status">{error}</p> : null}
    {entries.length ? <FileTree entries={entries} pending={pending} onToggle={(entry) => void toggle(entry)} />
      : <p className="inspector-empty">No files available in this workspace.</p>}
  </InspectorFrame>
}

function NoteInspector({ projectId, node, onClose }: InspectorProps) {
  const continuity = useSessionContext()
  const [initialDraft] = useState(() => continuity?.getVisual()?.noteDrafts[node.id])
  const [baseVersion, setBaseVersion] = useState<number | null>(initialDraft?.baseVersion ?? null)
  const [loading, setLoading] = useState(true)
  const [note, setNote] = useState<Note | null>(null)
  const [markdown, setMarkdown] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (!window.nodus) return
    void window.nodus.context.getNote(projectId, node.id).then((value) => { setNote(value); setMarkdown(initialDraft?.markdown ?? value?.markdown ?? ''); setBaseVersion(initialDraft ? initialDraft.baseVersion : value?.version ?? null) })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Note could not be loaded'))
      .finally(() => setLoading(false))
  }, [node.id, projectId, initialDraft])
  const draft = (text: string, version: number | null = baseVersion) => {
    const visual = continuity?.getVisual()
    if (visual) continuity?.change({ noteDrafts: { ...visual.noteDrafts, [node.id]: { markdown: text, baseVersion: version } } })
  }
  const save = async () => {
    if (!window.nodus) return
    const finish = continuity?.beginMutation()
    setSaving(true)
    try {
      const saved = await window.nodus.context.saveNote({ projectId, nodeId: node.id, markdown, expectedVersion: baseVersion })
      const latest = continuity?.getVisual()?.noteDrafts[node.id]?.markdown ?? markdown
      draft(reconcileSavedDraft(markdown, latest, saved.markdown), saved.version)
      setBaseVersion(saved.version); setNote(saved); setMarkdown((current) => reconcileSavedDraft(markdown, current, saved.markdown)); setError(null)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Note could not be saved') }
    finally { setSaving(false); finish?.() }
  }
  const toggle = async (line: number) => {
    if (!window.nodus || !note || saving || markdown !== note.markdown) return
    const finish = continuity?.beginMutation()
    setSaving(true)
    try {
      const saved = await window.nodus.context.toggleChecklistItem({ projectId, noteId: note.id, line, expectedVersion: note.version })
      const latest = continuity?.getVisual()?.noteDrafts[node.id]?.markdown ?? markdown
      setBaseVersion(saved.version); draft(reconcileSavedDraft(markdown, latest, saved.markdown), saved.version)
      setNote(saved); setMarkdown((current) => reconcileSavedDraft(markdown, current, saved.markdown)); setError(null)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Checklist could not be updated') }
    finally { setSaving(false); finish?.() }
  }
  const checklist = checklistItems(markdown)
  return <InspectorFrame node={node} projectId={projectId} onClose={onClose}>
    <div className="inspector-meta"><span>Markdown</span><strong>v{note?.version ?? 0}</strong></div>
    {error ? <p className="inspector-error" role="status">{error}</p> : null}
    <textarea aria-label="Note Markdown" className="note-editor" disabled={loading} onChange={(event) => { setMarkdown(event.target.value); draft(event.target.value) }} placeholder="# Note" spellCheck="false" value={markdown} />
    <button className="inspector-primary" disabled={saving || loading} onClick={() => void save()} type="button"><Save size={14} />{saving ? 'Saving' : 'Save note'}</button>
    {checklist.length ? <section className="checklist"><h3>Checklist</h3>{checklist.map((item) => (
      <button disabled={!note || saving || markdown !== note.markdown} key={item.line} onClick={() => void toggle(item.line)} type="button">
        {item.checked ? <CheckSquare size={15} /> : <Square size={15} />}<span>{item.label || `Line ${item.line + 1}`}</span>
      </button>
    ))}</section> : null}
  </InspectorFrame>
}

function DiagramInspector({ projectId, node, onClose }: InspectorProps) {
  const continuity = useSessionContext()
  const [initialDraft] = useState(() => continuity?.getVisual()?.diagramDrafts[node.id])
  const [baseVersion, setBaseVersion] = useState<number | null>(initialDraft?.baseVersion ?? null)
  const [loading, setLoading] = useState(true)
  const [loadedSuccessfully, setLoadedSuccessfully] = useState(false)
  const [diagram, setDiagram] = useState<Diagram | null>(null)
  const [title, setTitle] = useState(initialDraft?.title ?? 'Context flow')
  const [elements, setElements] = useState<DiagramElement[]>(initialDraft?.elements ?? [])
  const [edges, setEdges] = useState<DiagramEdge[]>(initialDraft?.edges ?? [])
  const [exportText, setExportText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const loadExport = useCallback(async () => {
    if (!window.nodus) return
    const [context] = await window.nodus.context.contextForNode(projectId, node.id)
    setExportText(context?.content ?? '')
  }, [node.id, projectId])
  useEffect(() => {
    if (!window.nodus) return
    void window.nodus.context.getDiagram(projectId, node.id).then(async (value) => {
      setDiagram(value)
      setBaseVersion(initialDraft ? initialDraft.baseVersion : value?.version ?? null)
      if (initialDraft) { setTitle(initialDraft.title); setElements([...initialDraft.elements]); setEdges([...initialDraft.edges]) }
      else if (value) { setTitle(value.title); setElements([...value.elements]); setEdges([...value.edges]) }
      setLoadedSuccessfully(true)
      if (value) await loadExport()
    }).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : 'Diagram could not be loaded'))
      .finally(() => setLoading(false))
  }, [loadExport, node.id, projectId, initialDraft])
  useEffect(() => {
    if (loading || !loadedSuccessfully) return
    const visual = continuity?.getVisual()
    const next = { title, elements, edges, baseVersion }
    if (visual && JSON.stringify(visual.diagramDrafts[node.id]) !== JSON.stringify(next)) continuity?.change({ diagramDrafts: { ...visual.diagramDrafts, [node.id]: next } })
  }, [title, elements, edges, baseVersion, loading, loadedSuccessfully, continuity, node.id])
  const addElement = () => setElements((items) => [...items, { id: nextDiagramElementId(items), kind: 'CONCEPT', label: 'New element' }])
  const addEdge = () => {
    if (elements.length < 2) return
    const id = nextDiagramElementId(edges, 'e')
    setEdges((items) => [...items, { id, sourceId: elements[0]!.id, targetId: elements[1]!.id, label: '' }])
  }
  const save = async () => {
    if (!window.nodus || !loadedSuccessfully) return
    const finish = continuity?.beginMutation()
    try {
      const saved = await window.nodus.context.saveDiagram({
        projectId, nodeId: node.id, title, elements, edges, expectedVersion: baseVersion,
      })
      const visual = continuity?.getVisual(); const latest = visual?.diagramDrafts[node.id]
      if (visual && latest) continuity?.change({ diagramDrafts: { ...visual.diagramDrafts, [node.id]: { ...latest, baseVersion: saved.version } } })
      setBaseVersion(saved.version); setDiagram(saved); await loadExport(); setError(null)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Diagram could not be saved') }
    finally { finish?.() }
  }
  if (loading) return <InspectorFrame node={node} projectId={projectId} onClose={onClose}><p className="inspector-empty">Loading diagram…</p></InspectorFrame>
  if (!loadedSuccessfully) return <InspectorFrame node={node} projectId={projectId} onClose={onClose}><p className="inspector-error" role="status">{error ?? 'Diagram could not be loaded'}</p><p className="inspector-empty">Stored drafts are preserved. Close and reopen this inspector to retry before editing.</p></InspectorFrame>
  return <InspectorFrame node={node} projectId={projectId} onClose={onClose}>
    <div className="inspector-meta"><span>Structured diagram</span><strong>v{diagram?.version ?? 0}</strong></div>
    {error ? <p className="inspector-error" role="status">{error}</p> : null}
    <label className="field-label">Title<input onChange={(event) => setTitle(event.target.value)} value={title} /></label>
    <section className="diagram-section"><header><h3>Elements</h3><button onClick={addElement} type="button"><Plus size={14} />Add</button></header>
      {elements.map((element, index) => <div className="diagram-row" key={element.id}>
        <select aria-label={`${element.id} kind`} onChange={(event) => setElements((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, kind: event.target.value as DiagramElement['kind'] } : item))} value={element.kind}>
          <option value="CONCEPT">Concept</option><option value="PROCESS">Process</option><option value="DECISION">Decision</option><option value="RESOURCE">Resource</option>
        </select>
        <input aria-label={`${element.id} label`} onChange={(event) => setElements((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item))} value={element.label} />
        <button aria-label={`Remove ${element.id}`} onClick={() => { setElements((items) => items.filter((item) => item.id !== element.id)); setEdges((items) => items.filter((edge) => edge.sourceId !== element.id && edge.targetId !== element.id)) }} type="button"><Trash2 size={13} /></button>
      </div>)}
    </section>
    <section className="diagram-section"><header><h3>Connections</h3><button disabled={elements.length < 2} onClick={addEdge} type="button"><Plus size={14} />Add</button></header>
      {edges.map((edge, index) => <div className="diagram-edge-row" key={edge.id}>
        <select aria-label={`${edge.id} source`} onChange={(event) => setEdges((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, sourceId: event.target.value } : item))} value={edge.sourceId}>{elements.map((element) => <option key={element.id} value={element.id}>{element.id}</option>)}</select>
        <span>to</span>
        <select aria-label={`${edge.id} target`} onChange={(event) => setEdges((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, targetId: event.target.value } : item))} value={edge.targetId}>{elements.map((element) => <option key={element.id} value={element.id}>{element.id}</option>)}</select>
        <button aria-label={`Remove ${edge.id}`} onClick={() => setEdges((items) => items.filter((item) => item.id !== edge.id))} type="button"><Trash2 size={13} /></button>
      </div>)}
    </section>
    <button className="inspector-primary" disabled={!loadedSuccessfully} onClick={() => void save()} type="button"><Save size={14} />Save diagram</button>
    {exportText ? <pre className="diagram-export">{exportText}</pre> : null}
  </InspectorFrame>
}

export function ContextInspector(props: InspectorProps) {
  if (props.node.type === 'FILES') return <FilesInspector {...props} />
  if (props.node.type === 'NOTE') return <NoteInspector {...props} />
  if (props.node.type === 'DIAGRAM') return <DiagramInspector {...props} />
  return null
}

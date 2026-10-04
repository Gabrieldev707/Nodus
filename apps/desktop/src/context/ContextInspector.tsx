import type { Connection, Diagram, DiagramEdge, DiagramElement, ExecutionProfile, ExecutableChecklistItem, ExecutableNoteConfig, Node, Note, SaveExecutionProfileInput, WorkspaceEntry } from '@nodus/domain'
import {
  CheckSquare, ChevronRight, File, Folder, Play, Plus, RotateCcw, Save, SkipForward, Square, Trash2, X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { NodeTypeIcon } from '../icons.js'
import { ContextHandoff } from './ContextHandoff.js'
import { checklistItems, nextDiagramElementId, reconcileSavedDraft } from './context-model.js'
import { useSessionContext } from '../navigation/SessionContext.js'
import { useDiagramFocus } from '../diagram/DiagramFocusContext.js'
import type { ExecuteWithSource } from '../execution/ExecuteWithDialog.js'
import { noteExecutionEntry } from '../execution/execution-entry.js'

const diagramKindOptions: readonly { readonly value: DiagramElement['kind']; readonly label: string }[] = [
  { value: 'CONCEPT', label: 'Concept' }, { value: 'PROCESS', label: 'Process' },
  { value: 'DECISION', label: 'Decision' }, { value: 'RESOURCE', label: 'Resource' },
  { value: 'RECTANGLE', label: 'Rectangle' }, { value: 'ROUNDED_RECTANGLE', label: 'Rounded rectangle' },
  { value: 'ELLIPSE', label: 'Ellipse' }, { value: 'DIAMOND', label: 'Diamond' },
  { value: 'TEXT', label: 'Text' }, { value: 'FREEHAND', label: 'Freehand' },
  { value: 'FRAME', label: 'Frame' }, { value: 'IMAGE', label: 'Image' },
]

interface InspectorProps {
  readonly projectId: string
  readonly node: Pick<Node, 'id' | 'type'>
  readonly onClose: () => void
  readonly embedded?: boolean | undefined
  readonly focus?: boolean | undefined
  readonly handoffDestinations?: readonly Pick<Node, 'id' | 'type'>[] | undefined
  readonly onConnectionChanged?: ((connection: Connection) => void) | undefined
  readonly onExecute?: ((request: ExecuteWithSource) => void) | undefined
}

function InspectorFrame({ node, projectId, onClose, children, embedded, focus, handoffDestinations, onConnectionChanged, onExecute }: InspectorProps & { readonly children: React.ReactNode }) {
  if (embedded) return <>{children}{focus ? <details className="focus-context-disclosure"><summary>Sources and Handoff</summary><ContextHandoff availableDestinations={handoffDestinations} onConnectionChanged={onConnectionChanged} onExecute={onExecute} projectId={projectId} nodeId={node.id} /></details> : <ContextHandoff availableDestinations={handoffDestinations} onConnectionChanged={onConnectionChanged} onExecute={onExecute} projectId={projectId} nodeId={node.id} />}</>
  return (
    <aside className="context-inspector" aria-label={`${node.type.toLowerCase()} inspector`}>
      <header className="context-inspector__header">
        <span><NodeTypeIcon type={node.type} /><strong>{node.type.charAt(0) + node.type.slice(1).toLowerCase()}</strong></span>
        <button aria-label="Close inspector" className="inspector-icon-button" onClick={onClose} type="button"><X size={16} /></button>
      </header>
      {children}
      <ContextHandoff availableDestinations={handoffDestinations} onConnectionChanged={onConnectionChanged} onExecute={onExecute} projectId={projectId} nodeId={node.id} />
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

function focusFileList(entries: readonly WorkspaceEntry[]): WorkspaceEntry[] {
  return entries.flatMap(entry => entry.kind === 'FILE' ? [entry] : focusFileList(entry.children))
}

function FocusDirectory({ entry, depth, activePath, pending, onActivate, onToggle }: {
  readonly entry: WorkspaceEntry
  readonly depth: number
  readonly activePath: string | null
  readonly pending: string | null
  readonly onActivate: (path: string) => void
  readonly onToggle: (entry: WorkspaceEntry) => void
}) {
  const [open, setOpen] = useState(depth < 2 || activePath?.startsWith(`${entry.path}/`) === true)
  useEffect(() => { if (activePath?.startsWith(`${entry.path}/`)) setOpen(true) }, [activePath, entry.path])
  return <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary title={entry.path}><ChevronRight size={14} /><Folder size={15} /><span>{entry.name}</span></summary>
    <FocusFileTree entries={entry.children} depth={depth + 1} activePath={activePath} pending={pending} onActivate={onActivate} onToggle={onToggle} />
  </details>
}

function FocusFileTree({ entries, depth, activePath, pending, onActivate, onToggle }: {
  readonly entries: readonly WorkspaceEntry[]
  readonly depth: number
  readonly activePath: string | null
  readonly pending: string | null
  readonly onActivate: (path: string) => void
  readonly onToggle: (entry: WorkspaceEntry) => void
}) {
  return <ul className="files-focus__tree-list">{entries.map(entry => <li key={entry.path}>
    {entry.kind === 'DIRECTORY' ? <FocusDirectory entry={entry} depth={depth} activePath={activePath} pending={pending} onActivate={onActivate} onToggle={onToggle} /> : <div className="files-focus__row" data-active={entry.path === activePath}>
      <button className="files-focus__file" type="button" aria-current={entry.path === activePath ? 'true' : undefined} title={entry.path} onClick={() => onActivate(entry.path)}><File size={15} /><span>{entry.name}</span>{entry.gitStatus !== 'CLEAN' ? <small>{entry.gitStatus.toLowerCase()}</small> : null}</button>
      <label title="Include this file as a Source"><input aria-label={`Use ${entry.path} as Source`} checked={entry.selected} disabled={pending !== null} onChange={() => onToggle(entry)} type="checkbox" /><span>Source</span></label>
    </div>}
  </li>)}</ul>
}

function FilesInspector({ projectId, node, onClose, embedded, focus, handoffDestinations, onConnectionChanged, onExecute }: InspectorProps) {
  const [entries, setEntries] = useState<readonly WorkspaceEntry[]>([])
  const [pending, setPending] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activePath, setActivePath] = useState<string | null>(null)
  const [preview, setPreview] = useState<Awaited<ReturnType<NonNullable<Window['nodus']>['context']['viewFile']>> | null>(null)
  const [diff, setDiff] = useState<Awaited<ReturnType<NonNullable<Window['nodus']>['context']['fileDiff']>> | null>(null)
  const [openPath, setOpenPath] = useState('')
  const [folderPath, setFolderPath] = useState('')
  const [currentFolder, setCurrentFolder] = useState('')
  const viewRequest = useRef(0)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const [previewPending, setPreviewPending] = useState(false)
  const load = useCallback(async () => {
    if (!window.nodus) return
    try { setEntries(await window.nodus.context.filesSnapshot(projectId, node.id, currentFolder || undefined)); setError(null) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Files could not be loaded') }
  }, [currentFolder, node.id, projectId])
  useEffect(() => { void load() }, [load])
  const selected = useMemo(() => {
    const count = (items: readonly WorkspaceEntry[]): number => items.reduce((sum, item) => sum + (item.selected ? 1 : 0) + count(item.children), 0)
    return count(entries)
  }, [entries])
  const files = useMemo(() => focusFileList(entries), [entries])
  const activeFile = activePath ? files.find(entry => entry.path === activePath) ?? null : files.find(entry => entry.selected) ?? files[0] ?? null
  const activate = (path: string) => { viewRequest.current += 1; setActivePath(path); setOpenPath(path); setPreview(null); setDiff(null); setPreviewError(null); setPreviewPending(false) }
  const loadPreview = async (path = activeFile?.path ?? openPath, mode: 'view' | 'diff' = 'view') => {
    if (!window.nodus || !path || previewPending) return
    const request = ++viewRequest.current
    setPreviewPending(true); setPreviewError(null)
    try {
      if (mode === 'diff') { const result = await window.nodus.context.fileDiff(projectId, node.id, path); if (request === viewRequest.current) setDiff(result) }
      else { const result = await window.nodus.context.viewFile(projectId, node.id, path); if (request === viewRequest.current) { setActivePath(path); setPreview(result); setDiff(null) } }
    } catch (cause) { if (request === viewRequest.current) setPreviewError(cause instanceof Error ? cause.message : 'File view unavailable') }
    finally { if (request === viewRequest.current) setPreviewPending(false) }
  }
  const toggle = async (entry: WorkspaceEntry) => {
    if (!window.nodus) return
    setPreview(null); setPreviewError(null)
    setPending(entry.path)
    try {
      const selected = !entry.selected
      await window.nodus.context.setFileSelection({ projectId, nodeId: node.id, path: entry.path, selected })
      const sources = await window.nodus.context.listSources(projectId)
      const source = sources.find(item => item.type === 'FILE' && item.locator.path === entry.path && !item.locator.range)
      if (source) await window.nodus.context.setSourceSelected(projectId, source.id, selected)
      else if (selected) await window.nodus.context.createSource({ projectId, type: 'FILE', origin: 'workspace', locator: { path: entry.path }, metadata: { nodeId: node.id }, selected: true })
      window.dispatchEvent(new CustomEvent('nodus:sources-changed', { detail: { projectId } }))
      await load()
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Selection could not be changed') }
    finally { setPending(null) }
  }
  return <InspectorFrame embedded={embedded} focus={focus} handoffDestinations={handoffDestinations} onConnectionChanged={onConnectionChanged} onExecute={onExecute} node={node} projectId={projectId} onClose={onClose}>
    {focus ? <section className="files-focus" aria-label="Files workspace">
      <header><strong>Workspace files</strong><span>{selected} selected as Source</span></header>
      <label className="field-label">Workspace folder · blank for root<input aria-label="Browse workspace folder" value={folderPath} onChange={event => setFolderPath(event.target.value)} /></label><button type="button" onClick={() => { if (folderPath.trim() === currentFolder) void load(); else { activate(''); setCurrentFolder(folderPath.trim()) } }}>Browse folder</button><p>Tree limited to 2,000 entries and 12 levels. Browse a narrower folder if the root exceeds these limits.</p>
      <label className="field-label">Workspace-relative path<input aria-label="Open workspace file path" value={openPath} onChange={event => setOpenPath(event.target.value)} /></label><button type="button" disabled={previewPending || !openPath.trim()} onClick={() => void loadPreview(openPath)}>Open file</button><button type="button" onClick={() => void load()}>Refresh files</button>
      {error ? <p className="inspector-error" role="status">{error}</p> : null}
      <div className="files-focus__workspace">
        <nav aria-label="Workspace files" className="files-focus__tree">{entries.length ? <FocusFileTree entries={entries} depth={0} activePath={activeFile?.path ?? null} pending={pending} onActivate={activate} onToggle={(entry) => void toggle(entry)} /> : <p className="inspector-empty">No files available in this workspace.</p>}</nav>
        <section className="files-focus__detail" aria-label="Selected file">{activeFile ? <>
          <header><span><File size={18} /><strong title={activeFile.path}>{activeFile.name}</strong></span><small>{activeFile.gitStatus.toLowerCase()}</small></header>
          <p className="files-focus__path" title={activeFile.path}>{activeFile.path}</p>
          <p>{activeFile.selected ? 'Selected as a Source. Review Sources and Handoff below before sending.' : 'Viewing does not select or send this file.'}</p>
          <button type="button" disabled={previewPending} onClick={() => void loadPreview()}>{previewPending ? 'Loading file' : 'View text/code'}</button><button type="button" disabled={previewPending} onClick={() => void loadPreview(activeFile.path, 'diff')}>View Git diff</button><button type="button" disabled={pending !== null} onClick={() => void toggle(activeFile)}>{activeFile.selected ? 'Remove from Handoff selection' : 'Add to Handoff selection'}</button>
          {previewError ? <p className="inspector-error" role="status">{previewError}</p> : null}
        </> : <p className="inspector-empty">Choose a file in the tree to inspect its identity and Source status.</p>}</section>
      </div>
      {preview ? <section aria-label="Workspace file preview" className="files-focus__preview"><strong>{preview.path} · {preview.status} · {preview.byteSize ?? '?'} bytes</strong>{preview.reason ? <p role="status">{preview.reason}</p> : null}{preview.redactions ? <p>{preview.redactions} credential pattern(s) redacted.</p> : null}{preview.text !== null ? <><p>{preview.text.length > 50_000 ? 'Display: first 50,000 characters. Handoff compilation uses the complete eligible selection.' : 'Complete UTF-8 text/code view.'}</p><pre>{preview.text.slice(0, 50_000)}</pre></> : null}</section> : null}
      {diff ? <section aria-label="Workspace file diff" className="files-focus__preview"><strong>{diff.path} · {diff.status}</strong>{diff.reason ? <p role="status">{diff.reason}</p> : null}{diff.text ? <><p>{diff.text.length > 50_000 ? 'Display: first 50,000 characters. This view is not added to Handoff automatically.' : 'Staged and working-tree diff; read only.'}</p><pre>{diff.text.slice(0, 50_000)}</pre></> : null}</section> : null}
    </section> : <>
    <div className="inspector-meta"><span>Workspace files</span><strong>{selected} selected</strong></div>
    {error ? <p className="inspector-error" role="status">{error}</p> : null}
    {entries.length ? <FileTree entries={entries} pending={pending} onToggle={(entry) => void toggle(entry)} />
      : <p className="inspector-empty">No files available in this workspace.</p>}
    </>}
  </InspectorFrame>
}

type ExecutionCatalog = Awaited<ReturnType<NonNullable<typeof window.nodus>['execution']['catalog']>>
type ExecutionPreview = Awaited<ReturnType<NonNullable<typeof window.nodus>['execution']['previewItem']>>

function ProfileEditor({ projectId, profile, catalog, onSaved, onDeleted, onError }: { readonly projectId: string; readonly profile: ExecutionProfile | undefined; readonly catalog: ExecutionCatalog; readonly onSaved: (profile: ExecutionProfile) => void; readonly onDeleted: () => void; readonly onError: (message: string) => void }) {
  const [draft, setDraft] = useState<SaveExecutionProfileInput | null>(null)
  const [saving, setSaving] = useState(false)
  useEffect(() => { if (profile) setDraft({ projectId, id: profile.id, name: profile.name, kind: profile.kind, executorId: profile.executorId as SaveExecutionProfileInput['executorId'], model: profile.model, reasoningMode: profile.reasoningMode, sandboxMode: profile.sandboxMode, permissionMode: profile.permissionMode, isDefault: profile.isDefault, expectedVersion: profile.version }) }, [profile, projectId])
  if (!draft) return null
  const adapter = catalog.find(entry => entry.capabilities.adapterId === draft.executorId)
  const capabilities = adapter?.capabilities
  const changeExecutor = (executorId: SaveExecutionProfileInput['executorId']) => setDraft(value => value ? { ...value, executorId, model: null, reasoningMode: null, sandboxMode: null, permissionMode: null } : value)
  const save = async () => {
    if (!window.nodus) return
    setSaving(true)
    try { onSaved(await window.nodus.execution.saveProfile(draft)) }
    catch (cause) { onError(cause instanceof Error ? cause.message : 'Profile could not be saved') }
    finally { setSaving(false) }
  }
  const remove = async () => {
    if (!window.nodus || !draft.id) return
    setSaving(true)
    try { await window.nodus.execution.deleteProfile(projectId, draft.id); onDeleted() }
    catch (cause) { onError(cause instanceof Error ? cause.message : 'Profile could not be deleted') }
    finally { setSaving(false) }
  }
  const custom = () => setDraft({ projectId, id: null, name: 'Custom', kind: 'CUSTOM', executorId: 'shell', model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: false, expectedVersion: null })
  return <details className="profile-editor"><summary>Edit profile</summary>
    <label className="field-label">Name<input aria-label="Profile name" maxLength={80} onChange={event => setDraft({ ...draft, name: event.target.value })} value={draft.name} /></label>
    <label className="field-label">Executor<select aria-label="Profile executor" onChange={event => changeExecutor(event.target.value as SaveExecutionProfileInput['executorId'])} value={draft.executorId}>{catalog.map(entry => <option key={entry.capabilities.adapterId} value={entry.capabilities.adapterId}>{entry.capabilities.label}</option>)}</select></label>
    {capabilities?.supportsModelSelection ? <label className="field-label">Model<input aria-label="Profile model" onChange={event => setDraft({ ...draft, model: event.target.value || null })} placeholder="Provider model id" value={draft.model ?? ''} /></label> : null}
    {capabilities?.reasoningOptions.length ? <label className="field-label">Reasoning<select aria-label="Profile reasoning" onChange={event => setDraft({ ...draft, reasoningMode: event.target.value || null })} value={draft.reasoningMode ?? ''}><option value="">Provider default</option>{capabilities.reasoningOptions.map(value => <option key={value} value={value}>{value}</option>)}</select></label> : null}
    {capabilities?.sandboxModes.length ? <label className="field-label">Sandbox<select aria-label="Profile sandbox" onChange={event => setDraft({ ...draft, sandboxMode: event.target.value || null })} value={draft.sandboxMode ?? ''}><option value="">Provider default</option>{capabilities.sandboxModes.map(value => <option key={value} value={value}>{value}</option>)}</select></label> : null}
    {capabilities?.permissionModes.length ? <label className="field-label">Permissions<select aria-label="Profile permissions" onChange={event => setDraft({ ...draft, permissionMode: event.target.value || null })} value={draft.permissionMode ?? ''}><option value="">Provider default</option>{capabilities.permissionModes.map(value => <option key={value} value={value}>{value}</option>)}</select></label> : null}
    <label className="execution-toggle"><input aria-label="Project default profile" checked={draft.isDefault} onChange={event => setDraft({ ...draft, isDefault: event.target.checked })} type="checkbox" />Project default</label>
    <div className="profile-editor__actions"><button disabled={saving} onClick={() => void save()} type="button">Save profile</button><button disabled={saving} onClick={custom} type="button">New custom</button>{draft.kind === 'CUSTOM' && draft.id ? <button disabled={saving} onClick={() => void remove()} type="button">Delete</button> : null}</div>
  </details>
}

function ExecutionPanel({ projectId, note }: { readonly projectId: string; readonly note: Note }) {
  const [profiles, setProfiles] = useState<readonly ExecutionProfile[]>([])
  const [catalog, setCatalog] = useState<ExecutionCatalog>([])
  const [config, setConfig] = useState<ExecutableNoteConfig | null>(null)
  const [items, setItems] = useState<readonly ExecutableChecklistItem[]>([])
  const [profileId, setProfileId] = useState('')
  const [enabled, setEnabled] = useState(false)
  const [advance, setAdvance] = useState<'MANUAL' | 'ON_SUCCESS'>('MANUAL')
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<ExecutionPreview | null>(null)
  const previewRef = useRef<HTMLElement>(null)
  const load = useCallback(async () => {
    if (!window.nodus) return
    try {
      const [nextProfiles, nextNote] = await Promise.all([window.nodus.execution.profiles(projectId), window.nodus.execution.note(projectId, note.id)])
      setProfiles(nextProfiles); setConfig(nextNote.config); setItems(nextNote.items)
      setProfileId(nextNote.config?.profileId ?? nextProfiles.find(profile => profile.isDefault)?.id ?? nextProfiles[0]?.id ?? '')
      setEnabled(nextNote.config?.enabled ?? false); setAdvance(nextNote.config?.advancePolicy ?? 'MANUAL'); setError(null)
      void window.nodus.execution.catalog().then(setCatalog).catch(cause => setError(cause instanceof Error ? cause.message : 'Executor availability could not be detected'))
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Execution configuration could not be loaded') }
  }, [note.id, note.version, projectId])
  useEffect(() => { void load() }, [load])
  useEffect(() => { if (preview) previewRef.current?.scrollIntoView({ block: 'nearest' }) }, [preview])
  const selected = profiles.find(profile => profile.id === profileId)
  const adapter = catalog.find(entry => entry.capabilities.adapterId === selected?.executorId)
  const executorAvailable = adapter ? (adapter.availability?.available ?? true) : false
  const apply = async () => {
    if (!window.nodus) return
    setBusy('config')
    try { const next = await window.nodus.execution.configureNote({ projectId, noteId: note.id, enabled, profileId: profileId || null, advancePolicy: advance }); setConfig(next.config); setItems(next.items); setPreview(null); setError(null) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Execution configuration could not be saved') }
    finally { setBusy(null) }
  }
  const act = async (item: ExecutableChecklistItem, action: 'run' | 'skip' | 'restore') => {
    if (!window.nodus) return
    setBusy(item.id)
    try {
      if (action === 'run') {
        setPreview(await window.nodus.execution.previewItem(projectId, note.id, item.id))
        setError(null)
      } else {
        await window.nodus.execution.transitionItem({ projectId, noteId: note.id, itemId: item.id, status: action === 'skip' ? 'SKIPPED' : 'TODO', reason: null })
        setPreview(null)
        await load()
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Checklist action failed') }
    finally { setBusy(null) }
  }
  const confirm = async () => {
    if (!window.nodus || !preview) return
    setBusy(preview.itemId)
    try {
      await window.nodus.execution.executeItem(projectId, note.id, preview.itemId, preview.previewId)
      setPreview(null); await load()
    } catch (cause) { setPreview(null); setError(cause instanceof Error ? cause.message : 'Execution confirmation failed') }
    finally { setBusy(null) }
  }
  return <section className="execution-panel" aria-label="Execution">
    <h3>Execution</h3>
    <label className="execution-toggle"><input aria-label="Executable note" checked={enabled} onChange={event => { setEnabled(event.target.checked); setPreview(null) }} type="checkbox" />Executable</label>
    <label className="field-label">Profile<select aria-label="Execution profile" onChange={event => { setProfileId(event.target.value); setPreview(null) }} value={profileId}>{profiles.map(profile => <option key={profile.id} value={profile.id}>{profile.name}</option>)}</select></label>
    <label className="field-label">Advance<select aria-label="Checklist advance policy" onChange={event => { setAdvance(event.target.value as 'MANUAL' | 'ON_SUCCESS'); setPreview(null) }} value={advance}><option value="MANUAL">Manual</option><option value="ON_SUCCESS">On success</option></select></label>
    {selected ? <div className="execution-summary">
      <span>Executor<strong>{adapter?.capabilities.label ?? selected.executorId}</strong></span>
      {selected.model ? <span>Model<strong>{selected.model}</strong></span> : null}
      {selected.reasoningMode ? <span>Reasoning<strong>{selected.reasoningMode}</strong></span> : null}
      {selected.sandboxMode ? <span>Sandbox<strong>{selected.sandboxMode}</strong></span> : null}
      {selected.permissionMode ? <span>Permissions<strong>{selected.permissionMode}</strong></span> : null}
      <span>Status<strong>{adapter ? (adapter.availability?.status ?? 'UNKNOWN') : 'CHECKING'}</strong></span>
      {adapter?.availability?.reason ? <small className="execution-reason">{adapter.availability.reason}</small> : null}
    </div> : null}
    <ProfileEditor catalog={catalog} onDeleted={() => { setPreview(null); void load() }} onError={setError} onSaved={saved => { setPreview(null); setError(null); void load().then(() => setProfileId(saved.id)) }} profile={selected} projectId={projectId} />
    <button className="inspector-primary" disabled={busy !== null || !profileId} onClick={() => void apply()} type="button">Apply execution</button>
    {error ? <p className="inspector-error" role="status">{error}</p> : null}
    {preview ? <section className="execution-preview" aria-label="Handoff preview" ref={previewRef}>
      <h4>Handoff Preview</h4>
      <p>{preview.instruction}</p>
      <dl>
        <div><dt>Context items</dt><dd>{preview.snapshot.metrics.itemCount}</dd></div>
        <div><dt>Bytes</dt><dd>{preview.snapshot.metrics.bytes.toLocaleString()}</dd></div>
        <div><dt>Estimated tokens</dt><dd>{preview.snapshot.metrics.estimatedTokens.toLocaleString()}</dd></div>
        <div><dt>Executor</dt><dd>{preview.executionConfig.executorId}</dd></div>
        <div><dt>Model</dt><dd>{preview.executionConfig.model ?? 'Provider default'}</dd></div>
        <div><dt>Advance</dt><dd>{preview.advancePolicy === 'ON_SUCCESS' ? 'On success, same frozen Sources' : 'Manual'}</dd></div>
      </dl>
      <ul>{preview.warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>
      <div className="execution-preview__actions"><button disabled={busy !== null} onClick={() => void confirm()} type="button">Confirm execution</button><button disabled={busy !== null} onClick={() => setPreview(null)} type="button">Cancel</button></div>
    </section> : null}
    {config?.enabled ? <div className="execution-items">{items.map(item => <div className="execution-item" key={item.id}>
      <span><small>{item.status}</small>{item.text}</span>
      <div>{item.status === 'TODO' || item.status === 'BLOCKED' ? <button aria-label={`Run ${item.text}`} disabled={busy !== null || preview !== null || !executorAvailable} onClick={() => void act(item, 'run')} type="button"><Play size={13} /></button> : null}
        {item.status === 'TODO' || item.status === 'RUNNING' || item.status === 'BLOCKED' ? <button aria-label={`Skip ${item.text}`} disabled={busy !== null || item.status === 'RUNNING'} onClick={() => void act(item, 'skip')} type="button"><SkipForward size={13} /></button> : null}
        {item.status === 'SKIPPED' ? <button aria-label={`Restore ${item.text}`} disabled={busy !== null} onClick={() => void act(item, 'restore')} type="button"><RotateCcw size={13} /></button> : null}</div>
      {item.lastReason ? <small className="execution-reason">{item.lastReason}</small> : null}
    </div>)}</div> : null}
  </section>
}

function NoteInspector({ projectId, node, onClose, embedded, focus, handoffDestinations, onConnectionChanged, onExecute }: InspectorProps) {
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
  const executionEntry = note ? noteExecutionEntry(note, markdown) : null
  const selectSavedNote = async () => {
    if (!window.nodus || !note || markdown !== note.markdown) return
    try {
      const sources = await window.nodus.context.listSources(projectId)
      const source = sources.find(item => item.type === 'NOTE' && item.locator.noteId === note.id)
      if (source) await window.nodus.context.setSourceSelected(projectId, source.id, true)
      else await window.nodus.context.createSource({ projectId, type: 'NOTE', origin: 'note', locator: { noteId: note.id }, metadata: { nodeId: node.id }, selected: true })
      window.dispatchEvent(new CustomEvent('nodus:sources-changed', { detail: { projectId } })); setError(null)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Note Source unavailable') }
  }
  const editor = <textarea aria-label="Note Markdown" className="note-editor" disabled={loading} onChange={(event) => { setMarkdown(event.target.value); draft(event.target.value) }} placeholder="# Note" spellCheck="false" value={markdown} />
  const saveButton = <button className="inspector-primary" disabled={saving || loading} onClick={() => void save()} type="button"><Save size={14} />{saving ? 'Saving' : 'Save note'}</button>
  const execution = <>{note && markdown === note.markdown ? <ExecutionPanel note={note} projectId={projectId} /> : null}
    {executionEntry ? <button type="button" onClick={() => void selectSavedNote()}>Select saved Note as Source</button> : null}
    {executionEntry && onExecute ? <button className="inspector-primary" type="button" onClick={() => onExecute(executionEntry)}>Execute with...</button> : null}</>
  const checklistView = checklist.length ? <section className="checklist" aria-label="Note checklist"><h3>Checklist</h3>{checklist.map((item) => (
      <button disabled={!note || saving || markdown !== note.markdown} key={item.line} onClick={() => void toggle(item.line)} type="button">
        {item.checked ? <CheckSquare size={15} /> : <Square size={15} />}<span>{item.label || `Line ${item.line + 1}`}</span>
      </button>
    ))}</section> : null
  return <InspectorFrame embedded={embedded} focus={focus} handoffDestinations={handoffDestinations} onConnectionChanged={onConnectionChanged} onExecute={onExecute} node={node} projectId={projectId} onClose={onClose}>
    {focus ? <section className="note-focus" aria-label="Note workspace">
      <header className="note-focus__toolbar"><span><strong>Markdown note</strong><small>v{note?.version ?? 0} · local draft preserved</small></span>{saveButton}</header>
      {error ? <p className="inspector-error" role="status">{error}</p> : null}
      <div className="note-focus__workspace"><section className="note-focus__editor" aria-label="Markdown editor">{editor}</section><aside className="note-focus__side">{checklistView ?? <p className="inspector-empty">No checklist items in this note.</p>}<details className="note-focus__execution"><summary>Execution settings</summary>{execution}</details></aside></div>
    </section> : <>
      <div className="inspector-meta"><span>Markdown</span><strong>v{note?.version ?? 0}</strong></div>
      {error ? <p className="inspector-error" role="status">{error}</p> : null}
      {editor}{saveButton}{execution}{checklistView}
    </>}
  </InspectorFrame>
}

function DiagramInspector({ projectId, node, onClose, embedded, handoffDestinations, onConnectionChanged }: InspectorProps) {
  const focus = useDiagramFocus()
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
    setEdges((items) => [...items, { id, sourceId: elements[0]!.id, targetId: elements[1]!.id, label: '', kind: 'ARROW', stroke: '#626975', strokeWidth: 1.5 }])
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
  if (loading) return <InspectorFrame embedded={embedded} handoffDestinations={handoffDestinations} onConnectionChanged={onConnectionChanged} node={node} projectId={projectId} onClose={onClose}><p className="inspector-empty">Loading diagram…</p></InspectorFrame>
  if (!loadedSuccessfully) return <InspectorFrame embedded={embedded} handoffDestinations={handoffDestinations} onConnectionChanged={onConnectionChanged} node={node} projectId={projectId} onClose={onClose}><p className="inspector-error" role="status">{error ?? 'Diagram could not be loaded'}</p><p className="inspector-empty">Stored drafts are preserved. Close and reopen this inspector to retry before editing.</p></InspectorFrame>
  return <InspectorFrame embedded={embedded} handoffDestinations={handoffDestinations} onConnectionChanged={onConnectionChanged} node={node} projectId={projectId} onClose={onClose}>
    <div className="inspector-meta"><span>Structured diagram</span><strong>v{diagram?.version ?? 0}</strong></div>
    {error ? <p className="inspector-error" role="status">{error}</p> : null}
    <button className="inspector-primary" onClick={() => focus?.open(node.id, 'Diagram')} type="button">Open Diagram whiteboard</button>
    <label className="field-label">Title<input onChange={(event) => setTitle(event.target.value)} value={title} /></label>
    <section className="diagram-section"><header><h3>Elements</h3><button onClick={addElement} type="button"><Plus size={14} />Add</button></header>
      {elements.map((element, index) => <div className="diagram-row" key={element.id}>
        <select aria-label={`${element.id} kind`} onChange={(event) => setElements((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, kind: event.target.value as DiagramElement['kind'] } : item))} value={element.kind}>
          {diagramKindOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
        <input aria-label={`${element.id} label`} onChange={(event) => setElements((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item))} value={element.label} />
        <button aria-label={`Remove ${element.id}`} onClick={() => { setElements((items) => items.filter((item) => item.id !== element.id)); setEdges((items) => items.filter((edge) => edge.sourceId !== element.id && edge.targetId !== element.id)) }} type="button"><Trash2 size={13} /></button>
      </div>)}
    </section>
    <section className="diagram-section"><header><h3>Relationships</h3><button disabled={elements.length < 2} onClick={addEdge} type="button"><Plus size={14} />Add</button></header>
      {edges.map((edge, index) => <div className="diagram-edge-row" key={edge.id}>
        <select aria-label={`${edge.id} source`} onChange={(event) => setEdges((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, sourceId: event.target.value } : item))} value={edge.sourceId}>{elements.map((element) => <option key={element.id} value={element.id}>{element.id}</option>)}</select>
        <span>to</span>
        <select aria-label={`${edge.id} target`} onChange={(event) => setEdges((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, targetId: event.target.value } : item))} value={edge.targetId}>{elements.map((element) => <option key={element.id} value={element.id}>{element.id}</option>)}</select>
        <button aria-label={`Remove ${edge.id}`} onClick={() => setEdges((items) => items.filter((item) => item.id !== edge.id))} type="button"><Trash2 size={13} /></button>
        <select aria-label={`${edge.id} relationship kind`} className="diagram-edge-kind" onChange={(event) => setEdges((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, kind: event.target.value as DiagramEdge['kind'] } : item))} value={edge.kind ?? 'ARROW'}><option value="LINE">Line</option><option value="ARROW">Arrow</option></select>
        <input aria-label={`${edge.id} relationship label`} className="diagram-edge-label" onChange={(event) => setEdges((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item))} placeholder="Relationship label" value={edge.label} />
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

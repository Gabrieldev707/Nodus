import { IdentitySelect } from '../appearance/IdentitySelect.js'
import { IdentityGlyph, IdentityLabel } from '../appearance/IdentityLabel.js'
import { TechnicalError } from '../appearance/TechnicalError.js'
import { Button } from '../appearance/Button.js'
import { enumLabel } from '../i18n/i18n.js'
import { t, useLocale, productLabel, plural } from '../i18n/i18n.js'
import type { Connection, Diagram, DiagramEdge, DiagramElement, ExecutionProfile, ExecutableChecklistItem, ExecutableNoteConfig, Node, Note, SaveExecutionProfileInput, WorkspaceEntry } from '@nodus/domain'
import {
  CheckSquare, ChevronRight, File, Folder, Play, Plus, RotateCcw, Save, SkipForward, Square, Trash2, X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { NodeTypeIcon } from '../icons.js'
import { ContextHandoff } from './ContextHandoff.js'
import { checklistItems, nextDiagramElementId, reconcileSavedDraft } from './context-model.js'
import { useSessionContext } from '../navigation/SessionContext.js'
import { updateNoteDrafts } from '../navigation/note-drafts.js'
import { useDiagramFocus } from '../diagram/DiagramFocusContext.js'
import type { ExecuteWithSource } from '../execution/ExecuteWithDialog.js'
import { noteExecutionEntry } from '../execution/execution-entry.js'
import { userMessage } from '../i18n/user-message.js'
import { friendlyText } from '../i18n/user-message.js'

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
  readonly node: Pick<Node, 'id' | 'type'> & Partial<Pick<Node, 'configuration'>>
  readonly onClose: () => void
  readonly embedded?: boolean | undefined
  readonly focus?: boolean | undefined
  readonly handoffDestinations?: readonly Pick<Node, 'id' | 'type'>[] | undefined
  readonly onConnectionChanged?: ((connection: Connection) => void) | undefined
  readonly onExecute?: ((request: ExecuteWithSource) => void) | undefined
}

function InspectorFrame({ node, projectId, onClose, children, embedded, focus, handoffDestinations, onConnectionChanged, onExecute }: InspectorProps & { readonly children: React.ReactNode }) {
  useLocale()

  if (embedded) return <>{children}{focus ? <details className="focus-context-disclosure"><summary>{t("ui.sources_and_handoff_8fc50f")}</summary><ContextHandoff availableDestinations={handoffDestinations} onConnectionChanged={onConnectionChanged} onExecute={onExecute} projectId={projectId} nodeId={node.id} /></details> : <ContextHandoff availableDestinations={handoffDestinations} onConnectionChanged={onConnectionChanged} onExecute={onExecute} projectId={projectId} nodeId={node.id} />}</>
  return (
    <aside className="context-inspector" aria-label={t("ui.value_inspector_3243d2", { value0: enumLabel(node.type) })}>
      <header className="context-inspector__header">
        <span><NodeTypeIcon type={node.type} /><strong>{enumLabel(node.type)}</strong></span>
        <Button variant="icon" aria-label={t("ui.close_inspector_5ac712")} className="inspector-icon-button" onClick={onClose} type="button"><X size={16} /></Button>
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
          {entry.gitStatus !== 'CLEAN' ? <small>{enumLabel(entry.gitStatus).toLowerCase()}</small> : null}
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
  useLocale()

  return <ul className="files-focus__tree-list">{entries.map(entry => <li key={entry.path}>
    {entry.kind === 'DIRECTORY' ? <FocusDirectory entry={entry} depth={depth} activePath={activePath} pending={pending} onActivate={onActivate} onToggle={onToggle} /> : <div className="files-focus__row" data-active={entry.path === activePath}>
      <Button variant="secondary" className="files-focus__file" type="button" aria-current={entry.path === activePath ? 'true' : undefined} title={entry.path} onClick={() => onActivate(entry.path)}><File size={15} /><span>{entry.name}</span>{entry.gitStatus !== 'CLEAN' ? <small>{enumLabel(entry.gitStatus).toLowerCase()}</small> : null}</Button>
      <label title={t("ui.include_this_file_as_a_source_618fc6")}><input aria-label={t("ui.use_value_as_source_c88793", { value0: entry.path })} checked={entry.selected} disabled={pending !== null} onChange={() => onToggle(entry)} type="checkbox" /><span>{t("ui.source_0e570c")}</span></label>
    </div>}
  </li>)}</ul>
}

function FilesInspector({ projectId, node, onClose, embedded, focus, handoffDestinations, onConnectionChanged, onExecute }: InspectorProps) {
  useLocale()

  const [entries, setEntries] = useState<readonly WorkspaceEntry[]>([])
  const [loading, setLoading] = useState(true)
  const loadRequest = useRef(0)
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
    const request = ++loadRequest.current; setLoading(true)
    try { const value = await window.nodus.context.filesSnapshot(projectId, node.id, currentFolder || undefined); if (request === loadRequest.current) { setEntries(value); setError(null) } }
    catch (cause) { if (request === loadRequest.current) setError(cause instanceof Error ? userMessage(cause) : t("ui.files_could_not_be_loaded_17a5d0")) }
    finally { if (request === loadRequest.current) setLoading(false) }
  }, [currentFolder, node.id, projectId])
  useEffect(() => { void load(); return () => { loadRequest.current++ } }, [load])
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
    } catch (cause) { if (request === viewRequest.current) setPreviewError(cause instanceof Error ? userMessage(cause) : t("ui.file_view_unavailable_88c30d")) }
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
    } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.selection_could_not_be_changed_e6d3cc")) }
    finally { setPending(null) }
  }
  return <InspectorFrame embedded={embedded} focus={focus} handoffDestinations={handoffDestinations} onConnectionChanged={onConnectionChanged} onExecute={onExecute} node={node} projectId={projectId} onClose={onClose}>
    {focus ? <section className="files-focus" aria-label={t("ui.files_workspace_3679f6")}>
      <header><strong>{t("ui.workspace_files_bb2e2d")}</strong><span>{selected} {t("ui.selected_as_source_3a58b3")}</span></header>
      <label className="field-label">{t("ui.workspace_folder_blank_for_root_5f1d3f")}<input placeholder={t('placeholder.ContextInspector_177_0')} aria-label={t("ui.browse_workspace_folder_02d43d")} value={folderPath} onChange={event => setFolderPath(event.target.value)} /></label><Button variant="primary" type="button" onClick={() => { if (folderPath.trim() === currentFolder) void load(); else { activate(''); setCurrentFolder(folderPath.trim()) } }}>{t("ui.browse_folder_a06957")}</Button><p>{t("ui.tree_limited_to_2_000_entries_and_12_levels_browse_a_narrowe_c53695")}</p>
      <label className="field-label">{t("ui.workspace_relative_path_c277b4")}<input placeholder={t('placeholder.ContextInspector_178_0')} aria-label={t("ui.open_workspace_file_path_b4396f")} value={openPath} onChange={event => setOpenPath(event.target.value)} /></label><Button variant="secondary" type="button" disabled={previewPending || !openPath.trim()} onClick={() => void loadPreview(openPath)}>{t("ui.open_file_4190c0")}</Button><Button variant="ghost" actionIcon="refresh" type="button" onClick={() => void load()}>{t("ui.refresh_files_e2b488")}</Button>
      {error ? <p className="inspector-error" role="status">{error}</p> : null}
      <div className="files-focus__workspace">
        <nav aria-label={t("ui.workspace_files_bb2e2d")} className="files-focus__tree">{loading ? <p role="status">{t("uc.loadingFiles")}</p> : entries.length ? <FocusFileTree entries={entries} depth={0} activePath={activeFile?.path ?? null} pending={pending} onActivate={activate} onToggle={(entry) => void toggle(entry)} /> : <p className="inspector-empty">{t("ui.no_files_available_in_this_workspace_865b8b")}</p>}</nav>
        <section className="files-focus__detail" aria-label={t("ui.selected_file_2d7ad2")}>{activeFile ? <>
          <header><span><File size={18} /><strong title={activeFile.path}>{activeFile.name}</strong></span><small>{enumLabel(activeFile.gitStatus).toLowerCase()}</small></header>
          <p className="files-focus__path" title={activeFile.path}>{activeFile.path}</p>
          <p>{activeFile.selected ? t("ui.selected_as_a_source_review_sources_and_handoff_below_before_f57ef7") : t("ui.viewing_does_not_select_or_send_this_file_90d540")}</p>
          <Button variant="secondary" type="button" disabled={previewPending} onClick={() => void loadPreview()}>{previewPending ? t("ui.loading_file_0e2f1a") : t("ui.view_text_code_0c918f")}</Button><Button variant="ghost" actionIcon="preview" type="button" disabled={previewPending} onClick={() => void loadPreview(activeFile.path, 'diff')}>{t("ui.view_git_diff_6b7013")}</Button><Button variant={activeFile.selected ? 'ghost' : 'secondary'} type="button" disabled={pending !== null} onClick={() => void toggle(activeFile)}>{activeFile.selected ? t("ui.remove_from_handoff_selection_c755d8") : t("ui.add_to_handoff_selection_845e85")}</Button>
          {previewError ? <TechnicalError message={t("polish.fileUnavailable")} detail={previewError} /> : null}
        </> : <p className="inspector-empty">{t("ui.choose_a_file_in_the_tree_to_inspect_its_identity_and_source_a02fb5")}</p>}</section>
      </div>
      {preview ? <section aria-label={t("ui.workspace_file_preview_77b49f")} className="files-focus__preview"><strong>{preview.path} · {t(`polish.file.${preview.status}`)} · {preview.byteSize ?? '?'} {t("ui.bytes_277089")}</strong>{preview.reason ? <TechnicalError message={t(preview.status === 'BINARY' ? 'polish.fileBinary' : preview.status === 'TOO_LARGE' ? 'polish.fileLarge' : 'polish.fileUnavailable')} detail={friendlyText(preview.reason ?? '')} /> : null}{preview.redactions ? <p>{preview.redactions} {t("ui.credential_pattern_s_redacted_62181c")}</p> : null}{preview.text !== null ? <><p>{preview.text.length > 50_000 ? t("ui.display_first_50_000_characters_handoff_compilation_uses_the_c807ce") : t("ui.complete_utf_8_text_code_view_0f471e")}</p><pre>{preview.text.slice(0, 50_000)}</pre></> : null}</section> : null}
      {diff ? <section aria-label={t("ui.workspace_file_diff_5334b3")} className="files-focus__preview"><strong>{diff.path} · {enumLabel(diff.status)}</strong>{diff.reason ? <p role="status">{diff.reason}</p> : null}{diff.text ? <><p>{diff.text.length > 50_000 ? t("ui.display_first_50_000_characters_this_view_is_not_added_to_ha_4909ba") : t("ui.staged_and_working_tree_diff_read_only_01310b")}</p><pre>{diff.text.slice(0, 50_000)}</pre></> : null}</section> : null}
    </section> : <>
    <div className="inspector-meta"><span>{t("ui.workspace_files_bb2e2d")}</span><strong>{plural('counts.selected', selected)}</strong></div>
    {error ? <p className="inspector-error" role="status">{error}</p> : null}
    {loading ? <p role="status">{t("uc.loadingFiles")}</p> : entries.length ? <FileTree entries={entries} pending={pending} onToggle={(entry) => void toggle(entry)} />
      : <p className="inspector-empty">{t("ui.no_files_available_in_this_workspace_865b8b")}</p>}
    </>}
  </InspectorFrame>
}

type ExecutionCatalog = Awaited<ReturnType<NonNullable<typeof window.nodus>['execution']['catalog']>>
type ExecutionPreview = Awaited<ReturnType<NonNullable<typeof window.nodus>['execution']['previewItem']>>

export function ProfileEditor({ projectId, profile, catalog, onSaved, onDeleted, onError }: { readonly projectId: string; readonly profile: ExecutionProfile | undefined; readonly catalog: ExecutionCatalog; readonly onSaved: (profile: ExecutionProfile) => void; readonly onDeleted: () => void; readonly onError: (message: string) => void }) {
  useLocale()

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
    catch (cause) { onError(cause instanceof Error ? userMessage(cause) : t("ui.profile_could_not_be_saved_32379a")) }
    finally { setSaving(false) }
  }
  const remove = async () => {
    if (!window.nodus || !draft.id) return
    setSaving(true)
    try { await window.nodus.execution.deleteProfile(projectId, draft.id); onDeleted() }
    catch (cause) { onError(cause instanceof Error ? userMessage(cause) : t("ui.profile_could_not_be_deleted_4ccec4")) }
    finally { setSaving(false) }
  }
  const custom = () => setDraft({ projectId, id: null, name: 'Custom', kind: 'CUSTOM', executorId: 'shell', model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: false, expectedVersion: null })
  return <details className="profile-editor"><summary>{t("ui.edit_profile_15c4aa")}</summary>
    <label className="field-label">{t("ui.name_dcd1d5")}<input placeholder={t('placeholder.ContextInspector_230_0')} aria-label={t("ui.profile_name_d36632")} maxLength={80} onChange={event => setDraft({ ...draft, name: event.target.value })} value={draft.name} /></label>
    <label className="field-label"><span className="field-identity"><IdentityGlyph identity={draft.executorId}/>{t("ui.executor_bb1867")}</span><IdentitySelect label={t('ui.profile_executor_514f25')} value={draft.executorId} onChange={value=>changeExecutor(value as SaveExecutionProfileInput['executorId'])} options={catalog.map(entry=>({value:entry.capabilities.adapterId,label:entry.capabilities.label,identity:entry.capabilities.adapterId}))}/></label>
    {capabilities?.supportsModelSelection ? <label className="field-label">{t("ui.model_5e2c61")}<input aria-label={t("ui.profile_model_8fb674")} onChange={event => setDraft({ ...draft, model: event.target.value || null })} placeholder={t("ui.provider_model_id_c89c13")} value={draft.model ?? ''} /></label> : null}
    {capabilities?.reasoningOptions.length ? <label className="field-label">{t("ui.reasoning_d8211e")}<select aria-label={t("ui.profile_reasoning_9b4548")} onChange={event => setDraft({ ...draft, reasoningMode: event.target.value || null })} value={draft.reasoningMode ?? ''}><option value="">{t("ui.provider_default_352a25")}</option>{capabilities.reasoningOptions.map(value => <option key={value} value={value}>{enumLabel(value)}</option>)}</select></label> : null}
    {capabilities?.sandboxModes.length ? <label className="field-label">{t("ui.sandbox_67fc62")}<select aria-label={t("ui.profile_sandbox_a89b79")} onChange={event => setDraft({ ...draft, sandboxMode: event.target.value || null })} value={draft.sandboxMode ?? ''}><option value="">{t("ui.provider_default_352a25")}</option>{capabilities.sandboxModes.map(value => <option key={value} value={value}>{enumLabel(value)}</option>)}</select></label> : null}
    {capabilities?.permissionModes.length ? <label className="field-label">{t("ui.permissions_abccc7")}<select aria-label={t("ui.profile_permissions_453b79")} onChange={event => setDraft({ ...draft, permissionMode: event.target.value || null })} value={draft.permissionMode ?? ''}><option value="">{t("ui.provider_default_352a25")}</option>{capabilities.permissionModes.map(value => <option key={value} value={value}>{enumLabel(value)}</option>)}</select></label> : null}
    <label className="execution-toggle"><input aria-label={t("ui.project_default_profile_b42773")} checked={draft.isDefault} onChange={event => setDraft({ ...draft, isDefault: event.target.checked })} type="checkbox" />{t("ui.project_default_e8cb80")}</label>
    <div className="profile-editor__actions"><Button variant="primary" actionIcon="save" disabled={saving} onClick={() => void save()} type="button">{t("ui.save_profile_0c8209")}</Button><Button variant="secondary" disabled={saving} onClick={custom} type="button">{t("ui.new_custom_f7649b")}</Button>{draft.kind === 'CUSTOM' && draft.id ? <Button variant="destructive" actionIcon="remove" disabled={saving} onClick={() => void remove()} type="button">{t("ui.delete_e2d0a5")}</Button> : null}</div>
  </details>
}

function ExecutionPanel({ projectId, note }: { readonly projectId: string; readonly note: Note }) {
  useLocale()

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
      void window.nodus.execution.catalog().then(setCatalog).catch(cause => setError(cause instanceof Error ? userMessage(cause) : t("ui.executor_availability_could_not_be_detected_5bf9f0")))
    } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.execution_configuration_could_not_be_loaded_41d992")) }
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
    catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.execution_configuration_could_not_be_saved_c41f0f")) }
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
    } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.checklist_action_failed_ac9074")) }
    finally { setBusy(null) }
  }
  const confirm = async () => {
    if (!window.nodus || !preview) return
    setBusy(preview.itemId)
    try {
      await window.nodus.execution.executeItem(projectId, note.id, preview.itemId, preview.previewId)
      setPreview(null); await load()
    } catch (cause) { setPreview(null); setError(cause instanceof Error ? userMessage(cause) : t("ui.execution_confirmation_failed_085b2d")) }
    finally { setBusy(null) }
  }
  return <section className="execution-panel" aria-label={t("ui.execution_a45cd4")}>
    <h3>{t("ui.execution_a45cd4")}</h3>
    <label className="execution-toggle"><input aria-label={t("ui.executable_note_16be46")} checked={enabled} onChange={event => { setEnabled(event.target.checked); setPreview(null) }} type="checkbox" />{t("ui.executable_72cd8a")}</label>
    <label className="field-label">{t("ui.profile_d696a3")}<IdentitySelect label={t('ui.execution_profile_a3d43f')} value={profileId} onChange={value=>{setProfileId(value);setPreview(null)}} options={profiles.map(profile=>({value:profile.id,label:profile.name,identity:profile.executorId}))}/></label>
    <label className="field-label">{t("ui.advance_775988")}<select aria-label={t("ui.checklist_advance_policy_79a69e")} onChange={event => { setAdvance(event.target.value as 'MANUAL' | 'ON_SUCCESS'); setPreview(null) }} value={advance}><option value="MANUAL">{t("ui.manual_b0b9fe")}</option><option value="ON_SUCCESS">{t("ui.on_success_61d6a7")}</option></select></label>
    {selected ? <div className="execution-summary">
      <span>{t("ui.executor_bb1867")}<strong><IdentityLabel identity={selected.executorId} label={adapter?.capabilities.label??selected.executorId}/></strong></span>
      {selected.model ? <span>{t("ui.model_5e2c61")}<strong>{selected.model}</strong></span> : null}
      {selected.reasoningMode ? <span>{t("ui.reasoning_d8211e")}<strong>{selected.reasoningMode}</strong></span> : null}
      {selected.sandboxMode ? <span>{t("ui.sandbox_67fc62")}<strong>{selected.sandboxMode}</strong></span> : null}
      {selected.permissionMode ? <span>{t("ui.permissions_abccc7")}<strong>{selected.permissionMode}</strong></span> : null}
      <span>{t("ui.status_920e41")}<strong>{adapter ? (adapter.availability?.status ?? 'UNKNOWN') : t("ui.checking_aa9e78")}</strong></span>
      {adapter?.availability?.reason ? <small className="execution-reason">{friendlyText(adapter.availability.reason)}</small> : null}
    </div> : null}
    <ProfileEditor catalog={catalog} onDeleted={() => { setPreview(null); void load() }} onError={setError} onSaved={saved => { setPreview(null); setError(null); void load().then(() => setProfileId(saved.id)) }} profile={selected} projectId={projectId} />
    <Button variant="primary" className="inspector-primary" disabled={busy !== null || !profileId} onClick={() => void apply()} type="button">{t("ui.apply_execution_c2caf8")}</Button>
    {error ? <p className="inspector-error" role="status">{error}</p> : null}
    {preview ? <section className="execution-preview" aria-label={t("ui.handoff_preview_46cc12")} ref={previewRef}>
      <h4>{t("ui.handoff_preview_e5b9ad")}</h4>
      <p>{preview.instruction}</p>
      {preview.executionContract ? <><p>{t('as.contract')} <code>{preview.executionContract.sha256}</code></p><p>{t('as.policy')} {preview.executionContract.contract.permissions.effectiveSandbox} · {preview.executionContract.contract.permissions.approvalPolicy} · {t('as.network')}</p><p>{t('as.contextBoundary')}</p><details><summary>{t('ui.exact_compiled_payload_d9214a')}</summary><pre>{preview.snapshot.serialization}</pre></details></> : null}
      <dl>
        <div><dt>{t("ui.context_items_b0d63b")}</dt><dd>{preview.snapshot.metrics.itemCount}</dd></div>
        <div><dt>{t("ui.bytes_4d8000")}</dt><dd>{preview.snapshot.metrics.bytes.toLocaleString()}</dd></div>
        <div><dt>{t("ui.estimated_tokens_4db775")}</dt><dd>{preview.snapshot.metrics.estimatedTokens.toLocaleString()}</dd></div>
        <div><dt>{t("ui.executor_bb1867")}</dt><dd><IdentityLabel identity={preview.executionConfig.executorId}/></dd></div>
        <div><dt>{t("ui.model_5e2c61")}</dt><dd>{preview.executionConfig.executorId === 'shell' ? t('uc.notApplicable') : preview.executionConfig.model ?? t('uc.cliUnreported')}</dd></div>
        <div><dt>{t("ui.reasoning_d8211e")}</dt><dd>{preview.executionConfig.executorId === 'shell' ? t('uc.notApplicable') : preview.executionConfig.reasoningMode ? enumLabel(preview.executionConfig.reasoningMode) : t('uc.effortUnreported')}</dd></div>
        <div><dt>{t("ui.advance_775988")}</dt><dd>{preview.advancePolicy === 'ON_SUCCESS' ? t("ui.on_success_same_frozen_sources_902738") : t("ui.manual_b0b9fe")}</dd></div>
      </dl>
      <ul>{preview.warnings.map(warning => <li key={warning}>{productLabel(warning)}</li>)}</ul>
      <div className="execution-preview__actions"><Button variant="secondary" disabled={busy !== null} onClick={() => void confirm()} type="button">{t("ui.confirm_execution_c27abe")}</Button><Button variant="ghost" disabled={busy !== null} onClick={() => setPreview(null)} type="button">{t("ui.cancel_19766e")}</Button></div>
    </section> : null}
    {config?.enabled ? <div className="execution-items">{items.map(item => <div className="execution-item" key={item.id}>
      <span><small>{enumLabel(item.status)}</small>{item.text}</span>
      <div>{item.status === 'TODO' || item.status === 'BLOCKED' ? <Button variant="icon" aria-label={t("ui.run_value_89c408", { value0: item.text })} disabled={busy !== null || preview !== null || !executorAvailable} onClick={() => void act(item, 'run')} type="button"><Play size={13} /></Button> : null}
        {item.status === 'TODO' || item.status === 'RUNNING' || item.status === 'BLOCKED' ? <Button variant="icon" aria-label={t("ui.skip_value_1807b4", { value0: item.text })} disabled={busy !== null || item.status === 'RUNNING'} onClick={() => void act(item, 'skip')} type="button"><SkipForward size={13} /></Button> : null}
        {item.status === 'SKIPPED' ? <Button variant="icon" aria-label={t("ui.restore_value_5bc061", { value0: item.text })} disabled={busy !== null} onClick={() => void act(item, 'restore')} type="button"><RotateCcw size={13} /></Button> : null}</div>
      {item.lastReason ? <small className="execution-reason">{item.lastReason}</small> : null}
    </div>)}</div> : null}
  </section>
}

function NoteInspector({ projectId, node, onClose, embedded, focus, handoffDestinations, onConnectionChanged, onExecute }: InspectorProps) {
  useLocale()

  const continuity = useSessionContext()
  const [initialDraft] = useState(() => continuity?.getVisual()?.noteDrafts[node.id])
  const [baseVersion, setBaseVersion] = useState<number | null>(initialDraft?.baseVersion ?? null)
  const [loading, setLoading] = useState(true)
  const [note, setNote] = useState<Note | null>(null)
  const [markdown, setMarkdown] = useState('')
  const latestMarkdown = useRef(markdown)
  latestMarkdown.current = markdown
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  useEffect(() => {
    if (!window.nodus) return
    void window.nodus.context.getNote(projectId, node.id).then((value) => { setNote(value); setMarkdown(initialDraft?.markdown ?? value?.markdown ?? ''); setBaseVersion(initialDraft ? initialDraft.baseVersion : value?.version ?? null) })
      .catch((cause: unknown) => setError(cause instanceof Error ? userMessage(cause) : t("ui.note_could_not_be_loaded_5aa5fa")))
      .finally(() => setLoading(false))
  }, [node.id, projectId, initialDraft])
  useEffect(()=>{const refresh=(event:Event)=>{const value=(event as CustomEvent<{projectId:string;nodeId:string}>).detail;if(value?.projectId!==projectId||value.nodeId!==node.id||markdown!==(note?.markdown??''))return;void window.nodus!.context.getNote(projectId,node.id).then(value=>{setNote(value);setMarkdown(value?.markdown??'');setBaseVersion(value?.version??null)},()=>undefined)};window.addEventListener('nodus:note-saved',refresh);return()=>window.removeEventListener('nodus:note-saved',refresh)},[projectId,node.id,markdown,note?.markdown])
  const draft = (text: string, version: number | null = baseVersion, savedMarkdown = note?.markdown ?? '') => {
    const visual = continuity?.getVisual()
    if (visual) continuity?.change({ noteDrafts: updateNoteDrafts(visual.noteDrafts, node.id, text, version, savedMarkdown) })
  }
  const save = async () => {
    if (!window.nodus) return
    const finish = continuity?.beginMutation()
    setSaving(true)
    try {
      const saved = await window.nodus.context.saveNote({ projectId, nodeId: node.id, markdown, expectedVersion: baseVersion })
      window.dispatchEvent(new CustomEvent('nodus:note-saved',{detail:{projectId,nodeId:node.id}}))
      const latest = continuity?.getVisual()?.noteDrafts[node.id]?.markdown ?? latestMarkdown.current
      draft(reconcileSavedDraft(markdown, latest, saved.markdown), saved.version, saved.markdown)
      setBaseVersion(saved.version); setNote(saved); setMarkdown((current) => reconcileSavedDraft(markdown, current, saved.markdown)); setError(null)
    } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.note_could_not_be_saved_6ce2ff")) }
    finally { setSaving(false); finish?.() }
  }
  const toggle = async (line: number) => {
    if (!window.nodus || !note || saving || markdown !== note.markdown) return
    const finish = continuity?.beginMutation()
    setSaving(true)
    try {
      const saved = await window.nodus.context.toggleChecklistItem({ projectId, noteId: note.id, line, expectedVersion: note.version })
      const latest = continuity?.getVisual()?.noteDrafts[node.id]?.markdown ?? latestMarkdown.current
      setBaseVersion(saved.version); draft(reconcileSavedDraft(markdown, latest, saved.markdown), saved.version, saved.markdown)
      setNote(saved); setMarkdown((current) => reconcileSavedDraft(markdown, current, saved.markdown)); setError(null)
    } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.checklist_could_not_be_updated_65211c")) }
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
    } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.note_source_unavailable_2b1fb0")) }
  }
  const editor = <textarea aria-label={t("ui.note_markdown_db6918")} className="note-editor" disabled={loading} onChange={(event) => { latestMarkdown.current = event.target.value; setMarkdown(event.target.value); draft(event.target.value) }} placeholder={t('placeholder.note')} spellCheck="false" value={markdown} />
  const saveButton = <Button variant="primary" className="inspector-primary" disabled={saving || loading} onClick={() => void save()} type="button"><Save size={14} />{saving ? t("ui.saving_096b73") : t("ui.save_note_6501e1")}</Button>
  const execution = <>{note && markdown === note.markdown ? <ExecutionPanel note={note} projectId={projectId} /> : null}
    {executionEntry ? <Button variant="secondary" type="button" onClick={() => void selectSavedNote()}>{t("ui.select_saved_note_as_source_02e6dd")}</Button> : null}
    {executionEntry && onExecute ? <Button variant="primary" className="inspector-primary" type="button" onClick={() => onExecute(executionEntry)}>{t("ui.execute_with_661d5b")}</Button> : null}</>
  const checklistView = checklist.length ? <section className="checklist" aria-label={t("ui.note_checklist_0a5376")}><h3>{t("ui.checklist_734603")}</h3>{checklist.map((item) => (
      <Button variant="secondary" disabled={!note || saving || markdown !== note.markdown} key={item.line} onClick={() => void toggle(item.line)} type="button">
        {item.checked ? <CheckSquare size={15} /> : <Square size={15} />}<span>{item.label || `Line ${item.line + 1}`}</span>
      </Button>
    ))}</section> : null
  return <InspectorFrame embedded={embedded} focus={focus} handoffDestinations={handoffDestinations} onConnectionChanged={onConnectionChanged} onExecute={onExecute} node={node} projectId={projectId} onClose={onClose}>
    {focus ? <section className="note-focus" aria-label={t("ui.note_workspace_fa7ca0")}>
      <header className="note-focus__toolbar"><span><strong>{t("ui.markdown_note_216813")}</strong><small>{t("ui.vvalue_local_draft_preserved_8a1e5f", { value0: note?.version ?? 0 })}</small></span>{saveButton}</header>
      {error ? <p className="inspector-error" role="status">{error}</p> : null}
      <div className="note-focus__workspace"><section className="note-focus__editor" aria-label={t("ui.markdown_editor_da0ea6")}>{editor}</section><aside className="note-focus__side">{checklistView ?? <p className="inspector-empty">{t("ui.no_checklist_items_in_this_note_f0eb47")}</p>}<details className="note-focus__execution"><summary>{t("ui.execution_settings_9707a2")}</summary>{execution}</details></aside></div>
    </section> : <>
      <div className="inspector-meta"><span>{t("ui.markdown_0e52f6")}</span><strong>{t("ui.vvalue_a6d755", { value0: note?.version ?? 0 })}</strong></div>
      {error ? <p className="inspector-error" role="status">{error}</p> : null}
      {editor}{saveButton}{execution}{checklistView}
    </>}
  </InspectorFrame>
}

function DiagramInspector({ projectId, node, onClose, embedded, handoffDestinations, onConnectionChanged }: InspectorProps) {
  useLocale()

  const focus = useDiagramFocus()
  const continuity = useSessionContext()
  const [initialDraft] = useState(() => continuity?.getVisual()?.diagramDrafts[node.id])
  const [baseVersion, setBaseVersion] = useState<number | null>(initialDraft?.baseVersion ?? null)
  const [loading, setLoading] = useState(true)
  const [loadedSuccessfully, setLoadedSuccessfully] = useState(false)
  const [diagram, setDiagram] = useState<Diagram | null>(null)
  const [title, setTitle] = useState(initialDraft?.title ?? (productLabel(String(node.configuration?.['title'] ?? '')) || enumLabel('DIAGRAM')))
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
    }).catch((cause: unknown) => setError(cause instanceof Error ? userMessage(cause) : t("ui.diagram_could_not_be_loaded_d8df29")))
      .finally(() => setLoading(false))
  }, [loadExport, node.id, projectId, initialDraft])
  useEffect(() => {
    if (loading || !loadedSuccessfully) return
    const visual = continuity?.getVisual()
    const next = { title, elements, edges, baseVersion }
    if (visual && JSON.stringify(visual.diagramDrafts[node.id]) !== JSON.stringify(next)) continuity?.change({ diagramDrafts: { ...visual.diagramDrafts, [node.id]: next } })
  }, [title, elements, edges, baseVersion, loading, loadedSuccessfully, continuity, node.id])
  const addElement = () => setElements((items) => [...items, { id: nextDiagramElementId(items), kind: 'CONCEPT', label: t("ui.new_element_6f05b9") }])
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
    } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.diagram_could_not_be_saved_ecc787")) }
    finally { finish?.() }
  }
  if (loading) return <InspectorFrame embedded={embedded} handoffDestinations={handoffDestinations} onConnectionChanged={onConnectionChanged} node={node} projectId={projectId} onClose={onClose}><p className="inspector-empty">{t("ui.loading_diagram_e6267c")}</p></InspectorFrame>
  if (!loadedSuccessfully) return <InspectorFrame embedded={embedded} handoffDestinations={handoffDestinations} onConnectionChanged={onConnectionChanged} node={node} projectId={projectId} onClose={onClose}><p className="inspector-error" role="status">{error ?? 'Diagram could not be loaded'}</p><p className="inspector-empty">{t("ui.stored_drafts_are_preserved_close_and_reopen_this_inspector__39ab43")}</p></InspectorFrame>
  return <InspectorFrame embedded={embedded} handoffDestinations={handoffDestinations} onConnectionChanged={onConnectionChanged} node={node} projectId={projectId} onClose={onClose}>
    <div className="inspector-meta"><span>{t("ui.structured_diagram_6d2c99")}</span><strong>{t("ui.vvalue_a6d755", { value0: diagram?.version ?? 0 })}</strong></div>
    {error ? <p className="inspector-error" role="status">{error}</p> : null}
    <Button variant="primary" className="inspector-primary" onClick={() => focus?.open(node.id, 'Diagram')} type="button">{t("ui.open_diagram_whiteboard_eafdf2")}</Button>
    <label className="field-label">{t("ui.title_7e8cd2")}<input placeholder={t('placeholder.ContextInspector_487_0')} onChange={(event) => setTitle(event.target.value)} value={title} /></label>
    <section className="diagram-section"><header><h3>{t("ui.elements_e1ff7a")}</h3><Button variant="secondary" onClick={addElement} type="button"><Plus size={14} />{t("ui.add_9fd728")}</Button></header>
      {elements.map((element, index) => <div className="diagram-row" key={element.id}>
        <select aria-label={t("ui.value_kind_77d403", { value0: element.id })} onChange={(event) => setElements((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, kind: event.target.value as DiagramElement['kind'] } : item))} value={element.kind}>
          {diagramKindOptions.map(option => <option key={option.value} value={option.value}>{enumLabel(option.value)}</option>)}
        </select>
        <input placeholder={t('placeholder.ContextInspector_493_0')} aria-label={t("ui.value_label_82fe43", { value0: element.id })} onChange={(event) => setElements((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item))} value={element.label} />
        <Button variant="icon" aria-label={t("ui.remove_value_3028bf", { value0: element.id })} onClick={() => { setElements((items) => items.filter((item) => item.id !== element.id)); setEdges((items) => items.filter((edge) => edge.sourceId !== element.id && edge.targetId !== element.id)) }} type="button"><Trash2 size={13} /></Button>
      </div>)}
    </section>
    <section className="diagram-section"><header><h3>{t("ui.relationships_85752a")}</h3><Button variant="secondary" disabled={elements.length < 2} onClick={addEdge} type="button"><Plus size={14} />{t("ui.add_9fd728")}</Button></header>
      {edges.map((edge, index) => <div className="diagram-edge-row" key={edge.id}>
        <select aria-label={t("ui.value_source_c55986", { value0: edge.id })} onChange={(event) => setEdges((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, sourceId: event.target.value } : item))} value={edge.sourceId}>{elements.map((element) => <option key={element.id} value={element.id}>{element.label || enumLabel(element.kind)}</option>)}</select>
        <span>{t("ui.to_663ea1")}</span>
        <select aria-label={t("ui.value_target_8418d3", { value0: edge.id })} onChange={(event) => setEdges((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, targetId: event.target.value } : item))} value={edge.targetId}>{elements.map((element) => <option key={element.id} value={element.id}>{element.label || enumLabel(element.kind)}</option>)}</select>
        <Button variant="icon" aria-label={t("ui.remove_value_3028bf", { value0: edge.id })} onClick={() => setEdges((items) => items.filter((item) => item.id !== edge.id))} type="button"><Trash2 size={13} /></Button>
        <select aria-label={t("ui.value_relationship_kind_289377", { value0: edge.id })} className="diagram-edge-kind" onChange={(event) => setEdges((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, kind: event.target.value as DiagramEdge['kind'] } : item))} value={edge.kind ?? 'ARROW'}><option value="LINE">{t("ui.line_d7852c")}</option><option value="ARROW">{t("ui.arrow_05800e")}</option></select>
        <input aria-label={t("ui.value_relationship_label_57f694", { value0: edge.id })} className="diagram-edge-label" onChange={(event) => setEdges((items) => items.map((item, itemIndex) => itemIndex === index ? { ...item, label: event.target.value } : item))} placeholder={t("ui.relationship_label_e30c78")} value={edge.label} />
      </div>)}
    </section>
    <Button variant="primary" className="inspector-primary" disabled={!loadedSuccessfully} onClick={() => void save()} type="button"><Save size={14} />{t("ui.save_diagram_e55852")}</Button>
    {exportText ? <pre className="diagram-export">{exportText}</pre> : null}
  </InspectorFrame>
}

export function ContextInspector(props: InspectorProps) {
  if (props.node.type === 'FILES') return <FilesInspector {...props} />
  if (props.node.type === 'NOTE') return <NoteInspector {...props} />
  if (props.node.type === 'DIAGRAM') return <DiagramInspector {...props} />
  return null
}

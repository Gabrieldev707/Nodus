import { CanvasVisibility } from './CanvasVisibility.js'
import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import type { FavoriteReference, NavigationPreferences, Project, WorkspaceLayout } from '@nodus/domain'
import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { Command } from '../navigation/command-registry.js'
import { useSessionContext } from '../navigation/SessionContext.js'
import { projectCanvas } from './canvas-model.js'
import { CanvasEditor } from './editor-store.js'
import { CanvasAutosave } from './canvas-autosave.js'
import { EditorContext, useEditorSlice } from './EditorContext.js'
import { CanvasSurface } from './CanvasSurface.js'
import { CanvasTools } from './CanvasTools.js'
import { inspectorTarget } from './inspector-presentation.js'
import { CanvasInspector } from './CanvasInspector.js'
import { DiagramFocusProvider } from '../diagram/DiagramFocusContext.js'
import { SpatialNavigationProvider, useSpatialNavigation } from '../spatial/SpatialNavigation.js'
import type { ExecuteWithSource } from '../execution/ExecuteWithDialog.js'
import { reconcileConnectionTransition } from './connection-actions.js'
import './canvas.css'
import { BuilderTrigger } from '../library/LibraryView.js'
import { PathControls } from '../library/PathControls.js'

function SaveStatus({ flush }: { flush: () => Promise<void> }) {
  useLocale()

  const dirty = useEditorSlice(state => state.dirty); const saving = useEditorSlice(state => state.saving); const error = useEditorSlice(state => state.error)
  return <>{error ? <div className="canvas-error" role="alert">{error}<Button variant="secondary" type="button" onClick={() => void flush().catch(() => undefined)}>{t("ui.retry_save_71fdfa")}</Button></div> : null}<span className="canvas-save-status" role="status">{saving ? t("ui.saving_23e392") : dirty ? t("ui.unsaved_changes_a710c2") : t("ui.saved_locally_ea2c9d")}</span></>
}
interface Props {
  readonly visible?: boolean
  readonly project: Project; readonly onCommands: (commands: Command[]) => void
  readonly revealNode?: { readonly id: string; readonly request: number; readonly focus?: boolean; readonly runId?: string } | null
  readonly collapsed: boolean; readonly layouts: readonly WorkspaceLayout[]; readonly favorites: readonly FavoriteReference[]
  readonly onPreferences: (patch: Partial<NavigationPreferences>) => Promise<boolean>; readonly onFocusChange: (active: boolean) => void
  readonly onExecute: (request: ExecuteWithSource) => void
}

function UnifiedDiagramFocus({ projectId, children }: { readonly projectId: string; readonly children: ReactNode }) {
  const spatial = useSpatialNavigation()
  return <DiagramFocusProvider projectId={projectId} {...(spatial ? { onOpen: spatial.enterFocus } : {})}>{children}</DiagramFocusProvider>
}

export const CanvasWorkspace = memo(function CanvasWorkspace({ project, onCommands, revealNode, collapsed, layouts, favorites, onPreferences, onFocusChange, onExecute, visible = true }: Props) {
  useLocale()

  const continuity = useSessionContext()
  const [initialVisual] = useState(() => continuity?.getVisual())
  const [editor, setEditor] = useState<CanvasEditor | null>(null)
  const [toolCommands, setToolCommands] = useState<Command[]>([])
  const [error, setError] = useState<string | null>(null)
  const saver = useRef<CanvasAutosave | null>(null)
  const inspectRequest = useRef(0)
  const workspace = useRef<HTMLElement>(null)
  const inspectorOrigin = useRef<HTMLElement | null>(null)
  useEffect(() => () => { inspectRequest.current++ }, [])
  useEffect(() => {
    let disposed = false
    if (!window.nodus?.canvasStructure) { setError(t("ui.reopen_nodus_to_load_canvas_interaction_save_active_work_fir_7ec8df")); return }
    void Promise.all([window.nodus.canvasStructure.snapshot(project.id), window.nodus.canvas.snapshot(project.id)]).then(([document, snapshot]) => {
      if (disposed) return
      const mapped = projectCanvas(snapshot)
      const next = new CanvasEditor(document, mapped.nodes, mapped.edges, [...(initialVisual?.selectedNodeIds ?? (initialVisual?.selectedNodeId ? [initialVisual.selectedNodeId] : [])), ...(initialVisual?.selectedFrameIds ?? [])])
      next.selectInspector(initialVisual?.selectedNodeId ?? null); setEditor(next)
    }).catch((cause: unknown) => { if (!disposed) setError(cause instanceof Error ? cause.message : t("ui.canvas_unavailable_c7e179")) })
    return () => { disposed = true }
  }, [project.id, initialVisual])
  useEffect(() => {
    if (!editor) return
    const autosave = new CanvasAutosave(async () => {
      const captured = editor.structure; const revision = editor.store.getState().structureRevision
      editor.store.setState({ saving: true })
      try {
        const document = await window.nodus!.canvasStructure.commit({ projectId: project.id, expectedVersion: editor.version, structure: captured })
        editor.version = document.version
        editor.store.setState({ dirty: revision !== editor.store.getState().structureRevision, error: null })
      } catch (cause) { editor.store.setState({ error: cause instanceof Error ? 'Canvas save failed: ' + cause.message + '. Local changes are retained.' : t("ui.canvas_save_failed_local_changes_are_retained_839e0b") }); throw cause }
      finally { editor.store.setState({ saving: false }) }
    })
    saver.current = autosave; editor.onChanged = () => autosave.changed()
    editor.onConnectionTransition = (before, after) => reconcileConnectionTransition(project.id, before, after)
    editor.onSelection = ids => continuity?.change({ selectedNodeIds: ids.filter(id => editor.structure.nodes.some(node => node.id === id)), selectedFrameIds: ids.filter(id => editor.structure.frames.some(frame => frame.id === id)) })
    const detach = continuity?.registerFlush(() => { editor.flushGesture(); return autosave.flush() })
    let disposed = false; let pending = false
    const poll = () => {
      if (pending) return; pending = true
      void window.nodus!.canvasStructure.runtime(project.id).then(items => { if (!disposed) editor.updateRuntime(items) }).catch(() => { if (!disposed) editor.store.setState({ error: t("ui.runtime_status_is_unavailable_no_process_has_been_restarted_71b21b") }) }).finally(() => { pending = false })
    }
    poll(); const timer = setInterval(poll, 1000)
    return () => { disposed = true; clearInterval(timer); detach?.(); autosave.dispose(); editor.onChanged = () => undefined; editor.onSelection = () => undefined; editor.onConnectionTransition = async (_before, after) => after }
  }, [editor, project.id, continuity])
  const flush = useCallback(async () => { editor?.flushGesture(); await saver.current?.flush() }, [editor])
  useEffect(() => {
    if (!editor || !window.nodus) return
    const reload = () => { void Promise.all([window.nodus!.canvasStructure.snapshot(project.id), window.nodus!.canvas.snapshot(project.id)]).then(([document, snapshot]) => { const mapped = projectCanvas(snapshot); editor.adoptPersisted(document, mapped.nodes, mapped.edges) }).catch(cause => editor.store.setState({ error: cause instanceof Error ? cause.message : t("ui.applied_path_could_not_be_displayed_reopen_project_to_recove_0621f6") })) }
    window.addEventListener('nodus:canvas-persisted', reload)
    return () => window.removeEventListener('nodus:canvas-persisted', reload)
  }, [editor, project.id])
  const closeInspector = useCallback(() => {
    inspectRequest.current++; editor?.selectInspector(null); continuity?.change({ selectedNodeId: null })
    const target = inspectorOrigin.current
    if (target?.isConnected && !target.closest('.canvas-inspector')) target.focus({ preventScroll: true })
    else workspace.current?.focus({ preventScroll: true })
  }, [editor, continuity])
  const onViewport = useCallback((viewport: { x: number; y: number; zoom: number }) => continuity?.change({ viewport }), [continuity])
  const onInspect = useCallback((id: string | null) => {
    const request = ++inspectRequest.current
    if (!id) { if (!editor?.store.getState().inspectorPinned) { editor?.selectInspector(null); continuity?.change({ selectedNodeId: null }) }; return }
    if (document.activeElement instanceof HTMLElement && document.activeElement.closest('.canvas-workspace') && !document.activeElement.closest('.canvas-inspector')) inspectorOrigin.current = document.activeElement
    else inspectorOrigin.current = null
    void flush().then(() => {
      if (request !== inspectRequest.current || !editor || ![...editor.structure.nodes, ...editor.structure.frames, ...editor.store.getState().edges].some(item => item.id === id)) return
      editor.selectInspector(id); continuity?.change({ selectedNodeId: editor.structure.nodes.some(node => node.id === id) ? id : null })
    }).catch(() => { /* SaveStatus retains the failure and local creation; click again after retry. */ })
  }, [editor, continuity, flush])
  const toggleInspector = useCallback(() => {
    if (editor?.store.getState().inspectorId) closeInspector()
    else if (editor) {
      const last = editor.lastInspectorId
      const validLast = last && [...editor.structure.nodes, ...editor.structure.frames, ...editor.store.getState().edges].some(item => item.id === last) ? last : null
      const id = inspectorTarget(editor.store.getState().selectedIds, validLast, [...editor.structure.nodes, ...editor.structure.frames, ...editor.store.getState().edges].map(item => item.id))
      if (id) onInspect(id)
    }
  }, [editor, closeInspector, onInspect])
  if (!editor) return <section className="canvas-workspace" aria-label={project.name + t("ui.canvas_c22a89")}><p className="canvas-empty" role="status">{error ?? 'Loading Canvas…'}</p></section>
  return <EditorContext.Provider value={editor}><CanvasVisibility.Provider value={visible}>
    <section ref={workspace} className="canvas-workspace" aria-label={project.name + t("ui.canvas_c22a89")} tabIndex={0}>
      <SpatialNavigationProvider flush={flush} project={project} collapsed={collapsed} layouts={layouts} favorites={favorites} toolCommands={toolCommands} onCommands={onCommands} onPreferences={onPreferences} onFocusChange={onFocusChange} {...(revealNode !== undefined ? { revealNode } : {})} onInspect={onInspect}>
        <UnifiedDiagramFocus projectId={project.id}>
          <CanvasSurface projectId={project.id} initialViewport={initialVisual?.viewport ?? null} onViewport={onViewport} onInspect={onInspect} flush={flush} />
          <CanvasTools onToggleInspector={toggleInspector} projectId={project.id} onCommands={setToolCommands} flush={flush} />
          <SaveStatus flush={flush} />
          {visible ? <><BuilderTrigger onClick={() => window.dispatchEvent(new CustomEvent('nodus:start-builder'))} /><PathControls projectId={project.id} flush={flush} /></> : null}
          <CanvasInspector visible={visible} projectId={project.id} onClose={closeInspector} flush={flush} onExecute={onExecute} />
        </UnifiedDiagramFocus>
      </SpatialNavigationProvider>
    </section>
  </CanvasVisibility.Provider></EditorContext.Provider>
})

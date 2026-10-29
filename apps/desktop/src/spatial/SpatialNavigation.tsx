import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import { addFavorite, applyWorkspaceLayout, captureWorkspaceLayout, removeFavorite, spatialTargetKey, type FavoriteReference, type NavigationPreferences, type Project, type WorkspaceLayout } from '@nodus/domain'
import { Heart, LayoutDashboard, Maximize2, ScanEye } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Command } from '../navigation/command-registry.js'
import { useSessionContext } from '../navigation/SessionContext.js'
import { useEditor, useEditorSlice } from '../canvas/EditorContext.js'
import { getCanvasFlow } from '../canvas/canvas-flow.js'
import type { NodusFlowNode } from '../canvas/canvas-model.js'
import { FocusMode } from './FocusMode.js'
import { QuickLook } from './QuickLook.js'
import { LayoutsDialog } from './LayoutsDialog.js'
import { layoutMutation, requestedSpatialEntityId, spatialEntityTarget } from './spatial-model.js'
import './spatial.css'

interface SpatialContextValue {
  readonly overlayActive: boolean
  readonly projectName: string
  readonly conversationRunTarget: {runId: string; request: number} | null
  enterFocus(id?: string | null): void
  openQuickLook(id?: string | null): void
  toggleFavorite(id?: string | null): void
  isFavorite(id: string): boolean
}
const SpatialContext = createContext<SpatialContextValue | null>(null)
export const useSpatialNavigation = () => useContext(SpatialContext)

interface Props {
  readonly project: Project; readonly collapsed: boolean; readonly layouts: readonly WorkspaceLayout[]; readonly favorites: readonly FavoriteReference[]
  readonly toolCommands: readonly Command[]; readonly onCommands: (commands: Command[]) => void
  readonly onPreferences: (patch: Partial<NavigationPreferences>) => Promise<boolean>; readonly onFocusChange: (active: boolean) => void
  readonly flush: () => Promise<void>
  readonly revealNode?: { readonly id: string; readonly request: number; readonly focus?: boolean; readonly runId?: string } | null
  readonly onInspect: (id: string | null) => void; readonly children: ReactNode
}

export function SpatialNavigationProvider({ project, collapsed, layouts, favorites, toolCommands, onCommands, onPreferences, onFocusChange, flush, revealNode, onInspect, children }: Props) {
  const locale = useLocale()

  const editor = useEditor(); const continuity = useSessionContext()
  const nodes = useEditorSlice(state => state.nodes); const edges = useEditorSlice(state => state.edges); const selectedIds = useEditorSlice(state => state.selectedIds)
  const [focusId, setFocusId] = useState<string | null>(null); const [quickLookId, setQuickLookId] = useState<string | null>(null); const [layoutsOpen, setLayoutsOpen] = useState(false)
  const [preferencePending, setPreferencePending] = useState(false); const [preferenceError, setPreferenceError] = useState<string | null>(null)
  const preferencePendingRef = useRef(false)
  const [creationPending, setCreationPending] = useState(false)
  const origin = useRef<HTMLElement | null>(null)
  const returned = useRef<{ viewport: { x: number; y: number; zoom: number } | null; selectedIds: string[]; inspectorId: string | null; inspectorPinned: boolean } | null>(null)
  const nodusNodes = useMemo(() => nodes.filter((node): node is NodusFlowNode => node.type === 'nodus'), [nodes])
  const findNode = useCallback((id?: string | null) => {
    const resolved = requestedSpatialEntityId(id, editor.store.getState().selectedIds[0])
    return resolved ? nodusNodes.find(node => node.id === resolved) ?? null : null
  }, [editor, nodusNodes])
  const targetFor = useCallback((id?: string | null) => { const node = findNode(id); return node ? spatialEntityTarget(project.id, { id: node.id, type: node.data.nodeType }) : null }, [findNode, project.id])
  const favoriteFor = useCallback((id?: string | null) => { const target = targetFor(id); return target ? favorites.find(item => spatialTargetKey(item.target) === spatialTargetKey(target)) ?? null : null }, [favorites, targetFor])
  const enterFocus = useCallback((id?: string | null) => {
    const node = findNode(id); if (!node) { editor.store.setState({ error: t("ui.focus_target_is_no_longer_available_4118c5") }); return }
    origin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const state = editor.store.getState(); returned.current = { viewport: getCanvasFlow(editor)?.getViewport() ?? continuity?.getVisual()?.viewport ?? null, selectedIds: [...state.selectedIds], inspectorId: state.inspectorId, inspectorPinned: state.inspectorPinned }
    setQuickLookId(null); setFocusId(node.id); onFocusChange(true)
  }, [continuity, editor, findNode, onFocusChange])
  const exitFocus = useCallback(() => {
    const saved = returned.current; setFocusId(null); onFocusChange(false)
    if (saved) {
      editor.store.setState({ selectedIds: saved.selectedIds, inspectorId: saved.inspectorId, inspectorPinned: saved.inspectorPinned })
      if (saved.viewport) void getCanvasFlow(editor)?.setViewport(saved.viewport, { duration: 0 })
      continuity?.change({ viewport: saved.viewport, selectedNodeId: saved.inspectorId, selectedNodeIds: saved.selectedIds.filter(id => editor.structure.nodes.some(node => node.id === id)), selectedFrameIds: saved.selectedIds.filter(id => editor.structure.frames.some(frame => frame.id === id)) })
    }
    returned.current = null; queueMicrotask(() => origin.current?.isConnected && origin.current.focus({ preventScroll: true }))
  }, [continuity, editor, onFocusChange])
  const openQuickLook = useCallback((id?: string | null) => { const node = findNode(id); if (!node) return; origin.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; setQuickLookId(current => current === node.id ? null : node.id) }, [findNode])
  const closeQuickLook = useCallback(() => { setQuickLookId(null); queueMicrotask(() => origin.current?.isConnected && origin.current.focus({ preventScroll: true })) }, [])
  useEffect(() => {
    const leaveForExecution = () => { if (focusId) exitFocus(); setQuickLookId(null) }
    window.addEventListener('nodus:execute-request', leaveForExecution)
    return () => window.removeEventListener('nodus:execute-request', leaveForExecution)
  }, [focusId, exitFocus])
  const persistPreferences = useCallback(async (patch: Partial<NavigationPreferences>) => {
    if (preferencePendingRef.current) return false
    preferencePendingRef.current = true; setPreferencePending(true); setPreferenceError(null)
    try {
      const saved = await onPreferences(patch)
      if (!saved) setPreferenceError('The navigation change could not be saved. Retry when the current save finishes.')
      return saved
    } catch (cause) {
      setPreferenceError(cause instanceof Error ? userMessage(cause) : t("ui.the_navigation_change_could_not_be_saved_0a22ce"))
      return false
    } finally { preferencePendingRef.current = false; setPreferencePending(false) }
  }, [onPreferences])
  const setFavorite = useCallback(async (favorite: boolean, id?: string | null) => {
    const node = findNode(id); const target = targetFor(id); if (!node || !target) return
    const existing = favoriteFor(id)
    if (favorite === Boolean(existing)) return
    const next = favorite ? addFavorite(favorites, { id: crypto.randomUUID(), target, label: node.data.title, createdAt: new Date().toISOString() }) : removeFavorite(favorites, target)
    await persistPreferences({ favorites: next })
  }, [favoriteFor, favorites, findNode, persistPreferences, targetFor])
  const toggleFavorite = useCallback((id?: string | null) => { void setFavorite(!favoriteFor(id), id) }, [favoriteFor, setFavorite])
  const snapshotLayout = useCallback(() => {
    const state = editor.store.getState()
    return captureWorkspaceLayout(editor.structure, { viewport: getCanvasFlow(editor)?.getViewport() ?? continuity?.getVisual()?.viewport ?? null, selectedNodeIds: state.selectedIds.filter(id => editor.structure.nodes.some(node => node.id === id)), selectedFrameIds: state.selectedIds.filter(id => editor.structure.frames.some(frame => frame.id === id)), inspectorId: state.inspectorId, inspectorPinned: state.inspectorPinned, sidebarCollapsed: collapsed })
  }, [collapsed, continuity, editor])
  const saveLayout = useCallback(async (name: string) => { const now = new Date().toISOString(); return persistPreferences({ layouts: [...layouts, { id: crypto.randomUUID(), projectId: project.id, name, version: 0, presentation: snapshotLayout(), createdAt: now, updatedAt: now }].slice(-100) }) }, [layouts, persistPreferences, project.id, snapshotLayout])
  const applyLayout = useCallback(async (layout: WorkspaceLayout) => {
    if (layout.projectId !== project.id || preferencePendingRef.current) return false
    const applied = applyWorkspaceLayout(editor.structure, layout.presentation); editor.perform(() => applied.structure)
    const ids = [...applied.presentation.selectedNodeIds, ...applied.presentation.selectedFrameIds]
    editor.store.setState({ selectedIds: ids, inspectorId: applied.presentation.inspectorId, inspectorPinned: applied.presentation.inspectorPinned }); editor.onSelection(ids)
    if (applied.presentation.viewport) void getCanvasFlow(editor)?.setViewport(applied.presentation.viewport, { duration: 0 })
    continuity?.change({ viewport: applied.presentation.viewport, selectedNodeId: applied.presentation.inspectorId, selectedNodeIds: applied.presentation.selectedNodeIds, selectedFrameIds: applied.presentation.selectedFrameIds })
    return persistPreferences({ collapsed: applied.presentation.sidebarCollapsed })
  }, [continuity, editor, persistPreferences, project.id])
  const updateLayout = useCallback((layout: WorkspaceLayout) => persistPreferences({ layouts: layoutMutation(layouts, { type: 'UPDATE', id: layout.id, presentation: snapshotLayout(), at: new Date().toISOString() }) }), [layouts, persistPreferences, snapshotLayout])
  const renameLayout = useCallback((layout: WorkspaceLayout, name: string) => persistPreferences({ layouts: layoutMutation(layouts, { type: 'RENAME', id: layout.id, name, at: new Date().toISOString() }) }), [layouts, persistPreferences])
  const deleteLayout = useCallback((layout: WorkspaceLayout) => persistPreferences({ layouts: layoutMutation(layouts, { type: 'DELETE', id: layout.id }) }), [layouts, persistPreferences])
  const commands = useMemo<Command[]>(() => [
    { id: 'focus.exit', title: t("ui.exit_focus_mode_be6837"), scope: 'Canvas', shortcut: 'escape', enabled: () => Boolean(focusId), run: exitFocus },
    { id: 'quick-look.close', title: t("ui.close_quick_look_8c9e20"), scope: 'Canvas', shortcut: 'space', enabled: () => Boolean(quickLookId), run: closeQuickLook },
    { id: 'focus.enter', title: t("ui.enter_focus_mode_196daf"), scope: 'Canvas', shortcut: 'mod+enter', enabled: () => !focusId && Boolean(findNode()), run: () => enterFocus() },
    { id: 'quick-look.open', title: t("ui.quick_look_371e34"), scope: 'Canvas', shortcut: 'space', enabled: () => !focusId && !quickLookId && Boolean(findNode()), run: () => openQuickLook() },
    { id: 'layout.manage', title: t("ui.workspace_layouts_a52587"), scope: 'Canvas', aliases: ['save layout', 'apply layout', 'rename layout', 'delete layout'], run: () => setLayoutsOpen(true) },
    { id: 'layout.save', title: t("ui.save_current_layout_798c47"), scope: 'Canvas', run: () => setLayoutsOpen(true) },
    { id: 'favorite.add', title: t("ui.add_selected_to_favorites_7d5282"), scope: 'Canvas', enabled: () => !preferencePending && Boolean(findNode()) && !favoriteFor(), run: () => setFavorite(true) },
    { id: 'favorite.remove', title: t("ui.remove_selected_from_favorites_069b86"), scope: 'Canvas', enabled: () => !preferencePending && Boolean(findNode()) && Boolean(favoriteFor()), run: () => setFavorite(false) },
    ...layouts.map(layout => ({ id: `layout.apply.${layout.id}`, title: t("ui.apply_layout_value_ea2954", { value0: layout.name }), scope: 'Canvas' as const, run: () => applyLayout(layout) })),
    ...favorites.filter(item => item.target.projectId === project.id && item.target.kind !== 'PROJECT' && item.target.kind !== 'SESSION').map(item => ({ id: `favorite.open.${item.id}`, title: t("ui.favorite_value_5d82df", { value0: item.label }), description: findNode(item.target.entityId) ? t("ui.open_existing_entity_in_focus_mode_622c15") : t("ui.target_is_no_longer_available_98bad7"), scope: 'Canvas' as const, enabled: () => Boolean(findNode(item.target.entityId)), run: () => enterFocus(item.target.entityId) })),
  ], [applyLayout, closeQuickLook, enterFocus, exitFocus, favoriteFor, favorites, findNode, focusId, layouts, preferencePending, project.id, quickLookId, setFavorite, locale])
  useEffect(() => { onCommands([...toolCommands, ...commands]); return () => onCommands([]) }, [commands, onCommands, toolCommands])
  useEffect(() => {
    if (!revealNode) return
    const node = findNode(revealNode.id); if (!node) { editor.store.setState({ error: t("ui.navigation_target_is_no_longer_available_its_reference_was_p_59f0d4") }); return }
    editor.store.setState({ selectedIds: [node.id] }); editor.onSelection([node.id]); onInspect(node.id); if (revealNode.focus) enterFocus(node.id)
  }, [editor, enterFocus, findNode, onInspect, revealNode])
  useEffect(() => () => onFocusChange(false), [onFocusChange])
  const switchFocus = (id: string) => { if (findNode(id)) setFocusId(id) }
  const createFocusedSurface = async () => {
    const current = findNode(focusId); if (!current || creationPending) return
    setCreationPending(true)
    try {
      editor.runCommand('canvas.edit')
      const before = new Set(editor.structure.nodes.map(node => node.id))
      editor.runCommand('canvas.create.' + current.data.nodeType)
      await flush()
      const created = editor.structure.nodes.find(node => !before.has(node.id) && node.type === current.data.nodeType)
      if (created) setFocusId(created.id)
    } catch (cause) { editor.store.setState({ error: cause instanceof Error ? userMessage(cause) : t('ui.canvas_save_failed_local_changes_are_retained_839e0b') }) }
    finally { setCreationPending(false) }
  }
  const focusNode = findNode(focusId); const quickLookNode = findNode(quickLookId)
  const overlayActive = Boolean(focusNode || quickLookNode)
  const value = useMemo<SpatialContextValue>(() => ({ overlayActive, conversationRunTarget: revealNode?.runId ? {runId:revealNode.runId,request:revealNode.request} : null, projectName: project.name, enterFocus, openQuickLook, toggleFavorite, isFavorite: id => Boolean(favoriteFor(id)) }), [overlayActive, revealNode?.runId, revealNode?.request, project.name, enterFocus, favoriteFor, openQuickLook, toggleFavorite])
  return <SpatialContext.Provider value={value}>{children}
    <div className="canvas-spatial-tools" aria-label={t("ui.spatial_navigation_3e291b")}><Button variant="secondary" type="button" disabled={!selectedIds.some(id => nodusNodes.some(node => node.id === id))} onClick={() => enterFocus()} title={t("ui.focus_mode_ctrl_cmd_enter_5778e4")}><Maximize2 />{t("ui.focus_9d3cab")}</Button><Button variant="secondary" type="button" disabled={!selectedIds.some(id => nodusNodes.some(node => node.id === id))} onClick={() => openQuickLook()} title={t("ui.quick_look_space_bfb80d")}><ScanEye />{t("ui.quick_look_371e34")}</Button><Button variant="secondary" type="button" aria-label={t("ui.layouts_303bd0")} title={t("ui.workspace_layouts_a52587")} disabled={preferencePending} onClick={() => setLayoutsOpen(true)}><LayoutDashboard /><span className="canvas-spatial-tools__secondary-label">{t("ui.layouts_303bd0")}</span></Button><Button variant="ghost" type="button" aria-label={t("ui.favorite_ea713e")} title={favoriteFor() ? t("ui.remove_selected_favorite_056f6d") : t("ui.add_selected_favorite_7f3e06")} disabled={preferencePending || !findNode()} aria-pressed={Boolean(favoriteFor())} onClick={() => toggleFavorite()}><Heart fill={favoriteFor() ? 'currentColor' : 'none'} /><span className="canvas-spatial-tools__secondary-label">{t("ui.favorite_ea713e")}</span></Button></div>
    {preferenceError && !layoutsOpen ? <span className="canvas-spatial-error" role="alert">{preferenceError}</span> : null}
    {quickLookNode ? <QuickLook node={quickLookNode} onClose={closeQuickLook} /> : null}
    {focusNode ? <FocusMode key={`${project.id}:${focusNode.id}`} node={focusNode} nodes={nodusNodes} edges={edges} favorite={Boolean(favoriteFor(focusNode.id))} favoritePending={preferencePending} creationPending={creationPending} onSwitch={switchFocus} onCreate={() => void createFocusedSurface()} onFavorite={() => toggleFavorite(focusNode.id)} onClose={exitFocus} /> : null}
    {layoutsOpen ? <LayoutsDialog layouts={layouts} pending={preferencePending} error={preferenceError} onSave={saveLayout} onApply={applyLayout} onUpdate={updateLayout} onRename={renameLayout} onDelete={deleteLayout} onClose={() => setLayoutsOpen(false)} /> : null}
  </SpatialContext.Provider>
}

import { userMessage } from '../i18n/user-message.js'
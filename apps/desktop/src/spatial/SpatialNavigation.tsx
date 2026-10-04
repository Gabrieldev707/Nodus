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
  readonly revealNode?: { readonly id: string; readonly request: number; readonly focus?: boolean } | null
  readonly onInspect: (id: string | null) => void; readonly children: ReactNode
}

export function SpatialNavigationProvider({ project, collapsed, layouts, favorites, toolCommands, onCommands, onPreferences, onFocusChange, revealNode, onInspect, children }: Props) {
  const editor = useEditor(); const continuity = useSessionContext()
  const nodes = useEditorSlice(state => state.nodes); const edges = useEditorSlice(state => state.edges); const selectedIds = useEditorSlice(state => state.selectedIds)
  const [focusId, setFocusId] = useState<string | null>(null); const [quickLookId, setQuickLookId] = useState<string | null>(null); const [layoutsOpen, setLayoutsOpen] = useState(false)
  const [preferencePending, setPreferencePending] = useState(false); const [preferenceError, setPreferenceError] = useState<string | null>(null)
  const preferencePendingRef = useRef(false)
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
    const node = findNode(id); if (!node) { editor.store.setState({ error: 'Focus target is no longer available.' }); return }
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
      setPreferenceError(cause instanceof Error ? cause.message : 'The navigation change could not be saved.')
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
    { id: 'focus.exit', title: 'Exit Focus Mode', scope: 'Canvas', shortcut: 'escape', enabled: () => Boolean(focusId), run: exitFocus },
    { id: 'quick-look.close', title: 'Close Quick Look', scope: 'Canvas', shortcut: 'space', enabled: () => Boolean(quickLookId), run: closeQuickLook },
    { id: 'focus.enter', title: 'Enter Focus Mode', scope: 'Canvas', shortcut: 'mod+enter', enabled: () => !focusId && Boolean(findNode()), run: () => enterFocus() },
    { id: 'quick-look.open', title: 'Quick Look', scope: 'Canvas', shortcut: 'space', enabled: () => !focusId && !quickLookId && Boolean(findNode()), run: () => openQuickLook() },
    { id: 'layout.manage', title: 'Workspace layouts', scope: 'Canvas', aliases: ['save layout', 'apply layout', 'rename layout', 'delete layout'], run: () => setLayoutsOpen(true) },
    { id: 'layout.save', title: 'Save current layout', scope: 'Canvas', run: () => setLayoutsOpen(true) },
    { id: 'favorite.add', title: 'Add selected to Favorites', scope: 'Canvas', enabled: () => !preferencePending && Boolean(findNode()) && !favoriteFor(), run: () => setFavorite(true) },
    { id: 'favorite.remove', title: 'Remove selected from Favorites', scope: 'Canvas', enabled: () => !preferencePending && Boolean(findNode()) && Boolean(favoriteFor()), run: () => setFavorite(false) },
    ...layouts.map(layout => ({ id: `layout.apply.${layout.id}`, title: `Apply layout: ${layout.name}`, scope: 'Canvas' as const, run: () => applyLayout(layout) })),
    ...favorites.filter(item => item.target.projectId === project.id && item.target.kind !== 'PROJECT' && item.target.kind !== 'SESSION').map(item => ({ id: `favorite.open.${item.id}`, title: `Favorite: ${item.label}`, description: findNode(item.target.entityId) ? 'Open existing entity in Focus Mode' : 'Target is no longer available', scope: 'Canvas' as const, enabled: () => Boolean(findNode(item.target.entityId)), run: () => enterFocus(item.target.entityId) })),
  ], [applyLayout, closeQuickLook, enterFocus, exitFocus, favoriteFor, favorites, findNode, focusId, layouts, preferencePending, project.id, quickLookId, setFavorite])
  useEffect(() => { onCommands([...toolCommands, ...commands]); return () => onCommands([]) }, [commands, onCommands, toolCommands])
  useEffect(() => {
    if (!revealNode) return
    const node = findNode(revealNode.id); if (!node) { editor.store.setState({ error: 'Navigation target is no longer available. Its reference was preserved.' }); return }
    editor.store.setState({ selectedIds: [node.id] }); editor.onSelection([node.id]); onInspect(node.id); if (revealNode.focus) enterFocus(node.id)
  }, [editor, enterFocus, findNode, onInspect, revealNode])
  useEffect(() => () => onFocusChange(false), [onFocusChange])
  const focusNode = findNode(focusId); const quickLookNode = findNode(quickLookId)
  const overlayActive = Boolean(focusNode || quickLookNode)
  const value = useMemo<SpatialContextValue>(() => ({ overlayActive, enterFocus, openQuickLook, toggleFavorite, isFavorite: id => Boolean(favoriteFor(id)) }), [overlayActive, enterFocus, favoriteFor, openQuickLook, toggleFavorite])
  return <SpatialContext.Provider value={value}>{children}
    <div className="canvas-spatial-tools" aria-label="Spatial navigation"><button type="button" disabled={!selectedIds.some(id => nodusNodes.some(node => node.id === id))} onClick={() => enterFocus()} title="Focus Mode · Ctrl/Cmd+Enter"><Maximize2 />Focus</button><button type="button" disabled={!selectedIds.some(id => nodusNodes.some(node => node.id === id))} onClick={() => openQuickLook()} title="Quick Look · Space"><ScanEye />Quick Look</button><button type="button" aria-label="Layouts" title="Workspace layouts" disabled={preferencePending} onClick={() => setLayoutsOpen(true)}><LayoutDashboard /><span className="canvas-spatial-tools__secondary-label">Layouts</span></button><button type="button" aria-label="Favorite" title={favoriteFor() ? 'Remove selected favorite' : 'Add selected favorite'} disabled={preferencePending || !findNode()} aria-pressed={Boolean(favoriteFor())} onClick={() => toggleFavorite()}><Heart fill={favoriteFor() ? 'currentColor' : 'none'} /><span className="canvas-spatial-tools__secondary-label">Favorite</span></button></div>
    {preferenceError && !layoutsOpen ? <span className="canvas-spatial-error" role="alert">{preferenceError}</span> : null}
    {quickLookNode ? <QuickLook node={quickLookNode} onClose={closeQuickLook} /> : null}
    {focusNode ? <FocusMode node={focusNode} nodes={nodusNodes} edges={edges} favorite={Boolean(favoriteFor(focusNode.id))} favoritePending={preferencePending} onFavorite={() => toggleFavorite(focusNode.id)} onClose={exitFocus} /> : null}
    {layoutsOpen ? <LayoutsDialog layouts={layouts} pending={preferencePending} error={preferenceError} onSave={saveLayout} onApply={applyLayout} onUpdate={updateLayout} onRename={renameLayout} onDelete={deleteLayout} onClose={() => setLayoutsOpen(false)} /> : null}
  </SpatialContext.Provider>
}

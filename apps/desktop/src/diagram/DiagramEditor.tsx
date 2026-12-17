import { diagramLabelBox } from './label-layout.js'
import { Button } from '../appearance/Button.js'
import { t, useLocale, productLabel, enumLabel } from '../i18n/i18n.js'
import { diagramToMermaid, type DependencyDiagram, type DiagramElement, type DiagramElementKind } from '@nodus/domain'
import {
  AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical, AlignHorizontalDistributeCenter,
  AlignStartHorizontal, AlignStartVertical, AlignVerticalDistributeCenter, ArrowRight, BringToFront, Circle,
  ArrowLeft, Copy, Diamond, Frame, Group, ImagePlus, MousePointer2, Move, Pencil, Redo2, Save, SendToBack,
  RectangleHorizontal, ShieldCheck, Slash, type Square, SquareRoundCorner, Trash2, Type, Undo2,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { useModalFocus } from '../accessibility/useModalFocus.js'

import {
  alignDiagramSelection, commitDiagram, createDiagramElement, diagramId, distributeDiagramSelection,
  duplicateDiagramSelection, groupDiagramSelection, initialDiagramHistory, moveDiagramElements,
  redoDiagram, reconcileDiagramSave, removeDiagramElements, reorderDiagramSelection, resizeDiagramElement, rotateDiagramElement,
  undoDiagram, updateDiagramElements, type DiagramDocumentState, type DiagramHistory,
} from './diagram-model.js'
import { useSessionContext } from '../navigation/SessionContext.js'
import { userMessage } from '../i18n/user-message.js'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'

type Tool = 'select' | 'pan' | 'RECTANGLE' | 'ROUNDED_RECTANGLE' | 'ELLIPSE' | 'DIAMOND' | 'TEXT' | 'FREEHAND' | 'FRAME' | 'LINE' | 'ARROW'
interface Viewport { x: number; y: number; zoom: number }
interface Gesture { kind: 'move' | 'pan' | 'resize' | 'rotate' | 'freehand' | 'marquee'; startX: number; startY: number; origin: DiagramDocumentState; viewport: Viewport; elementId?: string; points?: { x: number; y: number }[] }

const toolItems: readonly { tool: Tool; label: string; icon: typeof Square }[] = [
  { tool: 'select', label: 'Select', icon: MousePointer2 }, { tool: 'pan', label: 'Pan', icon: Move },
  { tool: 'RECTANGLE', label: 'Rectangle', icon: RectangleHorizontal }, { tool: 'ROUNDED_RECTANGLE', label: 'Rounded rectangle', icon: SquareRoundCorner },
  { tool: 'ELLIPSE', label: 'Ellipse', icon: Circle }, { tool: 'DIAMOND', label: 'Diamond', icon: Diamond },
  { tool: 'TEXT', label: 'Text', icon: Type }, { tool: 'FREEHAND', label: 'Freehand', icon: Pencil },
  { tool: 'FRAME', label: 'Frame', icon: Frame }, { tool: 'LINE', label: 'Line relationship', icon: Slash },
  { tool: 'ARROW', label: 'Arrow relationship', icon: ArrowRight },
]
const editingTarget = (target: EventTarget | null) => target instanceof HTMLElement && (target.matches('input,textarea,[contenteditable="true"]') || Boolean(target.closest('input,textarea,[contenteditable="true"]')))
const center = (element: DiagramElement) => ({ x: element.geometry!.x + element.geometry!.width / 2, y: element.geometry!.y + element.geometry!.height / 2 })
/** Where the line from `from` to the centre of `element` crosses its box, so an arrowhead is drawn at the border instead of under the shape. */
const border = (element: DiagramElement, from: { x: number; y: number }) => {
  const c = center(element), dx = from.x - c.x, dy = from.y - c.y
  if (!dx && !dy) return c
  const scale = Math.min(Math.abs(dx) ? (element.geometry!.width / 2 + 2) / Math.abs(dx) : Infinity, Math.abs(dy) ? (element.geometry!.height / 2 + 2) / Math.abs(dy) : Infinity, 1)
  return { x: c.x + dx * scale, y: c.y + dy * scale }
}

export function DiagramEditor({ projectId, nodeId, nodeTitle, onClose }: { readonly projectId: string; readonly nodeId: string; readonly nodeTitle: string; readonly onClose: () => void }) {
  useLocale()

  const continuity = useSessionContext()
  const [initialDraft] = useState(() => continuity?.getVisual()?.diagramDrafts[nodeId])
  const [history, setHistory] = useState<DiagramHistory | null>(null)
  const [version, setVersion] = useState<number | null>(null)
  const [tool, setTool] = useState<Tool>('select')
  const [selection, setSelection] = useState<Set<string>>(new Set())
  const [selectedEdge, setSelectedEdge] = useState<string | null>(null)
  const [relationSource, setRelationSource] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [viewport, setViewport] = useState<Viewport>({ x: 80, y: 70, zoom: 1 })
  const [gesture, setGesture] = useState<Gesture | null>(null)
  const [marquee, setMarquee] = useState<{ x: number; y: number; width: number; height: number } | null>(null)
  const [assets, setAssets] = useState<Record<string, string>>({})
  const [status, setStatus] = useState(() => t('polish.loadingDiagram'))
  const [contextPreview, setContextPreview] = useState<string | null>(null)
  const [dependencyPreview, setDependencyPreview] = useState<DependencyDiagram | null>(null)
  const [generating, setGenerating] = useState(false)
  const [mermaid, setMermaid] = useState<string | null>(null)
  const root = useRef<HTMLDivElement>(null)
  useModalFocus(root)
  const initialFocusSet = useRef(false)
  const surface = useRef<SVGSVGElement>(null)
  const lastElementPress = useRef<{ id: string; at: number } | null>(null)
  const document = history?.present
  useEffect(() => {
    if (!document || initialFocusSet.current) return
    initialFocusSet.current = true
    queueMicrotask(() => root.current?.querySelector<HTMLElement>('[data-action="diagram.back"]')?.focus({ preventScroll: true }))
  }, [document])
  const commit = useCallback((next: DiagramDocumentState) => setHistory(current => current ? commitDiagram(current, next) : current), [])
  const canvasPoint = (clientX: number, clientY: number) => {
    const bounds = surface.current!.getBoundingClientRect()
    return { x: (clientX - bounds.left - viewport.x) / viewport.zoom, y: (clientY - bounds.top - viewport.y) / viewport.zoom }
  }

  useEffect(() => {
    let disposed = false
    void window.nodus?.context.getDiagram(projectId, nodeId).then(value => {
      if (disposed) return
      // A session draft identical to what is saved is not news: show it as saved.
      const unchanged = Boolean(initialDraft && value && initialDraft.baseVersion === value.version && JSON.stringify({ title: initialDraft.title, elements: initialDraft.elements, edges: initialDraft.edges }) === JSON.stringify({ title: value.title, elements: value.elements, edges: value.edges }))
      const present = initialDraft ? { title: initialDraft.title, elements: initialDraft.elements, edges: initialDraft.edges } : value ? { title: value.title, elements: value.elements, edges: value.edges } : { title: productLabel(nodeTitle), elements: [], edges: [] }
      // 'Context flow' was the old hard-coded default; the step's own name says more.
      if (present.title === 'Context flow') present.title = productLabel(nodeTitle)
      setHistory(initialDiagramHistory(present)); setVersion(initialDraft?.baseVersion ?? value?.version ?? null); setStatus(initialDraft && !unchanged ? t('polish.diagramDraftRestored') : value ? t('ui.saved_locally_vvalue_8d20c3', { value0: value.version }) : t('polish.diagramNew'))
    }, cause => { if (!disposed) setStatus(cause instanceof Error ? userMessage(cause) : t("ui.diagram_could_not_be_loaded_d8df29")) })
    return () => { disposed = true }
  }, [initialDraft, nodeId, nodeTitle, projectId])

  useEffect(() => {
    const activeContinuity = continuity; const visual = activeContinuity?.getVisual(); if (!visual || !document || !activeContinuity) return
    const next = { title: document.title, elements: [...document.elements], edges: [...document.edges], baseVersion: version }
    if (JSON.stringify(visual.diagramDrafts[nodeId]) !== JSON.stringify(next)) activeContinuity.change({ diagramDrafts: { ...visual.diagramDrafts, [nodeId]: next } })
  }, [continuity, document, nodeId, version])

  useEffect(() => {
    if (!document) return
    for (const element of document.elements) {
      const ref = element.asset?.artifactRef
      if (!ref || assets[ref]) continue
      void window.nodus?.context.diagramAssetData(projectId, nodeId, ref).then(data => setAssets(current => ({ ...current, [ref]: data })), () => setStatus(t("ui.image_unavailable_value_2cd1a0", { value0: element.label })))
    }
  }, [assets, document, nodeId, projectId])

  const save = useCallback(async () => {
    if (!document || !window.nodus) return
    setStatus(t("ui.saving_23e392"))
    try {
      const saved = await window.nodus.context.saveDiagram({ projectId, nodeId, ...document, elements: [...document.elements], edges: [...document.edges], formatVersion: 2, expectedVersion: version })
      setHistory(current => current ? reconcileDiagramSave(current, document, { title: saved.title, elements: saved.elements, edges: saved.edges }) : current)
      setVersion(saved.version); setStatus(t("ui.saved_locally_vvalue_8d20c3", { value0: saved.version }))
    } catch (cause) { setStatus(cause instanceof Error ? userMessage(cause) : t("ui.diagram_could_not_be_saved_ecc787")) }
  }, [document, nodeId, projectId, version])

  const deleteSelection = useCallback(() => {
    if (!document) return
    if (selectedEdge) { commit({ ...document, edges: document.edges.filter(edge => edge.id !== selectedEdge) }); setSelectedEdge(null); return }
    if (selection.size) { commit(removeDiagramElements(document, selection)); setSelection(new Set()) }
  }, [commit, document, selectedEdge, selection])
  const duplicate = useCallback(() => {
    if (!document || !selection.size) return
    const duplicated = duplicateDiagramSelection(document, selection, diagramId)
    commit(duplicated.document); setSelection(duplicated.ids)
  }, [commit, document, selection])

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (editingTarget(event.target)) {
        if (event.key === 'Escape') { event.preventDefault(); (event.target as HTMLElement).blur(); setEditingId(null) }
        return
      }
      if (event.key === 'Escape') { event.preventDefault(); if (relationSource) setRelationSource(null); else onClose(); return }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); void save(); return }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); setHistory(current => current ? (event.shiftKey ? redoDiagram(current) : undoDiagram(current)) : current); return }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); setHistory(current => current ? redoDiagram(current) : current); return }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd') { event.preventDefault(); duplicate(); return }
      if (event.key === 'Delete' || event.key === 'Backspace') { event.preventDefault(); deleteSelection() }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [deleteSelection, duplicate, onClose, relationSource, save])

  const activateRelationship = (id: string) => {
    if (!document || tool !== 'LINE' && tool !== 'ARROW') return false
    if (!relationSource) { setRelationSource(id); setStatus(t("ui.choose_destination_for_value_e42df0", { value0: enumLabel(tool) })); return true }
    if (relationSource !== id) {
      commit({ ...document, edges: [...document.edges, { id: diagramId('rel'), sourceId: relationSource, targetId: id, label: '', kind: tool, stroke: '#626975', strokeWidth: 1.5 }] })
    }
    setRelationSource(null); setTool('select'); setStatus(t("ui.documentation_relationship_added_cfaff7")); return true
  }
  const keyboardElement = (event: ReactKeyboardEvent, element: DiagramElement) => {
    if (!document || editingTarget(event.target)) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault(); event.stopPropagation()
      if (!activateRelationship(element.id)) { setSelection(current => event.shiftKey ? new Set(current.has(element.id) ? [...current].filter(id => id !== element.id) : [...current, element.id]) : new Set([element.id])); setSelectedEdge(null) }
    } else if (event.key === 'F2') {
      event.preventDefault(); setSelection(new Set([element.id])); setEditingId(element.id)
    } else if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
      event.preventDefault(); event.stopPropagation()
      const ids = selection.has(element.id) ? selection : new Set([element.id]), step = event.shiftKey ? 10 : 1
      setSelection(new Set(ids)); commit(moveDiagramElements(document, ids, event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0, event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0))
    }
  }
  const keyboardWhiteboard = (event: ReactKeyboardEvent<SVGSVGElement>) => {
    if (!document || event.target !== event.currentTarget || event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault(); event.stopPropagation()
    if (!['RECTANGLE', 'ROUNDED_RECTANGLE', 'ELLIPSE', 'DIAMOND', 'TEXT', 'FRAME'].includes(tool)) {
      root.current?.querySelector<SVGElement>('[data-element-id]')?.focus(); return
    }
    const box = event.currentTarget.getBoundingClientRect(), point = canvasPoint(box.x + box.width / 2, box.y + box.height / 2)
    const created = createDiagramElement(diagramId('el'), tool as DiagramElementKind, point.x, point.y, document.elements.length), element = { ...created, label: productLabel(created.label) }
    commit({ ...document, elements: [...document.elements, element] }); setSelection(new Set([element.id])); setTool('select'); setStatus(t("ui.element_added_arrow_keys_move_it_f2_edits_its_text_60ba96"))
    queueMicrotask(() => root.current?.querySelector<SVGElement>(`[data-element-id="${element.id}"]`)?.focus())
  }
  const selectElement = (event: ReactPointerEvent, element: DiagramElement) => {
    event.stopPropagation()
    if (!document || !surface.current) return
    setEditingId(null)
    if (activateRelationship(element.id)) return
    if (tool !== 'select') return
    const now = performance.now()
    if (lastElementPress.current?.id === element.id && now - lastElementPress.current.at <= 450) {
      lastElementPress.current = null; setEditingId(element.id); setGesture(null); return
    }
    lastElementPress.current = { id: element.id, at: now }
    const next = event.shiftKey ? new Set(selection) : new Set<string>()
    if (event.shiftKey && next.has(element.id)) next.delete(element.id); else next.add(element.id)
    setSelection(next); setSelectedEdge(null)
    const point = canvasPoint(event.clientX, event.clientY)
    setGesture({ kind: 'move', startX: point.x, startY: point.y, origin: document, viewport })
    surface.current.setPointerCapture(event.pointerId)
  }

  const onPointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!document || (event.button !== 0 && event.button !== 1)) return
    setEditingId(null)
    const point = canvasPoint(event.clientX, event.clientY)
    surface.current?.setPointerCapture(event.pointerId)
    // Dragging empty space moves the view, like any whiteboard; Shift+drag draws a selection box.
    if (tool === 'pan' || event.button === 1 || (tool === 'select' && !event.shiftKey)) { if (tool === 'select') { setSelection(new Set()); setSelectedEdge(null) } setGesture({ kind: 'pan', startX: event.clientX, startY: event.clientY, origin: document, viewport }); return }
    if (tool === 'FREEHAND') { setGesture({ kind: 'freehand', startX: point.x, startY: point.y, origin: document, viewport, points: [point] }); setSelection(new Set()); return }
    if (['RECTANGLE', 'ROUNDED_RECTANGLE', 'ELLIPSE', 'DIAMOND', 'TEXT', 'FRAME'].includes(tool)) {
      // New shapes start with a label in the user's language; it is plain text the agent will read.
      const created = createDiagramElement(diagramId('el'), tool as DiagramElementKind, point.x, point.y, document.elements.length), element = { ...created, label: productLabel(created.label) }
      commit({ ...document, elements: [...document.elements, element] }); setSelection(new Set([element.id])); setTool('select')
      if (tool === 'TEXT') setEditingId(element.id)
      return
    }
    if (tool === 'select') { setSelection(new Set()); setSelectedEdge(null); setGesture({ kind: 'marquee', startX: point.x, startY: point.y, origin: document, viewport }); setMarquee({ x: point.x, y: point.y, width: 0, height: 0 }) }
  }

  const onPointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (!document || !gesture) return
    if (gesture.kind === 'pan') { setViewport({ ...gesture.viewport, x: gesture.viewport.x + event.clientX - gesture.startX, y: gesture.viewport.y + event.clientY - gesture.startY }); return }
    const point = canvasPoint(event.clientX, event.clientY)
    if (gesture.kind === 'move') setHistory(current => current ? { ...current, present: moveDiagramElements(gesture.origin, selection, point.x - gesture.startX, point.y - gesture.startY) } : current)
    if (gesture.kind === 'resize' && gesture.elementId) {
      const source = gesture.origin.elements.find(item => item.id === gesture.elementId)!
      setHistory(current => current ? { ...current, present: resizeDiagramElement(gesture.origin, gesture.elementId!, source.geometry!.width + point.x - gesture.startX, source.geometry!.height + point.y - gesture.startY) } : current)
    }
    if (gesture.kind === 'rotate' && gesture.elementId) {
      const source = gesture.origin.elements.find(item => item.id === gesture.elementId)!
      const pivot = center(source); const angle = Math.atan2(point.y - pivot.y, point.x - pivot.x) * 180 / Math.PI + 90
      setHistory(current => current ? { ...current, present: rotateDiagramElement(gesture.origin, gesture.elementId!, angle) } : current)
    }
    if (gesture.kind === 'freehand') setGesture({ ...gesture, points: [...(gesture.points ?? []), point] })
    if (gesture.kind === 'marquee') setMarquee({ x: Math.min(gesture.startX, point.x), y: Math.min(gesture.startY, point.y), width: Math.abs(point.x - gesture.startX), height: Math.abs(point.y - gesture.startY) })
  }

  const onPointerUp = () => {
    if (!document || !gesture) return
    if (gesture.kind === 'move' || gesture.kind === 'resize' || gesture.kind === 'rotate') setHistory(current => current ? commitDiagram({ ...current, present: gesture.origin }, current.present) : current)
    if (gesture.kind === 'freehand' && (gesture.points?.length ?? 0) >= 2) {
      const points = gesture.points!; const minX = Math.min(...points.map(point => point.x)); const minY = Math.min(...points.map(point => point.y)); const maxX = Math.max(...points.map(point => point.x)); const maxY = Math.max(...points.map(point => point.y))
      const element = { ...createDiagramElement(diagramId('el'), 'FREEHAND', minX, minY, document.elements.length), geometry: { x: minX, y: minY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY), rotation: 0 }, points: points.map(point => ({ x: point.x - minX, y: point.y - minY })) }
      commit({ ...document, elements: [...document.elements, element] }); setSelection(new Set([element.id])); setTool('select')
    }
    if (gesture.kind === 'marquee' && marquee) setSelection(new Set(document.elements.filter(element => element.geometry!.x >= marquee.x && element.geometry!.y >= marquee.y && element.geometry!.x + element.geometry!.width <= marquee.x + marquee.width && element.geometry!.y + element.geometry!.height <= marquee.y + marquee.height).map(item => item.id)))
    setGesture(null); setMarquee(null)
  }

  const beginHandle = (event: ReactPointerEvent, kind: 'resize' | 'rotate', id: string) => {
    event.stopPropagation(); if (!document) return
    const point = canvasPoint(event.clientX, event.clientY); setGesture({ kind, startX: point.x, startY: point.y, origin: document, viewport, elementId: id }); surface.current?.setPointerCapture(event.pointerId)
  }
  const updateLabel = (id: string, label: string) => document && commit(updateDiagramElements(document, new Set([id]), element => ({ ...element, label: label.slice(0, 200) || 'Text' })))
  const addImage = async () => {
    if (!document || !window.nodus) return
    try {
      const asset = await window.nodus.context.chooseDiagramImage(projectId, nodeId)
      if (!asset) return
      const element = createDiagramElement(diagramId('el'), 'IMAGE', (120 - viewport.x) / viewport.zoom, (120 - viewport.y) / viewport.zoom, document.elements.length, asset)
      commit({ ...document, elements: [...document.elements, element] }); setSelection(new Set([element.id])); setTool('select'); setStatus(t("ui.image_added_save_to_persist_diagram_reference_611861"))
    } catch (cause) { setStatus(cause instanceof Error ? userMessage(cause) : t("ui.image_could_not_be_added_e89be8")) }
  }
  const apply = (operation: (value: DiagramDocumentState) => DiagramDocumentState) => document && commit(operation(document))
  const selectSavedSource = async () => {
    if (!window.nodus || !document) return
    try {
      const saved = await window.nodus.context.getDiagram(projectId, nodeId)
      if (!saved || saved.version !== version || JSON.stringify({ title: saved.title, elements: saved.elements, edges: saved.edges }) !== JSON.stringify(document)) throw new Error('Save the current Diagram before selecting its context.')
      const sources = await window.nodus.context.listSources(projectId)
      const existing = sources.find(source => source.type === 'DIAGRAM' && source.locator.diagramId === saved.id)
      if (existing) await window.nodus.context.setSourceSelected(projectId, existing.id, true)
      else await window.nodus.context.createSource({ projectId, type: 'DIAGRAM', origin: 'diagram', locator: { diagramId: saved.id }, metadata: { nodeId }, selected: true })
      const exported = await window.nodus.context.contextForNode(projectId, nodeId)
      setContextPreview(exported[0]?.content ?? null); setStatus(t("ui.saved_diagram_selected_as_source_vvalue_relationships_remain_576402", { value0: saved.version }))
      window.dispatchEvent(new CustomEvent('nodus:sources-changed', { detail: { projectId } }))
    } catch (cause) { setStatus(cause instanceof Error ? userMessage(cause) : t("ui.diagram_source_unavailable_620727")) }
  }
  const selectedElement = selection.size === 1 ? document?.elements.find(item => selection.has(item.id)) : null
  const generateDependencies = async () => {
    if (generating || !window.nodus) return
    setGenerating(true)
    try { setDependencyPreview(await window.nodus.context.dependencyDiagram(projectId, nodeId)) }
    catch (cause) { setStatus(cause instanceof Error ? userMessage(cause) : t('diagram.engineeringFailed')) }
    finally { setGenerating(false) }
  }
  const downloadMermaid = () => {
    if (mermaid === null) return
    const url = URL.createObjectURL(new Blob([mermaid], { type: 'text/plain;charset=utf-8' }))
    const anchor = globalThis.document.createElement('a')
    anchor.href = url; anchor.download = 'diagram.mmd'; anchor.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const useDependencyMap = () => {
    if (!dependencyPreview) return
    commit({ title: t('diagram.dependencyTitle'), elements: dependencyPreview.elements, edges: dependencyPreview.edges })
    const width = Math.max(1, ...dependencyPreview.elements.map(element => element.geometry!.x + element.geometry!.width))
    const height = Math.max(1, ...dependencyPreview.elements.map(element => element.geometry!.y + element.geometry!.height))
    const bounds = surface.current?.getBoundingClientRect()
    const zoom = bounds ? Math.max(0.15, Math.min(1, (bounds.width - 80) / width, (bounds.height - 80) / height)) : 0.8
    setSelection(new Set()); setSelectedEdge(null); setViewport({ x: 40, y: 40, zoom }); setContextPreview(null); setDependencyPreview(null); setStatus(t('diagram.generatedDraft'))
  }
  const selectedRelationship = selectedEdge ? document?.edges.find(edge => edge.id === selectedEdge) : null
  const elementsById = useMemo(() => new Map(document?.elements.map(element => [element.id, element]) ?? []), [document])

  if (!document) return <div className="diagram-focus" role="dialog" aria-modal="true" aria-label={t("ui.diagram_editor_51a98d")} ref={root} tabIndex={-1}><p>{status}</p></div>
  return <div className="diagram-focus" tabIndex={-1} role="dialog" aria-modal="true" aria-label={t("ui.value_diagram_editor_27a6f0", { value0: nodeTitle })} ref={root}>
    <header className="diagram-focus__header"><div className="diagram-focus__identity"><NetworkMark /><input placeholder={t('placeholder.DiagramEditor_267_0')} aria-label={t("ui.diagram_title_17d39e")} value={document.title} onChange={event => commit({ ...document, title: event.target.value })} /><span className="diagram-focus__status" role="status" aria-atomic="true" title={status}>{status}</span></div><div className="diagram-focus__actions"><Button variant="ghost" className="diagram-focus__icon" type="button" aria-label={t("ui.permission_center_30c38b")} title={t("ui.permission_center_30c38b")} onClick={() => window.dispatchEvent(new CustomEvent("nodus:permissions-open", { detail: { projectId } }))}><ShieldCheck size={16} /></Button><Button variant="secondary" onClick={() => void selectSavedSource()} type="button" title={t("ui.select_saved_diagram_as_source_bd2434")}>{t("diagram.useAsSource")}</Button><Button variant="primary" onClick={() => void save()} type="button"><Save size={15} />{t("ui.save_diagram_e55852")}</Button><span className="diagram-focus__divider" aria-hidden="true" /><Button variant="ghost" data-action="diagram.back" aria-label={t("ui.back_to_canvas_7fd47e")} onClick={onClose} type="button"><ArrowLeft size={17} />{t("ui.back_to_canvas_7fd47e")}</Button></div></header>
    {contextPreview !== null ? <details aria-label={t("ui.saved_diagram_context_3a6a09")}><summary>{t("ui.saved_deterministic_context_documentation_relationships_only_b70394")}</summary><pre>{contextPreview.slice(0, 50_000)}</pre>{contextPreview.length > 50_000 ? <p>{t("ui.display_limited_to_50_000_characters_compilation_uses_the_co_d44cc3")}</p> : null}</details> : null}
    <div className="diagram-focus__body">
      <nav className="diagram-tools" aria-label={t("ui.diagram_tools_3e723c")}>
        {toolItems.map(item => <Button variant="ghost" aria-label={productLabel(item.label)} aria-pressed={tool === item.tool} className={tool === item.tool ? 'is-active' : ''} key={item.tool} onClick={() => { setTool(item.tool); setRelationSource(null) }} title={productLabel(item.label)} type="button"><item.icon size={16} /></Button>)}
        <span />
        <Button variant="icon" aria-label={t("ui.add_image_041360")} onClick={() => void addImage()} title={t("ui.add_image_041360")} type="button"><ImagePlus size={16} /></Button>
        <Button variant="icon" aria-label={t("ui.undo_diagram_21f5a3")} disabled={!history.past.length} onClick={() => setHistory(undoDiagram(history))} type="button"><Undo2 size={16} /></Button>
        <Button variant="icon" aria-label={t("ui.redo_diagram_8906a2")} disabled={!history.future.length} onClick={() => setHistory(redoDiagram(history))} type="button"><Redo2 size={16} /></Button>
      </nav>
      <main className="diagram-stage">
        {!document.elements.length ? <p className="diagram-empty-hint">{t('diagram.emptyHint')}</p> : null}
        {tool === 'LINE' || tool === 'ARROW' ? <p className="diagram-relation-hint" role="note">{t(relationSource ? 'diagram.relationHintTarget' : 'diagram.relationHintSource')}</p> : null}
        <svg aria-label={t("ui.diagram_whiteboard_6c0ff0")} role="group" tabIndex={0} aria-description={t('polish.diagramKeyboard')} onKeyDown={keyboardWhiteboard} data-element-count={document.elements.length} data-relationship-count={document.edges.length} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onWheel={event => { event.preventDefault(); if (!event.ctrlKey && !event.metaKey) { setViewport(current => ({ ...current, x: current.x - event.deltaX, y: current.y - event.deltaY })); return } const factor = event.deltaY < 0 ? 1.1 : 0.9; setViewport(current => ({ ...current, zoom: Math.min(3, Math.max(.2, current.zoom * factor)) })) }} ref={surface}>
          <defs><marker id="diagram-arrow" markerHeight="8" markerWidth="8" orient="auto" refX="7" refY="4"><path d="M0 0 L8 4 L0 8 Z" /></marker></defs>
          <g transform={`translate(${viewport.x} ${viewport.y}) scale(${viewport.zoom})`}>
            <g className="diagram-relationships">{document.edges.map(edge => { const source = elementsById.get(edge.sourceId); const target = elementsById.get(edge.targetId); if (!source || !target) return null; const a = border(source, center(target)); const b = border(target, center(source)); return <g role="button" tabIndex={0} aria-label={t("ui.value_relationship_value_9b9279", { value0: enumLabel(edge.kind ?? 'LINE'), value1: edge.label || t('polish.diagramRelationshipNodes', { source: source.label, target: target.label }) })} aria-pressed={selectedEdge === edge.id} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); setSelectedEdge(edge.id); setSelection(new Set()) } }} className={selectedEdge === edge.id ? 'is-selected' : ''} key={edge.id} onPointerDown={event => { event.stopPropagation(); setSelectedEdge(edge.id); setSelection(new Set()) }}><line markerEnd={edge.kind === 'ARROW' ? 'url(#diagram-arrow)' : undefined} stroke={edge.stroke} strokeWidth={edge.strokeWidth} x1={a.x} x2={b.x} y1={a.y} y2={b.y} /><line className="diagram-relationship-hit" x1={a.x} x2={b.x} y1={a.y} y2={b.y} />{edge.label ? <text x={(a.x+b.x)/2} y={(a.y+b.y)/2-8}>{edge.label}</text> : null}</g> })}</g>
            {[...document.elements].sort((a,b)=>(a.zIndex??0)-(b.zIndex??0)).map(element => <DiagramElementView assetData={element.asset ? assets[element.asset.artifactRef] : undefined} editing={editingId === element.id} element={element} key={element.id} onBeginHandle={beginHandle} onEdit={() => setEditingId(element.id)} onFinishEdit={() => setEditingId(null)} onLabel={value => updateLabel(element.id, value)} onSelect={event => selectElement(event, element)} onKeyDown={event => keyboardElement(event, element)} selected={selection.has(element.id)} />)}
            {gesture?.kind === 'freehand' && gesture.points?.length ? <polyline className="diagram-freehand-preview" points={gesture.points.map(point => `${point.x},${point.y}`).join(' ')} /> : null}
            {marquee ? <rect className="diagram-marquee" {...marquee} /> : null}
          </g>
        </svg>
        <div className="diagram-zoom"><Button variant="secondary" aria-label={t("ui.zoom_out_diagram_60f2b6")} title={t("ui.zoom_out_diagram_60f2b6")} onClick={() => setViewport(current => ({ ...current, zoom: Math.max(.2, current.zoom / 1.2) }))} type="button">−</Button><span>{Math.round(viewport.zoom * 100)}%</span><Button variant="secondary" aria-label={t("ui.zoom_in_diagram_f4d3c8")} title={t("ui.zoom_in_diagram_f4d3c8")} onClick={() => setViewport(current => ({ ...current, zoom: Math.min(3, current.zoom * 1.2) }))} type="button">+</Button></div>
      </main>
      <aside className="diagram-properties" aria-label={t("ui.diagram_properties_803f09")}>
        <h2>{selectedRelationship ? t("ui.relationship_25490a") : selectedElement ? enumLabel(selectedElement.kind) : selection.size ? t('polish.diagramSelectionCount', { count: selection.size }) : t("ui.diagram_913c5e")}</h2>
        {selectedRelationship ? <><label>{t("ui.label_0e6637")}<input placeholder={t('placeholder.DiagramEditor_291_0')} aria-label={t("ui.relationship_label_e30c78")} value={selectedRelationship.label} onChange={event => commit({ ...document, edges: document.edges.map(edge => edge.id === selectedRelationship.id ? { ...edge, label: event.target.value.slice(0, 200) } : edge) })} /></label><p>{t("ui.documentation_only_no_operational_semantics_d40271")}</p></> : null}
        {selectedElement ? <><label>{t("ui.text_71988c")}<input placeholder={t('placeholder.DiagramEditor_292_0')} aria-label={t("ui.selected_element_text_df05c8")} value={selectedElement.label} onChange={event => updateLabel(selectedElement.id, event.target.value)} /></label><label>{t("ui.fill_033955")}<input aria-label={t("ui.element_fill_color_a18668")} type="color" value={selectedElement.style!.fill} onChange={event => commit(updateDiagramElements(document, selection, element => ({ ...element, style: { ...element.style!, fill: event.target.value } })))} /></label></> : null}
        {selection.size > 1 ? <div className="diagram-properties__grid">
          <Button variant="icon" aria-label={t("ui.align_left_eac0f9")} onClick={() => apply(value => alignDiagramSelection(value, selection, 'left'))} type="button"><AlignStartVertical size={15} /></Button><Button variant="icon" aria-label={t("ui.align_center_e55c76")} onClick={() => apply(value => alignDiagramSelection(value, selection, 'center'))} type="button"><AlignCenterVertical size={15} /></Button><Button variant="icon" aria-label={t("ui.align_right_8f4f8e")} onClick={() => apply(value => alignDiagramSelection(value, selection, 'right'))} type="button"><AlignEndVertical size={15} /></Button>
          <Button variant="icon" aria-label={t("ui.align_top_486868")} onClick={() => apply(value => alignDiagramSelection(value, selection, 'top'))} type="button"><AlignStartHorizontal size={15} /></Button><Button variant="icon" aria-label={t("ui.align_middle_2cce0b")} onClick={() => apply(value => alignDiagramSelection(value, selection, 'middle'))} type="button"><AlignCenterHorizontal size={15} /></Button><Button variant="icon" aria-label={t("ui.align_bottom_7ba097")} onClick={() => apply(value => alignDiagramSelection(value, selection, 'bottom'))} type="button"><AlignEndHorizontal size={15} /></Button>
          <Button variant="icon" aria-label={t("ui.distribute_horizontally_e31f99")} onClick={() => apply(value => distributeDiagramSelection(value, selection, 'horizontal'))} type="button"><AlignHorizontalDistributeCenter size={15} /></Button><Button variant="icon" aria-label={t("ui.distribute_vertically_d59ca9")} onClick={() => apply(value => distributeDiagramSelection(value, selection, 'vertical'))} type="button"><AlignVerticalDistributeCenter size={15} /></Button><Button variant="icon" aria-label={t("ui.group_selection_76fb5a")} onClick={() => { const id = diagramId('frame'); apply(value => groupDiagramSelection(value, selection, id)); setSelection(new Set([id])) }} type="button"><Group size={15} /></Button>
        </div> : null}
        {selection.size ? <div className="diagram-properties__actions"><Button variant="secondary" onClick={duplicate} type="button"><Copy size={14} />{t("ui.duplicate_02cdaa")}</Button><Button variant="secondary" onClick={() => apply(value => reorderDiagramSelection(value, selection, 'front'))} type="button"><BringToFront size={14} />{t("ui.front_a61759")}</Button><Button variant="ghost" onClick={() => apply(value => reorderDiagramSelection(value, selection, 'back'))} type="button"><SendToBack size={14} />{t("ui.back_76900f")}</Button><Button variant="destructive" onClick={deleteSelection} type="button"><Trash2 size={14} />{t("ui.delete_e2d0a5")}</Button></div> : null}
        {!selection.size && !selectedRelationship ? <><p>{document.elements.length} {t("ui.elements_b0b178")}</p><p>{document.edges.length} {t("ui.relationships_834686")}</p><p>{t("ui.diagram_relationships_are_deterministic_documentation_and_re_e0b07b")}</p></> : null}
        <section className="diagram-engineering" aria-label={t('diagram.engineering')}>
          <h2>{t('diagram.engineering')}</h2>
          <p>{t('diagram.importHint')}</p>
          <Button variant="secondary" type="button" disabled={generating} onClick={() => void generateDependencies()}>{generating ? t('diagram.readingImports') : t('diagram.fromImports')}</Button>
          <Button variant="secondary" type="button" onClick={() => setMermaid(diagramToMermaid(document))}>{t('diagram.exportMermaid')}</Button>
        </section>
      </aside>
    </div>
    {dependencyPreview ? <NavigationDialog title={t('diagram.dependencyPreview')} family="source" onClose={() => setDependencyPreview(null)}>
      <p>{t('diagram.importCounts', { files: dependencyPreview.elements.length, edges: dependencyPreview.edges.length })}</p>
      <p>{t('diagram.importOmissions', { external: dependencyPreview.externalImports, unresolved: dependencyPreview.unresolvedImports, skipped: dependencyPreview.skippedFiles })}</p>
      <p>{t('diagram.replaceHint')}</p>
      <ol>{dependencyPreview.elements.slice(0, 30).map(element => <li key={element.id}>{element.label}</li>)}</ol>
      <Button variant="ghost" type="button" onClick={() => setDependencyPreview(null)}>{t('ui.cancel_19766e')}</Button>
      <Button variant="primary" type="button" disabled={!dependencyPreview.elements.length} onClick={useDependencyMap}>{t('diagram.useMap')}</Button>
    </NavigationDialog> : null}
    {mermaid !== null ? <NavigationDialog title={t('diagram.exportMermaid')} family="source" onClose={() => setMermaid(null)}>
      <p>{t('diagram.mermaidHint')}</p>
      <textarea className="diagram-mermaid" aria-label={t('diagram.mermaidCode')} readOnly value={mermaid} rows={12} />
      <Button variant="ghost" type="button" onClick={() => setMermaid(null)}>{t('ui.cancel_19766e')}</Button>
      <Button variant="primary" type="button" onClick={downloadMermaid}>{t('diagram.downloadMermaid')}</Button>
    </NavigationDialog> : null}
  </div>
}

function DiagramElementView({ element, selected, editing, assetData, onSelect, onEdit, onFinishEdit, onLabel, onBeginHandle, onKeyDown }: { readonly element: DiagramElement; readonly selected: boolean; readonly editing: boolean; readonly assetData?: string | undefined; readonly onSelect: (event: ReactPointerEvent) => void; readonly onEdit: () => void; readonly onFinishEdit: () => void; readonly onLabel: (value: string) => void; readonly onBeginHandle: (event: ReactPointerEvent, kind: 'resize'|'rotate', id: string) => void; readonly onKeyDown: (event: ReactKeyboardEvent) => void }) {
  useLocale()

  const geometry = element.geometry!; const style = element.style!; const transform = `translate(${geometry.x} ${geometry.y}) rotate(${geometry.rotation} ${geometry.width/2} ${geometry.height/2})`
  const common = { fill: style.fill, stroke: style.stroke, strokeWidth: style.strokeWidth }
  const labelBox = diagramLabelBox(element.kind, geometry.width, geometry.height)
  const shape = element.kind === 'ELLIPSE' ? <ellipse {...common} cx={geometry.width/2} cy={geometry.height/2} rx={geometry.width/2} ry={geometry.height/2} />
    : element.kind === 'DIAMOND' || element.kind === 'DECISION' ? <polygon {...common} points={`${geometry.width/2},0 ${geometry.width},${geometry.height/2} ${geometry.width/2},${geometry.height} 0,${geometry.height/2}`} />
      : element.kind === 'FREEHAND' ? <polyline fill="none" points={element.points?.map(point => `${point.x},${point.y}`).join(' ')} stroke={style.stroke} strokeLinecap="round" strokeLinejoin="round" strokeWidth={style.strokeWidth} />
        : element.kind === 'IMAGE' ? <><rect {...common} height={geometry.height} width={geometry.width} />{assetData ? <image height={geometry.height} href={assetData} preserveAspectRatio="xMidYMid meet" width={geometry.width} /> : null}</>
          : element.kind === 'TEXT' ? <rect fill="transparent" height={geometry.height} width={geometry.width} /> : <rect {...common} height={geometry.height} pointerEvents={element.kind === 'FRAME' ? 'visibleStroke' : undefined} rx={element.kind === 'ROUNDED_RECTANGLE' || element.kind === 'PROCESS' ? 16 : element.kind === 'FRAME' ? 8 : 2} width={geometry.width} />
  return <g role="button" tabIndex={0} aria-label={t("ui.value_value_6a7768", { value0: enumLabel(element.kind), value1: element.label })} aria-pressed={selected} onKeyDown={onKeyDown} className={`diagram-element diagram-element--${element.kind.toLowerCase()}${selected ? ' is-selected' : ''}`} data-element-id={element.id} onDoubleClick={event => { event.stopPropagation(); onEdit() }} onPointerDown={onSelect} transform={transform}>
    <title>{element.label}</title>
    {shape}
    {element.kind !== 'FREEHAND' && element.kind !== 'IMAGE' && !editing ? <foreignObject x={labelBox.x} y={labelBox.y} width={labelBox.width} height={labelBox.height}><div className="diagram-element-label" style={{ color: style.textColor }} title={element.label}><span style={{ WebkitLineClamp: labelBox.lines }}>{element.label}</span></div></foreignObject> : null}
    {element.kind === 'IMAGE' && <text className="diagram-image-label" textAnchor="middle" x={geometry.width/2} y={geometry.height+18}>{element.label}</text>}
    {editing ? <foreignObject height={Math.max(36, geometry.height)} width={geometry.width} x={0} y={Math.max(0, geometry.height/2-22)}><input placeholder={t('placeholder.DiagramEditor_321_0')} aria-label={t("ui.edit_diagram_text_a9f29a")} autoFocus onBlur={event => onLabel(event.target.value)} onChange={event => onLabel(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); onFinishEdit() } }} value={element.label} /></foreignObject> : null}
    {selected ? <><rect className="diagram-selection" height={geometry.height} width={geometry.width} /><circle aria-label={t("ui.rotate_selected_element_9c383d")} className="diagram-handle diagram-handle--rotate" cx={geometry.width/2} cy={-22} onPointerDown={event => onBeginHandle(event,'rotate',element.id)} r={6} /><rect aria-label={t("ui.resize_selected_element_d5161b")} className="diagram-handle" height={10} onPointerDown={event => onBeginHandle(event,'resize',element.id)} width={10} x={geometry.width-5} y={geometry.height-5} /></> : null}
  </g>
}

function NetworkMark() { return <span className="diagram-mark" aria-hidden="true"><span /><span /><span /></span> }

import type { DiagramElement, DiagramElementKind } from '@nodus/domain'
import {
  AlignCenterHorizontal, AlignCenterVertical, AlignEndHorizontal, AlignEndVertical, AlignHorizontalDistributeCenter,
  AlignStartHorizontal, AlignStartVertical, AlignVerticalDistributeCenter, ArrowRight, BringToFront, Circle,
  ArrowLeft, Copy, Diamond, Frame, Group, ImagePlus, MousePointer2, Move, Pencil, Redo2, Save, SendToBack,
  Slash, Square, Trash2, Type, Undo2,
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

type Tool = 'select' | 'pan' | 'RECTANGLE' | 'ROUNDED_RECTANGLE' | 'ELLIPSE' | 'DIAMOND' | 'TEXT' | 'FREEHAND' | 'FRAME' | 'LINE' | 'ARROW'
interface Viewport { x: number; y: number; zoom: number }
interface Gesture { kind: 'move' | 'pan' | 'resize' | 'rotate' | 'freehand' | 'marquee'; startX: number; startY: number; origin: DiagramDocumentState; viewport: Viewport; elementId?: string; points?: { x: number; y: number }[] }

const toolItems: readonly { tool: Tool; label: string; icon: typeof Square }[] = [
  { tool: 'select', label: 'Select', icon: MousePointer2 }, { tool: 'pan', label: 'Pan', icon: Move },
  { tool: 'RECTANGLE', label: 'Rectangle', icon: Square }, { tool: 'ROUNDED_RECTANGLE', label: 'Rounded rectangle', icon: Square },
  { tool: 'ELLIPSE', label: 'Ellipse', icon: Circle }, { tool: 'DIAMOND', label: 'Diamond', icon: Diamond },
  { tool: 'TEXT', label: 'Text', icon: Type }, { tool: 'FREEHAND', label: 'Freehand', icon: Pencil },
  { tool: 'FRAME', label: 'Frame', icon: Frame }, { tool: 'LINE', label: 'Line relationship', icon: Slash },
  { tool: 'ARROW', label: 'Arrow relationship', icon: ArrowRight },
]
const editingTarget = (target: EventTarget | null) => target instanceof HTMLElement && (target.matches('input,textarea,[contenteditable="true"]') || Boolean(target.closest('input,textarea,[contenteditable="true"]')))
const center = (element: DiagramElement) => ({ x: element.geometry!.x + element.geometry!.width / 2, y: element.geometry!.y + element.geometry!.height / 2 })

export function DiagramEditor({ projectId, nodeId, nodeTitle, onClose }: { readonly projectId: string; readonly nodeId: string; readonly nodeTitle: string; readonly onClose: () => void }) {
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
  const [status, setStatus] = useState('Loading Diagram…')
  const [contextPreview, setContextPreview] = useState<string | null>(null)
  const root = useRef<HTMLDivElement>(null)
  useModalFocus(root)
  const initialFocusSet = useRef(false)
  const surface = useRef<SVGSVGElement>(null)
  const lastElementPress = useRef<{ id: string; at: number } | null>(null)
  const document = history?.present
  useEffect(() => {
    if (!document || initialFocusSet.current) return
    initialFocusSet.current = true
    queueMicrotask(() => root.current?.querySelector<HTMLElement>('[aria-label="Back to Canvas"]')?.focus({ preventScroll: true }))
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
      const present = initialDraft ? { title: initialDraft.title, elements: initialDraft.elements, edges: initialDraft.edges } : value ? { title: value.title, elements: value.elements, edges: value.edges } : { title: nodeTitle, elements: [], edges: [] }
      setHistory(initialDiagramHistory(present)); setVersion(initialDraft?.baseVersion ?? value?.version ?? null); setStatus(initialDraft ? 'Session draft restored' : value ? `Saved locally · v${value.version}` : 'New Diagram · unsaved')
    }, cause => { if (!disposed) setStatus(cause instanceof Error ? cause.message : 'Diagram could not be loaded') })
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
      void window.nodus?.context.diagramAssetData(projectId, nodeId, ref).then(data => setAssets(current => ({ ...current, [ref]: data })), () => setStatus(`Image unavailable: ${element.label}`))
    }
  }, [assets, document, nodeId, projectId])

  const save = useCallback(async () => {
    if (!document || !window.nodus) return
    setStatus('Saving…')
    try {
      const saved = await window.nodus.context.saveDiagram({ projectId, nodeId, ...document, elements: [...document.elements], edges: [...document.edges], formatVersion: 2, expectedVersion: version })
      setHistory(current => current ? reconcileDiagramSave(current, document, { title: saved.title, elements: saved.elements, edges: saved.edges }) : current)
      setVersion(saved.version); setStatus(`Saved locally · v${saved.version}`)
    } catch (cause) { setStatus(cause instanceof Error ? cause.message : 'Diagram could not be saved') }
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
    if (!relationSource) { setRelationSource(id); setStatus(`Choose destination for ${tool.toLowerCase()}`); return true }
    if (relationSource !== id) {
      commit({ ...document, edges: [...document.edges, { id: diagramId('rel'), sourceId: relationSource, targetId: id, label: '', kind: tool, stroke: '#626975', strokeWidth: 1.5 }] })
    }
    setRelationSource(null); setTool('select'); setStatus('Documentation relationship added'); return true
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
    const element = createDiagramElement(diagramId('el'), tool as DiagramElementKind, point.x, point.y, document.elements.length)
    commit({ ...document, elements: [...document.elements, element] }); setSelection(new Set([element.id])); setTool('select'); setStatus('Element added. Arrow keys move it; F2 edits its text.')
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
    if (!document || event.button !== 0) return
    setEditingId(null)
    const point = canvasPoint(event.clientX, event.clientY)
    surface.current?.setPointerCapture(event.pointerId)
    if (tool === 'pan') { setGesture({ kind: 'pan', startX: event.clientX, startY: event.clientY, origin: document, viewport }); return }
    if (tool === 'FREEHAND') { setGesture({ kind: 'freehand', startX: point.x, startY: point.y, origin: document, viewport, points: [point] }); setSelection(new Set()); return }
    if (['RECTANGLE', 'ROUNDED_RECTANGLE', 'ELLIPSE', 'DIAMOND', 'TEXT', 'FRAME'].includes(tool)) {
      const element = createDiagramElement(diagramId('el'), tool as DiagramElementKind, point.x, point.y, document.elements.length)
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
      commit({ ...document, elements: [...document.elements, element] }); setSelection(new Set([element.id])); setTool('select'); setStatus('Image added · save to persist Diagram reference')
    } catch (cause) { setStatus(cause instanceof Error ? cause.message : 'Image could not be added') }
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
      setContextPreview(exported[0]?.content ?? null); setStatus(`Saved Diagram selected as Source · v${saved.version}. Relationships remain documentation only.`)
      window.dispatchEvent(new CustomEvent('nodus:sources-changed', { detail: { projectId } }))
    } catch (cause) { setStatus(cause instanceof Error ? cause.message : 'Diagram Source unavailable') }
  }
  const selectedElement = selection.size === 1 ? document?.elements.find(item => selection.has(item.id)) : null
  const selectedRelationship = selectedEdge ? document?.edges.find(edge => edge.id === selectedEdge) : null
  const elementsById = useMemo(() => new Map(document?.elements.map(element => [element.id, element]) ?? []), [document])

  if (!document) return <div className="diagram-focus" role="dialog" aria-modal="true" aria-label="Diagram editor" ref={root} tabIndex={-1}><p>{status}</p></div>
  return <div className="diagram-focus" tabIndex={-1} role="dialog" aria-modal="true" aria-label={`${nodeTitle} Diagram editor`} ref={root}>
    <header className="diagram-focus__header"><div><NetworkMark /><input aria-label="Diagram title" value={document.title} onChange={event => commit({ ...document, title: event.target.value })} /><span role="status" aria-atomic="true">{status}</span></div><div><button onClick={() => void save()} type="button"><Save size={15} />Save diagram</button><button onClick={() => void selectSavedSource()} type="button">Select saved Diagram as Source</button><button aria-label="Back to Canvas" onClick={onClose} type="button"><ArrowLeft size={17} />Back to Canvas</button></div></header>
    {contextPreview !== null ? <details aria-label="Saved Diagram context"><summary>Saved deterministic context · documentation relationships only</summary><pre>{contextPreview.slice(0, 50_000)}</pre>{contextPreview.length > 50_000 ? <p>Display limited to 50,000 characters; compilation uses the complete eligible saved Diagram.</p> : null}</details> : null}
    <div className="diagram-focus__body">
      <nav className="diagram-tools" aria-label="Diagram tools">
        {toolItems.map(item => <button aria-label={item.label} aria-pressed={tool === item.tool} className={tool === item.tool ? 'is-active' : ''} key={item.tool} onClick={() => { setTool(item.tool); setRelationSource(null) }} title={item.label} type="button"><item.icon size={16} /></button>)}
        <span />
        <button aria-label="Add image" onClick={() => void addImage()} title="Add image" type="button"><ImagePlus size={16} /></button>
        <button aria-label="Undo Diagram" disabled={!history.past.length} onClick={() => setHistory(undoDiagram(history))} type="button"><Undo2 size={16} /></button>
        <button aria-label="Redo Diagram" disabled={!history.future.length} onClick={() => setHistory(redoDiagram(history))} type="button"><Redo2 size={16} /></button>
      </nav>
      <main className="diagram-stage">
        <svg aria-label="Diagram whiteboard" role="group" tabIndex={0} aria-description="Choose a shape tool, then press Enter here to add it. Tab selects elements; Enter selects, arrows move, and F2 edits text. Choose a relationship tool and activate its source and destination." onKeyDown={keyboardWhiteboard} data-element-count={document.elements.length} data-relationship-count={document.edges.length} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onWheel={event => { event.preventDefault(); const factor = event.deltaY < 0 ? 1.1 : 0.9; setViewport(current => ({ ...current, zoom: Math.min(3, Math.max(.2, current.zoom * factor)) })) }} ref={surface}>
          <defs><marker id="diagram-arrow" markerHeight="8" markerWidth="8" orient="auto" refX="7" refY="4"><path d="M0 0 L8 4 L0 8 Z" /></marker></defs>
          <g transform={`translate(${viewport.x} ${viewport.y}) scale(${viewport.zoom})`}>
            <g className="diagram-relationships">{document.edges.map(edge => { const source = elementsById.get(edge.sourceId); const target = elementsById.get(edge.targetId); if (!source || !target) return null; const a = center(source); const b = center(target); return <g role="button" tabIndex={0} aria-label={`${edge.kind?.toLowerCase() ?? 'line'} relationship: ${edge.label || `${source.label} to ${target.label}`}`} aria-pressed={selectedEdge === edge.id} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); setSelectedEdge(edge.id); setSelection(new Set()) } }} className={selectedEdge === edge.id ? 'is-selected' : ''} key={edge.id} onPointerDown={event => { event.stopPropagation(); setSelectedEdge(edge.id); setSelection(new Set()) }}><line markerEnd={edge.kind === 'ARROW' ? 'url(#diagram-arrow)' : undefined} stroke={edge.stroke} strokeWidth={edge.strokeWidth} x1={a.x} x2={b.x} y1={a.y} y2={b.y} /><line className="diagram-relationship-hit" x1={a.x} x2={b.x} y1={a.y} y2={b.y} />{edge.label ? <text x={(a.x+b.x)/2} y={(a.y+b.y)/2-8}>{edge.label}</text> : null}</g> })}</g>
            {[...document.elements].sort((a,b)=>(a.zIndex??0)-(b.zIndex??0)).map(element => <DiagramElementView assetData={element.asset ? assets[element.asset.artifactRef] : undefined} editing={editingId === element.id} element={element} key={element.id} onBeginHandle={beginHandle} onEdit={() => setEditingId(element.id)} onFinishEdit={() => setEditingId(null)} onLabel={value => updateLabel(element.id, value)} onSelect={event => selectElement(event, element)} onKeyDown={event => keyboardElement(event, element)} selected={selection.has(element.id)} />)}
            {gesture?.kind === 'freehand' && gesture.points?.length ? <polyline className="diagram-freehand-preview" points={gesture.points.map(point => `${point.x},${point.y}`).join(' ')} /> : null}
            {marquee ? <rect className="diagram-marquee" {...marquee} /> : null}
          </g>
        </svg>
        <div className="diagram-zoom"><button aria-label="Zoom out Diagram" title="Zoom out Diagram" onClick={() => setViewport(current => ({ ...current, zoom: Math.max(.2, current.zoom / 1.2) }))} type="button">−</button><span>{Math.round(viewport.zoom * 100)}%</span><button aria-label="Zoom in Diagram" title="Zoom in Diagram" onClick={() => setViewport(current => ({ ...current, zoom: Math.min(3, current.zoom * 1.2) }))} type="button">+</button></div>
      </main>
      <aside className="diagram-properties" aria-label="Diagram properties">
        <h2>{selectedRelationship ? 'Relationship' : selectedElement ? selectedElement.kind.replaceAll('_', ' ') : selection.size ? `${selection.size} elements` : 'Diagram'}</h2>
        {selectedRelationship ? <><label>Label<input aria-label="Relationship label" value={selectedRelationship.label} onChange={event => commit({ ...document, edges: document.edges.map(edge => edge.id === selectedRelationship.id ? { ...edge, label: event.target.value.slice(0, 200) } : edge) })} /></label><p>Documentation only · no operational semantics</p></> : null}
        {selectedElement ? <><label>Text<input aria-label="Selected element text" value={selectedElement.label} onChange={event => updateLabel(selectedElement.id, event.target.value)} /></label><label>Fill<input aria-label="Element fill color" type="color" value={selectedElement.style!.fill} onChange={event => commit(updateDiagramElements(document, selection, element => ({ ...element, style: { ...element.style!, fill: event.target.value } })))} /></label></> : null}
        {selection.size > 1 ? <div className="diagram-properties__grid">
          <button aria-label="Align left" onClick={() => apply(value => alignDiagramSelection(value, selection, 'left'))} type="button"><AlignStartVertical size={15} /></button><button aria-label="Align center" onClick={() => apply(value => alignDiagramSelection(value, selection, 'center'))} type="button"><AlignCenterVertical size={15} /></button><button aria-label="Align right" onClick={() => apply(value => alignDiagramSelection(value, selection, 'right'))} type="button"><AlignEndVertical size={15} /></button>
          <button aria-label="Align top" onClick={() => apply(value => alignDiagramSelection(value, selection, 'top'))} type="button"><AlignStartHorizontal size={15} /></button><button aria-label="Align middle" onClick={() => apply(value => alignDiagramSelection(value, selection, 'middle'))} type="button"><AlignCenterHorizontal size={15} /></button><button aria-label="Align bottom" onClick={() => apply(value => alignDiagramSelection(value, selection, 'bottom'))} type="button"><AlignEndHorizontal size={15} /></button>
          <button aria-label="Distribute horizontally" onClick={() => apply(value => distributeDiagramSelection(value, selection, 'horizontal'))} type="button"><AlignHorizontalDistributeCenter size={15} /></button><button aria-label="Distribute vertically" onClick={() => apply(value => distributeDiagramSelection(value, selection, 'vertical'))} type="button"><AlignVerticalDistributeCenter size={15} /></button><button aria-label="Group selection" onClick={() => { const id = diagramId('frame'); apply(value => groupDiagramSelection(value, selection, id)); setSelection(new Set([id])) }} type="button"><Group size={15} /></button>
        </div> : null}
        {selection.size ? <div className="diagram-properties__actions"><button onClick={duplicate} type="button"><Copy size={14} />Duplicate</button><button onClick={() => apply(value => reorderDiagramSelection(value, selection, 'front'))} type="button"><BringToFront size={14} />Front</button><button onClick={() => apply(value => reorderDiagramSelection(value, selection, 'back'))} type="button"><SendToBack size={14} />Back</button><button onClick={deleteSelection} type="button"><Trash2 size={14} />Delete</button></div> : null}
        {!selection.size && !selectedRelationship ? <><p>{document.elements.length} elements</p><p>{document.edges.length} relationships</p><p>Diagram relationships are deterministic documentation and remain separate from Nodus Connections.</p></> : null}
      </aside>
    </div>
  </div>
}

function DiagramElementView({ element, selected, editing, assetData, onSelect, onEdit, onFinishEdit, onLabel, onBeginHandle, onKeyDown }: { readonly element: DiagramElement; readonly selected: boolean; readonly editing: boolean; readonly assetData?: string | undefined; readonly onSelect: (event: ReactPointerEvent) => void; readonly onEdit: () => void; readonly onFinishEdit: () => void; readonly onLabel: (value: string) => void; readonly onBeginHandle: (event: ReactPointerEvent, kind: 'resize'|'rotate', id: string) => void; readonly onKeyDown: (event: ReactKeyboardEvent) => void }) {
  const geometry = element.geometry!; const style = element.style!; const transform = `translate(${geometry.x} ${geometry.y}) rotate(${geometry.rotation} ${geometry.width/2} ${geometry.height/2})`
  const common = { fill: style.fill, stroke: style.stroke, strokeWidth: style.strokeWidth }
  const shape = element.kind === 'ELLIPSE' ? <ellipse {...common} cx={geometry.width/2} cy={geometry.height/2} rx={geometry.width/2} ry={geometry.height/2} />
    : element.kind === 'DIAMOND' || element.kind === 'DECISION' ? <polygon {...common} points={`${geometry.width/2},0 ${geometry.width},${geometry.height/2} ${geometry.width/2},${geometry.height} 0,${geometry.height/2}`} />
      : element.kind === 'FREEHAND' ? <polyline fill="none" points={element.points?.map(point => `${point.x},${point.y}`).join(' ')} stroke={style.stroke} strokeLinecap="round" strokeLinejoin="round" strokeWidth={style.strokeWidth} />
        : element.kind === 'IMAGE' ? <><rect {...common} height={geometry.height} width={geometry.width} />{assetData ? <image height={geometry.height} href={assetData} preserveAspectRatio="xMidYMid meet" width={geometry.width} /> : null}</>
          : element.kind === 'TEXT' ? <rect fill="transparent" height={geometry.height} width={geometry.width} /> : <rect {...common} height={geometry.height} pointerEvents={element.kind === 'FRAME' ? 'visibleStroke' : undefined} rx={element.kind === 'ROUNDED_RECTANGLE' || element.kind === 'PROCESS' ? 16 : element.kind === 'FRAME' ? 8 : 2} width={geometry.width} />
  return <g role="button" tabIndex={0} aria-label={`${element.kind.toLowerCase().replaceAll('_', ' ')}: ${element.label}`} aria-pressed={selected} onKeyDown={onKeyDown} className={`diagram-element diagram-element--${element.kind.toLowerCase()}${selected ? ' is-selected' : ''}`} data-element-id={element.id} onDoubleClick={event => { event.stopPropagation(); onEdit() }} onPointerDown={onSelect} transform={transform}>
    {shape}
    {element.kind !== 'FREEHAND' && element.kind !== 'IMAGE' && !editing ? <text fill={style.textColor} textAnchor="middle" x={geometry.width/2} y={geometry.height/2+5}>{element.label}</text> : null}
    {element.kind === 'IMAGE' && <text className="diagram-image-label" textAnchor="middle" x={geometry.width/2} y={geometry.height+18}>{element.label}</text>}
    {editing ? <foreignObject height={Math.max(36, geometry.height)} width={geometry.width} x={0} y={Math.max(0, geometry.height/2-22)}><input aria-label="Edit Diagram text" autoFocus onBlur={event => onLabel(event.target.value)} onChange={event => onLabel(event.target.value)} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); onFinishEdit() } }} value={element.label} /></foreignObject> : null}
    {selected ? <><rect className="diagram-selection" height={geometry.height} width={geometry.width} /><circle aria-label="Rotate selected element" className="diagram-handle diagram-handle--rotate" cx={geometry.width/2} cy={-22} onPointerDown={event => onBeginHandle(event,'rotate',element.id)} r={6} /><rect aria-label="Resize selected element" className="diagram-handle" height={10} onPointerDown={event => onBeginHandle(event,'resize',element.id)} width={10} x={geometry.width-5} y={geometry.height-5} /></> : null}
  </g>
}

function NetworkMark() { return <span className="diagram-mark" aria-hidden="true"><span /><span /><span /></span> }

import { Pin, X } from 'lucide-react'
import type { Connection } from '@nodus/domain'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useStore } from 'zustand'
import { BrowserInspector } from '../context/BrowserInspector.js'
import { ContextInspector } from '../context/ContextInspector.js'
import { ContextHandoff } from '../context/ContextHandoff.js'
import { useEditor, useEditorSlice } from './EditorContext.js'
import { ConnectionSettings, NodeConnections } from './ConnectionInspector.js'
import { handoffDestinations } from './connection-actions.js'
import { inspectorPresentation } from './inspector-presentation.js'
import { getCanvasFlow } from './canvas-flow.js'
import type { ExecuteWithSource } from '../execution/ExecuteWithDialog.js'
import './inspector.css'
import { useModalFocus } from '../accessibility/useModalFocus.js'
import { useSpatialNavigation } from '../spatial/SpatialNavigation.js'
import { StatusLabel } from '../appearance/StatusLabel.js'

export function CanvasInspector({ projectId, onClose, flush, onExecute, visible = true }: { visible?: boolean; projectId: string; onClose: () => void; flush: () => Promise<void>; onExecute: (request: ExecuteWithSource) => void }) {
  const editor = useEditor()
  const id = useEditorSlice(state => state.inspectorId)
  const pinned = useEditorSlice(state => state.inspectorPinned)
  const ids = useEditorSlice(state => state.selectedIds)
  const nodes = useEditorSlice(state => state.nodes)
  const edges = useEditorSlice(state => state.edges)
  const mode = useEditorSlice(state => state.mode)
  const runtime = useStore(editor.runtime, state => id ? state[id] : undefined)
  const [width, setWidth] = useState(340)
  const [workspaceWidth, setWorkspaceWidth] = useState(1_440)
  const panel = useRef<HTMLElement>(null)
  const drag = useRef<{ x: number; width: number } | null>(null)
  const resizeFrame = useRef<number | null>(null)
  const node = nodes.find(item => item.id === id)
  const edge = edges.find(item => item.id === id)
  const destinations = useMemo(() => node ? handoffDestinations(node.id, nodes, edges) : [], [node, nodes, edges])
  const updateConnection = useCallback((connection: Connection) => {
    const current = editor.store.getState().edges.find((candidate) => candidate.id === connection.id)
    if (current) editor.updateEdge({ ...current, data: { ...current.data, state: connection.state, direction: connection.direction, connection } })
  }, [editor])
  const multi = !!id && ids.length > 1 && !edge
  const title = multi ? `${ids.length} selected` : edge ? 'Connection' : node?.data.title ?? 'Inspector'
  const nodeType = node?.type === 'nodus' ? node.data.nodeType : null
  const editable = mode === 'EDIT'
  const presentation = inspectorPresentation(workspaceWidth, width)
  const spatial = useSpatialNavigation()
  useModalFocus(panel, Boolean(visible && id && (node || edge) && !presentation.reservesCanvas && !spatial?.overlayActive))
  const execute = (request: ExecuteWithSource) => onExecute({ ...request, onStarted: onClose })
  const resize = (next: number) => setWidth(Math.max(presentation.minWidth, Math.min(presentation.maxWidth, next)))
  const finishResize = () => {
    if (resizeFrame.current !== null) cancelAnimationFrame(resizeFrame.current)
    resizeFrame.current = null
    if (drag.current) setWidth(drag.current.width)
    drag.current = null
  }
  useEffect(() => () => { if (resizeFrame.current !== null) cancelAnimationFrame(resizeFrame.current) }, [])
  useEffect(() => {
    const workspace = panel.current?.closest<HTMLElement>('.canvas-workspace')
    if (!workspace) return
    const measure = () => setWorkspaceWidth(workspace.getBoundingClientRect().width)
    const observer = new ResizeObserver(measure)
    observer.observe(workspace); measure()
    return () => observer.disconnect()
  }, [id])
  useLayoutEffect(() => {
    const workspace = panel.current?.closest<HTMLElement>('.canvas-workspace')
    if (!workspace) return
    workspace.dataset['inspectorPresentation'] = presentation.mode.toLowerCase()
    workspace.style.setProperty('--inspector-width', `${presentation.width}px`)
    return () => { delete workspace.dataset['inspectorPresentation']; workspace.style.removeProperty('--inspector-width') }
  }, [id, presentation.mode, presentation.width])
  useLayoutEffect(() => {
    if (!presentation.reservesCanvas || !id) return
    const flow = getCanvasFlow(editor)
    const previousViewport = flow?.getViewport() ?? null
    const workspace = panel.current?.closest<HTMLElement>('.canvas-workspace') ?? null
    const restoreNodeFocus = document.activeElement instanceof Element && Boolean(document.activeElement.closest('.react-flow__node'))
    const selectedNode = editor.store.getState().nodes.find(candidate => candidate.id === id)
    if (flow && selectedNode) {
      const zoom = flow.getViewport().zoom
      void flow.fitView({ nodes: [selectedNode], padding: .45, minZoom: zoom, maxZoom: zoom, duration: 0 }).then(() => {
        if (restoreNodeFocus) workspace?.querySelector<HTMLElement>(`.react-flow__node[data-id="${id}"]`)?.focus({ preventScroll: true })
      })
    }
    return () => {
      if (flow && previousViewport) void flow.setViewport(previousViewport, { duration: 0 })
    }
  }, [editor, id, presentation.reservesCanvas])
  if (!id || (!node && !edge)) return null
  return <><button type="button" data-modal-dismiss aria-hidden="true" className="canvas-inspector__backdrop" tabIndex={-1} onClick={onClose} /><aside ref={panel} tabIndex={-1} role={presentation.reservesCanvas ? 'complementary' : 'dialog'} aria-modal={presentation.reservesCanvas ? undefined : true} className="canvas-inspector context-inspector" data-presentation={presentation.mode.toLowerCase()} aria-label="Contextual Inspector" style={{ width: presentation.width }} onKeyDown={event => {
    if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); event.stopPropagation(); onClose() }
  }}>
    <div className="canvas-inspector__resize" data-canvas-keyboard-owner role="separator" aria-label="Resize Inspector" aria-orientation="vertical" aria-valuemin={presentation.minWidth} aria-valuemax={presentation.maxWidth} aria-valuenow={presentation.width} tabIndex={presentation.reservesCanvas ? 0 : -1}
      onPointerDown={event => { if (!presentation.reservesCanvas) return; drag.current = { x: event.clientX, width: panel.current?.getBoundingClientRect().width ?? presentation.width }; event.currentTarget.setPointerCapture(event.pointerId); event.preventDefault() }}
      onPointerMove={event => {
        if (!drag.current) return
        const next = Math.max(presentation.minWidth, Math.min(presentation.maxWidth, drag.current.width + drag.current.x - event.clientX))
        drag.current = { x: event.clientX, width: next }
        if (resizeFrame.current === null) resizeFrame.current = requestAnimationFrame(() => { resizeFrame.current = null; if (drag.current) setWidth(drag.current.width) })
      }}
      onPointerUp={event => { finishResize(); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId) }} onPointerCancel={finishResize}
      onKeyDown={event => { if (presentation.reservesCanvas && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) { event.preventDefault(); resize(presentation.width + (event.key === 'ArrowLeft' ? 20 : -20)) } }} />
    <header className="canvas-inspector__header"><div><small>{multi ? 'Selection' : edge ? 'Connection' : nodeType?.toLowerCase() ?? 'Frame'}</small><strong>{title}</strong></div><button type="button" className="inspector-icon-button" aria-label={pinned ? 'Unpin Inspector' : 'Pin Inspector'} aria-pressed={pinned} onClick={() => editor.store.setState({ inspectorPinned: !pinned })}><Pin size={16} /></button><button type="button" className="inspector-icon-button" aria-label="Close inspector" onClick={onClose}><X size={16} /></button></header>
    <div className="canvas-inspector__body">
      {multi ? <>
        <p className="inspector-hint">{editable ? 'Arrange the selected visual items.' : 'Switch to Edit mode to arrange this selection.'}</p>
        <section className="inspector-section"><h3>Align</h3><div className="inspector-command-grid">{['left', 'center', 'right', 'top', 'middle', 'bottom'].map(value => <button type="button" key={value} disabled={!editable} onClick={() => editor.runCommand(`canvas.align.${value}`)}>Align {value}</button>)}</div></section>
        <section className="inspector-section"><h3>Distribute</h3><div className="inspector-command-grid">{['horizontal', 'vertical'].map(value => <button type="button" key={value} disabled={!editable || ids.length < 3} onClick={() => editor.runCommand(`canvas.distribute.${value}`)}>Distribute {value}</button>)}</div></section>
        <button type="button" disabled={!editable || editor.structure.frames.some(frame => ids.includes(frame.id))} onClick={() => editor.runCommand('canvas.frame')}>Group selection in Frame</button>
        <button type="button" disabled={!editable || !editor.structure.nodes.some(item => ids.includes(item.id) && item.frameId)} onClick={() => editor.runCommand('canvas.detach')}>Remove from Frame</button>
        <button type="button" disabled={!editable} onClick={() => editor.runCommand('canvas.remove')}>Delete selection from Canvas</button>
      </> : edge ? <ConnectionSettings key={edge.id} projectId={projectId} edgeId={edge.id} /> : node ? <>
        <div className="inspector-summary"><StatusLabel value={runtime?.status ?? (node.type === 'nodus' ? node.data.operationalStatus : 'Visual group')} /><details className="inspector-technical"><summary>Geometry</summary><dl className="inspector-properties"><dt>Position</dt><dd>{Math.round(node.position.x)}, {Math.round(node.position.y)}</dd><dt>Size</dt><dd>{Math.round(node.width ?? 0)} × {Math.round(node.height ?? 0)}</dd></dl></details></div>
        {node.type === 'nodus' ? <>
          <p className="inspector-hint">{node.data.detail}</p>
          {nodeType === 'BROWSER' ? <BrowserInspector key={node.id} embedded projectId={projectId} nodeId={node.id} onClose={onClose} /> : ['FILES', 'NOTE', 'DIAGRAM'].includes(nodeType ?? '') ? <ContextInspector key={node.id} embedded handoffDestinations={destinations} onConnectionChanged={updateConnection} onExecute={execute} projectId={projectId} node={{ id: node.id, type: node.data.nodeType }} onClose={onClose} /> : <>
            <section className="inspector-section"><h3>Execution & permissions</h3><p className="inspector-hint">{nodeType === 'TERMINAL' ? 'Local execution session. Opening this Inspector does not start a process.' : 'Discussion context. Opening this Inspector does not dispatch a request.'}</p><p className="inspector-hint">Executor and profile assignments are not available in this Canvas snapshot. Existing project permissions remain in effect.</p></section>
            <ContextHandoff key={node.id} availableDestinations={destinations} onConnectionChanged={updateConnection} onExecute={execute} projectId={projectId} nodeId={node.id} />
          </>}
          <NodeConnections key={node.id} projectId={projectId} nodeId={node.id} flush={flush} />
        </> : <p className="inspector-hint">Frame groups visual items. Move and resize it in Edit mode.</p>}
        <details className="inspector-section"><summary>Metadata</summary><dl className="inspector-properties"><dt>Node ID</dt><dd>{node.id}</dd><dt>Project</dt><dd>{projectId}</dd></dl></details>
      </> : null}
    </div>
  </aside></>
}

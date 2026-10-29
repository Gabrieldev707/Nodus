import { InspectorSession } from './InspectorSession.js'
import { IdentityGlyph } from '../appearance/IdentityLabel.js'
import { nodeDisplayTitle } from '../i18n/built-in-titles.js'
import { Button } from '../appearance/Button.js'
import { t, useLocale, productLabel, enumLabel } from '../i18n/i18n.js'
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
  const pt=useLocale()==='pt-BR',label=(en:string,br:string)=>pt?br:en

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
  const title = multi ? `${ids.length} selected` : edge ? 'Connection' : (node ? nodeDisplayTitle(node.data) : 'Inspector')
  const nodeType = node?.type === 'nodus' ? node.data.nodeType : null
  const editable = mode === 'EDIT'
  const recommended=nodeType==='CONVERSATION'||(node?.type==='nodus'&&node.data.configuration['canvasAgentKind'])?{width:720,height:560}:nodeType==='TERMINAL'?{width:680,height:460}:nodeType==='NOTE'?{width:400,height:300}:null
  const [sizePreview,setSizePreview]=useState(false)
  useEffect(()=>setSizePreview(false),[id])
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
    let disposed = false
    const restoreNodeFocus = document.activeElement instanceof Element && Boolean(document.activeElement.closest('.react-flow__node'))
    const selectedNode = editor.store.getState().nodes.find(candidate => candidate.id === id)
    if (flow && selectedNode) {
      const zoom = flow.getViewport().zoom
      void flow.fitView({ nodes: [selectedNode], padding: .45, minZoom: zoom, maxZoom: zoom, duration: 0 }).then(() => {
        if (!disposed && restoreNodeFocus) workspace?.querySelector<HTMLElement>(`.react-flow__node[data-id="${id}"]`)?.focus({ preventScroll: true })
      })
    }
    return () => {
      disposed = true
      if (flow && previousViewport) void flow.setViewport(previousViewport, { duration: 0 })
    }
  }, [editor, id, presentation.reservesCanvas])
  if (!id || (!node && !edge)) return null
  return <><button type="button" data-modal-dismiss aria-hidden="true" className="canvas-inspector__backdrop" tabIndex={-1} onClick={onClose} /><aside ref={panel} tabIndex={-1} role={presentation.reservesCanvas ? 'complementary' : 'dialog'} aria-modal={presentation.reservesCanvas ? undefined : true} className="canvas-inspector context-inspector" data-presentation={presentation.mode.toLowerCase()} aria-label={t("ui.contextual_inspector_4d0353")} style={{ width: presentation.width }} onKeyDown={event => {
    if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); event.stopPropagation(); onClose() }
  }}>
    <div className="canvas-inspector__resize" data-canvas-keyboard-owner role="separator" aria-label={t("ui.resize_inspector_c9f370")} aria-orientation="vertical" aria-valuemin={presentation.minWidth} aria-valuemax={presentation.maxWidth} aria-valuenow={presentation.width} tabIndex={presentation.reservesCanvas ? 0 : -1}
      onPointerDown={event => { if (!presentation.reservesCanvas) return; drag.current = { x: event.clientX, width: panel.current?.getBoundingClientRect().width ?? presentation.width }; event.currentTarget.setPointerCapture(event.pointerId); event.preventDefault() }}
      onPointerMove={event => {
        if (!drag.current) return
        const next = Math.max(presentation.minWidth, Math.min(presentation.maxWidth, drag.current.width + drag.current.x - event.clientX))
        drag.current = { x: event.clientX, width: next }
        if (resizeFrame.current === null) resizeFrame.current = requestAnimationFrame(() => { resizeFrame.current = null; if (drag.current) setWidth(drag.current.width) })
      }}
      onPointerUp={event => { finishResize(); if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId) }} onPointerCancel={finishResize}
      onKeyDown={event => { if (presentation.reservesCanvas && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) { event.preventDefault(); resize(presentation.width + (event.key === 'ArrowLeft' ? 20 : -20)) } }} />
    <header className="canvas-inspector__header"><div><small>{multi ? t("ui.selection_ca4067") : edge ? t("ui.connection_639a40") : nodeType?.toLowerCase() ?? 'Frame'}</small><strong className="field-identity">{node?.type==='nodus'&&node.data.configuration['canvasAgentKind']?<IdentityGlyph identity={node.data.configuration['canvasAgentKind']==='API'?String(node.data.configuration['apiProvider']??'api'):String(node.data.configuration['executorId']??'codex')}/>:null}{title}</strong></div><Button variant="ghost" type="button" className="inspector-icon-button" aria-label={pinned ? t("ui.unpin_inspector_660c46") : t("ui.pin_inspector_32a51a")} aria-pressed={pinned} onClick={() => editor.store.setState({ inspectorPinned: !pinned })}><Pin size={16} /></Button><Button variant="icon" type="button" className="inspector-icon-button" aria-label={t("ui.close_inspector_5ac712")} onClick={onClose}><X size={16} /></Button></header>
    <div className="canvas-inspector__body" key={`${projectId}:${id}:${multi ? "selection" : nodeType ?? "connection"}`} data-inspector-node-id={id}>
      {multi ? <>
        <p className="inspector-hint">{editable ? t("ui.arrange_the_selected_visual_items_1e8afe") : t("ui.switch_to_edit_mode_to_arrange_this_selection_8f61c3")}</p>
        <section className="inspector-section"><h3>{t("ui.align_b1b1b4")}</h3><div className="inspector-command-grid">{['left', 'center', 'right', 'top', 'middle', 'bottom'].map(value => <Button variant="secondary" type="button" key={value} disabled={!editable} onClick={() => editor.runCommand(`canvas.align.${value}`)}>{t("ui.align_value_4015b3", { value0: enumLabel(value) })}</Button>)}</div></section>
        <section className="inspector-section"><h3>{t("ui.distribute_b0585a")}</h3><div className="inspector-command-grid">{['horizontal', 'vertical'].map(value => <Button variant="secondary" type="button" key={value} disabled={!editable || ids.length < 3} onClick={() => editor.runCommand(`canvas.distribute.${value}`)}>{t("ui.distribute_value_519cc4", { value0: value })}</Button>)}</div></section>
        <Button variant="secondary" type="button" disabled={!editable || editor.structure.frames.some(frame => ids.includes(frame.id))} onClick={() => editor.runCommand('canvas.frame')}>{t("ui.group_selection_in_frame_a8a056")}</Button>
        <Button variant="destructive" actionIcon="remove" type="button" disabled={!editable || !editor.structure.nodes.some(item => ids.includes(item.id) && item.frameId)} onClick={() => editor.runCommand('canvas.detach')}>{t("ui.remove_from_frame_e2bd8f")}</Button>
        <Button variant="destructive" actionIcon="remove" type="button" disabled={!editable} onClick={() => editor.runCommand('canvas.remove')}>{t("ui.delete_selection_from_canvas_108874")}</Button>
      </> : edge ? <ConnectionSettings key={edge.id} projectId={projectId} edgeId={edge.id} /> : node ? <>
        <div className="inspector-summary"><StatusLabel value={runtime?.status ?? (node.type === 'nodus' ? node.data.operationalStatus : 'Visual group')} /><details className="inspector-technical"><summary>{t("ui.geometry_fa9da5")}</summary><dl className="inspector-properties"><dt>{t("ui.position_6d031a")}</dt><dd>{Math.round(node.position.x)}, {Math.round(node.position.y)}</dd><dt>{t("ui.size_1af851")}</dt><dd>{Math.round(node.width ?? 0)} {t("ui._8db71e")}{' '}{Math.round(node.height ?? 0)}</dd></dl></details></div>
        {node.type === 'nodus' ? <>
          <p className="inspector-hint">{productLabel(node.data.detail)}</p>
          {nodeType === 'BROWSER' ? <BrowserInspector key={`context:${node.id}`} embedded projectId={projectId} nodeId={node.id} onClose={onClose} /> : ['FILES', 'NOTE', 'DIAGRAM'].includes(nodeType ?? '') ? (!(nodeType === 'DIAGRAM' && spatial?.overlayActive) && <ContextInspector key={`context:${node.id}`} embedded handoffDestinations={destinations} onConnectionChanged={updateConnection} onExecute={execute} projectId={projectId} node={{ id: node.id, type: node.data.nodeType }} onClose={onClose} />) : <>
            <section className="inspector-section"><h3>{t("ui.execution_permissions_19b553")}</h3><p className="inspector-hint">{nodeType === 'TERMINAL' ? t("ui.local_execution_session_opening_this_inspector_does_not_star_1364c1") : t("ui.discussion_context_opening_this_inspector_does_not_dispatch__772247")}</p><InspectorSession projectId={projectId} sessionId={typeof node.data.configuration['agentSessionId']==='string'?node.data.configuration['agentSessionId']:null} executor={typeof node.data.configuration['executorId']==='string'?node.data.configuration['executorId']:typeof node.data.configuration['apiProvider']==='string'?node.data.configuration['apiProvider']:nodeType==='TERMINAL'?'shell':null}/><Button variant="secondary" onClick={()=>{onClose();spatial?.enterFocus(node.id)}}>{label('Open session controls','Abrir controles da sessão')}</Button></section>
            <ContextHandoff key={node.id} availableDestinations={destinations} onConnectionChanged={updateConnection} onExecute={execute} projectId={projectId} nodeId={node.id} />
          </>}
          {recommended&&(Number(node.width)<recommended.width||Number(node.height)<recommended.height)?<section className="inspector-section"><h3>{label('Comfortable size','Tamanho confortável')}</h3><p className="inspector-hint">{label('Recommended','Recomendado')}: {recommended.width} × {recommended.height}. {label('The position and content stay intact.','A posição e o conteúdo são preservados.')}</p>{sizePreview?<><div className="inspector-size-preview" aria-label={label('Recommended size preview','Prévia do tamanho recomendado')} style={{aspectRatio:recommended.width/recommended.height}}><span>{recommended.width} × {recommended.height}</span></div><Button variant="secondary" disabled={!editable} onClick={()=>{editor.perform(structure=>({...structure,nodes:structure.nodes.map(item=>item.id===node.id?{...item,size:{width:Math.max(item.size.width,recommended.width),height:Math.max(item.size.height,recommended.height)}}:item)}));setSizePreview(false)}}>{label('Apply recommended size','Aplicar tamanho recomendado')}</Button><Button variant="ghost" onClick={()=>setSizePreview(false)}>{label('Cancel','Cancelar')}</Button>{!editable?<p className="inspector-hint">{label('Switch to Edit mode to apply.','Entre no modo Editar para aplicar.')}</p>:null}</>:<Button variant="secondary" onClick={()=>setSizePreview(true)}>{label('Preview size','Prévia do tamanho')}</Button>}</section>:null}
          <NodeConnections key={`connections:${node.id}`} projectId={projectId} nodeId={node.id} flush={flush} />
        </> : <p className="inspector-hint">{t("ui.frame_groups_visual_items_move_and_resize_it_in_edit_mode_97351e")}</p>}
        <details className="inspector-section"><summary>{t("ui.metadata_9eddf5")}</summary><dl className="inspector-properties"><dt>{t("ui.node_id_692e6b")}</dt><dd>{node.id}</dd><dt>{t("ui.project_985959")}</dt><dd>{projectId}</dd></dl></details>
      </> : null}
    </div>
  </aside></>
}

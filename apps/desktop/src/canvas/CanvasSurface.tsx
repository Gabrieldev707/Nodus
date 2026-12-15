import { Button } from '../appearance/Button.js'
import { t, useLocale, getAdvancedMode } from '../i18n/i18n.js'
import { Background, BackgroundVariant, Controls, ReactFlow, SelectionMode, useStore, useViewport, type ReactFlowInstance, type Viewport } from '@xyflow/react'
import { memo, useCallback, useImperativeHandle, useMemo, useRef, useState, type PointerEvent, type Ref } from 'react'
import type { NodeType } from '@nodus/domain'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { canConnect, deleteConnection, saveConnection } from './connection-actions.js'
import { NodusNode } from './NodusNode.js'
import { CanvasFrame } from './CanvasFrame.js'
import { SemanticEdge } from './SemanticEdge.js'
import { useEditor, useEditorSlice } from './EditorContext.js'
import type { EditorNode } from './editor-store.js'
import type { NodusFlowEdge } from './canvas-model.js'
import { backgroundGridGap, backgroundDotSize } from './background-grid.js'
import { CanvasMinimap } from './CanvasMinimap.js'
import { NODUS_SOURCE_DRAG_TYPE, parseSourceDrag } from '../context/source-model.js'
import { useSpatialNavigation } from '../spatial/SpatialNavigation.js'
import { getCanvasFlow, setCanvasFlow } from './canvas-flow.js'
import { acquireConnectionTarget, connectionPreviewOcclusionRect, connectionPreviewPath, sameConnectionOcclusions } from './connection-gesture.js'
import { userMessage } from '../i18n/user-message.js'

const nodeTypes = { nodus: NodusNode, frame: CanvasFrame }
const edgeTypes = { semantic: SemanticEdge }
const proOptions = { hideAttribution: true }
const fitOptions = { padding: .22 }
const multiSelectKeys = ['Shift', 'Control', 'Meta']
const defaultViewport = { x: 0, y: 0, zoom: 1 }
type NodeActionsMenuHandle = { open: (nodeId: string) => void }
function Guides() {
  const guides = useEditorSlice(state => state.guides); const viewport = useViewport()
  return <div className="canvas-guides" aria-hidden="true">{guides.x !== undefined ? <i className="canvas-guide-x" style={{ left: guides.x * viewport.zoom + viewport.x }} /> : null}{guides.y !== undefined ? <i className="canvas-guide-y" style={{ top: guides.y * viewport.zoom + viewport.y }} /> : null}</div>
}
const BackgroundLayer = memo(function BackgroundLayer() {
  const preferences = useEditorSlice(state => state.preferences)
  const zoom = useStore(state => state.transform[2])
  const gap = backgroundGridGap(zoom)
  return <>{preferences.background !== 'PLAIN' ? <Background variant={preferences.background === 'GRID' ? BackgroundVariant.Lines : BackgroundVariant.Dots} gap={gap} size={backgroundDotSize(zoom)} style={{ opacity: preferences.intensity }} /> : null}{preferences.minimap ? <CanvasMinimap /> : null}<Guides /></>
})
/** Only this application component subscribes to whole geometry arrays. */
/** Textos de acessibilidade do React Flow no idioma da interface (o padrão da biblioteca é em inglês). */
const flowAriaLabels = () => ({
  'node.a11yDescription.default': t('canvas.a11y.nodeDefault'), 'node.a11yDescription.keyboardDisabled': t('canvas.a11y.nodeKeyboardDisabled'),
  'node.a11yDescription.ariaLiveMessage': ({ direction, x, y }: { direction: string; x: number; y: number }) => t('canvas.a11y.moved', { direction, x: Math.round(x), y: Math.round(y) }),
  'edge.a11yDescription.default': t('canvas.a11y.edgeDefault'), 'controls.ariaLabel': t('canvas.a11y.controls'), 'controls.zoomIn.ariaLabel': t('canvas.a11y.zoomIn'),
  'controls.zoomOut.ariaLabel': t('canvas.a11y.zoomOut'), 'controls.fitView.ariaLabel': t('canvas.a11y.fitView'), 'controls.interactive.ariaLabel': t('canvas.a11y.interactive'),
  'minimap.ariaLabel': t('canvas.a11y.minimap'), 'handle.ariaLabel': t('canvas.a11y.handle'),
})

export const CanvasSurface = memo(function CanvasSurface({ projectId, initialViewport, onViewport, onInspect, flush }: { projectId: string; initialViewport: Viewport | null; onViewport: (viewport: Viewport) => void; onInspect: (id: string | null) => void; flush: () => Promise<void> }) {
  useLocale()

  const editor = useEditor(); const nodes = useEditorSlice(state => state.nodes); const edges = useEditorSlice(state => state.edges); const editing = useEditorSlice(state => state.mode === 'EDIT')
  // Connections that belong to a flow (Path) stay fixed: the Path lists them, so moving one would break the flow.
  const reconnectableEdges = useMemo(() => edges.map(edge => ({ ...edge, reconnectable: editing && !edge.data?.connection?.contextPolicy?.pathId })), [edges, editing])
  const spatial = useSpatialNavigation()
  const surface = useRef<HTMLDivElement>(null)
  const connectMode = useEditorSlice(state => state.connectMode); const connectSource = useEditorSlice(state => state.connectSource); const connectDragging = useEditorSlice(state => state.connectDragging); const connectTarget = useEditorSlice(state => state.connectTarget)
  const [destination, setDestination] = useState<{ source: string; position: { x: number; y: number } } | null>(null)
  const [previewOcclusions, setPreviewOcclusions] = useState<readonly { x: number; y: number; width: number; height: number }[]>([])
  const [sourceDropStatus, setSourceDropStatus] = useState('')
  const menu = useRef<NodeActionsMenuHandle>(null)
  const pointerLine = useRef<SVGPathElement>(null)
  const sourceTerminal = useRef<SVGCircleElement>(null)
  const targetTerminal = useRef<SVGCircleElement>(null)
  const renders = useRef(0); renders.current++
  const callbacks = useRef({ onViewport, onInspect }); callbacks.current = { onViewport, onInspect }
  const onInit = useCallback((flow: ReactFlowInstance<EditorNode, NodusFlowEdge>) => { setCanvasFlow(editor, flow); editor.zoom = flow.getViewport().zoom }, [editor])
  // panOnScroll debounces onMoveEnd by 150 ms. A new click must never inherit
  // the preceding drag's marker while that end callback is still pending.
  const onMoveStart = useCallback(() => surface.current?.removeAttribute('data-panning'), [])
  const onMove = useCallback((event: unknown) => {
    // React Flow's pane.dragging starts on pointer-down, including plain clicks.
    // Suspend hit targets only after actual pointer travel, not wheel zoom/fit.
    if (event && typeof event === 'object' && 'type' in event && ['mousemove', 'pointermove', 'touchmove'].includes(String(event.type)) && !surface.current?.hasAttribute('data-panning')) surface.current?.setAttribute('data-panning', 'true')
  }, [])
  const onMoveEnd = useCallback((_event: unknown, viewport: Viewport) => { surface.current?.removeAttribute('data-panning'); editor.zoom = viewport.zoom; callbacks.current.onViewport(viewport) }, [editor])
  const onDrag = useCallback((_event: unknown, node: EditorNode) => editor.snap(node.id), [editor])
  const connect = useCallback(async (connection: { source: string; target: string }) => {
    if (!window.nodus || editor.store.getState().mode !== 'EDIT') return
    try {
      await saveConnection(editor, projectId, connection.source, connection.target, flush)
    } catch (cause) { editor.store.setState({ error: cause instanceof Error ? userMessage(cause) : t("ui.connection_could_not_be_saved_9c569c") }); editor.clearConnection() }
  }, [editor, projectId, flush])
  // Dragging an end of a connection onto another block moves it: the new connection is saved, then the old one removed.
  const reconnect = useCallback(async (old: NodusFlowEdge, next: { source: string | null; target: string | null }) => {
    if (!window.nodus || editor.store.getState().mode !== 'EDIT' || !next.source || !next.target || (next.source === old.source && next.target === old.target)) return
    try {
      await saveConnection(editor, projectId, next.source, next.target, flush)
      await deleteConnection(editor, projectId, old.id)
    } catch (cause) { editor.store.setState({ error: cause instanceof Error ? userMessage(cause) : t("ui.connection_could_not_be_saved_9c569c") }); editor.clearConnection() }
  }, [editor, projectId, flush])
  const onNodeClick = useCallback((_event: unknown, node: EditorNode) => {
    const state = editor.store.getState()
    if (state.connectMode && node.type === 'nodus') {
      if (!state.connectSource) editor.beginConnection(node.id, true)
      else void connect({ source: state.connectSource, target: node.id })
      return
    }
    callbacks.current.onInspect(node.id)
  }, [editor, connect])
  const onPaneClick = useCallback((event: { clientX: number; clientY: number }) => {
    const state = editor.store.getState(); const flow = getCanvasFlow(editor)
    if (state.connectMode && state.connectSource && flow) setDestination({ source: state.connectSource, position: flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }) })
    else callbacks.current.onInspect(null)
  }, [editor])
  const valid = useCallback((connection: { source: string; target: string }) => canConnect(editor, connection.source, connection.target), [editor])
  const onConnectionPointerMove = useCallback((event: PointerEvent<HTMLDivElement>) => {
    if (!connectDragging || !connectSource) return
    const node = editor.store.getState().nodes.find(node => node.id === connectSource); const flow = getCanvasFlow(editor); const surfaceElement = surface.current; const box = surfaceElement?.getBoundingClientRect()
    if (!node || !flow || !surfaceElement || !box) return
    const from = flow.flowToScreenPosition({ x: node.position.x + (node.width ?? 280), y: node.position.y + (node.height ?? 180) / 2 })
    const viewport = flow.getViewport()
    const acquired = acquireConnectionTarget({
      sourceId: connectSource,
      pointer: { x: event.clientX, y: event.clientY },
      nodes: editor.store.getState().nodes.flatMap(candidate => candidate.type === 'nodus' ? [{ id: candidate.id, position: candidate.position, size: { width: candidate.width ?? 280, height: candidate.height ?? 180 } }] : []),
      viewport: { x: viewport.x + box.left, y: viewport.y + box.top, zoom: viewport.zoom },
      radiusPx: 64,
      compatible: (source, target) => canConnect(editor, source, target),
    })
    const occlusions = [...surfaceElement.querySelectorAll('.react-flow__node-nodus')].map(element => connectionPreviewOcclusionRect(box, element.getBoundingClientRect()))
    setPreviewOcclusions(previous => sameConnectionOcclusions(previous, occlusions) ? previous : occlusions)
    if (editor.store.getState().connectTarget !== acquired?.id) editor.updateConnectionTarget(acquired?.id ?? null)
    if (pointerLine.current) {
      const to = acquired?.screenPoint ?? { x: event.clientX, y: event.clientY }
      const start = { x: from.x - box.left, y: from.y - box.top }; const end = { x: to.x - box.left, y: to.y - box.top }
      pointerLine.current.setAttribute('d', connectionPreviewPath(start, end, occlusions))
      sourceTerminal.current?.setAttribute('cx', String(start.x)); sourceTerminal.current?.setAttribute('cy', String(start.y))
      targetTerminal.current?.setAttribute('cx', String(end.x)); targetTerminal.current?.setAttribute('cy', String(end.y))
    }
  }, [editor, connectMode, connectDragging, connectSource])
  const cancelConnection = useCallback(() => {
    editor.clearConnection(); pointerLine.current?.setAttribute('d', ''); setPreviewOcclusions([]); setDestination(null)
  }, [editor])
  return <div ref={surface} className="canvas-flow-surface" data-render-count={renders.current} data-mode={editing ? 'EDIT' : 'VIEW'} data-source-drop-status={sourceDropStatus} onDragOver={event => { if (event.dataTransfer.types.includes(NODUS_SOURCE_DRAG_TYPE)) { event.preventDefault(); event.dataTransfer.dropEffect = 'copy' } }} onDrop={event => {
    const parsed = parseSourceDrag(event.dataTransfer.getData(NODUS_SOURCE_DRAG_TYPE), projectId)
    if (!parsed || !window.nodus) return
    event.preventDefault(); event.stopPropagation()
    void window.nodus.context.setSourceSelected(projectId, parsed.sourceId, true)
      .then(() => setSourceDropStatus(t("ui.source_value_selected_for_project_context_5cc34f", { value0: parsed.sourceId })))
      .catch(() => setSourceDropStatus(t("ui.source_drop_rejected_80d64c")))
  }} onKeyDown={event => {
    const state = editor.store.getState()
    if (event.key === 'Escape' && (state.connectMode || state.connectDragging)) { cancelConnection(); event.preventDefault(); event.stopPropagation() }
    if (event.key === 'Enter' && !event.ctrlKey && !event.metaKey && event.target instanceof HTMLElement && event.target.matches('.react-flow__node')) {
      const id = event.target.dataset['id']
      if (id) { event.preventDefault(); event.stopPropagation(); editor.store.setState({ selectedIds: [id] }); editor.onSelection([id]); callbacks.current.onInspect(id) }
    }
  }} onPointerCancel={() => { if (!editor.store.getState().connectMode) cancelConnection() }} onPointerMove={connectDragging && connectSource ? onConnectionPointerMove : undefined}>
    {!nodes.length ? <div className="canvas-empty"><strong>{t("ui.your_workspace_is_empty_ec6437")}</strong><span>{t("ui.switch_to_edit_and_add_a_node_14ae9a")}</span><div className="canvas-empty__actions"><Button variant="primary" type="button" onClick={() => window.dispatchEvent(new Event('nodus:start-builder'))}>{t('empty.startFlow')}</Button><Button variant="secondary" type="button" onClick={() => editor.setMode('EDIT')}>{t('empty.addNodes')}</Button></div></div> : null}
    <ReactFlow<EditorNode, NodusFlowEdge> nodes={nodes} edges={reconnectableEdges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} ariaLabelConfig={flowAriaLabels()} onInit={onInit}
      onNodesChange={editor.changes} onNodeDragStart={editor.beginGesture} onNodeDrag={onDrag} onNodeDragStop={editor.finishGesture}
      onConnect={connect} onReconnect={(old, next) => void reconnect(old, next)} isValidConnection={valid} connectionRadius={30} onNodeClick={onNodeClick} onPaneClick={onPaneClick}
      onNodeDoubleClick={(event, node) => { if (node.type === 'nodus' && !(event.target instanceof Element && event.target.closest('input,textarea,select,button,[contenteditable="true"],.xterm'))) spatial?.enterFocus(node.id) }}
      onEdgeClick={(_event, edge) => callbacks.current.onInspect(edge.id)}
      onSelectionEnd={() => { const id = editor.store.getState().selectedIds[0]; if (id) callbacks.current.onInspect(id) }}
      onNodeContextMenu={(event, node) => { event.preventDefault(); if (node.type === 'nodus') menu.current?.open(node.id) }}
      onConnectStart={(_event: unknown, parameters: { nodeId: string | null; handleType: string | null }) => { if (parameters.nodeId && parameters.handleType === 'source') editor.beginConnection(parameters.nodeId, false) }}
      onConnectEnd={(_event: unknown, state: { isValid: boolean | null }) => {
        const current = editor.store.getState(); const source = current.connectSource; const target = current.connectTarget
        if (!state.isValid && source && target) void connect({ source, target })
        else editor.clearConnection()
        setPreviewOcclusions([])
      }}
      defaultViewport={initialViewport ?? defaultViewport} onMoveStart={onMoveStart} onMove={onMove} onMoveEnd={onMoveEnd} fitView={!initialViewport} fitViewOptions={fitOptions}
      minZoom={.05} maxZoom={2.2} deleteKeyCode={null} proOptions={proOptions} nodesDraggable={editing} nodesConnectable={editing}
      selectionOnDrag={false} selectionMode={SelectionMode.Partial} multiSelectionKeyCode={multiSelectKeys} selectionKeyCode="Shift"
      panOnDrag panOnScroll zoomOnScroll={false} zoomOnPinch panActivationKeyCode="Space" preventScrolling
      onlyRenderVisibleElements>
      <BackgroundLayer />
      <Controls position="bottom-left" showInteractive={false} />
    </ReactFlow>
    {connectDragging ? <svg className="canvas-connect-line" data-acquired={connectTarget ? 'true' : 'false'} aria-hidden="true"><defs><mask id="connection-preview-mask" maskUnits="userSpaceOnUse"><rect width="100%" height="100%" fill="white" />{previewOcclusions.map((rect, index) => <rect fill="black" key={index} {...rect} />)}</mask></defs><path mask="url(#connection-preview-mask)" ref={pointerLine} /><circle className="canvas-connect-line__terminal canvas-connect-line__terminal--source" r="4" ref={sourceTerminal} /><circle className="canvas-connect-line__terminal canvas-connect-line__terminal--target" r="4" ref={targetTerminal} /></svg> : null}
    {connectMode ? <p className="canvas-connect-hint" role="status">{connectSource ? t("ui.choose_a_highlighted_destination_or_click_empty_canvas_to_cr_c95d84") : t("ui.choose_a_source_node_esc_cancels_d27eb6")}</p> : connectDragging ? <p className="canvas-connect-hint" role="status">{connectTarget ? t("ui.release_to_connect_1281b7") : t("ui.move_near_a_compatible_node_esc_cancels_ab74b7")}</p> : null}
    <NodeActionsMenu menuRef={menu} editor={editor} editing={editing} spatial={spatial} onInspect={id => callbacks.current.onInspect(id)} />
    {destination ? <DestinationDialog source={destination.source} projectId={projectId} position={destination.position} flush={flush} onClose={cancelConnection} /> : null}
  </div>
})

function NodeActionsMenu({ menuRef, editor, editing, spatial, onInspect }: { menuRef: Ref<NodeActionsMenuHandle>; editor: ReturnType<typeof useEditor>; editing: boolean; spatial: ReturnType<typeof useSpatialNavigation>; onInspect: (id: string) => void }) {
  useLocale()

  const [menuNode, setMenuNode] = useState<string | null>(null)
  useImperativeHandle(menuRef, () => ({ open: setMenuNode }), [])
  return menuNode ? <NavigationDialog size="S" family="canvas" title={t("ui.node_actions_b2830b")} onClose={() => setMenuNode(null)}><Button variant="secondary" type="button" onClick={() => { spatial?.enterFocus(menuNode); setMenuNode(null) }}>{t("ui.enter_focus_mode_196daf")}</Button><Button variant="secondary" type="button" onClick={() => { spatial?.openQuickLook(menuNode); setMenuNode(null) }}>{t("ui.quick_look_371e34")}</Button><Button variant="ghost" type="button" onClick={() => { spatial?.toggleFavorite(menuNode); setMenuNode(null) }}>{spatial?.isFavorite(menuNode) ? t("ui.remove_from_favorites_33fb0d") : t("ui.add_to_favorites_2461cf")}</Button><Button variant="secondary" type="button" onClick={() => { onInspect(menuNode); setMenuNode(null) }}>{t("ui.inspect_node_f1414b")}</Button><Button variant="secondary" actionIcon="connect" type="button" disabled={!editing} onClick={() => { editor.beginConnection(menuNode, true); setMenuNode(null) }}>{t("ui.connect_from_this_node_77e40b")}</Button></NavigationDialog> : null
}

function DestinationDialog({ source, projectId, position, flush, onClose }: { source: string; projectId: string; position: { x: number; y: number }; flush: () => Promise<void>; onClose: () => void }) {
  useLocale()

  const editor = useEditor(); const [target, setTarget] = useState(''); const [type, setType] = useState<NodeType>('NOTE'); const [pending, setPending] = useState(false); const [error, setError] = useState('')
  const available = editor.store.getState().nodes.filter(node => node.type === 'nodus' && canConnect(editor, source, node.id))
  const create = async (newNode: boolean) => {
    setPending(true); setError('')
    try {
      if (editor.store.getState().mode !== 'EDIT') throw new Error('Switch to Edit before connecting.')
      let id = target
      if (newNode) { id = crypto.randomUUID(); editor.perform(structure => ({ ...structure, nodes: [...structure.nodes, { id, type, position, size: { width: 320, height: 220 }, frameId: null }] })) }
      await saveConnection(editor, projectId, source, id, flush); onClose()
    } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.connection_failed_any_new_node_remains_available_on_canvas_15843c")) }
    finally { setPending(false) }
  }
  return <NavigationDialog size="M" family="settings" title={t("ui.choose_connection_destination_600df2")} onClose={() => { if (!pending) onClose() }}><p>{t("ui.connect_to_an_existing_node_or_create_a_destination_here_98ea30")}</p><label>{t("ui.existing_destination_2bb761")}<select aria-label={t("ui.existing_destination_2bb761")} value={target} disabled={pending} onChange={event => setTarget(event.target.value)}><option value="">{t("ui.choose_a_node_8e9aff")}</option>{available.map(node => { const same = available.filter(other => other.data.title === node.data.title); return <option value={node.id} key={node.id}>{node.data.title}{getAdvancedMode() ? ` · ${node.id.slice(0, 8)}` : same.length > 1 ? ` (${same.indexOf(node) + 1})` : ''}</option> })}</select></label><Button variant="primary" actionIcon="connect" type="button" disabled={!target || pending} onClick={() => void create(false)}>{t("ui.connect_existing_node_4e5c0d")}</Button><label>{t("ui.new_destination_type_af84eb")}<select aria-label={t("ui.new_destination_type_af84eb")} value={type} disabled={pending} onChange={event => setType(event.target.value as NodeType)}>{(['NOTE', 'CONVERSATION', 'TERMINAL', 'FILES', 'DIAGRAM', 'BROWSER'] as const).map(value => <option key={value} value={value}>{value.toLowerCase()}</option>)}</select></label><Button variant="primary" type="button" disabled={pending} onClick={() => void create(true)}>{t("ui.create_and_connect_2d267b")}</Button>{error ? <p role="alert">{error}</p> : null}</NavigationDialog>
}

import { Background, BackgroundVariant, Controls, ReactFlow, SelectionMode, useStore, useViewport, type ReactFlowInstance, type Viewport } from '@xyflow/react'
import { memo, useCallback, useRef } from 'react'
import { NodusNode } from './NodusNode.js'
import { CanvasFrame } from './CanvasFrame.js'
import { SemanticEdge } from './SemanticEdge.js'
import { useEditor, useEditorSlice } from './EditorContext.js'
import type { EditorNode } from './editor-store.js'
import type { NodusFlowEdge } from './canvas-model.js'
import { backgroundGridGap } from './background-grid.js'
import { CanvasMinimap } from './CanvasMinimap.js'

const nodeTypes = { nodus: NodusNode, frame: CanvasFrame }
const edgeTypes = { semantic: SemanticEdge }
const proOptions = { hideAttribution: true }
const fitOptions = { padding: .22 }
const panButtons = [1, 2]
const multiSelectKeys = ['Shift', 'Control', 'Meta']
const defaultViewport = { x: 0, y: 0, zoom: 1 }
const flowInstances = new WeakMap<object, ReactFlowInstance<EditorNode, NodusFlowEdge>>()
export const getCanvasFlow = (editor: object) => flowInstances.get(editor)
function Guides() {
  const guides = useEditorSlice(state => state.guides); const viewport = useViewport()
  return <div className="canvas-guides" aria-hidden="true">{guides.x !== undefined ? <i className="canvas-guide-x" style={{ left: guides.x * viewport.zoom + viewport.x }} /> : null}{guides.y !== undefined ? <i className="canvas-guide-y" style={{ top: guides.y * viewport.zoom + viewport.y }} /> : null}</div>
}
const BackgroundLayer = memo(function BackgroundLayer() {
  const preferences = useEditorSlice(state => state.preferences)
  const gap = useStore(state => backgroundGridGap(state.transform[2]))
  return <>{preferences.background !== 'PLAIN' ? <Background variant={preferences.background === 'GRID' ? BackgroundVariant.Lines : BackgroundVariant.Dots} gap={gap} size={1} style={{ opacity: preferences.intensity }} /> : null}{preferences.minimap ? <CanvasMinimap /> : null}<Guides /></>
})
/** Only this application component subscribes to whole geometry arrays. */
export const CanvasSurface = memo(function CanvasSurface({ projectId, initialViewport, onViewport, onInspect, flush }: { projectId: string; initialViewport: Viewport | null; onViewport: (viewport: Viewport) => void; onInspect: (id: string | null) => void; flush: () => Promise<void> }) {
  const editor = useEditor(); const nodes = useEditorSlice(state => state.nodes); const edges = useEditorSlice(state => state.edges); const editing = useEditorSlice(state => state.mode === 'EDIT')
  const renders = useRef(0); renders.current++
  const callbacks = useRef({ onViewport, onInspect }); callbacks.current = { onViewport, onInspect }
  const onInit = useCallback((flow: ReactFlowInstance<EditorNode, NodusFlowEdge>) => { flowInstances.set(editor, flow); editor.zoom = flow.getViewport().zoom }, [editor])
  const onMoveEnd = useCallback((_event: unknown, viewport: Viewport) => { editor.zoom = viewport.zoom; callbacks.current.onViewport(viewport) }, [editor])
  const onNodeClick = useCallback((_event: unknown, node: EditorNode) => callbacks.current.onInspect(node.type === 'nodus' ? node.id : null), [])
  const onPaneClick = useCallback(() => callbacks.current.onInspect(null), [])
  const onDrag = useCallback((_event: unknown, node: EditorNode) => editor.snap(node.id), [editor])
  const connect = useCallback(async (connection: { source: string; target: string }) => {
    if (!window.nodus || editor.store.getState().mode !== 'EDIT') return
    try {
      await flush()
      if (editor.store.getState().mode !== 'EDIT' || ![connection.source, connection.target].every(id => editor.structure.nodes.some(node => node.id === id))) return
      const edge = await window.nodus.canvas.createConnection({ projectId, sourceNodeId: connection.source, targetNodeId: connection.target })
      editor.addEdge({ id: edge.id, source: edge.sourceNodeId, target: edge.targetNodeId, type: 'semantic', data: { state: edge.state, direction: edge.direction } })
    } catch (cause) { editor.store.setState({ error: cause instanceof Error ? cause.message : 'Connection could not be saved' }) }
  }, [editor, projectId, flush])
  return <div className="canvas-flow-surface" data-render-count={renders.current} data-mode={editing ? 'EDIT' : 'VIEW'}>
    {!nodes.length ? <div className="canvas-empty"><strong>Your workspace is empty.</strong><span>Switch to Edit and add a node.</span></div> : null}
    <ReactFlow<EditorNode, NodusFlowEdge> nodes={nodes} edges={edges} nodeTypes={nodeTypes} edgeTypes={edgeTypes} onInit={onInit}
      onNodesChange={editor.changes} onNodeDragStart={editor.beginGesture} onNodeDrag={onDrag} onNodeDragStop={editor.finishGesture}
      onConnect={connect} onNodeClick={onNodeClick} onPaneClick={onPaneClick}
      defaultViewport={initialViewport ?? defaultViewport} onMoveEnd={onMoveEnd} fitView={!initialViewport} fitViewOptions={fitOptions}
      minZoom={.05} maxZoom={2.2} deleteKeyCode={null} proOptions={proOptions} nodesDraggable={editing} nodesConnectable={editing}
      selectionOnDrag={editing} selectionMode={SelectionMode.Partial} multiSelectionKeyCode={multiSelectKeys} selectionKeyCode="Shift"
      panOnDrag={editing ? panButtons : true} panOnScroll zoomOnScroll={false} zoomOnPinch panActivationKeyCode="Space" preventScrolling
      onlyRenderVisibleElements>
      <BackgroundLayer />
      <Controls position="bottom-left" showInteractive={false} />
    </ReactFlow>
  </div>
})

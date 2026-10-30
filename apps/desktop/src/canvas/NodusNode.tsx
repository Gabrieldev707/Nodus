import { nodeDisplayTitle } from '../i18n/built-in-titles.js'
import { t, useLocale, enumLabel } from '../i18n/i18n.js'
import { Handle, NodeResizer, Position, type NodeProps } from '@xyflow/react'
import { memo, useRef } from 'react'
import { useStore } from 'zustand'
import { NODE_MIN_SIZE } from '@nodus/domain/canvas-constants'

import { Bot } from 'lucide-react'
import { ExecutorGlyph, NodeTypeIcon } from '../icons.js'
import { StatusLabel } from '../appearance/StatusLabel.js'
import type { NodusFlowNode, NodusNodeData } from './canvas-model.js'
import { runtimeStatus } from './canvas-model.js'
import { useEditor, useEditorSlice } from './EditorContext.js'
import { NodeVisualSurface } from './NodeVisualSurface.js'
import { canConnect } from './connection-actions.js'

export const NodusNode = memo(function NodusNode(props: NodeProps<NodusFlowNode>) {
  const locale=useLocale()

  const { id, selected } = props; const data = props.data as NodusNodeData
  const editor = useEditor()
  const editing = useEditorSlice(state => state.mode === 'EDIT')
  // Interactive content (conversation, terminal, editors) stops React Flow from selecting the block; a press anywhere
  // inside it still makes it the selection, so Focus, Inspector and shortcuts act on the block being used.
  const selectOnInteract = () => { if (!selected && !editor.store.getState().selectedIds.includes(id)) editor.changes(editor.store.getState().nodes.map(node => ({ id: node.id, type: 'select' as const, selected: node.id === id }))) }
  const emphasis = useEditorSlice(state => !state.focusedPathIds?.length || state.focusedPathIds.includes(id) ? 1 : state.edges.some(edge => edge.source === id && state.focusedPathIds?.includes(edge.target) || edge.target === id && state.focusedPathIds?.includes(edge.source)) ? .65 : .25)
  const runtime = useStore(editor.runtime, state => state[id])
  const compatible = useEditorSlice(state => Boolean(state.connectDragging && state.connectSource && canConnect(editor, state.connectSource, id)))
  const acquired = useEditorSlice(state => state.connectTarget === id)
  const destinationKey = useEditorSlice(state => state.edges.filter(edge => edge.source === id || edge.data?.direction === 'BIDIRECTIONAL' && edge.target === id).map(edge => edge.source === id ? edge.target : edge.source).sort().join('|'))
  const destinations = destinationKey ? destinationKey.split('|').map(destinationId => editor.store.getState().nodes.find(node => node.id === destinationId)).filter(node => node?.type === 'nodus').map(node => ({ id: node!.id, type: node!.data.nodeType, title: node!.data.title })) : []
  const status = runtime ? runtimeStatus(runtime.status) : data.operationalStatus
  const setup=data.configuration['canvasAgentSetup']===true&&!data.configuration['agentSessionId']
  const agent=setup?'SETUP':data.configuration['canvasAgentKind']
  const renders = useRef(0); renders.current++
  return (
    <article className={`canvas-node canvas-node--${status.toLowerCase()}${compatible ? ' is-connect-target' : ''}${acquired ? ' is-connect-acquired' : ''}${editing && selected ? ' is-connect-ready' : ''}`} aria-label={t("ui.value_node_7c57fa", { value0: nodeDisplayTitle(data) })} data-node-type={data.nodeType.toLowerCase()} data-canvas-agent={agent as string|undefined} data-path-color={typeof data.configuration['pathColor'] === 'string' ? data.configuration['pathColor'] : undefined} style={{ opacity: emphasis }} data-render-count={renders.current} onPointerDownCapture={selectOnInteract}>
      <NodeResizer
        color="var(--border-strong)"
        isVisible={selected && editing}
        minWidth={agent==='CLI'||setup?620:data.nodeType==='TERMINAL'?520:data.nodeType==='NOTE'?300:NODE_MIN_SIZE[data.nodeType].width}
        minHeight={agent==='CLI'||setup?440:data.nodeType==='TERMINAL'?360:data.nodeType==='NOTE'?220:NODE_MIN_SIZE[data.nodeType].height}
        onResizeStart={editor.beginGesture}
        onResizeEnd={editor.finishGesture}
      />
      <Handle className="canvas-handle canvas-handle--target" aria-hidden="true" tabIndex={-1} type="target" position={Position.Left} />
      <header className="canvas-node__header">
        <span className="canvas-node__icon">{setup?<Bot size={16}/>:agent?<ExecutorGlyph executor={agent==='API'?'api':data.configuration['executorId']==='claude'?'claude':'codex'}/>:<NodeTypeIcon type={data.nodeType} />}</span>
        <strong>{nodeDisplayTitle(data)}</strong>
        <span className="canvas-node__type">{agent?(agent==='API'?'API':locale==='pt-BR'?'Agente':'Agent'):enumLabel(data.nodeType)}</span>
      </header>
      <NodeVisualSurface nodeSize={{width:props.width ?? 0,height:props.height ?? 0}} data={data} destinations={destinations} id={id} selected={selected} status={status} />
      <footer>
        {setup?<span>{locale==='pt-BR'?'Escolha um agente':'Choose an agent'}</span>:agent==='CLI'?<span>{locale==='pt-BR'?'Sessão de agente':'Agent session'}</span>:<StatusLabel value={runtime?.status ?? status} />}
        {selected ? <span className="canvas-node__selected">{t("ui.selected_57fd7a")}</span> : null}
      </footer>
      <Handle className="canvas-handle canvas-handle--source" aria-hidden="true" tabIndex={-1} type="source" position={Position.Right} />
    </article>
  )
})

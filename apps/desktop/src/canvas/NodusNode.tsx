import { Handle, NodeResizer, Position, type NodeProps } from '@xyflow/react'
import { memo, useRef } from 'react'
import { useStore } from 'zustand'
import { NODE_MIN_SIZE } from '@nodus/domain/canvas-constants'

import { NodeTypeIcon } from '../icons.js'
import type { NodusFlowNode } from './canvas-model.js'
import { runtimeStatus } from './canvas-model.js'
import { useEditor, useEditorSlice } from './EditorContext.js'

export const NodusNode = memo(function NodusNode({ id, data, selected }: NodeProps<NodusFlowNode>) {
  const editor = useEditor()
  const editing = useEditorSlice(state => state.mode === 'EDIT')
  const runtime = useStore(editor.runtime, state => state[id])
  const status = runtime ? runtimeStatus(runtime.status) : data.operationalStatus
  const renders = useRef(0); renders.current++
  return (
    <article className={`canvas-node canvas-node--${status.toLowerCase()}`} aria-label={`${data.title} node`} data-render-count={renders.current}>
      <NodeResizer
        color="var(--border-strong)"
        isVisible={selected && editing}
        minWidth={NODE_MIN_SIZE[data.nodeType].width}
        minHeight={NODE_MIN_SIZE[data.nodeType].height}
        onResizeStart={editor.beginGesture}
        onResizeEnd={editor.finishGesture}
      />
      <Handle className="canvas-handle canvas-handle--target" type="target" position={Position.Left} />
      <header className="canvas-node__header">
        <span className="canvas-node__icon"><NodeTypeIcon type={data.nodeType} /></span>
        <strong>{data.title}</strong>
        <span className="canvas-node__type">{data.nodeType.toLowerCase()}</span>
      </header>
      <p>{data.detail}</p>
      <footer>
        <span className="status-mark" aria-hidden="true" />
        <span>{runtime?.status.toLowerCase() ?? status.toLowerCase()}</span>
        {selected ? <span className="canvas-node__selected">Selected</span> : null}
      </footer>
      <Handle className="canvas-handle canvas-handle--source" type="source" position={Position.Right} />
    </article>
  )
})

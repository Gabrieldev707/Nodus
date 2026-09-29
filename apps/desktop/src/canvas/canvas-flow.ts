import type { ReactFlowInstance } from '@xyflow/react'
import type { NodusFlowEdge } from './canvas-model.js'
import type { EditorNode } from './editor-store.js'

const flowInstances = new WeakMap<object, ReactFlowInstance<EditorNode, NodusFlowEdge>>()
export const getCanvasFlow = (editor: object) => flowInstances.get(editor)
export const setCanvasFlow = (editor: object, flow: ReactFlowInstance<EditorNode, NodusFlowEdge>) => flowInstances.set(editor, flow)

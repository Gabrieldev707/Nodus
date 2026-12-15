import { t, getAdvancedMode, type MessageKey } from '../i18n/i18n.js'

// Rótulos de seta em português simples; o modo avançado mostra o nome técnico original.
const edgeText = (group: 'relation' | 'edgeState', value: string): string => {
  const key = `${group}.${value.toUpperCase()}` as MessageKey
  return getAdvancedMode() ? value.toLowerCase() : t(key) === key ? value.toLowerCase() : t(key)
}
import { BaseEdge, EdgeLabelRenderer, getBezierPath, getStraightPath, getSmoothStepPath, type EdgeProps } from '@xyflow/react'
import { memo, useRef } from 'react'

import type { NodusFlowEdge } from './canvas-model.js'
import { handoffMotionMs } from '../../electron/shared/theme-palette.js'
import { useEditorSlice } from './EditorContext.js'

export const SemanticEdge = memo(function SemanticEdge({
  id, source, target, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, markerEnd, selected,
}: EdgeProps<NodusFlowEdge>) {
  const routing = data?.connection?.contextPolicy['routing'] ?? 'SMOOTH'
  const semantic = data?.connection?.contextPolicy['semantic']
  const pathColor = data?.connection?.contextPolicy['pathColor']
  const emphasis = useEditorSlice(state => !state.focusedPathIds?.length || state.focusedPathIds.includes(source) && state.focusedPathIds.includes(target) ? 1 : state.focusedPathIds.includes(source) || state.focusedPathIds.includes(target) ? .65 : .25)
  const route = routing === 'STRAIGHT' ? getStraightPath : routing === 'STEP' ? getSmoothStepPath : getBezierPath
  const [path, labelX, labelY] = route({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition })
  const state = data?.state ?? 'IDLE'
  const active = state === 'HANDOFF' || state === 'RESULT'
  const renders = useRef(0); renders.current++
  return (
    <g data-render-count={renders.current} data-path-color={typeof pathColor === 'string' ? pathColor : undefined} data-relationship={typeof semantic === 'string' ? semantic : undefined} style={{ opacity: emphasis }} aria-label={typeof semantic === 'string' ? t("ui.value_relationship_no_automatic_execution_38f6c7", { value0: edgeText('relation', semantic) }) : undefined} className={`semantic-edge semantic-edge--${state.toLowerCase()}${selected ? ' is-selected' : ''}`}>
      <BaseEdge id={id} path={path} {...(markerEnd === undefined ? {} : { markerEnd })} />
      {active ? (
        <circle className="semantic-edge__pulse" r="3.5">
          <animateMotion dur={`${handoffMotionMs}ms`} path={path} keyPoints={state === 'RESULT' ? '1;0' : '0;1'} keyTimes="0;1" fill="freeze" />
        </circle>
      ) : null}
      {state !== 'IDLE' || typeof semantic === 'string' ? (
        <EdgeLabelRenderer>
          <span className="semantic-edge__label" style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}>
            {state !== 'IDLE' ? edgeText('edgeState', state) : edgeText('relation', String(semantic))}
          </span>
        </EdgeLabelRenderer>
      ) : null}
    </g>
  )
})

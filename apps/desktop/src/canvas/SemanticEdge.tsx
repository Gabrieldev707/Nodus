import { BaseEdge, EdgeLabelRenderer, getBezierPath, getStraightPath, getSmoothStepPath, type EdgeProps } from '@xyflow/react'
import { memo, useRef } from 'react'

import type { NodusFlowEdge } from './canvas-model.js'
import { handoffMotionMs } from '../../electron/shared/theme-palette.js'

export const SemanticEdge = memo(function SemanticEdge({
  id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, markerEnd, selected,
}: EdgeProps<NodusFlowEdge>) {
  const routing = data?.connection?.contextPolicy['routing'] ?? 'SMOOTH'
  const route = routing === 'STRAIGHT' ? getStraightPath : routing === 'STEP' ? getSmoothStepPath : getBezierPath
  const [path, labelX, labelY] = route({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition })
  const state = data?.state ?? 'IDLE'
  const active = state === 'HANDOFF' || state === 'RESULT'
  const renders = useRef(0); renders.current++
  return (
    <g data-render-count={renders.current} className={`semantic-edge semantic-edge--${state.toLowerCase()}${selected ? ' is-selected' : ''}`}>
      <BaseEdge id={id} path={path} {...(markerEnd === undefined ? {} : { markerEnd })} />
      {active ? (
        <circle className="semantic-edge__pulse" r="3.5">
          <animateMotion dur={`${handoffMotionMs}ms`} path={path} keyPoints={state === 'RESULT' ? '1;0' : '0;1'} keyTimes="0;1" fill="freeze" />
        </circle>
      ) : null}
      {state !== 'IDLE' ? (
        <EdgeLabelRenderer>
          <span className="semantic-edge__label" style={{ transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)` }}>
            {state.toLowerCase()}
          </span>
        </EdgeLabelRenderer>
      ) : null}
    </g>
  )
})

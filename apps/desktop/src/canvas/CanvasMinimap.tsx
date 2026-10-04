import { MiniMap, useReactFlow } from '@xyflow/react'
import { memo, useCallback, type KeyboardEvent } from 'react'
import { useEditorSlice } from './EditorContext.js'

const style = { position: 'static' as const, margin: 0, width: 180, height: 120 }
/** The overview is a keyboard-owned control, never a structural nudge target. */
export const CanvasMinimap = memo(function CanvasMinimap() {
  const flow = useReactFlow()
  const focused = useEditorSlice(state => state.focusedPathIds)
  const onKeyDown = useCallback((event: KeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const step = event.shiftKey ? 100 : 40
    const viewport = flow.getViewport()
    const x = event.key === 'ArrowLeft' ? step : event.key === 'ArrowRight' ? -step : 0
    const y = event.key === 'ArrowUp' ? step : event.key === 'ArrowDown' ? -step : 0
    if (!x && !y) return
    event.preventDefault(); event.stopPropagation()
    void flow.setViewport({ ...viewport, x: viewport.x + x, y: viewport.y + y }, { duration: 0 })
  }, [flow])
  return <div className="canvas-minimap-region" data-canvas-keyboard-owner tabIndex={0} role="group" aria-label="Canvas minimap controls" title="Overview · arrow keys pan" onKeyDown={onKeyDown}><MiniMap className="canvas-minimap" style={style} nodeClassName={node => focused?.length && !focused.includes(node.id) ? 'path-unrelated' : ''} pannable zoomable ariaLabel="Canvas overview minimap" /></div>
})

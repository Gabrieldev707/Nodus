export type InspectorPresentationMode = 'WIDE' | 'MEDIUM' | 'NARROW' | 'COMPACT'

export interface InspectorPresentation {
  readonly mode: InspectorPresentationMode
  readonly width: number
  readonly reservesCanvas: boolean
  readonly minWidth: number
  readonly maxWidth: number
}

const inspectorThresholds = Object.freeze({
  wide: 1_300,
  dock: 960,
  overlay: 480,
})
export const MIN_PRACTICAL_CANVAS_WIDTH = 560

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value))
}

export function inspectorPresentation(workspaceWidth: number, requestedWidth: number): InspectorPresentation {
  const workspace = Number.isFinite(workspaceWidth) ? Math.max(0, workspaceWidth) : 0
  const requested = Number.isFinite(requestedWidth) ? requestedWidth : 340
  if (workspace >= inspectorThresholds.wide) return { mode: 'WIDE', width: clamp(requested, 320, 440), reservesCanvas: true, minWidth: 320, maxWidth: 440 }
  if (workspace >= inspectorThresholds.dock) {
    const maxWidth = Math.min(440, workspace - MIN_PRACTICAL_CANVAS_WIDTH)
    return { mode: 'MEDIUM', width: clamp(requested, 300, maxWidth), reservesCanvas: true, minWidth: 300, maxWidth }
  }
  if (workspace >= inspectorThresholds.overlay) {
    const maxWidth = Math.min(440, workspace - 24)
    return { mode: 'NARROW', width: clamp(requested, 300, maxWidth), reservesCanvas: false, minWidth: 300, maxWidth }
  }
  return { mode: 'COMPACT', width: workspace, reservesCanvas: false, minWidth: workspace, maxWidth: workspace }
}

/** Current explicit selection takes precedence over a remembered Inspector. */
export function inspectorTarget(selectedIds: readonly string[], lastId: string | null, validIds: readonly string[]): string | null {
  const valid = new Set(validIds)
  return selectedIds.find(id => valid.has(id)) ?? (lastId && valid.has(lastId) ? lastId : null)
}

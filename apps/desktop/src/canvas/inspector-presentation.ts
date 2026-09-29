export type InspectorPresentationMode = 'WIDE' | 'MEDIUM' | 'NARROW' | 'COMPACT'

export interface InspectorPresentation {
  readonly mode: InspectorPresentationMode
  readonly width: number
  readonly reservesCanvas: boolean
}

const inspectorThresholds = Object.freeze({
  wide: 1_300,
  medium: 1_080,
  narrow: 920,
})

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value))
}

export function inspectorPresentation(workspaceWidth: number, requestedWidth: number): InspectorPresentation {
  if (workspaceWidth >= inspectorThresholds.wide) return { mode: 'WIDE', width: clamp(requestedWidth, 320, 440), reservesCanvas: true }
  if (workspaceWidth >= inspectorThresholds.medium) return { mode: 'MEDIUM', width: clamp(requestedWidth, 300, 420), reservesCanvas: true }
  if (workspaceWidth >= inspectorThresholds.narrow) return { mode: 'NARROW', width: Math.min(340, workspaceWidth - 24), reservesCanvas: false }
  return { mode: 'COMPACT', width: workspaceWidth, reservesCanvas: false }
}

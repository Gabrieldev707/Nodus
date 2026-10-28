import type {DiagramElementKind} from '@nodus/domain'

/** Presentation bounds only; never changes saved shape geometry or label content. */
export function diagramLabelBox(kind: DiagramElementKind, width: number, height: number) {
  const inset = kind === 'DIAMOND' || kind === 'DECISION' ? .25 : kind === 'ELLIPSE' ? .15 : null
  const x = inset === null ? Math.min(10, width / 4) : width * inset
  const y = inset === null ? Math.min(6, height / 4) : height * inset
  const boxWidth = Math.max(1, width - 2 * x), boxHeight = Math.max(1, height - 2 * y)
  return {x, y, width: boxWidth, height: boxHeight, lines: Math.max(1, Math.floor(boxHeight / (13 * 1.35)))}
}
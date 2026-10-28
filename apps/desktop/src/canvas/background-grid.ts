/** Coarsen only the visual grid at overview; spatial geometry/snapping are unchanged. */
export function backgroundGridGap(zoom: number): number {
  const scale = Math.max(.05, zoom)
  return 24 * 2 ** Math.max(0, Math.ceil(Math.log2(12 / (24 * scale))))
}

/** React Flow scales dot size by zoom; keep a subtle paper dot readable at overview. */
export function backgroundDotSize(zoom: number): number {
  return 1 / Math.max(.05, zoom)
}

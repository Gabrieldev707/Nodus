/** Coarsen only the visual grid at overview; spatial geometry/snapping are unchanged. */
export function backgroundGridGap(zoom: number): number {
  const scale = Math.max(.05, zoom)
  return 24 * 2 ** Math.max(0, Math.ceil(Math.log2(12 / (24 * scale))))
}

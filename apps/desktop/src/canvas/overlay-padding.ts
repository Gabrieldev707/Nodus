// Espaço livre do Canvas para enquadrar blocos sem que painéis flutuantes os cubram (ROADMAP 14a).
export interface Box { readonly top: number; readonly right: number; readonly bottom: number; readonly left: number }
export interface Clearance { readonly top: number; readonly right: number; readonly bottom: number; readonly left: number }

const MARGIN = 16, EDGE = 48, MINIMUM_SHARE = .3

/**
 * `bars`: barras do topo e do rodapé (sempre reservam espaço). `panel`: painel alto ancorado num canto (fluxo);
 * ele pode ser desviado pela esquerda ou por baixo — escolhemos o lado que deixa MAIS área livre.
 * Retorna afastamentos em pixels a partir das bordas do Canvas.
 */
export function computeClearance(canvas: Box, topBars: readonly Box[], bottomBars: readonly Box[], panel: Box | null): Clearance {
  const width = canvas.right - canvas.left, height = canvas.bottom - canvas.top
  const top = Math.max(0, ...topBars.map(box => box.bottom - canvas.top + MARGIN))
  const bottomBar = Math.max(0, ...bottomBars.map(box => canvas.bottom - box.top + MARGIN))
  const base = { top, right: EDGE, bottom: Math.max(EDGE, bottomBar), left: EDGE }
  if (!panel) return base
  const area = (value: Clearance) => Math.max(0, width - value.left - value.right) * Math.max(0, height - value.top - value.bottom)
  const byBottom = { ...base, bottom: Math.max(base.bottom, canvas.bottom - panel.top + MARGIN) }
  const byLeft = { ...base, left: Math.max(base.left, panel.right - canvas.left + MARGIN) }
  const best = area(byLeft) > area(byBottom) ? byLeft : byBottom
  // Painel enorme: melhor deixar cobrir um pouco do que não sobrar espaço nenhum.
  return area(best) < width * height * MINIMUM_SHARE ? base : best
}

const rects = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)].filter(element => element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden').map(element => element.getBoundingClientRect())

/** Afastamento atual em CSS (`px`) para `fitView({ padding })`, lendo os painéis realmente visíveis. */
export function clearOfOverlays() {
  const canvas = document.querySelector('.navigation-canvas')?.getBoundingClientRect()
  if (!canvas) return 0.4
  const value = computeClearance(canvas, rects('.canvas-mode-tools, .canvas-connection-tools, .path-controls, .canvas-spatial-tools'), rects('.canvas-toolbar'), rects('.flow-run')[0] ?? null)
  return { top: `${Math.round(value.top)}px`, bottom: `${Math.round(value.bottom)}px`, left: `${Math.round(value.left)}px`, right: `${Math.round(value.right)}px` } as const
}

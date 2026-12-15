import { describe, expect, it } from 'vitest'
import { computeClearance, type Box } from './overlay-padding.js'

const box = (left: number, top: number, right: number, bottom: number): Box => ({ left, top, right, bottom })
// Medidas do print da auditoria (1440×920): Canvas à direita da barra lateral, painel do fluxo no canto inferior esquerdo.
const canvas = box(232, 146, 1440, 920)
const pathBar = box(248, 247, 1115, 366), dock = box(416, 852, 1256, 904), flow = box(289, 482, 748, 825)

describe('espaço livre do Canvas', () => {
  it('sem painel de fluxo só reserva topo e dock', () => {
    const value = computeClearance(canvas, [pathBar], [dock], null)
    expect(value.top).toBe(366 - 146 + 16); expect(value.bottom).toBe(920 - 852 + 16); expect(value.left).toBe(48)
  })
  it('painel alto desvia pela esquerda e não por baixo, deixando o bloco fora do painel', () => {
    const value = computeClearance(canvas, [pathBar], [dock], flow)
    expect(value.left).toBe(748 - 232 + 16)
    // a área livre resultante não encosta no painel
    const free = box(canvas.left + value.left, canvas.top + value.top, canvas.right - value.right, canvas.bottom - value.bottom)
    expect(free.left).toBeGreaterThanOrEqual(flow.right)
    expect((free.right - free.left) * (free.bottom - free.top)).toBeGreaterThan(200_000)
  })
  it('painel baixo e largo desvia por baixo', () => {
    const wide = box(250, 760, 1300, 840)
    const value = computeClearance(canvas, [], [dock], wide)
    expect(value.bottom).toBe(920 - 760 + 16); expect(value.left).toBe(48)
  })
  it('janela pequena: se nenhum desvio deixa espaço útil, não sobra padding impossível', () => {
    const small = box(232, 146, 960, 640)
    const value = computeClearance(small, [box(240, 150, 900, 330)], [box(300, 580, 800, 620)], box(240, 250, 700, 600))
    const freeArea = Math.max(0, 960 - 232 - value.left - value.right) * Math.max(0, 640 - 146 - value.top - value.bottom)
    expect(freeArea).toBeGreaterThan(0)
  })
})

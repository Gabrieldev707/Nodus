import { describe, expect, it } from 'vitest'
import type { CanvasStructure } from '@nodus/domain'
import { vacantNodePosition, alignItems, assignFrame, createFrame, distributeItems, moveItems, removeItems, resizeItem, snapPosition, StructuralHistory } from './structure-commands.js'

const fixture = (): CanvasStructure => ({ nodes: [0, 1, 2].map(index => ({ id: `n${index}`, type: 'NOTE', position: { x: index * 400, y: index * 70 }, size: { width: 280, height: 180 }, frameId: null })), frames: [], preferences: { background: 'DOTS', intensity: .35, minimap: true, snap: true } })
describe('EV3 spatial commands', () => {
  it('moves frame children exactly once even when children are selected', () => {
    const grouped = createFrame(fixture(), ['n0', 'n1'], 'f', 'Context')
    const moved = moveItems(grouped, ['f', 'n0'], { x: 30, y: 40 })
    expect(moved.nodes[0]!.position).toEqual({ x: 30, y: 40 })
    expect(moved.nodes[1]!.position).toEqual({ x: 430, y: 110 })
    expect(moved.nodes[2]).toBe(grouped.nodes[2])
    expect(moved.frames[0]!.position.x).toBe(grouped.frames[0]!.position.x + 30)
  })
  it('frame removal detaches children preserving world position; rejects nesting', () => {
    const grouped = createFrame(fixture(), ['n0'], 'f', 'Context')
    expect(() => assignFrame(grouped, ['f'], 'f')).toThrow()
    const removed = removeItems(grouped, ['f'])
    expect(removed.nodes).toHaveLength(3)
    expect(removed.nodes[0]!.frameId).toBeNull()
    expect(removed.nodes[0]!.position).toEqual(grouped.nodes[0]!.position)
    expect(removed.frames).toHaveLength(0)
  })
  it('membership changes and deletion are reversible without content/runtime state', () => {
    const history = new StructuralHistory(fixture(), 3)
    history.commit(createFrame(history.current, ['n0'], 'f', 'Context'))
    history.commit(assignFrame(history.current, ['n1'], 'f'))
    history.commit(removeItems(history.current, ['n0']))
    expect(history.current.nodes).toHaveLength(2)
    expect(history.undo().nodes[0]!.id).toBe('n0')
    expect(history.undo().nodes[1]!.frameId).toBeNull()
    expect(history.redo().nodes[1]!.frameId).toBe('f')
    history.commit(assignFrame(history.current, ['n0'], null))
    expect(history.canRedo).toBe(false)
    expect('runtime' in history.current).toBe(false)
  })
  it('history is bounded, skips no-ops and invalidates redo only on actual edits', () => {
    const history = new StructuralHistory(fixture(), 2)
    history.commit(history.current)
    expect(history.canUndo).toBe(false)
    for (let i = 0; i < 4; i++) history.commit(moveItems(history.current, ['n0'], { x: 1, y: 0 }))
    history.undo(); history.undo(); history.undo()
    expect(history.current.nodes[0]!.position.x).toBe(2)
  })
  it('resize is free above per-type minimum; align/distribute preserve frame membership', () => {
    const initial = fixture()
    expect(resizeItem(initial, 'n0', { width: 4000, height: 2500 }).nodes[0]!.size.width).toBe(4000)
    expect(resizeItem(initial, 'n0', { width: 1, height: 1 }).nodes[0]!.size).toEqual({ width: 220, height: 120 })
    const aligned = alignItems(initial, ['n0', 'n1', 'n2'], 'top')
    expect(aligned.nodes.map(node => node.position.y)).toEqual([0, 0, 0])
    const uneven = moveItems(initial, ['n1'], { x: -150, y: 0 })
    expect(distributeItems(uneven, ['n0', 'n1', 'n2'], 'horizontal').nodes[1]!.position.x).toBe(400)
  })
  it('snap uses screen-scaled threshold and provides semantic guide coordinates', () => {
    const snapped = snapPosition(fixture(), 'n0', { x: 395, y: 900 }, 1)
    expect(snapped.position.x).toBe(400)
    expect(snapped.guides.x).toBe(400)
    expect(snapPosition(fixture(), 'n0', { x: 390, y: 900 }, 2).guides.x).toBeUndefined()
  })
  it('scans large snap candidates without a quadratic walk over structure nodes', () => {
    const initial = fixture()
    const nodes = Array.from({ length: 320 }, (_, index) => ({ ...initial.nodes[0]!, id: `n${index}`, position: { x: index * 400, y: index * 70 } }))
    let elementReads = 0
    const structure: CanvasStructure = { ...initial, nodes: new Proxy(nodes, { get(target, key, receiver) {
      if (typeof key === 'string' && /^\d+$/.test(key)) elementReads++
      return Reflect.get(target, key, receiver)
    } }) }
    expect(snapPosition(structure, 'n0', { x: 395, y: 900 }, 1).position.x).toBe(400)
    expect(elementReads).toBeLessThan(5000)
  })
  it('membership expands spatial containment and frame resize cannot hide children', () => {
    const grouped = assignFrame(createFrame(fixture(), ['n0'], 'f', 'Context'), ['n2'], 'f')
    const frame = grouped.frames[0]!
    expect(frame.position.x + frame.size.width).toBeGreaterThanOrEqual(1080)
    const resized = resizeItem(grouped, 'f', { width: 320, height: 220 })
    expect(resized.frames[0]!.position.x + resized.frames[0]!.size.width).toBeGreaterThanOrEqual(1080)
    expect(resized.nodes[2]!.position).toEqual(fixture().nodes[2]!.position)
  })
})

describe('RC sequential node placement', () => {
  it('keeps repeated additions clear of nodes and frames without moving existing items', () => {
    let structure = createFrame(fixture(), ['n0','n1'], 'f', 'Context')
    const existing = JSON.stringify(structure)
    const initial = structure
    const size = {width:320,height:220}
    for (let i=0;i<12;i++) {
      const position = vacantNodePosition(structure,{x:100,y:100},size)
      expect(vacantNodePosition(structure,{x:100,y:100},size)).toEqual(position)
      for (const box of [...structure.nodes,...structure.frames]) expect(position.x+size.width<=box.position.x || box.position.x+box.size.width<=position.x || position.y+size.height<=box.position.y || box.position.y+box.size.height<=position.y).toBe(true)
      structure={...structure,nodes:[...structure.nodes,{id:'new'+i,type:'NOTE',position,size,frameId:null}]}
    }
    expect(JSON.stringify(initial)).toBe(existing)
    expect(structure.nodes.slice(0,3)).toEqual(initial.nodes)
    expect(structure.frames).toBe(initial.frames)
  })
  it('retains an already free negative viewport origin and permits normal structural undo', () => {
    const initial=fixture(), origin={x:-2000,y:-500}, size={width:320,height:220}
    expect(vacantNodePosition(initial,origin,size)).toBe(origin)
    const history=new StructuralHistory(initial)
    history.commit({...initial,nodes:[...initial.nodes,{id:'added',type:'NOTE',position:origin,size,frameId:null}]})
    expect(history.undo()).toEqual(initial)
    expect(history.redo().nodes.at(-1)?.position).toEqual(origin)
  })
})

/* global AbortController */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { performance } from 'node:perf_hooks'
import { D02_CELLS } from './ev14-d-contract.mjs'
import { createPerf01Adapter } from './ev14-d-perf01-adapter.mjs'

function fakeRenderer({ delivery = true } = {}) {
  let probe, closed = false
  const page = {
    on() {}, async bringToFront() {},
    locator() { return { first: () => ({ boundingBox: async () => ({ x: 10, y: 20, width: 80, height: 40 }) }) } },
    async evaluate(fn) {
      const code = fn.toString()
      if (fn.name === 'armD02Signals') { probe = { delivery: null, visible: null }; return }
      if (code.includes('document.fonts.ready') || code.includes('requestAnimationFrame')) return
      if (code.includes('openDialogs:')) return { focused: true, visible: true, openDialogs: 0, nodes: 100, edges: 200 }
      if (code.includes('performance.now()')) return performance.now() - 1000
      if (code.includes('state.readVisible()')) return { ...probe, currentVisible: { visible: true }, frames: 2 }
      if (code.includes('__ev14DSignals?.stop()')) return
      if (code.includes('document.querySelectorAll') && code.includes('document.hasFocus()')) return true
      throw new Error(`UNEXPECTED_PAGE_EVALUATE:${code.slice(0, 80)}`)
    },
    async waitForFunction() {},
    keyboard: { async press() { const at = performance.now() - 1000; if (delivery) probe.delivery = { at, type: 'keydown', target: 'focused-document' }; probe.visible = { at: at + 50, visible: true, title: 'Commands' } } },
    mouse: { async click() { const at = performance.now() - 1000; if (delivery) probe.delivery = { at, type: 'contextmenu', target: 'connected-canvas-node' }; probe.visible = { at: at + 50, visible: true, title: 'Node actions' } } },
  }
  return { page, async close() { closed = true }, get closed() { return closed } }
}

test('adapter records separate dispatch, delivery, visible, capture, validation and cleanup for both D02 inputs', async () => {
  const launched = []
  const adapter = createPerf01Adapter({ launchCell: async () => { const runtime = fakeRenderer(); launched.push(runtime); return runtime } })
  for (const cell of D02_CELLS.slice(0, 2)) {
    const stages = []
    const onStage = async (stage, detail) => stages.push({ stage, detail })
    const signal = new AbortController().signal
    await adapter.prepare(cell, { signal })
    const result = await adapter.warmup(cell, { signal, onStage })
    await adapter.cleanupCell(cell, { onStage })
    assert.equal(result.validity, 'VALID')
    assert.ok(Number.isFinite(result.latencyUpperMs))
    assert.deepEqual(stages.slice(0, 7).map(item => item.stage), [
      'PRECONDITION_READY', 'INPUT_DISPATCH_BEGAN', 'INPUT_DISPATCH_COMPLETED', 'INPUT_DELIVERY_OBSERVED',
      'VISIBLE_SIGNAL_OBSERVED', 'MEASUREMENT_CAPTURED', 'VALIDATED',
    ])
    assert.equal(stages.filter(item => item.stage === 'CLEANUP_BEGAN').length, 2)
    assert.equal(stages.filter(item => item.stage === 'CLEANUP_COMPLETE').length, 2)
    assert.equal(launched.at(-1).closed, true)
  }
})

test('visible response without observed delivery has a precise terminal reason', async () => {
  const adapter = createPerf01Adapter({ launchCell: async () => fakeRenderer({ delivery: false }) })
  const cell = D02_CELLS[0], signal = new AbortController().signal, stages = []
  await adapter.prepare(cell, { signal })
  await assert.rejects(adapter.warmup(cell, { signal, onStage: async stage => stages.push(stage) }),
    error => error.classification === 'INPUT_DELIVERY_UNQUALIFIED' && error.diagnostic.observed.visible.visible)
  await adapter.cleanupCell(cell)
  assert.equal(stages.includes('INPUT_DELIVERY_OBSERVED'), false)
  assert.equal(stages.includes('VISIBLE_SIGNAL_OBSERVED'), true)
})

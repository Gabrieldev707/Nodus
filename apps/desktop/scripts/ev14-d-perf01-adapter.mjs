import { assertChildBinding, boundIdentity } from './ev14-d-host-identity.mjs'
/* global document, window, performance, requestAnimationFrame */
import { performance as nodeClock } from 'node:perf_hooks'
import { setTimeout as delay } from 'node:timers/promises'
import { clockMapping, mappedLatency } from './ev14-runtime-policy.ts'
import { armD02Signals, createD02TerminalRecord } from './ev14-d-d02-signals.mjs'

const titleFor = cell => cell.interaction === 'command-palette' ? 'Commands' : 'Node actions'
const assertActive = signal => { if (signal?.aborted) throw new Error('FORMAL_CANCELLED') }
const stable = async (page, signal) => {
  assertActive(signal)
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  await delay(2000, undefined, { signal })
  assertActive(signal)
}
const calibrate = async page => {
  const samples = []
  for (let index = 0; index < 3; index++) {
    const before = nodeClock.now(), renderer = await page.evaluate(() => performance.now()), after = nodeClock.now()
    samples.push({ before, renderer, after })
  }
  return samples
}

const fail = (classification, diagnostic) => Object.assign(new Error(classification), { classification, diagnostic })

export function createPerf01Adapter({ launchCell, diagnosticTrace = false, binding }) {
  if (typeof launchCell !== 'function') throw new Error('PERF_01_LAUNCHER_REQUIRED')
  let active = null
  const assertCell = cell => {
    if (!active || active.cell.id !== cell.id) throw new Error('PERF_01_CELL_NOT_PREPARED')
    return active
  }
  const reset = async (cell, signal, onStage = async () => {}) => {
    const { page } = assertCell(cell)
    await onStage('CLEANUP_BEGAN', { at: nodeClock.now(), scope: 'INTERACTION' })
    try {
      assertActive(signal)
      await page.evaluate(() => window.__ev14DSignals?.stop())
      await page.keyboard.press('Escape')
      await page.waitForFunction(() => document.querySelectorAll('dialog[open]').length === 0)
      const closed = await page.evaluate(() => document.querySelectorAll('dialog[open]').length === 0 && document.hasFocus())
      if (!closed) throw new Error('D02_CLOSE_OR_FOCUS_UNQUALIFIED')
      await delay(2000, undefined, { signal })
      await onStage('CLEANUP_COMPLETE', { at: nodeClock.now(), scope: 'INTERACTION' })
    } catch (error) {
      await onStage('CLEANUP_FAILED', { at: nodeClock.now(), scope: 'INTERACTION', reason: error.message })
      throw error
    }
  }
  const measure = async (cell, signal, onStage = async () => {}) => {
    const { page, pageErrors } = assertCell(cell)
    assertActive(signal)
    await stable(page, signal)
    const pre = await page.evaluate(() => ({ focused: document.hasFocus(), visible: document.visibilityState === 'visible', openDialogs: document.querySelectorAll('dialog[open]').length,
      nodes: document.querySelectorAll('.react-flow__node-nodus').length, edges: document.querySelectorAll('.semantic-edge').length }))
    if (!pre.focused || !pre.visible || pre.openDialogs !== 0 || pre.nodes !== cell.workload.nodes || pre.edges !== cell.workload.edges || pageErrors.length) {
      throw fail('PRECONDITION_FAILED', { pre, pageErrors: [...pageErrors] })
    }
    await onStage('PRECONDITION_READY', { at: nodeClock.now(), pre })
    const before = await calibrate(page), mapping = clockMapping(before)
    let menuPoint = null
    if (cell.interaction === 'node-actions-menu') {
      const box = await page.locator('.react-flow__node-nodus').first().boundingBox()
      if (!box) throw fail('PRECONDITION_FAILED', { pre, reason: 'D02_NODE_TARGET_UNAVAILABLE' })
      menuPoint = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    }
    await page.evaluate(armD02Signals, { title: titleFor(cell), interaction: cell.interaction })
    assertActive(signal)
    const dispatch = nodeClock.now()
    let dispatchCompleted
    try {
      if (cell.interaction === 'command-palette') await page.keyboard.press('Control+k')
      else await page.mouse.click(menuPoint.x, menuPoint.y, { button: 'right' })
      dispatchCompleted = nodeClock.now()
    } catch (error) {
      await onStage('INPUT_DISPATCH_BEGAN', { at: dispatch })
      throw fail('INPUT_DISPATCH_FAILED', { dispatch, reason: error.message })
    }
    // Flush stages after the real input call: fsync must not move the timing start.
    await onStage('INPUT_DISPATCH_BEGAN', { at: dispatch })
    await onStage('INPUT_DISPATCH_COMPLETED', { at: dispatchCompleted })
    let timedOut = false
    try { await page.waitForFunction(() => Boolean(window.__ev14DSignals?.visible), null, { timeout: 15000 }) }
    catch (error) {
      if (!/Timeout/i.test(error.message)) throw error
      timedOut = true
    }
    assertActive(signal)
    const observed = await page.evaluate(includeDiagnosticTrace => {
      const state = window.__ev14DSignals
      const currentVisible = state.readVisible()
      return { delivery: state.delivery, visible: state.visible, lastTrace: state.lastTrace,
        currentVisible, frames: state.frames,
        ...(includeDiagnosticTrace ? { trace: state.trace, firstIdentifiedDialog: state.firstIdentifiedDialog } : {}) }
    }, diagnosticTrace)
    if (observed.delivery) await onStage('INPUT_DELIVERY_OBSERVED', observed.delivery)
    if (observed.visible) await onStage('VISIBLE_SIGNAL_OBSERVED', observed.visible)
    const terminal = createD02TerminalRecord()
    if (observed.delivery) terminal.observe('delivery', observed.delivery)
    if (observed.visible && observed.currentVisible.visible) terminal.observe('visible', observed.visible)
    const diagnosis = terminal.finish({ dispatchBegan: true, dispatchCompleted: true, timedOut })
    if (diagnosis.classification !== 'QUALIFIED' || pageErrors.length) {
      throw fail(diagnosis.classification === 'QUALIFIED' ? 'VISIBLE_SIGNAL_UNQUALIFIED' : diagnosis.classification,
        { dispatch, observed, timedOut, pageErrors: [...pageErrors] })
    }
    const after = await calibrate(page)
    clockMapping([...before, ...after])
    const latency = mappedLatency(mapping, dispatch, observed.visible.at)
    const result = { ...(binding ? boundIdentity(binding) : {}), validity: 'VALID', latencyUpperMs: latency.upperMs,
      measurement: { dispatch, observed, latency, clockBefore: before, clockAfter: after, pre } }
    await onStage('MEASUREMENT_CAPTURED', { at: nodeClock.now(), dispatch, visibleAt: observed.visible.at, latencyUpperMs: latency.upperMs })
    await onStage('VALIDATED', { at: nodeClock.now(), classification: 'QUALIFIED' })
    return result
  }
  return {
    async prepare(cell, { signal }) {
      if (binding) assertChildBinding(cell, binding)
      if (active) throw new Error('PERF_01_CELL_ALREADY_ACTIVE')
      active = { cell, ...(await launchCell(cell, signal)), pageErrors: [] }
      active.page.on('pageerror', error => active?.pageErrors.push(error.message))
      active.page.on('crash', () => active?.pageErrors.push('PAGE_CRASH'))
      await active.page.bringToFront()
      await stable(active.page, signal)
    },
    async warmup(cell, { signal, onStage, identity }) {
      if (binding) { assertChildBinding(cell, binding); assertChildBinding(identity, binding) }
      const result = await measure(cell, signal, onStage)
      await reset(cell, signal, onStage)
      return { ...result, acceptanceAttempt: false }
    },
    attempt: (cell, { signal, onStage, identity }) => { if (binding) { assertChildBinding(cell, binding); assertChildBinding(identity, binding) } return measure(cell, signal, onStage) },
    cleanupAttempt: (cell, { signal, onStage }) => reset(cell, signal, onStage),
    async cleanupCell(cell, { onStage = async () => {} } = {}) {
      if (!active) return
      assertCell(cell)
      const owned = active; active = null
      await onStage('CLEANUP_BEGAN', { at: nodeClock.now(), scope: 'CELL' })
      try { await owned.close(); await onStage('CLEANUP_COMPLETE', { at: nodeClock.now(), scope: 'CELL' }) }
      catch (error) { await onStage('CLEANUP_FAILED', { at: nodeClock.now(), scope: 'CELL', reason: error.message }); throw error }
    },
    async cancel() { if (active) { const owned = active; active = null; await owned.close() } },
  }
}

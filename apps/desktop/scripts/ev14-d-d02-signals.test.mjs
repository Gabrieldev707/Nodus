import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { armD02Signals, classifyD02Signals, createD02TerminalRecord } from './ev14-d-d02-signals.mjs'

function renderer(interaction, { connected = true, open = true, width = 100, focus = true,
  name = interaction === 'command-palette' ? 'Commands' : 'Node actions', inputFocused = true,
  activeElement = inputFocused ? 'target' : 'close', display = 'block', visibility = 'visible' } = {}) {
  const listeners = new Map(), raf = []
  const target = { isConnected: connected, disabled: false, textContent: 'Enter Focus Mode', tagName: interaction === 'command-palette' ? 'INPUT' : 'BUTTON',
    getBoundingClientRect: () => ({ width, height: 20 }) }
  const other = { tagName: 'BUTTON', getAttribute: () => 'Close Commands' }
  const descendant = { tagName: 'BUTTON', getAttribute: () => 'Other Commands action' }
  const external = { tagName: 'BUTTON', getAttribute: () => 'Outside dialog' }
  const dialog = { tagName: 'DIALOG', isConnected: connected, open, getBoundingClientRect: () => ({ width, height: 100 }),
    getAttribute: key => key === 'aria-label' ? name : null,
    querySelector: () => target, querySelectorAll: () => [target], contains: value => value === target || value === other || value === descendant }
  const active = { target, close: other, descendant, external }[activeElement]
  const doc = { visibilityState: 'visible', activeElement: active, hasFocus: () => focus,
    defaultView: { getComputedStyle: () => ({ display, visibility, opacity: '1', pointerEvents: 'auto' }) },
    querySelector: () => dialog, addEventListener: (type, handler) => listeners.set(type, handler), removeEventListener: type => listeners.delete(type) }
  const win = { innerWidth: 1440, innerHeight: 900 }
  const context = { document: doc, window: win, performance: { now: () => 42 }, requestAnimationFrame: callback => raf.push(callback) }
  const start = runInNewContext(`(${armD02Signals.toString()})`, context)
  start({ interaction, title: interaction === 'command-palette' ? 'Commands' : 'Node actions' })
  const tick = () => { for (let n = 0; n < 2; n++) raf.shift()?.() }
  return { doc, win, listeners, tick, target, dialog }
}

test('Palette trusted Ctrl+K delivery and visible dialog are independent renderer observations', () => {
  const page = renderer('command-palette')
  page.tick()
  assert.equal(page.win.__ev14DSignals.visible?.visible, true)
  assert.equal(page.win.__ev14DSignals.delivery, null)
  page.listeners.get('keydown')({ isTrusted: true, type: 'keydown', key: 'k', ctrlKey: true, target: { ownerDocument: page.doc } })
  assert.equal(page.win.__ev14DSignals.delivery?.target, 'focused-document')
  assert.equal(classifyD02Signals({ dispatchBegan: true, dispatchCompleted: true, delivery: true, visible: true }), 'QUALIFIED')
  page.win.__ev14DSignals.stop()
  assert.equal(page.listeners.size, 0)
})

test('node-menu delivery requires trusted contextmenu on a connected canvas node', () => {
  const page = renderer('node-actions-menu')
  const target = { ownerDocument: page.doc, closest: () => ({ isConnected: true }) }
  page.listeners.get('contextmenu')({ isTrusted: false, type: 'contextmenu', target })
  assert.equal(page.win.__ev14DSignals.delivery, null)
  page.listeners.get('contextmenu')({ isTrusted: true, type: 'contextmenu', target })
  assert.equal(page.win.__ev14DSignals.delivery?.target, 'connected-canvas-node')
  page.tick()
  assert.equal(page.win.__ev14DSignals.visible?.title, 'Node actions')
})

test('hidden, closed, detached, wrong-name and zero-size dialogs never qualify as visible', () => {
  for (const options of [{ connected: false }, { open: false }, { width: 0 }, { focus: false }, { name: 'Other' },
    { display: 'none' }, { visibility: 'hidden' }]) {
    const page = renderer('command-palette', options)
    assert.equal(page.win.__ev14DSignals.readVisible().visible, false)
    page.win.__ev14DSignals.stop()
  }
})

test('Palette visible endpoint accepts exact combobox, Close button and another focused descendant', () => {
  for (const activeElement of ['target', 'close', 'descendant']) {
    const page = renderer('command-palette', { activeElement })
    const result = page.win.__ev14DSignals.readVisible()
    assert.equal(result.visible, true, activeElement)
    assert.equal(result.predicates.focusInside, true)
    assert.equal(result.predicates.inputFocused, activeElement === 'target')
    page.win.__ev14DSignals.stop()
  }
})

test('document focus outside Commands fails stable focus ownership, independently of exact input focus', () => {
  const page = renderer('command-palette', { activeElement: 'external' })
  const result = page.win.__ev14DSignals.readVisible()
  assert.equal(result.visible, false)
  assert.equal(result.predicates.focusInside, false)
  assert.equal(result.predicates.inputFocused, false)
  page.win.__ev14DSignals.stop()
})

test('predicate trace preserves the exact false input-focus condition and raw focus/geometry', () => {
  const page = renderer('command-palette', { inputFocused: false })
  const trace = page.win.__ev14DSignals.readVisible()
  assert.equal(trace.predicates.dialogFound, true)
  assert.equal(trace.predicates.nameMatch, true)
  assert.equal(trace.predicates.dialogBoxNonzero, true)
  assert.equal(trace.predicates.focusInside, true)
  assert.equal(trace.predicates.inputFocused, false)
  assert.equal(trace.visible, true)
  assert.equal(trace.raw.dialogName, 'Commands')
  assert.equal(trace.raw.activeElementTag, 'BUTTON')
  assert.equal(trace.raw.dialogRect.width, 100)
  page.tick()
  assert.equal(page.win.__ev14DSignals.lastTrace.predicates.inputFocused, false)
  const evaluations = page.win.__ev14DSignals.trace
  assert.equal(evaluations.length, 2)
  assert.equal(evaluations[0].at, 42)
  assert.equal(evaluations[0].finalVisibleResult, true)
  assert.deepEqual(Array.from(evaluations[0].diagnosticOnlyPredicates), ['inputFocused'])
  assert.deepEqual(Array.from(evaluations[0].falseSubpredicates), ['inputFocused'])
  assert.equal(evaluations[0].firstFalseSubpredicate, 'inputFocused')
  assert.equal(evaluations[0].rawValuesForFalsePredicates.inputFocused.activeElementIsTarget, false)
  assert.equal(page.win.__ev14DSignals.firstIdentifiedDialog, evaluations[0])
  assert.equal(evaluations[1].predicates.inputFocused, false)
  page.win.__ev14DSignals.stop()
})

test('node menu accepts a visible child action with focus elsewhere inside its dialog', () => {
  const page = renderer('node-actions-menu', { inputFocused: false })
  const trace = page.win.__ev14DSignals.readVisible()
  assert.equal(trace.predicates.focusInside, true)
  assert.equal(trace.predicates.inputFocused, true)
  assert.equal(trace.visible, true)
  page.win.__ev14DSignals.stop()
})

test('diagnostic categories distinguish dispatch, delivery, visible, timeout and cleanup', () => {
  const base = { dispatchBegan: true, dispatchCompleted: true, delivery: true, visible: true }
  assert.equal(classifyD02Signals(base), 'QUALIFIED')
  assert.equal(classifyD02Signals({ ...base, delivery: false, visible: false }), 'INPUT_DELIVERY_UNQUALIFIED')
  assert.equal(classifyD02Signals({ ...base, visible: false }), 'VISIBLE_SIGNAL_UNQUALIFIED')
  assert.equal(classifyD02Signals({ ...base, dispatchCompleted: false }), 'INPUT_DISPATCH_FAILED')
  assert.equal(classifyD02Signals({ ...base, delivery: false }), 'INPUT_DELIVERY_UNQUALIFIED')
  assert.equal(classifyD02Signals({ ...base, visible: false, timedOut: true }), 'TIMEOUT')
  assert.equal(classifyD02Signals({ ...base, cleanupFailed: true }), 'CLEANUP_FAILED')
  assert.equal(classifyD02Signals({ ...base, preconditionReady: false }), 'PRECONDITION_FAILED')
})

test('late or duplicate signals cannot mutate a terminal diagnostic result', () => {
  const record = createD02TerminalRecord()
  assert.equal(record.observe('delivery', { at: 2 }), true)
  assert.equal(record.observe('delivery', { at: 3 }), false)
  const first = record.finish({ dispatchBegan: true, dispatchCompleted: true, timedOut: true })
  assert.equal(first.classification, 'TIMEOUT')
  assert.equal(record.observe('visible', { at: 99 }), false)
  assert.strictEqual(record.finish({ dispatchBegan: true, dispatchCompleted: true }), first)
  assert.equal(record.terminal.visible, null)
})

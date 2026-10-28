/* global document, window, performance, requestAnimationFrame */

// Playwright serializes this function into Chrome. Keep every dependency inside it.
export function armD02Signals({ interaction, title }) {
  const doc = document
  const dialogSelector = `dialog.navigation-dialog[aria-label="${title}"]`
  const state = { delivery: null, visible: null, lastTrace: null, trace: [], firstIdentifiedDialog: null, stopped: false, frames: 0 }
  const readVisible = () => {
    const dialog = doc.querySelector(dialogSelector)
    const target = interaction === 'command-palette'
      ? dialog?.querySelector('[role="combobox"]')
      : Array.from(dialog?.querySelectorAll('button') ?? []).find(button => button.textContent?.trim() === 'Enter Focus Mode' && !button.disabled)
    const box = dialog?.getBoundingClientRect(), targetBox = target?.getBoundingClientRect()
    const rectangle = value => value ? { x: value.x, y: value.y, width: value.width, height: value.height,
      top: value.top, left: value.left, right: value.right, bottom: value.bottom } : null
    const style = dialog && doc.defaultView?.getComputedStyle?.(dialog)
    const predicates = {
      dialogFound: Boolean(dialog), roleMatch: dialog?.tagName?.toLowerCase() === 'dialog',
      nameMatch: dialog?.getAttribute('aria-label') === title,
      connected: Boolean(dialog?.isConnected), opened: Boolean(dialog?.open),
      dialogBoxNonzero: Boolean(box && box.width > 0 && box.height > 0),
      displayVisible: Boolean(style && style.display !== 'none'),
      cssVisibilityVisible: Boolean(style && style.visibility !== 'hidden' && style.visibility !== 'collapse'),
      targetFound: Boolean(target), targetConnected: Boolean(target?.isConnected),
      targetBoxNonzero: Boolean(targetBox && targetBox.width > 0 && targetBox.height > 0),
      pageVisible: doc.visibilityState === 'visible', documentFocused: doc.hasFocus(),
      focusInside: Boolean(dialog?.contains(doc.activeElement)),
      inputFocused: interaction !== 'command-palette' || doc.activeElement === target,
    }
    // Exact combobox focus is retained for diagnosis, but the visible/open endpoint
    // requires focus ownership inside the dialog rather than this exact target.
    const visible = Object.entries(predicates).every(([name, passed]) => name === 'inputFocused' || passed)
    const value = { visible, predicates, raw: {
      dialogRect: rectangle(box), targetRect: rectangle(targetBox),
      viewport: { width: window.innerWidth, height: window.innerHeight }, visibilityState: doc.visibilityState,
      documentHasFocus: doc.hasFocus(), activeElementTag: doc.activeElement?.tagName ?? null,
      activeElementAriaLabel: doc.activeElement?.getAttribute?.('aria-label') ?? null,
      dialogRole: dialog?.getAttribute('role') ?? 'implicit-dialog', dialogName: dialog?.getAttribute('aria-label') ?? null,
      dialogAriaHidden: dialog?.getAttribute('aria-hidden') ?? null, dialogInert: Boolean(dialog?.inert),
      display: style?.display ?? null, visibility: style?.visibility ?? null,
      opacity: style?.opacity ?? null, pointerEvents: style?.pointerEvents ?? null,
      clientRectCount: dialog?.getClientRects?.().length ?? null,
      // Neither viewport intersection nor occlusion participates in the current decision.
      viewportIntersection: null, occlusion: null,
    }, title: dialog?.getAttribute('aria-label') ?? null }
    const falseSubpredicates = Object.entries(predicates).filter(([, passed]) => !passed).map(([name]) => name)
    const rawFor = {
      dialogFound: { dialogFound: Boolean(dialog) }, roleMatch: { dialogRole: value.raw.dialogRole, tagName: dialog?.tagName ?? null },
      nameMatch: { dialogName: value.raw.dialogName }, connected: { isConnected: dialog?.isConnected ?? null },
      opened: { open: dialog?.open ?? null }, dialogBoxNonzero: { dialogRect: value.raw.dialogRect },
      displayVisible: { display: value.raw.display }, cssVisibilityVisible: { visibility: value.raw.visibility },
      targetFound: { targetFound: Boolean(target) }, targetConnected: { isConnected: target?.isConnected ?? null },
      targetBoxNonzero: { targetRect: value.raw.targetRect }, pageVisible: { visibilityState: value.raw.visibilityState },
      documentFocused: { documentHasFocus: value.raw.documentHasFocus },
      focusInside: { activeElementTag: value.raw.activeElementTag, activeElementAriaLabel: value.raw.activeElementAriaLabel },
      inputFocused: { activeElementTag: value.raw.activeElementTag, activeElementAriaLabel: value.raw.activeElementAriaLabel,
        targetTag: target?.tagName ?? null, activeElementIsTarget: doc.activeElement === target },
    }
    const entry = { at: performance.now(), finalVisibleResult: visible, predicates, diagnosticOnlyPredicates: ['inputFocused'], raw: value.raw,
      falseSubpredicates, firstFalseSubpredicate: falseSubpredicates[0] ?? null,
      rawValuesForFalsePredicates: Object.fromEntries(falseSubpredicates.map(name => [name, rawFor[name]])) }
    state.trace.push(entry)
    if (!state.firstIdentifiedDialog && predicates.dialogFound && predicates.connected && predicates.nameMatch) state.firstIdentifiedDialog = entry
    return value
  }
  const onInput = event => {
    if (state.stopped || state.delivery || !event.isTrusted || event.target?.ownerDocument !== doc || !doc.hasFocus()) return
    const palette = interaction === 'command-palette' && event.type === 'keydown' && event.key?.toLowerCase() === 'k'
      && (event.ctrlKey || event.metaKey)
    const node = interaction === 'node-actions-menu' && event.type === 'contextmenu'
      && event.target?.closest?.('.react-flow__node-nodus')?.isConnected
    if (palette || node) state.delivery = { at: performance.now(), type: event.type, target: palette ? 'focused-document' : 'connected-canvas-node',
      key: event.key ?? null, ctrlKey: Boolean(event.ctrlKey), metaKey: Boolean(event.metaKey) }
  }
  const eventName = interaction === 'command-palette' ? 'keydown' : 'contextmenu'
  doc.addEventListener(eventName, onInput, true)
  const scan = () => {
    if (state.stopped || state.visible) return
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (state.stopped || state.visible) return
      state.frames += 2
      const value = readVisible()
      state.lastTrace = value
      if (value.visible) state.visible = { at: performance.now(), ...value }
      else scan()
    }))
  }
  state.readVisible = readVisible
  state.stop = () => { state.stopped = true; doc.removeEventListener(eventName, onInput, true) }
  window.__ev14DSignals = state
  scan()
}

export function classifyD02Signals({ preconditionReady = true, dispatchBegan, dispatchCompleted, delivery, visible, timedOut = false, cleanupFailed = false }) {
  if (cleanupFailed) return 'CLEANUP_FAILED'
  if (!preconditionReady) return 'PRECONDITION_FAILED'
  if (!dispatchBegan || !dispatchCompleted) return 'INPUT_DISPATCH_FAILED'
  if (!delivery) return 'INPUT_DELIVERY_UNQUALIFIED'
  if (timedOut) return 'TIMEOUT'
  if (!visible) return 'VISIBLE_SIGNAL_UNQUALIFIED'
  return 'QUALIFIED'
}

export function createD02TerminalRecord() {
  let terminal = null
  const signals = { delivery: null, visible: null }
  return {
    observe(kind, value) {
      if (terminal || !Object.hasOwn(signals, kind) || signals[kind]) return false
      signals[kind] = value
      return true
    },
    finish(input) {
      if (terminal) return terminal
      terminal = Object.freeze({ ...input, delivery: signals.delivery, visible: signals.visible,
        classification: classifyD02Signals({ ...input, delivery: signals.delivery, visible: signals.visible }) })
      return terminal
    },
    get terminal() { return terminal },
  }
}

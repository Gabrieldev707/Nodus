// This function is serialized into the real renderer by Playwright. Keep it self-contained.
export function observePaletteDocument(doc: Document = document) {
  const dialog = doc.querySelector('dialog[aria-label="Commands"]') as HTMLDialogElement | null
  const input = dialog?.querySelector('[role="combobox"]') as HTMLElement | null
  const dialogBox = dialog?.getBoundingClientRect()
  const inputBox = input?.getBoundingClientRect()
  const opened = Boolean(dialog?.open)
  const visible = opened && Boolean(dialogBox && dialogBox.width > 0 && dialogBox.height > 0
    && inputBox && inputBox.width > 0 && inputBox.height > 0 && doc.visibilityState === 'visible')
  return {
    dialogFound: Boolean(dialog), opened, visible,
    focused: Boolean(input && doc.activeElement === input && doc.hasFocus()),
    optionCount: dialog?.querySelectorAll('[role="option"]').length ?? 0,
    dialogLabel: dialog?.getAttribute('aria-label') ?? null,
  }
}

export function paletteNativeBoundary(stages: { productInteractionObserved: boolean; paletteVisible: boolean }) {
  // A trusted key received by the renderer proves delivery, not handler entry.
  return stages.productInteractionObserved && stages.paletteVisible
}

export function classifyPaletteDelivery(input: { dispatched: boolean; trustedKey: { key: string; ctrlKey: boolean; metaKey: boolean } | null }) {
  const delivered = input.dispatched && Boolean(input.trustedKey && input.trustedKey.key.toLowerCase() === 'k'
    && (input.trustedKey.ctrlKey || input.trustedKey.metaKey))
  return { INPUT_PREPARED: true, INPUT_DISPATCHED: input.dispatched, INPUT_DELIVERED_TO_TARGET: delivered }
}

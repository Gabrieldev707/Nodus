import { useLayoutEffect, type RefObject } from 'react'

const focusableSelector = 'button, a[href], input, textarea, select, summary, [tabindex], [contenteditable="true"]'

/** Custom modal ownership only. Native <dialog> retains its browser-managed behavior. */
export function useModalFocus(ref: RefObject<HTMLElement | null>, active = true) {
  useLayoutEffect(() => {
    const root = ref.current
    if (!active || !root) return
    const previous = document.activeElement
    const inert = new Map<HTMLElement, boolean>()
    let branch: HTMLElement = root
    while (branch.parentElement && branch.parentElement !== document.documentElement) {
      for (const sibling of branch.parentElement.children) {
        if (!(sibling instanceof HTMLElement) || sibling === branch || sibling.matches('[data-modal-dismiss], dialog')) continue
        inert.set(sibling, sibling.inert); sibling.inert = true
      }
      branch = branch.parentElement
    }
    const controls = () => [...root.querySelectorAll<HTMLElement>(focusableSelector)].filter(element => {
      // Closed disclosure content can still report layout rectangles. Only its summary is tabbable.
      for (let ancestor = element.parentElement; ancestor && ancestor !== root; ancestor = ancestor.parentElement) {
        if (ancestor.matches('details:not([open])') && !ancestor.querySelector(':scope > summary')?.contains(element)) return false
      }
      return (element.tabIndex >= 0 || element.matches('summary:not([tabindex])')) && !element.matches(':disabled') && !element.closest('[inert], [hidden]') && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== 'hidden'
    })
    const focus = () => (controls()[0] ?? root).focus({ preventScroll: true })
    const keydown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || event.defaultPrevented || document.querySelector('dialog[open]')) return
      const items = controls(); const first = items[0]; const last = items.at(-1)
      if (!first || !last) { event.preventDefault(); root.focus(); return }
      const current = document.activeElement
      if (!items.includes(current as HTMLElement) || event.shiftKey && current === first || !event.shiftKey && current === last) {
        event.preventDefault(); (event.shiftKey ? last : first).focus({ preventScroll: true })
      }
    }
    root.addEventListener('keydown', keydown)
    focus()
    return () => {
      root.removeEventListener('keydown', keydown)
      for (const [element, value] of inert) element.inert = value
      if ((previous instanceof HTMLElement || previous instanceof SVGElement) && previous.isConnected && !previous.closest('[inert]')) previous.focus({ preventScroll: true })
    }
  }, [active, ref])
}

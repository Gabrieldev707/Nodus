/* global document, getComputedStyle, DOMMatrixReadOnly */
export function assertCanvasState(snapshot, frameId, childIds) {
  if (snapshot?.source !== 'MOUNTED_PRODUCT_DOM' || !snapshot.canvasMounted || !snapshot.focused || !snapshot.visible) throw new Error('CANVAS_RUNTIME_NOT_OBSERVABLE')
  const expected = [frameId, ...childIds]
  if (new Set(expected).size !== expected.length || snapshot.items?.length !== expected.length) throw new Error('CANVAS_STATE_IDENTITY_MISMATCH')
  for (const [index, id] of expected.entries()) {
    const item = snapshot.items[index]
    if (item?.id !== id || item?.kind !== (index === 0 ? 'frame' : 'nodus') || !Number.isFinite(item.x) || !Number.isFinite(item.y)) throw new Error('CANVAS_STATE_ITEM_UNOBSERVABLE')
  }
  return snapshot
}

export function positions(snapshot) {
  return Object.fromEntries(snapshot.items.map(item => [item.id, { x: item.x, y: item.y }]))
}

export function stateDelta(before, after) {
  const prior = positions(before)
  return after.items.map(item => ({ id: item.id, dx: item.x - prior[item.id].x, dy: item.y - prior[item.id].y }))
}

export function samePositions(before, after, tolerance = 0.01) {
  return stateDelta(before, after).every(item => Math.abs(item.dx) <= tolerance && Math.abs(item.dy) <= tolerance)
}

export async function readCanvasState(page, frameId, childIds) {
  const snapshot = await page.evaluate(({ frameId, childIds }) => {
    const element = id => Array.from(document.querySelectorAll('.react-flow__node')).find(node => node.getAttribute('data-id') === id)
    const item = (id, kind) => {
      const node = element(id)
      if (!node) return { id, kind, x: null, y: null, selected: false }
      const transform = getComputedStyle(node).transform
      const matrix = transform && transform !== 'none' ? new DOMMatrixReadOnly(transform) : null
      return { id, kind, x: matrix?.m41 ?? null, y: matrix?.m42 ?? null, selected: node.classList.contains('selected'), style: node.getAttribute('style') }
    }
    const undo = document.querySelector('[aria-label="Undo Canvas change"]'), redo = document.querySelector('[aria-label="Redo Canvas change"]')
    return { source: 'MOUNTED_PRODUCT_DOM', canvasMounted: Boolean(document.querySelector('.canvas-flow-surface')),
      focused: document.hasFocus(), visible: document.visibilityState === 'visible',
      items: [item(frameId, 'frame'), ...childIds.map(id => item(id, 'nodus'))],
      canUndo: undo ? !undo.disabled : null, canRedo: redo ? !redo.disabled : null,
      saveStatus: document.querySelector('.canvas-save-status')?.textContent ?? null,
      viewport: document.querySelector('.react-flow__viewport')?.getAttribute('style') ?? null }
  }, { frameId, childIds })
  return assertCanvasState(snapshot, frameId, childIds)
}

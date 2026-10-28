import { expect, test } from 'vitest'
import { runInNewContext } from 'node:vm'
import { observePaletteDocument, paletteNativeBoundary, classifyPaletteDelivery } from './ev14-palette-policy.ts'

function fakeDocument({ label = 'Commands', open = false, width = 100, inputWidth = 80, focused = false, visible = true } = {}) {
  const input = { getBoundingClientRect: () => ({ width: inputWidth, height: 20 }) }
  const dialog = { open, getBoundingClientRect: () => ({ width, height: 100 }), querySelector: (selector: string) => selector === '[role="combobox"]' ? input : null,
    querySelectorAll: () => [{}], getAttribute: () => label }
  return { querySelector: (selector: string) => selector === 'dialog[aria-label="Commands"]' && label === 'Commands' ? dialog : null,
    activeElement: focused ? input : null, hasFocus: () => true, visibilityState: visible ? 'visible' : 'hidden' } as unknown as Document
}

test('semantic Commands dialog must be actually open and visible', () => {
  expect(observePaletteDocument(fakeDocument()).visible).toBe(false)
  expect(observePaletteDocument(fakeDocument({ label: 'Search settings', open: true })).visible).toBe(false)
  expect(observePaletteDocument(fakeDocument({ open: true, width: 0 })).visible).toBe(false)
  expect(observePaletteDocument(fakeDocument({ open: true, inputWidth: 0 })).visible).toBe(false)
  expect(observePaletteDocument(fakeDocument({ open: true, visible: false })).visible).toBe(false)
  expect(observePaletteDocument(fakeDocument({ open: true, focused: true }))).toMatchObject({ opened: true, visible: true, focused: true, dialogLabel: 'Commands' })
})

test('dispatch and trusted delivery alone never cross native Palette observation boundary', () => {
  expect(paletteNativeBoundary({ productInteractionObserved: false, paletteVisible: false })).toBe(false)
  expect(paletteNativeBoundary({ productInteractionObserved: true, paletteVisible: false })).toBe(false)
  expect(paletteNativeBoundary({ productInteractionObserved: true, paletteVisible: true })).toBe(true)
})

test('input delivery requires a recorded matching trusted shortcut after dispatch', () => {
  const key = { key: 'k', ctrlKey: true, metaKey: false }
  expect(classifyPaletteDelivery({ dispatched: false, trustedKey: key }).INPUT_DELIVERED_TO_TARGET).toBe(false)
  expect(classifyPaletteDelivery({ dispatched: true, trustedKey: null }).INPUT_DELIVERED_TO_TARGET).toBe(false)
  expect(classifyPaletteDelivery({ dispatched: true, trustedKey: { ...key, key: 'x' } }).INPUT_DELIVERED_TO_TARGET).toBe(false)
  expect(classifyPaletteDelivery({ dispatched: true, trustedKey: key }).INPUT_DELIVERED_TO_TARGET).toBe(true)
})

test('renderer context cannot resolve a Node closure but can execute the self-contained validator', () => {
  const doc = fakeDocument({ open: true, focused: false })
  expect(() => runInNewContext('(() => observePaletteDocument(document))()', { document: doc })).toThrow('observePaletteDocument is not defined')
  const source = `(${observePaletteDocument.toString()})()`
  expect(runInNewContext(source, { document: doc })).toMatchObject({ opened: true, visible: true, focused: false, dialogLabel: 'Commands' })
})

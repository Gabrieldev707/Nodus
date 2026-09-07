import { expect, it, vi } from 'vitest'
import { ContinuityCloseGate } from './continuity-close.js'

it('waits for matching renderer persistence acknowledgement before allowing close', async () => {
  let request = ''
  const gate = new ContinuityCloseGate(id => { request = id })
  const pending = gate.request()
  gate.acknowledge('wrong request', true)
  expect(request).not.toBe('')
  gate.acknowledge(request, false)
  expect(await pending).toBe(false)
  const retry = gate.request(); gate.acknowledge(request, true)
  expect(await retry).toBe(true)
})
it('fails closed if renderer persistence does not acknowledge', async () => {
  vi.useFakeTimers()
  try {
    const gate = new ContinuityCloseGate(() => undefined)
    const pending = gate.request()
    await vi.advanceTimersByTimeAsync(10000)
    expect(await pending).toBe(false)
  } finally { vi.useRealTimers() }
})

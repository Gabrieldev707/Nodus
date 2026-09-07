import { expect, it } from 'vitest'

import { WindowsProcessMetrics } from './process-metrics.js'

it('rejects invalid process identifiers before invoking a host command', async () => {
  const sampler = new WindowsProcessMetrics()
  for (const value of [0, -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    await expect(sampler.sample([value])).rejects.toThrow('process id')
  }
  expect(await sampler.sample([])).toEqual([])
})

it.skipIf(process.platform !== 'win32')('reads real counters only for the current test-owned worker', async () => {
  const counters = await new WindowsProcessMetrics().sample([process.pid])
  expect(counters).toHaveLength(1)
  expect(counters[0]?.processId).toBe(process.pid)
  expect(counters[0]?.ramBytes).toBeGreaterThan(0)
  expect(counters[0]?.cpuTotalMs).toBeGreaterThanOrEqual(0)
  expect(counters[0]?.identity).toMatch(/^\d+$/)
}, 15000)

import { expect, it } from 'vitest'
import { registerUsageIpc } from './usage-ipc.js'

it('restricts Usage to the trusted renderer and never accepts arbitrary process ids', async () => {
  const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
  let reads = 0
  const dispose = registerUsageIpc({ handle: (channel, handler) => { handlers.set(channel, handler) }, removeHandler: (channel) => { handlers.delete(channel) } }, {
    async snapshot() { reads += 1; return { sampledAt: '', sessions: [], context: [], metricsAvailable: false } },
  }, (event) => event === 'main')
  const invoke = (event: string, input?: unknown) => Promise.resolve().then(() => handlers.get('nodus:usage:snapshot')!(event, input))
  await expect(invoke('guest')).rejects.toThrow('Untrusted')
  await expect(invoke('main', { processId: 42 })).rejects.toThrow('input')
  expect(reads).toBe(0)
  expect(await invoke('main')).toMatchObject({ sessions: [], metricsAvailable: false })
  expect(reads).toBe(1)
  dispose(); expect(handlers.size).toBe(0)
})

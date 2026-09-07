import { describe, expect, it, vi } from 'vitest'

import { browserIpcChannels, registerBrowserIpc } from './browser-ipc.js'

describe('Browser capability IPC', () => {
  it('validates trusted sender, UUID scope and exact origin grants', async () => {
    const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
    const create = vi.fn()
    const dispose = registerBrowserIpc({ handle: (channel, handler) => { handlers.set(channel, handler) }, removeHandler: (channel) => { handlers.delete(channel) } }, {
      snapshot: vi.fn(), create, navigate: vi.fn(), reload: vi.fn(), observe: vi.fn(), close: vi.fn(),
    }, (event) => event === 'main')
    expect([...handlers.keys()].sort()).toEqual(Object.values(browserIpcChannels).sort())
    const input = { projectId: '10000000-0000-4000-8000-000000000001', nodeId: '10000000-0000-4000-8000-000000000002', url: 'http://localhost:4317', allowedOrigins: ['http://localhost:4317'] }
    const invoke = (event: string, value: unknown) => Promise.resolve().then(() => handlers.get(browserIpcChannels.create)!(event, value))
    await expect(invoke('guest', input)).rejects.toThrow('Untrusted')
    await expect(invoke('main', { ...input, allowedOrigins: [] })).rejects.toThrow('Invalid')
    await expect(invoke('main', { ...input, url: 'file:///private' })).rejects.toThrow('Invalid')
    await invoke('main', input)
    expect(create).toHaveBeenCalledOnce()
    dispose(); expect(handlers.size).toBe(0)
  })
})

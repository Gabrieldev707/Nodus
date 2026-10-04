import { describe, expect, it, vi } from 'vitest'
import { registerProviderSurfaceIpc } from './provider-surface-ipc.js'
import { closedProviderState, providerNavigationAllowed, providerPartition } from '../shared/provider-surface-policy.js'

describe('EV15 provider surface authority', () => {
  it('isolates known providers and rejects arbitrary partitions', () => {
    expect(new Set(['chatgpt', 'claude', 'gemini'].map(value => providerPartition(value as 'chatgpt'))).size).toBe(3)
    expect(() => providerPartition('../personal' as 'chatgpt')).toThrow('Unsupported')
  })
  it('allows only exact HTTPS provider origins, without OAuth bypass', () => {
    expect(providerNavigationAllowed('chatgpt', 'https://chatgpt.com/')).toBe(true)
    expect(providerNavigationAllowed('chatgpt', 'https://auth.openai.com/')).toBe(true)
    for (const url of ['http://chatgpt.com/', 'https://chatgpt.com.evil.test/', 'https://user:pass@chatgpt.com/', 'https://accounts.google.com/', 'file:///etc/passwd', 'javascript:alert(1)']) expect(providerNavigationAllowed('chatgpt', url)).toBe(false)
    expect(providerNavigationAllowed('claude', 'https://chatgpt.com/')).toBe(false)
    expect(providerNavigationAllowed('gemini', 'https://accounts.google.com/')).toBe(false)
  })
  it('does not infer authentication or remote identity from a page', () => {
    expect(closedProviderState('chatgpt')).toMatchObject({ status: 'CLOSED', authentication: 'UNKNOWN', remoteSessionId: null })
  })
  it('rejects untrusted callers and arbitrary input; reset requires explicit confirmation', async () => {
    const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
    const runtime = { snapshot: vi.fn(() => closedProviderState('chatgpt')), open: vi.fn(), close: vi.fn(), reset: vi.fn() }
    const confirm = vi.fn(async () => false)
    const dispose = registerProviderSurfaceIpc({ handle: (c, h) => handlers.set(c, h), removeHandler: c => handlers.delete(c) }, runtime, event => event === 'local', confirm)
    await expect(handlers.get('nodus:provider-surface:open')!('remote', 'chatgpt')).rejects.toThrow('Untrusted')
    await expect(handlers.get('nodus:provider-surface:open')!('local', { url: 'https://evil.test' })).rejects.toThrow('Unsupported')
    await handlers.get('nodus:provider-surface:reset')!('local', 'chatgpt')
    expect(runtime.reset).not.toHaveBeenCalled()
    confirm.mockResolvedValueOnce(true)
    await handlers.get('nodus:provider-surface:reset')!('local', 'chatgpt')
    expect(runtime.reset).toHaveBeenCalledWith('chatgpt')
    expect(runtime.open).not.toHaveBeenCalled()
    dispose(); expect(handlers.size).toBe(0)
  })
})

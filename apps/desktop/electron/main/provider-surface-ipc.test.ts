import { describe, expect, it, vi } from 'vitest'
import { registerProviderSurfaceIpc } from './provider-surface-ipc.js'
import { closedProviderState, providerNavigationAllowed, providerPartition } from '../shared/provider-surface-policy.js'
import { ProviderExternalRuntime } from './provider-external-runtime.js'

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
  it('rejects untrusted callers and arbitrary input; exposes only launch intent', async () => {
    const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
    const launch = vi.fn(async () => {})
    const runtime = new ProviderExternalRuntime(launch)
    const dispose = registerProviderSurfaceIpc({ handle: (c, h) => handlers.set(c, h), removeHandler: c => handlers.delete(c) }, runtime, event => event === 'local')
    await expect(handlers.get('nodus:provider-surface:open')!('remote', 'chatgpt')).rejects.toThrow('Untrusted')
    await expect(handlers.get('nodus:provider-surface:open')!('local', { url: 'https://evil.test' })).rejects.toThrow('Unsupported')
    expect(launch).not.toHaveBeenCalled()
    expect([...handlers.keys()]).toEqual(['nodus:provider-surface:snapshot', 'nodus:provider-surface:open'])
    await handlers.get('nodus:provider-surface:open')!('local', 'chatgpt')
    expect(launch).toHaveBeenCalledWith('https://chatgpt.com/')
    expect(runtime.snapshot('chatgpt')).toMatchObject({ status: 'PROVIDER_EXTERNAL', authentication: 'UNKNOWN', remoteSessionId: null })
    expect(runtime.snapshot('claude').status).toBe('LOCAL_ONLY')
    dispose(); expect(handlers.size).toBe(0)
  })
  it('keeps local state truthful on OS launch failure, retry and Nodus restart', async () => {
    const launch = vi.fn().mockRejectedValueOnce(new Error('OS dispatch failed')).mockResolvedValueOnce(undefined)
    const runtime = new ProviderExternalRuntime(launch)
    expect(await runtime.open('gemini')).toMatchObject({ status: 'PROVIDER_UNAVAILABLE', authentication: 'UNKNOWN', remoteSessionId: null })
    expect(await runtime.open('gemini')).toMatchObject({ status: 'PROVIDER_EXTERNAL', authentication: 'UNKNOWN', remoteSessionId: null })
    expect(launch).toHaveBeenNthCalledWith(1, 'https://gemini.google.com/')
    expect(new ProviderExternalRuntime(launch).snapshot('gemini').status).toBe('LOCAL_ONLY')
  })
})

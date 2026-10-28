import { describe, expect, it } from 'vitest'
import { conversationProviderAdapters, gatewaySnapshot, transitionAuth } from './conversation-provider.js'
import { providerNavigationAllowed, providerPartition } from './provider-surface-policy.js'

describe('Truthful provider Focus contract', () => {
  it.each(conversationProviderAdapters)('keeps $providerId authentication and identity unknown until evidence exists', adapter => {
    expect(adapter.authenticationQualified).toBe(false); expect(adapter.supportsRemoteSessionIdentity).toBe(false); expect(adapter.supportsAttachments).toBe(false)
    const snapshot = gatewaySnapshot(adapter.providerId)
    expect(snapshot.authentication).toBe('UNKNOWN'); expect(snapshot.remoteSessionId).toBe(null)
    const gate = transitionAuth(snapshot.state, 'CONNECT'), loading = transitionAuth(gate, 'CONTINUE'), page = transitionAuth(loading, 'PAGE_LOADED')
    expect(page).toBe('AUTH_IN_PROGRESS'); expect(transitionAuth(page, 'EXTERNAL_REQUIRED')).toBe('EXTERNAL_AUTH_REQUIRED')
    expect(transitionAuth(page, 'DISCONNECT')).toBe('DISCONNECTED')
    expect(() => transitionAuth(page, 'EXPIRE')).toThrow('Unsupported')
  })
  it('uses distinct persistent partitions, exact allowed origins, and no embedded Google continuation', () => {
    expect(new Set(conversationProviderAdapters.map(item => providerPartition(item.providerId))).size).toBe(3)
    expect(providerNavigationAllowed('chatgpt', 'https://chatgpt.com.evil.example/')).toBe(false)
    expect(providerNavigationAllowed('claude', 'https://accounts.google.com/')).toBe(false)
    expect(providerNavigationAllowed('gemini', 'https://accounts.google.com/')).toBe(false)
    expect(providerNavigationAllowed('chatgpt', 'javascript:alert(1)')).toBe(false)
    expect(providerNavigationAllowed('chatgpt', 'https://user:password@chatgpt.com/')).toBe(false)
  })
  it('requires explicit human confirmation rather than page load for connected, logout and expiry states', () => {
    expect(transitionAuth('AUTH_IN_PROGRESS', 'USER_SIGNED_IN')).toBe('CONNECTED')
    expect(transitionAuth('CONNECTED', 'EXPIRE')).toBe('SESSION_EXPIRED')
    expect(transitionAuth('CONNECTED', 'USER_SIGNED_OUT')).toBe('AUTH_REQUIRED')
    expect(transitionAuth('AUTH_IN_PROGRESS', 'UNSUPPORTED')).toBe('EMBED_UNSUPPORTED')
    expect(() => transitionAuth('DISCONNECTED', 'USER_SIGNED_IN')).toThrow('Unsupported')
    expect(() => transitionAuth('CONNECTING', 'USER_SIGNED_IN')).toThrow('Unsupported')
  })
})

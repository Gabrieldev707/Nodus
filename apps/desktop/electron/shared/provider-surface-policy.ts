export const providerIds = ['chatgpt', 'claude', 'gemini'] as const
export type ProviderId = typeof providerIds[number]
export interface ProviderExternalState {
  provider: ProviderId
  status: 'LOCAL_ONLY' | 'PROVIDER_EXTERNAL' | 'PROVIDER_UNAVAILABLE'
  authentication: 'UNKNOWN'
  remoteSessionId: null
}
export type ProviderPageStatus = 'CLOSED' | 'LOADING' | 'PAGE_OPEN' | 'UNAVAILABLE'
export interface ProviderSurfaceState {
  provider: ProviderId
  status: ProviderPageStatus
  authentication: 'UNKNOWN'
  remoteSessionId: null
  restriction: string | null
}
export const providerSurfaces = {
  chatgpt: { label: 'ChatGPT', url: 'https://chatgpt.com/', origins: ['https://chatgpt.com', 'https://auth.openai.com'], restriction: 'Login and conversation resume are unverified. Google sign-in requires an external supported browser.' },
  claude: { label: 'Claude', url: 'https://claude.ai/', origins: ['https://claude.ai'], restriction: 'Login and conversation resume are unverified. Google sign-in requires an external supported browser.' },
  gemini: { label: 'Gemini', url: 'https://gemini.google.com/', origins: ['https://gemini.google.com'], restriction: 'Public page only. Google authentication is not supported inside this embedded browser.' },
} as const

export function providerId(value: unknown): ProviderId {
  if (typeof value !== 'string' || !providerIds.includes(value as ProviderId)) throw new Error('Unsupported provider')
  return value as ProviderId
}
export function providerPartition(value: ProviderId): string { return `persist:nodus-provider-${providerId(value)}` }
export function providerNavigationAllowed(provider: ProviderId, value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password && (providerSurfaces[provider].origins as readonly string[]).includes(url.origin)
  } catch { return false }
}
export function closedProviderState(provider: ProviderId): ProviderSurfaceState {
  return { provider, status: 'CLOSED', authentication: 'UNKNOWN', remoteSessionId: null, restriction: providerSurfaces[provider].restriction }
}

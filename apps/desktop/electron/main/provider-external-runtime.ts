import { providerSurfaces, type ProviderExternalState, type ProviderId } from '../shared/provider-surface-policy.js'

/** Launch intent only. The system browser owns authentication and remote state. */
export class ProviderExternalRuntime {
  private readonly states = new Map<ProviderId, ProviderExternalState>()
  constructor(private readonly launch: (url: string) => Promise<void>) {}
  snapshot(provider: ProviderId): ProviderExternalState {
    return { ...(this.states.get(provider) ?? { provider, status: 'LOCAL_ONLY', authentication: 'UNKNOWN', remoteSessionId: null }) }
  }
  async open(provider: ProviderId): Promise<ProviderExternalState> {
    try {
      await this.launch(providerSurfaces[provider].url)
      this.states.set(provider, { provider, status: 'PROVIDER_EXTERNAL', authentication: 'UNKNOWN', remoteSessionId: null })
    } catch {
      this.states.set(provider, { provider, status: 'PROVIDER_UNAVAILABLE', authentication: 'UNKNOWN', remoteSessionId: null })
    }
    return this.snapshot(provider)
  }
}

import { providerIds, providerSurfaces, type ProviderId } from './provider-surface-policy.js'
export type AuthGatewayState = 'DISCONNECTED' | 'CONNECTING' | 'AUTH_REQUIRED' | 'AUTH_IN_PROGRESS' | 'CONNECTED' | 'SESSION_EXPIRED' | 'EXTERNAL_AUTH_REQUIRED' | 'EMBED_UNSUPPORTED' | 'ERROR'
export interface ConversationProviderAdapter {
  providerId: ProviderId; displayName: string
  supportsEmbeddedSurface: boolean; supportsPersistentSession: boolean; supportsExternalFallback: boolean
  supportsAttachments: boolean; supportsCapture: boolean; supportsHistoryCapture: boolean
  supportsRemoteSessionIdentity: boolean; supportsProviderNavigation: boolean; supportsReconnect: boolean
  authenticationQualified: boolean; captureMethod: 'EXPLICIT_USER_PASTE'
}
export const conversationProviderAdapters: readonly ConversationProviderAdapter[] = providerIds.map(providerId => ({
  providerId, displayName: providerSurfaces[providerId].label, supportsEmbeddedSurface: true,
  supportsPersistentSession: true, supportsExternalFallback: true, supportsAttachments: false,
  supportsCapture: true, supportsHistoryCapture: true, supportsRemoteSessionIdentity: false,
  supportsProviderNavigation: true, supportsReconnect: true, authenticationQualified: false,
  captureMethod: 'EXPLICIT_USER_PASTE',
}))
export interface ProviderLoginDiagnostic {
  kind: 'NETWORK_FAILURE' | 'CERTIFICATE_FAILURE' | 'NAVIGATION_TIMEOUT' | 'ORIGIN_BLOCKED' | 'POPUP_BLOCKED' | 'RENDER_PROCESS_GONE'
  stage: 'PROVIDER' | 'AUTHENTICATION' | 'IDENTITY_PROVIDER' | 'OTHER'
  code: number | null
}
export interface ProviderGatewaySnapshot {
  provider: ProviderId; state: AuthGatewayState; page: 'CLOSED' | 'LOADING' | 'OPEN' | 'FAILED'
  authentication: 'UNKNOWN' | 'USER_CONFIRMED'; remoteSessionId: null; restriction: string | null; diagnostic?: ProviderLoginDiagnostic | null
}
export function gatewaySnapshot(provider: ProviderId): ProviderGatewaySnapshot {
  return { provider, state: 'DISCONNECTED', page: 'CLOSED', authentication: 'UNKNOWN', remoteSessionId: null, diagnostic: null, restriction: 'Integrated sign-in is not qualified. Complete sign-in on the official page inside Nodus.' }
}
/** Public page load and external browser launch never establish authentication. */
export function transitionAuth(state: AuthGatewayState, event: 'CONNECT' | 'CONTINUE' | 'PAGE_LOADED' | 'EXTERNAL_REQUIRED' | 'FAIL' | 'EXPIRE' | 'DISCONNECT' | 'USER_SIGNED_IN' | 'USER_SIGNED_OUT' | 'UNSUPPORTED'): AuthGatewayState {
  if (event === 'DISCONNECT') return 'DISCONNECTED'
  if (event === 'FAIL') return 'ERROR'
  if (event === 'EXTERNAL_REQUIRED') return 'EXTERNAL_AUTH_REQUIRED'
  if (event === 'UNSUPPORTED') return 'EMBED_UNSUPPORTED'
  if (event === 'USER_SIGNED_IN' && state === 'AUTH_IN_PROGRESS') return 'CONNECTED'
  if (event === 'USER_SIGNED_OUT' && ['CONNECTED', 'AUTH_IN_PROGRESS', 'SESSION_EXPIRED'].includes(state)) return 'AUTH_REQUIRED'
  if (event === 'CONNECT' && ['DISCONNECTED', 'ERROR', 'SESSION_EXPIRED', 'EXTERNAL_AUTH_REQUIRED', 'EMBED_UNSUPPORTED'].includes(state)) return 'AUTH_REQUIRED'
  if (event === 'CONTINUE' && state === 'AUTH_REQUIRED') return 'CONNECTING'
  if (event === 'PAGE_LOADED' && state === 'CONNECTING') return 'AUTH_IN_PROGRESS'
  if (event === 'EXPIRE' && state === 'CONNECTED') return 'SESSION_EXPIRED'
  throw new Error('Unsupported Auth Gateway transition')
}

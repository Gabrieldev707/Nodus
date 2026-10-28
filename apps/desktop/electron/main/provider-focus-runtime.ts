import { Menu, session, WebContentsView, type BrowserWindow } from 'electron'
import { providerNavigationAllowed, providerPartition, providerSurfaces, type ProviderId } from '../shared/provider-surface-policy.js'
import { gatewaySnapshot, transitionAuth, type ProviderGatewaySnapshot, type ProviderLoginDiagnostic } from '../shared/conversation-provider.js'

/** Discard paths, queries, identities and error descriptions before retaining diagnostics. */
function signInStage(provider: ProviderId, value: string): ProviderLoginDiagnostic['stage'] {
  try {
    const origin = new URL(value).origin
    if (['https://accounts.google.com', 'https://login.microsoftonline.com', 'https://login.live.com', 'https://appleid.apple.com'].includes(origin)) return 'IDENTITY_PROVIDER'
    if (origin === 'https://auth.openai.com') return 'AUTHENTICATION'
    if (origin === new URL(providerSurfaces[provider].url).origin) return 'PROVIDER'
  } catch { /* no raw values are retained */ }
  return 'OTHER'
}

/** Untrusted provider content: no preload, extraction, credential handling or privileged IPC. */
export class ProviderFocusRuntime {
  private active: { provider: ProviderId; owner: string; view: WebContentsView; window: BrowserWindow } | null = null
  private readonly states = new Map<ProviderId, ProviderGatewaySnapshot>()
  private readonly configured = new Set<ProviderId>()
  private generation = 0
  snapshot(provider: ProviderId): ProviderGatewaySnapshot { return { ...(this.states.get(provider) ?? gatewaySnapshot(provider)) } }
  connect(provider: ProviderId): ProviderGatewaySnapshot {
    this.release()
    const prior = this.snapshot(provider)
    this.states.set(provider, { ...prior, state: prior.state === 'AUTH_REQUIRED' ? 'AUTH_REQUIRED' : transitionAuth(prior.state === 'AUTH_IN_PROGRESS' ? 'DISCONNECTED' : prior.state, 'CONNECT'), page: 'CLOSED', diagnostic: null })
    return this.snapshot(provider)
  }
  async open(provider: ProviderId, owner: string, window: BrowserWindow, bounds: { x: number; y: number; width: number; height: number }): Promise<ProviderGatewaySnapshot> {
    const prior = this.snapshot(provider)
    if (prior.state !== 'AUTH_REQUIRED') throw new Error('Continue requires the provider authentication gate')
    this.release(); const generation = ++this.generation
    const partition = session.fromPartition(providerPartition(provider))
    if (!this.configured.has(provider)) {
      partition.setPermissionRequestHandler((_contents, _permission, done) => done(false))
      partition.setPermissionCheckHandler(() => false); partition.setDevicePermissionHandler(() => false)
      partition.setDisplayMediaRequestHandler((_request, done) => done({}))
      partition.on('will-download', event => event.preventDefault()); this.configured.add(provider)
    }
    const view = new WebContentsView({ webPreferences: { session: partition, sandbox: true, contextIsolation: true, nodeIntegration: false, nodeIntegrationInSubFrames: false, nodeIntegrationInWorker: false, webviewTag: false, webSecurity: true, allowRunningInsecureContent: false, plugins: false, navigateOnDragDrop: false } })
    const wc = view.webContents
    const update = (patch: Partial<ProviderGatewaySnapshot>) => { if (generation === this.generation) this.states.set(provider, { ...this.snapshot(provider), ...patch }) }
    let navigationTimeout: ReturnType<typeof setTimeout> | undefined
    const stopTimeout = () => { clearTimeout(navigationTimeout); navigationTimeout = undefined }
    const failLoad = (restriction: string, diagnostic: ProviderLoginDiagnostic) => {
      if (generation !== this.generation) return
      stopTimeout(); update({ state: 'ERROR', page: 'FAILED', authentication: 'UNKNOWN', restriction, diagnostic }); view.setVisible(false)
    }
    const startTimeout = () => {
      stopTimeout(); update({ page: 'LOADING' })
      navigationTimeout = setTimeout(() => {
        if (generation !== this.generation) return
        wc.stop(); failLoad('The sign-in page did not finish loading. Retry inside Nodus; your local drafts are preserved.', { kind: 'NAVIGATION_TIMEOUT', stage: 'AUTHENTICATION', code: null })
      }, 30_000)
    }
    wc.on('did-start-navigation', event => { if (event.isMainFrame && !event.isSameDocument && !['EXTERNAL_AUTH_REQUIRED', 'EMBED_UNSUPPORTED'].includes(this.snapshot(provider).state)) startTimeout() })
    wc.on('did-finish-load', () => {
      stopTimeout()
      if (generation === this.generation && !['ERROR', 'EXTERNAL_AUTH_REQUIRED', 'EMBED_UNSUPPORTED'].includes(this.snapshot(provider).state)) update({ page: 'OPEN', state: this.snapshot(provider).state === 'CONNECTING' ? 'AUTH_IN_PROGRESS' : this.snapshot(provider).state })
    })
    wc.on('did-fail-load', (_event, code, _description, url, mainFrame) => {
      if (mainFrame && code !== -3) failLoad('The sign-in connection failed inside Nodus. Your local drafts are preserved.', { kind: code <= -200 && code > -300 ? 'CERTIFICATE_FAILURE' : 'NETWORK_FAILURE', stage: signInStage(provider, url), code: Number.isInteger(code) ? code : null })
    })
    wc.on('destroyed', stopTimeout)
    const navigation = (event: { preventDefault(): void; url: string; isMainFrame?: boolean }) => {
      if (providerNavigationAllowed(provider, event.url)) return
      if (event.isMainFrame === false) {
        try { if (provider === 'claude' && new URL(event.url).origin === 'https://newassets.hcaptcha.com') return } catch { /* denied below */ }
      }
      event.preventDefault()
      if (event.isMainFrame !== false) {
        stopTimeout()
        update({ state: 'EXTERNAL_AUTH_REQUIRED', diagnostic: { kind: 'ORIGIN_BLOCKED', stage: signInStage(provider, event.url), code: null }, restriction: 'Nodus blocked this sign-in route because it is outside the supported provider origins. Integrated sign-in did not complete.' }); view.setVisible(false)
      }
    }
    wc.on('will-navigate', navigation); wc.on('will-redirect', navigation); wc.on('will-frame-navigate', navigation)
    wc.setWindowOpenHandler(() => { stopTimeout(); update({ state: 'EXTERNAL_AUTH_REQUIRED', diagnostic: { kind: 'POPUP_BLOCKED', stage: 'AUTHENTICATION', code: null }, restriction: 'Nodus blocked the separate sign-in window. Integrated sign-in did not complete.' }); view.setVisible(false); return { action: 'deny' } })
    wc.on('render-process-gone', () => { if (generation !== this.generation) return; this.release(owner); this.states.set(provider, { ...gatewaySnapshot(provider), state: 'ERROR', page: 'FAILED', diagnostic: { kind: 'RENDER_PROCESS_GONE', stage: 'PROVIDER', code: null }, restriction: 'Provider surface stopped. Local drafts are preserved.' }) })
    wc.on('context-menu', (_event, params) => { if (params.selectionText) Menu.buildFromTemplate([{ role: 'copy' }]).popup({ window }) })
    this.active = { provider, owner, view, window }; window.contentView.addChildView(view)
    try { this.bounds(owner, bounds) } catch (cause) { this.release(owner); throw cause }
    update({ state: transitionAuth(prior.state, 'CONTINUE'), page: 'LOADING' })
    startTimeout()
    try { await wc.loadURL(providerSurfaces[provider].url); if (generation === this.generation && this.snapshot(provider).state === 'CONNECTING') update({ state: 'AUTH_IN_PROGRESS', page: 'OPEN' }) }
    catch { if (!['EXTERNAL_AUTH_REQUIRED', 'EMBED_UNSUPPORTED'].includes(this.snapshot(provider).state)) failLoad('The official page could not load inside Nodus. Your local drafts are preserved.', this.snapshot(provider).diagnostic ?? { kind: 'NETWORK_FAILURE', stage: 'PROVIDER', code: null }) }
    finally { stopTimeout() }
    return this.snapshot(provider)
  }
  bounds(owner: string, bounds: { x: number; y: number; width: number; height: number }, visible = true): void {
    const active = this.active; if (!active || active.owner !== owner || active.window.isDestroyed()) return
    const [width = 0, height = 0] = active.window.getContentSize()
    if (bounds.x < 0 || bounds.y < 0 || bounds.width < 100 || bounds.height < 100 || bounds.x + bounds.width > width + 1 || bounds.y + bounds.height > height + 1) throw new Error('Provider bounds must remain inside Focus')
    active.view.setBounds(bounds)
    active.view.setVisible(visible && !['ERROR', 'EXTERNAL_AUTH_REQUIRED', 'EMBED_UNSUPPORTED'].includes(this.snapshot(active.provider).state))
  }
  release(owner?: string): void {
    const active = this.active; if (!active || owner && active.owner !== owner) return
    ++this.generation; this.active = null
    if (!active.window.isDestroyed()) active.window.contentView.removeChildView(active.view)
    if (!active.view.webContents.isDestroyed()) active.view.webContents.close()
    this.states.set(active.provider, gatewaySnapshot(active.provider))
  }
  disconnect(provider: ProviderId): ProviderGatewaySnapshot { if (this.active?.provider === provider) this.release(); this.states.set(provider, gatewaySnapshot(provider)); return this.snapshot(provider) }
  async reset(provider: ProviderId): Promise<ProviderGatewaySnapshot> {
    this.disconnect(provider); const partition = session.fromPartition(providerPartition(provider))
    await partition.closeAllConnections(); await partition.clearStorageData(); await partition.clearCache(); return this.snapshot(provider)
  }
  confirmAuth(provider: ProviderId, owner: string, event: 'USER_SIGNED_IN' | 'USER_SIGNED_OUT' | 'EXPIRE' | 'UNSUPPORTED'): ProviderGatewaySnapshot {
    if (!this.active || this.active.provider !== provider || this.active.owner !== owner) throw new Error('Provider confirmation requires the owned active surface')
    const prior = this.snapshot(provider), state = transitionAuth(prior.state, event)
    const result: ProviderGatewaySnapshot = { ...prior, state, authentication: event === 'USER_SIGNED_IN' ? 'USER_CONFIRMED' : 'UNKNOWN', restriction: event === 'USER_SIGNED_IN' ? 'Sign-in reported by you; Nodus does not inspect credentials, remote identity or conversation content.' : event === 'UNSUPPORTED' ? 'You reported that sign-in did not complete inside Nodus. Your local drafts are preserved.' : 'Sign-out or expiry reported by you. Reconnect directly with the provider; local History is preserved.' }
    this.states.set(provider, result)
    if (event === 'UNSUPPORTED') this.active.view.setVisible(false)
    return result
  }
  shutdown(): void { this.release() }
}

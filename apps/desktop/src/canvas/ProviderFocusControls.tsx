import { Ellipsis, X } from 'lucide-react'
import { Button } from '../appearance/Button.js'
import { enumLabel, productLabel } from '../i18n/i18n.js'
import { t, useLocale } from '../i18n/i18n.js'
import { useEffect, useRef, useState } from 'react'
import { conversationProviderAdapters, gatewaySnapshot, type ProviderGatewaySnapshot } from '../../electron/shared/conversation-provider.js'
import { providerIds, type ProviderId } from '../../electron/shared/provider-surface-policy.js'
import { ProviderGlyph } from '../icons.js'

export function ProviderFocusControls({ projectId, nodeId, provider, onProvider, compact = false }: { compact?: boolean; projectId: string; nodeId: string; provider: string; onProvider: (provider: string) => void }) {
  const locale = useLocale()
  const label = (en: string, br: string) => locale === 'pt-BR' ? br : en

  const selected = providerIds.includes(provider as ProviderId) ? provider as ProviderId : null
  const [owner] = useState(() => crypto.randomUUID()), [snapshot, setSnapshot] = useState<ProviderGatewaySnapshot | null>(null)
  const [pending, setPending] = useState(false), [error, setError] = useState<string | null>(null), [resetGate, setResetGate] = useState(false), [menuOpen, setMenuOpen] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const scope = selected ? { projectId, nodeId, provider: selected, owner } : null
  const bounds = () => {
    const box = host.current?.getBoundingClientRect()
    if (!box || box.width < 100 || box.height < 100) return null
    return { x: Math.max(0, Math.ceil(box.x)), y: Math.max(0, Math.ceil(box.y)), width: Math.floor(box.width) - 1, height: Math.floor(box.height) - 1 }
  }
  const perform = async (operation: () => Promise<ProviderGatewaySnapshot>) => {
    if (pending) return; setPending(true); setError(null)
    try { setSnapshot(await operation()) } catch { setError(t("ui.provider_action_failed_your_local_content_is_preserved_retry_b1ab63")) } finally { setPending(false) }
  }
  useEffect(() => {
    setSnapshot(selected ? gatewaySnapshot(selected) : null); setResetGate(false); setMenuOpen(false); setError(null)
    if (!scope || !window.nodus) return
    let active = true
    const poll = () => void window.nodus!.providerFocus.snapshot(scope).then(value => { if (active) setSnapshot(value) }, () => { if (active) setError(t("ui.provider_state_unavailable_c98d63")) })
    poll(); const timer = window.setInterval(poll, 1000)
    return () => { active = false; clearInterval(timer); void window.nodus?.providerFocus.release(scope).catch(() => undefined) }
  }, [projectId, nodeId, selected, owner])
  useEffect(() => {
    if (!scope || !host.current || !window.nodus) return
    const resize = () => {
      const value = bounds(); if (!value) return
      const modal = [...document.querySelectorAll('[role="dialog"][aria-modal="true"],dialog[open]')].some(element => !element.contains(host.current))
      void window.nodus!.providerFocus.bounds({ ...scope, bounds: value, visible: !modal && !resetGate }).catch(() => setError(t("ui.provider_surface_geometry_unavailable_228579")))
    }
    const observer = new ResizeObserver(resize); observer.observe(host.current)
    const overlays = new MutationObserver(resize); overlays.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'inert'] })
    window.addEventListener('resize', resize); window.addEventListener('scroll', resize, true); resize()
    return () => { observer.disconnect(); overlays.disconnect(); window.removeEventListener('resize', resize); window.removeEventListener('scroll', resize, true) }
  }, [selected, owner, resetGate, snapshot?.page, snapshot?.state])
  const blocked = snapshot && ['EXTERNAL_AUTH_REQUIRED', 'EMBED_UNSUPPORTED', 'ERROR', 'SESSION_EXPIRED'].includes(snapshot.state)
  const opened = snapshot && ['CONNECTING', 'AUTH_IN_PROGRESS', 'CONNECTED'].includes(snapshot.state)
  const connect = () => {
    if (!scope) return
    void perform(async () => {
      const gate = await window.nodus!.providerFocus.connect(scope)
      setSnapshot(gate)
      // Commit the visible host before measuring; one click opens the official page.
      await new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
      const value = bounds()
      if (!value) throw new Error('Provider surface unavailable')
      return window.nodus!.providerFocus.open({ ...scope, bounds: value })
    })
  }
  const diagnostic = snapshot?.diagnostic
  const diagnosticMessage = diagnostic?.kind === 'ORIGIN_BLOCKED' ? label('Nodus blocked this sign-in route.', 'O Nodus bloqueou esta rota de login.')
    : diagnostic?.kind === 'POPUP_BLOCKED' ? label('Nodus blocked the sign-in window.', 'O Nodus bloqueou a janela de login.')
    : diagnostic?.kind === 'CERTIFICATE_FAILURE' ? label('The secure connection could not be verified.', 'Não foi possível verificar a conexão segura.')
    : diagnostic?.kind === 'NETWORK_FAILURE' ? label('The sign-in connection failed.', 'A conexão do login falhou.')
    : diagnostic?.kind === 'NAVIGATION_TIMEOUT' ? label('The sign-in page did not finish loading.', 'A página de login não terminou de carregar.')
    : diagnostic?.kind === 'RENDER_PROCESS_GONE' ? label('The provider view stopped.', 'A página do provedor parou.') : null
  const entry = <div className="provider-entry">
    {selected ? <ProviderGlyph provider={selected} /> : null}
    <h2>{blocked ? label('Sign-in was not completed', 'O login não foi concluído') : label('Sign in to chat here', 'Entre para conversar aqui')}</h2>
    <p>{blocked ? productLabel(snapshot?.restriction) : label('Open the official sign-in page inside Nodus.', 'Abra a página oficial de login dentro do Nodus.')}</p>
    {diagnosticMessage ? <small role="status">{diagnosticMessage}{diagnostic?.stage === 'IDENTITY_PROVIDER' ? label(' · Identity provider', ' · Provedor de identidade') : diagnostic?.stage === 'AUTHENTICATION' ? label(' · Authentication', ' · Autenticação') : ''}{diagnostic?.code !== null ? ' · '+diagnostic?.code : ''}</small> : null}
    <div className="provider-entry-actions"><Button variant="primary" disabled={pending} onClick={connect}>{pending ? label('Opening…', 'Abrindo…') : blocked ? label('Retry inside Nodus', 'Tentar novamente no Nodus') : label('Open '+(selected ? conversationProviderAdapters.find(a=>a.providerId===selected)?.displayName : '')+' in Nodus', 'Abrir '+(selected ? conversationProviderAdapters.find(a=>a.providerId===selected)?.displayName : '')+' no Nodus')}</Button></div>
  </div>
  return <section className={'provider-focus-controls' + (compact ? ' provider-focus-controls--compact' : '')} aria-label={t('ui.conversation_providers_d24684')}>
    {!compact ? <div className="provider-picker">{conversationProviderAdapters.map(adapter => <Button key={adapter.providerId} variant="ghost" aria-pressed={adapter.providerId === selected} disabled={pending} onClick={() => { onProvider(adapter.providerId); void perform(() => window.nodus!.providerFocus.connect({ projectId, nodeId, provider: adapter.providerId, owner })) }}><ProviderGlyph provider={adapter.providerId}/>{adapter.displayName}</Button>)}</div> : null}
    {scope && snapshot ? <>
      <div className="provider-session-bar"><small role="status">{snapshot.state === 'AUTH_IN_PROGRESS' ? t('ui.sign_in_not_confirmed_4907b8') : snapshot.state === 'CONNECTED' ? label('Sign-in reported by you', 'Login informado por você') : enumLabel(snapshot.state)}</small><div className="provider-actions"><Button variant="icon" aria-label={t('ui.session_options_0bccf5')} aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><Ellipsis size={18} aria-hidden="true" /></Button></div></div>
      {menuOpen ? <div className="provider-session-menu" role="dialog" aria-modal="true" aria-label={t('ui.session_options_0bccf5')} onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setMenuOpen(false) } }}>
        <div className="hybrid-panel-heading"><strong>{t('ui.session_options_0bccf5')}</strong><Button variant="icon" aria-label={label('Close session options', 'Fechar opções da sessão')} onClick={() => setMenuOpen(false)}><X size={16} aria-hidden="true" /></Button></div>
        {snapshot.state === 'AUTH_IN_PROGRESS' ? <><Button variant="ghost" disabled={pending} onClick={() => { setMenuOpen(false); void perform(() => window.nodus!.providerFocus.confirmAuth({ ...scope, event: 'USER_SIGNED_IN' })) }}>{t('ui.i_signed_in_successfully_c493bf')}</Button><Button variant="ghost" disabled={pending} onClick={() => { setMenuOpen(false); void perform(() => window.nodus!.providerFocus.confirmAuth({ ...scope, event: 'UNSUPPORTED' })) }}>{t('ui.embedded_login_is_blocked_adf7c8')}</Button></> : null}
        {snapshot.state === 'CONNECTED' ? <><Button variant="ghost" disabled={pending} onClick={() => { setMenuOpen(false); void perform(() => window.nodus!.providerFocus.confirmAuth({ ...scope, event: 'USER_SIGNED_OUT' })) }}>{t('ui.i_signed_out_4b38d5')}</Button><Button variant="ghost" disabled={pending} onClick={() => { setMenuOpen(false); void perform(() => window.nodus!.providerFocus.confirmAuth({ ...scope, event: 'EXPIRE' })) }}>{t('ui.my_session_expired_93d35b')}</Button></> : null}
        <Button variant="ghost" disabled={pending} onClick={() => { setMenuOpen(false); void connect() }}>{t('ui.reconnect_bf8a9e')}</Button><Button variant="ghost" disabled={pending} onClick={() => { setMenuOpen(false); void perform(() => window.nodus!.providerFocus.disconnect(scope)) }}>{t('ui.disconnect_acfc5b')}</Button><Button variant="ghost" disabled={pending} onClick={() => { setMenuOpen(false); setResetGate(true) }}>{t('ui.reset_this_provider_session_ceff2e')}</Button><small>{t('ui.each_provider_has_its_own_isolated_session_disconnect_closes_43b2a2')}</small>
      </div> : null}
      {resetGate ? <div className="provider-session-menu" role="dialog" aria-modal="true" aria-label={t('ui.reset_provider_confirmation_55345c')}><p>{t('ui.clear_this_provider_s_nodus_cookies_and_cache_other_provider_e79b50')}</p><div className="provider-actions"><Button variant="destructive" disabled={pending} onClick={() => { setResetGate(false); void perform(() => window.nodus!.providerFocus.reset(scope)) }}>{t('ui.clear_session_42f133')}</Button><Button variant="secondary" onClick={() => setResetGate(false)}>{t('ui.cancel_reset_1a36e3')}</Button></div></div> : null}
      {!opened && snapshot.state !== 'AUTH_REQUIRED' ? entry : null}
      <div className="provider-focus-host" data-gateway-state={snapshot.state} ref={host} hidden={!['AUTH_REQUIRED', 'CONNECTING', 'AUTH_IN_PROGRESS', 'CONNECTED'].includes(snapshot.state)} aria-label={t('ui.value_isolated_provider_surface_c098d1', { value0: selected ?? '' })} tabIndex={-1}>{snapshot.state === 'AUTH_REQUIRED' ? entry : snapshot.state === 'CONNECTING' ? <p role="status">{label('Opening the official page…', 'Abrindo a página oficial…')}</p> : null}</div>
    </> : null}
    {error ? <p role="alert" className="provider-feedback">{error}</p> : null}
  </section>
}

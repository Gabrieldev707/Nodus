import { MoreHorizontal } from 'lucide-react'
import { Button } from '../appearance/Button.js'
import { enumLabel, productLabel } from '../i18n/i18n.js'
import { t, useLocale } from '../i18n/i18n.js'
import { useEffect, useRef, useState } from 'react'
import { conversationProviderAdapters, gatewaySnapshot, type ProviderGatewaySnapshot } from '../../electron/shared/conversation-provider.js'
import { providerIds, type ProviderId } from '../../electron/shared/provider-surface-policy.js'
import { providerSurfaces } from '../../electron/shared/provider-surface-policy.js'
import { ProviderGlyph } from '../icons.js'

export function ProviderFocusControls({ projectId, nodeId, provider, onProvider, compact = false }: { compact?: boolean; projectId: string; nodeId: string; provider: string; onProvider: (provider: string) => void }) {
  useLocale()

  const selected = providerIds.includes(provider as ProviderId) ? provider as ProviderId : null
  const [owner] = useState(() => crypto.randomUUID()), [snapshot, setSnapshot] = useState<ProviderGatewaySnapshot | null>(null)
  const [pending, setPending] = useState(false), [error, setError] = useState<string | null>(null), [resetGate, setResetGate] = useState(false), [more, setMore] = useState(false)
  const [browserNotice, setBrowserNotice] = useState<string | null>(null)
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
  const openBrowser = async () => {
    if (!selected || pending) return
    setPending(true); setError(null); setBrowserNotice(null)
    try {
      const result = await window.nodus!.conversation.openProvider(selected)
      if (result.status === 'PROVIDER_UNAVAILABLE') setError(t("ui.your_browser_could_not_be_opened_copy_the_provider_link_and__e8204c"))
      else setBrowserNotice('Opened in your default browser. Continue the conversation there, then copy and paste a chosen excerpt into Nodus. Browser sign-in does not connect the embedded session.')
    } catch { setError(t("ui.your_browser_could_not_be_opened_copy_the_provider_link_and__e26d2e")) }
    finally { setPending(false) }
  }
  const copyLink = async () => {
    if (!selected) return
    try { await navigator.clipboard.writeText(providerSurfaces[selected].url); setBrowserNotice('Provider link copied. Open it in your browser; only excerpts you paste here return to Nodus.') }
    catch { setError(t("ui.copy_this_address_into_your_browser_value_95e124", { value0: providerSurfaces[selected].url })) }
  }
  useEffect(() => {
    setSnapshot(selected ? gatewaySnapshot(selected) : null); setResetGate(false); setError(null); setBrowserNotice(null)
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
  return <section className={'provider-focus-controls' + (compact ? ' provider-focus-controls--compact' : '')} aria-label={t("ui.conversation_providers_d24684")}>
    <div className="provider-connect-row"><span>{t("ui.connect_1a2303")}</span>{conversationProviderAdapters.filter(adapter => !compact || selected === adapter.providerId).map(adapter => <Button variant="ghost" key={adapter.providerId} type="button" aria-pressed={selected === adapter.providerId} disabled={pending} onClick={() => {
      onProvider(adapter.providerId)
      void perform(() => window.nodus!.providerFocus.connect({ projectId, nodeId, provider: adapter.providerId, owner }))
    }}><ProviderGlyph provider={adapter.providerId} />{adapter.displayName}</Button>)}<Button variant="icon" type="button" aria-label={t("ui.more_providers_985a42")} aria-expanded={more} onClick={() => setMore(!more)}><MoreHorizontal size={16} /></Button></div>
    {more ? <p>{t("ui.more_providers_are_not_configured_chatgpt_claude_and_gemini__959f34")}</p> : null}
    {selected && scope && snapshot ? <>
      <div className="provider-session-bar"><small role="status">{snapshot.state === 'AUTH_IN_PROGRESS' ? t("ui.sign_in_not_confirmed_4907b8") : snapshot.state === 'CONNECTED' ? t("ui.sign_in_confirmed_by_you_befc32") : enumLabel(snapshot.state)}</small><div className="provider-actions"><Button variant="ghost" actionIcon="external" type="button" disabled={pending} onClick={() => void openBrowser()}>{t("ui.open_browser_b84a7d")}</Button><Button variant="ghost" actionIcon="copy" type="button" disabled={pending} onClick={() => void copyLink()}>{t("ui.copy_link_dbf362")}</Button></div></div>
      {['EXTERNAL_AUTH_REQUIRED', 'EMBED_UNSUPPORTED', 'ERROR', 'SESSION_EXPIRED'].includes(snapshot.state) ? <div className="provider-auth-gate" role="status"><strong>{t("ui.continue_in_your_browser_827429")}</strong><p>{productLabel(snapshot.restriction)}</p><p>{t("ui.sign_in_and_chat_there_then_paste_only_the_excerpt_you_choos_18ca3e")}</p><div className="provider-actions"><Button variant="ghost" type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.disconnect(scope))}>{t("ui.cancel_19766e")}</Button><Button variant="secondary" type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.connect(scope))}>{t("ui.retry_942087")}</Button></div></div> : null}
      <details className="provider-menu"><summary>{t("ui.session_options_0bccf5")}</summary><p>{t("ui.each_provider_has_its_own_isolated_session_disconnect_closes_43b2a2")}</p><div className="provider-actions">
      {snapshot.state === 'AUTH_IN_PROGRESS' ? <><Button variant="secondary" type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.confirmAuth({ ...scope, event: 'USER_SIGNED_IN' }))}>{t("ui.i_signed_in_successfully_c493bf")}</Button><Button variant="secondary" type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.confirmAuth({ ...scope, event: 'UNSUPPORTED' }))}>{t("ui.embedded_login_is_blocked_adf7c8")}</Button></> : null}
      {snapshot.state === 'CONNECTED' ? <><Button variant="secondary" type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.confirmAuth({ ...scope, event: 'USER_SIGNED_OUT' }))}>{t("ui.i_signed_out_4b38d5")}</Button><Button variant="secondary" type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.confirmAuth({ ...scope, event: 'EXPIRE' }))}>{t("ui.my_session_expired_93d35b")}</Button></> : null}
      <Button variant="secondary" type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.connect(scope))}>{t("ui.reconnect_bf8a9e")}</Button><Button variant="destructive" type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.disconnect(scope))}>{t("ui.disconnect_acfc5b")}</Button><Button variant="destructive" type="button" disabled={pending} onClick={() => setResetGate(true)}>{t("ui.reset_this_provider_session_ceff2e")}</Button></div></details>
      {resetGate ? <div role="group" aria-label={t("ui.reset_provider_confirmation_55345c")}><p>{t("ui.clear_this_provider_s_nodus_cookies_and_cache_other_provider_e79b50")}</p><Button variant="secondary" type="button" disabled={pending} onClick={() => { setResetGate(false); void perform(() => window.nodus!.providerFocus.reset(scope)) }}>{t("ui.clear_session_42f133")}</Button><Button variant="ghost" type="button" onClick={() => setResetGate(false)}>{t("ui.cancel_reset_1a36e3")}</Button></div> : null}
      <div className="provider-focus-host" data-gateway-state={snapshot.state} ref={host} hidden={!['AUTH_REQUIRED', 'CONNECTING', 'AUTH_IN_PROGRESS', 'CONNECTED'].includes(snapshot.state)} aria-label={t("ui.value_isolated_provider_surface_c098d1", { value0: selected })} tabIndex={-1}>{snapshot.state === 'AUTH_REQUIRED' ? <div className="provider-auth-gate"><strong>{t("ui.choose_where_to_sign_in_c2b82d")}</strong><p>{t("ui.use_your_browser_for_google_sign_in_or_an_existing_account_e_7bf98f")}</p><div className="provider-actions"><Button variant="primary" type="button" disabled={pending} onClick={() => { const value = bounds(); if (value) void perform(() => window.nodus!.providerFocus.open({ ...scope, bounds: value })); else setError(t("ui.focus_is_too_small_for_a_provider_surface_929765")) }} title={t("ui.try_isolated_sign_in_inside_nodus_3bb538")}>{t("ui.continue_31fbef")}</Button><Button variant="ghost" type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.disconnect(scope))}>{t("ui.cancel_19766e")}</Button></div></div> : null}</div>
    </> : null}
    {error ? <p role="alert">{error}</p> : null}
    {browserNotice ? <p className="provider-browser-notice" role="status">{browserNotice}</p> : null}
  </section>
}

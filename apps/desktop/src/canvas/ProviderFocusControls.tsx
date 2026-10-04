import { useEffect, useRef, useState } from 'react'
import { conversationProviderAdapters, gatewaySnapshot, type ProviderGatewaySnapshot } from '../../electron/shared/conversation-provider.js'
import { providerIds, type ProviderId } from '../../electron/shared/provider-surface-policy.js'
import { providerSurfaces } from '../../electron/shared/provider-surface-policy.js'
import { ProviderGlyph } from '../icons.js'

export function ProviderFocusControls({ projectId, nodeId, provider, onProvider }: { projectId: string; nodeId: string; provider: string; onProvider: (provider: string) => void }) {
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
    try { setSnapshot(await operation()) } catch { setError('Provider action failed. Your local content is preserved; retry or open in browser.') } finally { setPending(false) }
  }
  const openBrowser = async () => {
    if (!selected || pending) return
    setPending(true); setError(null); setBrowserNotice(null)
    try {
      const result = await window.nodus!.conversation.openProvider(selected)
      if (result.status === 'PROVIDER_UNAVAILABLE') setError('Your browser could not be opened. Copy the provider link and open it in Chrome, Edge or another supported browser.')
      else setBrowserNotice('Opened in your default browser. Continue the conversation there, then copy and paste a chosen excerpt into Nodus. Browser sign-in does not connect the embedded session.')
    } catch { setError('Your browser could not be opened. Copy the provider link and open it in your browser.') }
    finally { setPending(false) }
  }
  const copyLink = async () => {
    if (!selected) return
    try { await navigator.clipboard.writeText(providerSurfaces[selected].url); setBrowserNotice('Provider link copied. Open it in your browser; only excerpts you paste here return to Nodus.') }
    catch { setError(`Copy this address into your browser: ${providerSurfaces[selected].url}`) }
  }
  useEffect(() => {
    setSnapshot(selected ? gatewaySnapshot(selected) : null); setResetGate(false); setError(null); setBrowserNotice(null)
    if (!scope || !window.nodus) return
    let active = true
    const poll = () => void window.nodus!.providerFocus.snapshot(scope).then(value => { if (active) setSnapshot(value) }, () => { if (active) setError('Provider state unavailable') })
    poll(); const timer = window.setInterval(poll, 1000)
    return () => { active = false; clearInterval(timer); void window.nodus?.providerFocus.release(scope).catch(() => undefined) }
  }, [projectId, nodeId, selected, owner])
  useEffect(() => {
    if (!scope || !host.current || !window.nodus) return
    const resize = () => {
      const value = bounds(); if (!value) return
      const modal = [...document.querySelectorAll('[role="dialog"][aria-modal="true"],dialog[open]')].some(element => !element.contains(host.current))
      void window.nodus!.providerFocus.bounds({ ...scope, bounds: value, visible: !modal && !resetGate }).catch(() => setError('Provider surface geometry unavailable'))
    }
    const observer = new ResizeObserver(resize); observer.observe(host.current)
    const overlays = new MutationObserver(resize); overlays.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'inert'] })
    window.addEventListener('resize', resize); window.addEventListener('scroll', resize, true); resize()
    return () => { observer.disconnect(); overlays.disconnect(); window.removeEventListener('resize', resize); window.removeEventListener('scroll', resize, true) }
  }, [selected, owner, resetGate, snapshot?.page, snapshot?.state])
  return <section className="provider-focus-controls" aria-label="Conversation providers">
    <div className="provider-connect-row"><span>Connect</span>{conversationProviderAdapters.map(adapter => <button key={adapter.providerId} type="button" aria-pressed={selected === adapter.providerId} disabled={pending} onClick={() => {
      onProvider(adapter.providerId)
      void perform(() => window.nodus!.providerFocus.connect({ projectId, nodeId, provider: adapter.providerId, owner }))
    }}><ProviderGlyph provider={adapter.providerId} />{adapter.displayName}</button>)}<button type="button" aria-label="More providers" aria-expanded={more} onClick={() => setMore(!more)}>…</button></div>
    {more ? <p>More providers are not configured. ChatGPT, Claude and Gemini are the current adapters.</p> : null}
    {selected && scope && snapshot ? <>
      <div className="provider-session-bar"><small role="status">{snapshot.state === 'AUTH_IN_PROGRESS' ? 'Sign-in not confirmed' : snapshot.state === 'CONNECTED' ? 'Sign-in confirmed by you' : snapshot.state.replaceAll('_', ' ').toLowerCase()}</small><div className="provider-actions"><button type="button" disabled={pending} onClick={() => void openBrowser()}>Open browser</button><button type="button" disabled={pending} onClick={() => void copyLink()}>Copy link</button></div></div>
      {['EXTERNAL_AUTH_REQUIRED', 'EMBED_UNSUPPORTED', 'ERROR', 'SESSION_EXPIRED'].includes(snapshot.state) ? <div className="provider-auth-gate" role="status"><strong>Continue in your browser</strong><p>{snapshot.restriction}</p><p>Sign in and chat there, then paste only the excerpt you choose into this Conversation.</p><div className="provider-actions"><button type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.disconnect(scope))}>Cancel</button><button type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.connect(scope))}>Retry</button></div></div> : null}
      <details className="provider-menu"><summary>Session options</summary><p>Each provider has its own isolated session. Disconnect closes its page; Reset clears only its local cookies and cache.</p><div className="provider-actions">
      {snapshot.state === 'AUTH_IN_PROGRESS' ? <><button type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.confirmAuth({ ...scope, event: 'USER_SIGNED_IN' }))}>I signed in successfully</button><button type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.confirmAuth({ ...scope, event: 'UNSUPPORTED' }))}>Embedded login is blocked</button></> : null}
      {snapshot.state === 'CONNECTED' ? <><button type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.confirmAuth({ ...scope, event: 'USER_SIGNED_OUT' }))}>I signed out</button><button type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.confirmAuth({ ...scope, event: 'EXPIRE' }))}>My session expired</button></> : null}
      <button type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.connect(scope))}>Reconnect</button><button type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.disconnect(scope))}>Disconnect</button><button type="button" disabled={pending} onClick={() => setResetGate(true)}>Reset this provider session</button></div></details>
      {resetGate ? <div role="group" aria-label="Reset provider confirmation"><p>Clear this provider's Nodus cookies and cache? Other provider sessions and local History are preserved.</p><button type="button" disabled={pending} onClick={() => { setResetGate(false); void perform(() => window.nodus!.providerFocus.reset(scope)) }}>Clear session</button><button type="button" onClick={() => setResetGate(false)}>Cancel reset</button></div> : null}
      <div className="provider-focus-host" data-gateway-state={snapshot.state} ref={host} hidden={!['AUTH_REQUIRED', 'CONNECTING', 'AUTH_IN_PROGRESS', 'CONNECTED'].includes(snapshot.state)} aria-label={`${selected} isolated provider surface`} tabIndex={-1}>{snapshot.state === 'AUTH_REQUIRED' ? <div className="provider-auth-gate"><strong>Choose where to sign in</strong><p>Use your browser for Google sign-in or an existing account. Email sign-in inside Nodus may also be refused by the provider. Your browser session stays in your browser.</p><div className="provider-actions"><button type="button" disabled={pending} onClick={() => { const value = bounds(); if (value) void perform(() => window.nodus!.providerFocus.open({ ...scope, bounds: value })); else setError('Focus is too small for a provider surface.') }} title="Try isolated sign-in inside Nodus">Continue</button><button type="button" disabled={pending} onClick={() => void perform(() => window.nodus!.providerFocus.disconnect(scope))}>Cancel</button></div></div> : null}</div>
    </> : null}
    {error ? <p role="alert">{error}</p> : null}
    {browserNotice ? <p className="provider-browser-notice" role="status">{browserNotice}</p> : null}
  </section>
}

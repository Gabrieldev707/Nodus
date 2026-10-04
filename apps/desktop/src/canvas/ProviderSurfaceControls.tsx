import { useEffect, useState } from 'react'
import { providerIds, providerSurfaces, type ProviderId, type ProviderSurfaceState } from '../../electron/shared/provider-surface-policy.js'
import './provider-surface.css'

export function ProviderSurfaceControls({ provider, compact = false }: { provider: string; compact?: boolean }) {
  const selected = providerIds.includes(provider as ProviderId) ? provider as ProviderId : null
  const [snapshot, setSnapshot] = useState<ProviderSurfaceState | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setSnapshot(null); setError(null)
    if (!selected || !window.nodus?.conversation.providerSnapshot) return
    let current = true
    const refresh = () => { void window.nodus!.conversation.providerSnapshot(selected).then(value => { if (current) setSnapshot(value) }, () => { if (current) setError('Provider page state unavailable') }) }
    refresh(); const timer = window.setInterval(refresh, 2000)
    return () => { current = false; window.clearInterval(timer) }
  }, [selected])
  if (!selected) return <small>LOCAL_CAPTURE · no provider page linked</small>
  const status = snapshot?.provider === selected ? snapshot.status : 'CLOSED'
  const act = async (operation: 'openProvider' | 'closeProvider' | 'resetProvider') => {
    if (!window.nodus || pending) return
    setPending(true); setError(null)
    try { await window.nodus.conversation[operation](selected); setSnapshot(await window.nodus.conversation.providerSnapshot(selected)) }
    catch { setError('Provider page could not complete this action. Local content was not sent.') }
    finally { setPending(false) }
  }
  return <div className="provider-surface-controls" aria-label="Real provider page">
    <small role="status">{status === 'PAGE_OPEN' ? 'Provider page open · login status unknown' : status === 'LOADING' ? 'Provider page loading' : status === 'UNAVAILABLE' ? 'Provider page unavailable' : 'Provider page closed'} · LOCAL_CAPTURE</small>
    <button disabled={pending} type="button" onClick={() => void act('openProvider')}>Open {providerSurfaces[selected].label} page</button>
    {!compact ? <>
      <p>Chat in the separate real provider window. Paste only your selected excerpt here. This local field never sends a message.</p>
      <details><summary>Session and privacy</summary><p>{snapshot?.restriction ?? providerSurfaces[selected].restriction}</p><p>Login storage belongs to this provider’s isolated profile across projects. Reopening the page does not prove conversation resume. Remote session ID unavailable. Nodus does not read cookies or remote history.</p>
        <button disabled={pending || status === 'CLOSED'} type="button" onClick={() => void act('closeProvider')}>Close provider page</button>
        <button disabled={pending} type="button" onClick={() => void act('resetProvider')}>Reset local provider storage…</button>
      </details>
    </> : null}
    {error ? <small role="alert">{error}</small> : null}
  </div>
}

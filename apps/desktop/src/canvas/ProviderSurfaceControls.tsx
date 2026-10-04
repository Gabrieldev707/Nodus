import { useEffect, useState } from 'react'
import { providerIds, providerSurfaces, type ProviderId, type ProviderExternalState } from '../../electron/shared/provider-surface-policy.js'
import './provider-surface.css'

export function ProviderSurfaceControls({ provider, compact = false }: { provider: string; compact?: boolean }) {
  const selected = providerIds.includes(provider as ProviderId) ? provider as ProviderId : null
  const [snapshot, setSnapshot] = useState<ProviderExternalState | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setSnapshot(null); setError(null)
    if (!selected || !window.nodus?.conversation.providerSnapshot) return
    let current = true
    void window.nodus.conversation.providerSnapshot(selected).then(value => { if (current) setSnapshot(value) }, () => { if (current) setError('Provider launch state unavailable') })
    return () => { current = false }
  }, [selected])
  if (!selected) return <small>LOCAL_ONLY · explicit local content</small>
  const status = snapshot?.provider === selected ? snapshot.status : 'LOCAL_ONLY'
  const open = async () => {
    if (!window.nodus || pending) return
    setPending(true); setError(null)
    try { setSnapshot(await window.nodus.conversation.openProvider(selected)) }
    catch { setError('External browser could not be opened. Your local content was not sent.') }
    finally { setPending(false) }
  }
  return <div className="provider-surface-controls" aria-label="External provider">
    <small role="status">{status === 'PROVIDER_EXTERNAL' ? 'External browser launch requested · login unknown' : status === 'PROVIDER_UNAVAILABLE' ? 'External browser unavailable · retry opening' : 'EXTERNAL_PROVIDER · local content only'}</small>
    {!compact ? <button disabled={pending} type="button" onClick={() => void open()}>Open in {providerSurfaces[selected].label}</button> : null}
    {!compact ? <p>Chat and sign in in your normal browser. Paste a selected excerpt here. Nodus does not send messages, read remote history or restore remote sessions.</p> : null}
    {error ? <small role="alert">{error}</small> : null}
  </div>
}

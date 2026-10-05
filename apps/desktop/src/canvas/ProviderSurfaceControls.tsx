import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import { useEffect, useState } from 'react'
import { providerIds, providerSurfaces, type ProviderId, type ProviderExternalState } from '../../electron/shared/provider-surface-policy.js'
import './provider-surface.css'

export function ProviderSurfaceControls({ provider, compact = false }: { provider: string; compact?: boolean }) {
  useLocale()

  const selected = providerIds.includes(provider as ProviderId) ? provider as ProviderId : null
  const [snapshot, setSnapshot] = useState<ProviderExternalState | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    setSnapshot(null); setError(null)
    if (!selected || !window.nodus?.conversation.providerSnapshot) return
    let current = true
    void window.nodus.conversation.providerSnapshot(selected).then(value => { if (current) setSnapshot(value) }, () => { if (current) setError(t("ui.provider_launch_state_unavailable_b80083")) })
    return () => { current = false }
  }, [selected])
  if (!selected) return <small>{t("ui.local_only_explicit_local_content_fe9ce2")}</small>
  const status = snapshot?.provider === selected ? snapshot.status : 'LOCAL_ONLY'
  const open = async () => {
    if (!window.nodus || pending) return
    setPending(true); setError(null)
    try { setSnapshot(await window.nodus.conversation.openProvider(selected)) }
    catch { setError(t("ui.external_browser_could_not_be_opened_your_local_content_was__61dbc7")) }
    finally { setPending(false) }
  }
  return <div className="provider-surface-controls" aria-label={t("ui.external_provider_eda380")}>
    <small role="status">{status === 'PROVIDER_EXTERNAL' ? t("ui.external_browser_launch_requested_login_unknown_dc63ad") : status === 'PROVIDER_UNAVAILABLE' ? t("ui.external_browser_unavailable_retry_opening_924c74") : t("ui.external_provider_local_content_only_54440a")}</small>
    {!compact ? <Button variant="ghost" disabled={pending} type="button" onClick={() => void open()}>{t("ui.open_in_value_589f4e", { value0: providerSurfaces[selected].label })}</Button> : null}
    {!compact ? <p>{t("ui.chat_and_sign_in_in_your_normal_browser_paste_a_selected_exc_a075c1")}</p> : null}
    {error ? <small role="alert">{error}</small> : null}
  </div>
}

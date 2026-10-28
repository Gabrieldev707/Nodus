import { t, useLocale } from '../i18n/i18n.js'
import { providerIds, type ProviderId } from '../../electron/shared/provider-surface-policy.js'
import './provider-surface.css'

export function ProviderSurfaceControls({ provider, compact = false }: { provider: string; compact?: boolean }) {
  const locale = useLocale()
  if (!providerIds.includes(provider as ProviderId)) return <small>{t('ui.local_only_explicit_local_content_fe9ce2')}</small>
  return <div className="provider-surface-controls" aria-label={t('ui.conversation_providers_d24684')}>
    {!compact ? <small>{locale === 'pt-BR' ? 'Abra a Conversation para acessar o login integrado.' : 'Open Conversation to access integrated sign-in.'}</small> : null}
  </div>
}

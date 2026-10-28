import { NodusMark } from './NodusMark.js'
import { t, useLocale } from '../i18n/i18n.js'
import './startup.css'

/** Presentation of the existing navigation initialization, without timers or new owners. */
export function StartupSurface() {
  useLocale()
  return <main className="startup-surface" data-brand-asset-status="derived-from-official-reference">
    <div className="startup-surface__identity" role="status" aria-live="polite" aria-atomic="true">
      <NodusMark className="startup-surface__mark" />
      <h1>{t('ui.nodus_e9fdd3')}</h1>
      <p>{t('polish.openingWorkspace')}</p>
    </div>
  </main>
}

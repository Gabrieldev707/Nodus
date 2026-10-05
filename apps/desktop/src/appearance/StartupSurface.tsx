import { Workflow } from 'lucide-react'
import { t, useLocale } from '../i18n/i18n.js'
import './startup.css'

/** Presentation of the existing navigation initialization, without timers or new owners. */
export function StartupSurface() {
  useLocale()
  return <main className="startup-surface" data-brand-asset-status="pending-original">
    <div className="startup-surface__identity" role="status" aria-live="polite" aria-atomic="true">
      <Workflow aria-hidden="true" className="startup-surface__mark" strokeWidth={1.4} />
      <h1>{t('ui.nodus_e9fdd3')}</h1>
      <p>{t('polish.openingWorkspace')}</p>
    </div>
  </main>
}

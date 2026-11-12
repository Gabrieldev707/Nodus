import { Button } from '../appearance/Button.js'
import { t, useLocale, productLabel, notificationText } from '../i18n/i18n.js'
import { X } from 'lucide-react'
import type { NotificationPresentation } from '@nodus/orchestration'

export function NotificationToasts({ toasts, onOpen, onDismiss }: {
  readonly toasts: readonly NotificationPresentation[]
  readonly onOpen: (toast: NotificationPresentation) => void
  readonly onDismiss: (id: string) => void
}) {
  useLocale()

  return <div className="notification-toasts" aria-label={t("ui.recent_notifications_11bc04")} aria-live="polite">
    {toasts.map(toast => <article key={toast.notificationId} data-severity={toast.severity}>
      <div><strong>{productLabel(toast.title)}</strong><p>{notificationText(toast.body)}</p></div>
      <div className="notification-toast-actions"><Button variant="ghost" type="button" onClick={() => onOpen(toast)}>{t("ui.open_ed077f")}</Button><Button variant="icon" className="icon-button" type="button" aria-label={t("ui.dismiss_toast_dfc6e1")} onClick={() => onDismiss(toast.notificationId)}><X /></Button></div>
    </article>)}
  </div>
}

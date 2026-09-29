import { X } from 'lucide-react'
import type { NotificationPresentation } from '@nodus/orchestration'

export function NotificationToasts({ toasts, onOpen, onDismiss }: {
  readonly toasts: readonly NotificationPresentation[]
  readonly onOpen: (toast: NotificationPresentation) => void
  readonly onDismiss: (id: string) => void
}) {
  return <div className="notification-toasts" aria-label="Recent notifications" aria-live="polite">
    {toasts.map(toast => <article key={toast.notificationId} data-severity={toast.severity}>
      <div><strong>{toast.title}</strong><p>{toast.body}</p></div>
      <div className="notification-toast-actions"><button type="button" onClick={() => onOpen(toast)}>Open</button><button className="icon-button" type="button" aria-label="Dismiss toast" onClick={() => onDismiss(toast.notificationId)}><X /></button></div>
    </article>)}
  </div>
}

import { t } from '../i18n/i18n.js'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { NotificationSnapshot } from '@nodus/domain'
import type { NotificationPresentation } from '@nodus/orchestration'
import { boundedToasts } from './notification-model.js'
import { userMessage } from '../i18n/user-message.js'

export function useNotifications(projectId: string | null) {
  const [center, setCenter] = useState<NotificationSnapshot | null>(null)
  const [project, setProject] = useState<NotificationSnapshot | null>(null)
  const [toasts, setToasts] = useState<NotificationPresentation[]>([])
  const [error, setError] = useState<string | null>(null)
  const projectRef = useRef(projectId); projectRef.current = projectId
  const refresh = useCallback(async () => {
    if (!window.nodus) return
    try {
      const currentProject = projectRef.current
      const [all, scoped] = await Promise.all([
        window.nodus.notifications.snapshot(null),
        currentProject ? window.nodus.notifications.snapshot(currentProject) : Promise.resolve(null),
      ])
      setCenter(all); setProject(scoped); setError(null)
    } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t("ui.notifications_unavailable_163284")) }
  }, [])
  useEffect(() => { void refresh() }, [projectId, refresh])
  useEffect(() => {
    if (!window.nodus) return
    const changed = window.nodus.notifications.onChanged(() => { void refresh() })
    const toast = window.nodus.notifications.onToast(value => setToasts(current => boundedToasts(current, value)))
    return () => { changed(); toast() }
  }, [refresh])
  useEffect(() => {
    if (!toasts.length) return
    const id = toasts[0]!.notificationId
    const timer = window.setTimeout(() => setToasts(current => current.filter(item => item.notificationId !== id)), 6000)
    return () => window.clearTimeout(timer)
  }, [toasts])
  const clearToasts = useCallback(() => setToasts([]), [])
  return {
    center, project, toasts, error, refresh,
    dismissToast: (id: string) => setToasts(current => current.filter(item => item.notificationId !== id)),
    clearToasts,
  }
}

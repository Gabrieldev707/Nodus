import { Button } from '../appearance/Button.js'
import { t, useLocale, productLabel, notificationText } from '../i18n/i18n.js'
import { CheckCheck, ExternalLink, Maximize2, Settings2 } from 'lucide-react'
import type { NotificationRecord, NotificationSnapshot, Project } from '@nodus/domain'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { notificationDestination } from './notification-model.js'

const time = (value: string) => new Date(value).toLocaleString()

export function NotificationCenter({ snapshot, projects, error, onClose, onOpen, onFocus, onRead, onReadAll, onSettings }: {
  readonly snapshot: NotificationSnapshot | null; readonly projects: readonly Project[]; readonly error: string | null
  readonly onClose: () => void; readonly onOpen: (record: NotificationRecord) => void
  readonly onFocus: (record: NotificationRecord) => void
  readonly onRead: (record: NotificationRecord) => void; readonly onReadAll: () => void; readonly onSettings: () => void
}) {
  useLocale()

  const names = new Map(projects.map(project => [project.id, project.name]))
  return <NavigationDialog size="M" family="notification" title={t("ui.notifications_788011")} onClose={onClose}>
    <div className="notification-center-toolbar">
      <span role="status">{snapshot ? t("ui.value_unread_notifications_8ba1b6", { value0: snapshot.unreadCount }) : t("ui.loading_notifications_eae12e")}</span>
      <div><Button variant="secondary" type="button" disabled={!snapshot?.unreadCount} onClick={onReadAll}><CheckCheck />{t("ui.mark_all_read_3bc62a")}</Button><Button variant="secondary" type="button" onClick={onSettings}><Settings2 />{t("ui.settings_74a883")}</Button></div>
    </div>
    {error ? <p className="inspector-error" role="alert">{error}</p> : null}
    <ol className="notification-list">
      {snapshot?.notifications.map(record => <li key={record.id} data-read={Boolean(record.readAt)} data-severity={record.severity}>
        <span className="notification-severity" aria-label={record.severity} />
        <Button variant="ghost" className="notification-content" type="button" onClick={() => onOpen(record)}>
          <span><strong>{productLabel(record.title)}</strong>{record.groupCount > 1 ? <small>{record.groupCount} {t("ui.grouped_events_6d6397")}</small> : null}</span>
          <p>{notificationText(record.body)}</p>
          <small>{names.get(record.projectId) ?? t('uc.unavailableProject')} · <time dateTime={record.updatedAt}>{time(record.updatedAt)}</time></small>
          <small className="notification-destination">{names.has(record.projectId) ? notificationDestination(record) : t("uc.unavailableProject")}</small>
          {!record.sourceEventAvailable ? <small className="notification-limitation">{t("ui.source_event_unavailable_opening_safe_historical_context_b3c892")}</small> : null}
        </Button>
        <div className="notification-row-actions"><Button variant="ghost" type="button" onClick={() => onOpen(record)}><ExternalLink />{t("ui.open_ed077f")}</Button>{record.deepLink.nodeId ? <Button variant="secondary" type="button" onClick={() => onFocus(record)}><Maximize2 />{t("ui.focus_9d3cab")}</Button> : null}{!record.readAt ? <Button variant="secondary" type="button" onClick={() => onRead(record)}>{t("ui.mark_read_b49c9b")}</Button> : null}<details className="notification-provenance"><summary>{t("ui.details_45989d")}</summary><code>{record.sourceEventType}</code></details></div>
      </li>)}
    </ol>
    {snapshot && !snapshot.notifications.length ? <div className="notification-empty"><strong>{t("ui.no_notifications_yet_37ecf3")}</strong><p>{t("ui.operational_history_remains_available_in_activity_0ee921")}</p></div> : null}
  </NavigationDialog>
}

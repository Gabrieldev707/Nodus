import { CheckCheck, ExternalLink, Maximize2, Settings2 } from 'lucide-react'
import type { NotificationRecord, NotificationSnapshot, Project } from '@nodus/domain'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'

const time = (value: string) => new Date(value).toLocaleString()

export function NotificationCenter({ snapshot, projects, error, onClose, onOpen, onFocus, onRead, onReadAll, onSettings }: {
  readonly snapshot: NotificationSnapshot | null; readonly projects: readonly Project[]; readonly error: string | null
  readonly onClose: () => void; readonly onOpen: (record: NotificationRecord) => void
  readonly onFocus: (record: NotificationRecord) => void
  readonly onRead: (record: NotificationRecord) => void; readonly onReadAll: () => void; readonly onSettings: () => void
}) {
  const names = new Map(projects.map(project => [project.id, project.name]))
  return <NavigationDialog title="Notifications" onClose={onClose}>
    <div className="notification-center-toolbar">
      <span role="status">{snapshot ? `${snapshot.unreadCount} unread` : 'Loading notifications…'}</span>
      <div><button type="button" disabled={!snapshot?.unreadCount} onClick={onReadAll}><CheckCheck />Mark all read</button><button type="button" onClick={onSettings}><Settings2 />Settings</button></div>
    </div>
    {error ? <p className="inspector-error" role="alert">{error}</p> : null}
    <ol className="notification-list">
      {snapshot?.notifications.map(record => <li key={record.id} data-read={Boolean(record.readAt)} data-severity={record.severity}>
        <span className="notification-severity" aria-label={record.severity} />
        <button className="notification-content" type="button" onClick={() => onOpen(record)}>
          <span><strong>{record.title}</strong>{record.groupCount > 1 ? <small>{record.groupCount} grouped events</small> : null}</span>
          <p>{record.body}</p>
          <small>{names.get(record.projectId) ?? 'Unavailable project'} · {record.sourceEventType} · <time dateTime={record.updatedAt}>{time(record.updatedAt)}</time></small>
          {!record.sourceEventAvailable ? <small className="notification-limitation">Source event unavailable; opening safe historical context.</small> : null}
        </button>
        <div className="notification-row-actions"><button type="button" onClick={() => onOpen(record)}><ExternalLink />Open</button>{record.deepLink.nodeId ? <button type="button" onClick={() => onFocus(record)}><Maximize2 />Focus</button> : null}{!record.readAt ? <button type="button" onClick={() => onRead(record)}>Mark read</button> : null}</div>
      </li>)}
    </ol>
    {snapshot && !snapshot.notifications.length ? <div className="notification-empty"><strong>No notifications yet</strong><p>Operational history remains available in Activity.</p></div> : null}
  </NavigationDialog>
}

import { t } from '../i18n/i18n.js'
import type { NavigationSnapshot, NotificationRecord } from '@nodus/domain'
import type { NotificationPresentation } from '@nodus/orchestration'

export type NotificationNavigationTarget =
  | Readonly<{ kind: 'CANVAS'; projectId: string; workSessionId: string | null; nodeId: string }>
  | Readonly<{ kind: 'HISTORY'; projectId: string; activityEventId: string | null }>
  | Readonly<{ kind: 'PERMISSIONS'; projectId: string; permissionRequestId: string }>
  | Readonly<{ kind: 'UNAVAILABLE'; reason: string }>

export function notificationNavigationTarget(record: Pick<NotificationRecord, 'projectId' | 'deepLink'>, navigation: NavigationSnapshot): NotificationNavigationTarget {
  if (!navigation.projects.some(project => project.id === record.projectId)) return { kind: 'UNAVAILABLE', reason: t('presentation.message_16') }
  const session = record.deepLink.workSessionId && navigation.sessions.some(candidate => candidate.id === record.deepLink.workSessionId && candidate.projectId === record.projectId)
    ? record.deepLink.workSessionId : null
  if (record.deepLink.permissionRequestId) return { kind: 'PERMISSIONS', projectId: record.projectId, permissionRequestId: record.deepLink.permissionRequestId }
  if (record.deepLink.nodeId && record.deepLink.fallback === 'PROJECT') return { kind: 'CANVAS', projectId: record.projectId, workSessionId: session, nodeId: record.deepLink.nodeId }
  return { kind: 'HISTORY', projectId: record.projectId, activityEventId: record.deepLink.activityEventId }
}

export function boundedToasts(current: readonly NotificationPresentation[], incoming: NotificationPresentation, maximum = 3): NotificationPresentation[] {
  if (!Number.isSafeInteger(maximum) || maximum < 1) throw new Error('Toast limit must be a positive integer')
  return [...current.filter(item => item.notificationId !== incoming.notificationId), incoming].slice(-maximum)
}

/** Describe the public destination, including the saved-Run lookup and Activity fallback in App. */
export function notificationDestination(record: Pick<NotificationRecord, 'deepLink'>): string {
  return t(record.deepLink.permissionRequestId ? 'hp.destinationPermissions' : record.deepLink.nodeId && record.deepLink.fallback === 'PROJECT' ? 'hp.destinationCanvas' : record.deepLink.runId ? 'hp.destinationRun' : 'hp.destinationActivity')
}

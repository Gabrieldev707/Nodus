import { describe, expect, it } from 'vitest'
import type { NavigationSnapshot, NotificationRecord } from '@nodus/domain'
import type { NotificationPresentation } from '@nodus/orchestration'
import { boundedToasts, notificationNavigationTarget, notificationDestination } from './notification-model.js'

const projectId = '10000000-0000-4000-8000-000000000001'
const workSessionId = '20000000-0000-4000-8000-000000000001'
const nodeId = '30000000-0000-4000-8000-000000000001'
const snapshot: NavigationSnapshot = {
  projects: [{ id: projectId, name: 'Nodus', workspacePath: 'C:/Nodus', repository: null, createdAt: '2026-09-11T10:00:00.000Z', updatedAt: '2026-09-11T10:00:00.000Z' }],
  sessions: [{ id: workSessionId, projectId, title: 'Session', pinned: false, version: 1, createdAt: '2026-09-11T10:00:00.000Z', updatedAt: '2026-09-11T10:00:00.000Z', lastOpenedAt: '2026-09-11T10:00:00.000Z' }],
  preferences: { collapsed: false, activeSessionId: workSessionId, profile: { name: 'Nodus User', avatar: null } },
}
const record = (patch: Partial<NotificationRecord> = {}): NotificationRecord => ({
  id: '40000000-0000-4000-8000-000000000001', projectId, severity: 'success', title: 'Run completed', body: 'Nodus', readAt: null,
  groupKey: 'run:1', groupCount: 1, sourceEventType: 'RUN_COMPLETED', sourceEventFingerprint: 'source', sourceEventAvailable: true,
  occurredAt: '2026-09-11T10:00:00.000Z', updatedAt: '2026-09-11T10:00:00.000Z', presentedAt: null,
  deepLink: { projectId, workSessionId, nodeId, runId: '50000000-0000-4000-8000-000000000001', terminalSessionId: null, handoffId: null, noteId: null, checklistItemId: null, permissionRequestId: null, activityEventId: null, fallback: 'PROJECT' },
  ...patch,
})

describe('EV10 notification UI model', () => {
  it('describes the same permission, Canvas and historical destination hierarchy as navigation', () => {
    const node = record()
    expect(notificationDestination(node)).toBe('Opens the related Canvas node')
    const permission = record({ deepLink: { ...node.deepLink, permissionRequestId: '80000000-0000-4000-8000-000000000001' } })
    expect(notificationDestination(permission)).toBe('Opens the related permission request')
    const historicalRun = record({ deepLink: { ...node.deepLink, nodeId: null, fallback: 'HISTORICAL' } })
    expect(notificationDestination(historicalRun)).toBe('Opens saved execution or related project activity')
    const history = record({ deepLink: { ...node.deepLink, nodeId: null, runId: null, fallback: 'HISTORICAL' } })
    expect(notificationDestination(history)).toBe('Opens project activity / historical context')
  })
  it('routes a live target through exact project, work session and node', () => {
    expect(notificationNavigationTarget(record(), snapshot)).toEqual({ kind: 'CANVAS', projectId, workSessionId, nodeId })
  })
  it('routes deleted or old entities to truthful project history and rejects an unavailable project', () => {
    expect(notificationNavigationTarget(record({ deepLink: { ...record().deepLink, workSessionId: '60000000-0000-4000-8000-000000000001', nodeId: null, fallback: 'HISTORICAL' } }), snapshot)).toEqual({ kind: 'HISTORY', projectId, activityEventId: null })
    expect(notificationNavigationTarget(record({ projectId: '70000000-0000-4000-8000-000000000001', deepLink: { ...record().deepLink, projectId: '70000000-0000-4000-8000-000000000001' } }), snapshot)).toEqual({ kind: 'UNAVAILABLE', reason: 'Project is not available in navigation.' })
  })
  it('routes permission notifications to the Permission Center', () => {
    expect(notificationNavigationTarget(record({ deepLink: { ...record().deepLink, permissionRequestId: '80000000-0000-4000-8000-000000000001', nodeId: null } }), snapshot)).toEqual({ kind: 'PERMISSIONS', projectId, permissionRequestId: '80000000-0000-4000-8000-000000000001' })
  })
  it('deduplicates toast updates and bounds the visible stack', () => {
    const toast = (id: string): NotificationPresentation => ({ notificationId: id, title: id, body: 'body', severity: 'success', silent: true, deepLink: record().deepLink })
    expect(boundedToasts([toast('1'), toast('2'), toast('3')], toast('2'), 3).map(item => item.notificationId)).toEqual(['1', '3', '2'])
    expect(boundedToasts([toast('1'), toast('2'), toast('3')], toast('4'), 3).map(item => item.notificationId)).toEqual(['2', '3', '4'])
  })
})

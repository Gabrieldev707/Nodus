import { afterEach, describe, expect, it } from 'vitest'

import type { NotificationPreferences, NotificationRecord } from '@nodus/domain'
import { openNodusDatabase } from './database.js'
import { migrate } from './migrations.js'
import { NotificationRepository, ProjectRepository } from './repositories.js'

const projectId = '10000000-0000-4000-8000-000000000001'
const otherProjectId = '10000000-0000-4000-8000-000000000002'
const databases: ReturnType<typeof openNodusDatabase>[] = []

afterEach(() => { for (const database of databases.splice(0)) database.close() })

function setup(path = ':memory:') {
  const database = openNodusDatabase(path); databases.push(database); migrate(database)
  const projects = new ProjectRepository(database.db)
  for (const [id, name] of [[projectId, 'Nodus'], [otherProjectId, 'Other']] as const) projects.insert({
    id, name, workspacePath: `C:/${name}`, repository: null,
    createdAt: '2026-09-11T10:00:00.000Z', updatedAt: '2026-09-11T10:00:00.000Z',
  })
  return { database, notifications: new NotificationRepository(database.db) }
}

const record = (patch: Partial<NotificationRecord> = {}): NotificationRecord => ({
  id: '20000000-0000-4000-8000-000000000001', projectId,
  severity: 'success', title: 'Run completed', body: 'Nodus · 2 files changed · 42s',
  readAt: null, groupKey: 'run:30000000-0000-4000-8000-000000000001', groupCount: 1,
  deepLink: { projectId, workSessionId: null, nodeId: null, runId: '30000000-0000-4000-8000-000000000001', terminalSessionId: null, handoffId: null, noteId: null, checklistItemId: null, permissionRequestId: null, activityEventId: null, fallback: 'HISTORICAL' },
  sourceEventType: 'RUN_COMPLETED', sourceEventFingerprint: 'source-1', sourceEventAvailable: true,
  occurredAt: '2026-09-11T10:01:00.000Z', updatedAt: '2026-09-11T10:01:00.000Z', presentedAt: null,
  ...patch,
})

describe('EV10 NotificationRepository', () => {
  it('makes a distinct later grouped outcome unread while suppressing exact replay', () => {
    const { notifications } = setup()
    const first = notifications.project(record(), { fingerprint: 'source-1', eventType: 'RUN_COMPLETED', occurredAt: record().occurredAt }, '2026-09-11T09:56:00.000Z').record
    notifications.markRead(first.id, '2026-09-11T10:01:30.000Z')
    const later = record({ id: '20000000-0000-4000-8000-000000000004', title: 'Validation failed', sourceEventType: 'VALIDATION_FAILED', sourceEventFingerprint: 'source-later', updatedAt: '2026-09-11T10:02:00.000Z' })
    const source = { fingerprint: 'source-later', eventType: 'VALIDATION_FAILED', occurredAt: later.updatedAt }
    const grouped = notifications.project(later, source, '2026-09-11T09:57:00.000Z')
    expect(grouped.record.readAt).toBeNull(); expect(notifications.unreadCount()).toBe(1)
    notifications.markRead(first.id, '2026-09-11T10:02:30.000Z')
    notifications.project(later, source, '2026-09-11T09:57:00.000Z')
    expect(notifications.unreadCount()).toBe(0); expect(notifications.sourceCount(first.id)).toBe(2)
  })
  it('projects idempotent sources and deterministically groups a later event without losing source evidence', () => {
    const { notifications } = setup()
    const first = notifications.project(record(), { fingerprint: 'source-1', eventType: 'RUN_COMPLETED', occurredAt: '2026-09-11T10:01:00.000Z' }, '2026-09-11T09:56:00.000Z')
    const duplicate = notifications.project(record({ id: '20000000-0000-4000-8000-000000000002' }), { fingerprint: 'source-1', eventType: 'RUN_COMPLETED', occurredAt: '2026-09-11T10:01:00.000Z' }, '2026-09-11T09:56:00.000Z')
    const grouped = notifications.project(record({ id: '20000000-0000-4000-8000-000000000003', title: 'Checklist item completed', sourceEventType: 'CHECKLIST_ITEM_COMPLETED', sourceEventFingerprint: 'source-2', occurredAt: '2026-09-11T10:01:01.000Z', updatedAt: '2026-09-11T10:01:01.000Z' }), { fingerprint: 'source-2', eventType: 'CHECKLIST_ITEM_COMPLETED', occurredAt: '2026-09-11T10:01:01.000Z' }, '2026-09-11T09:56:01.000Z')

    expect(first).toMatchObject({ created: true, grouped: false })
    expect(duplicate).toMatchObject({ created: false, grouped: false })
    expect(grouped).toMatchObject({ created: false, grouped: true, record: { id: first.record.id, groupCount: 2, title: 'Checklist item completed', sourceEventType: 'CHECKLIST_ITEM_COMPLETED' } })
    expect(notifications.sourceCount(first.record.id)).toBe(2)
    expect(notifications.list({ projectId, limit: 50 })).toHaveLength(1)
  })

  it('keeps read state, mark-all scope and project isolation across database restart', () => {
    const path = `${process.env['TEMP'] ?? '.'}/nodus-ev10-${crypto.randomUUID()}.sqlite`
    const first = setup(path)
    first.notifications.project(record(), { fingerprint: 'source-1', eventType: 'RUN_COMPLETED', occurredAt: record().occurredAt }, '2026-09-11T09:56:00.000Z')
    first.notifications.project(record({ id: '20000000-0000-4000-8000-000000000002', projectId: otherProjectId, groupKey: 'run:other', sourceEventFingerprint: 'source-other', deepLink: { ...record().deepLink, projectId: otherProjectId } }), { fingerprint: 'source-other', eventType: 'RUN_COMPLETED', occurredAt: record().occurredAt }, '2026-09-11T09:56:00.000Z')
    first.notifications.markAllRead(projectId, '2026-09-11T10:03:00.000Z')
    first.database.close(); databases.splice(databases.indexOf(first.database), 1)

    const reopened = openNodusDatabase(path); databases.push(reopened); migrate(reopened)
    const notifications = new NotificationRepository(reopened.db)
    expect(notifications.unreadCount()).toBe(1)
    expect(notifications.unreadCount(projectId)).toBe(0)
    expect(notifications.list({ projectId, limit: 50 })[0]?.readAt).toBe('2026-09-11T10:03:00.000Z')
    expect(notifications.list({ projectId: otherProjectId, limit: 50 })[0]?.readAt).toBeNull()
  })

  it('persists global settings and a removable project override without mutating either scope', () => {
    const { notifications } = setup()
    const global: NotificationPreferences = { deliveryMode: 'SYSTEM', importance: 'NORMAL', sound: true, mutedUntil: null, categories: { runCompleted: true, runFailed: true, waitingActionRequired: true, permissionRequests: true, checklistBlocked: true } }
    const project: NotificationPreferences = { ...global, deliveryMode: 'IN_APP', sound: false, categories: { ...global.categories, runCompleted: false } }
    notifications.saveGlobalPreferences(global, '2026-09-11T10:00:00.000Z')
    notifications.saveProjectOverride(projectId, project, '2026-09-11T10:01:00.000Z')
    expect(notifications.effectivePreferences(projectId)).toEqual({ source: 'PROJECT', preferences: project })
    expect(notifications.effectivePreferences(otherProjectId)).toEqual({ source: 'GLOBAL', preferences: global })
    notifications.clearProjectOverride(projectId)
    expect(notifications.effectivePreferences(projectId)).toEqual({ source: 'GLOBAL', preferences: global })
  })

  it('degrades a missing or corrupt source event to an unavailable historical record', () => {
    const { database, notifications } = setup()
    notifications.project(record(), { fingerprint: 'source-1', eventType: 'RUN_COMPLETED', occurredAt: record().occurredAt }, '2026-09-11T09:56:00.000Z')
    database.sqlite.exec('PRAGMA foreign_keys = OFF')
    database.sqlite.prepare('DELETE FROM notification_sources WHERE fingerprint = ?').run('source-1')
    database.sqlite.prepare('UPDATE notifications SET source_event_type = ? WHERE id = ?').run('', record().id)
    const restored = notifications.list({ projectId, limit: 50 })[0]
    expect(restored).toMatchObject({ sourceEventType: 'UNKNOWN', sourceEventAvailable: false, deepLink: { fallback: 'HISTORICAL' } })
  })
})

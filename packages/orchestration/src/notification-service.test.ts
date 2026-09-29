import { afterEach, describe, expect, it } from 'vitest'
import type { NotificationPreferences, Project, Run, RunResult } from '@nodus/domain'
import { EventBus } from '@nodus/events'
import { migrate, NotificationRepository, openNodusDatabase, ProjectRepository } from '@nodus/persistence'
import { NotificationService, type NotificationPresentation } from './notification-service.js'

const projectId = '10000000-0000-4000-8000-000000000001'
const runId = '20000000-0000-4000-8000-000000000001'
const sessionId = '30000000-0000-4000-8000-000000000001'
const nodeId = '40000000-0000-4000-8000-000000000001'
const noteId = '50000000-0000-4000-8000-000000000001'
const itemId = '60000000-0000-4000-8000-000000000001'
const workSessionId = '70000000-0000-4000-8000-000000000001'
const databases: ReturnType<typeof openNodusDatabase>[] = []
afterEach(() => { for (const database of databases.splice(0)) database.close() })

function setup(options: { failDelivery?: boolean } = {}) {
  const database = openNodusDatabase(':memory:'); databases.push(database); migrate(database)
  const projects = new ProjectRepository(database.db)
  const project: Project = { id: projectId, name: 'Sentinela', workspacePath: 'C:/Sentinela', repository: null, createdAt: '2026-09-11T10:00:00.000Z', updatedAt: '2026-09-11T10:00:00.000Z' }
  projects.insert(project)
  const store = new NotificationRepository(database.db); const events = new EventBus()
  const run: Run = { id: runId, projectId, terminalSessionId: sessionId, handoffId: null, adapterId: 'codex', status: 'COMPLETED', startedAt: '2026-09-11T10:00:00.000Z', completedAt: '2026-09-11T10:00:42.000Z', exitCode: 0, logPath: 'run.log', metadata: {}, createdAt: '2026-09-11T10:00:00.000Z', updatedAt: '2026-09-11T10:00:42.000Z' }
  const result: RunResult = { id: '80000000-0000-4000-8000-000000000001', runId, status: 'COMPLETED', changedFiles: ['a.ts', 'b.ts'], diffArtifact: null, testResults: null, durationMs: 42_000, exitCode: 0, sourcesConsulted: [], artifacts: [], createdAt: '2026-09-11T10:00:42.000Z' }
  const changed: string[] = []; const toasts: NotificationPresentation[] = []; const native: NotificationPresentation[] = []; let nodeAvailable = true
  const throwIfRequested = () => { if (options.failDelivery) throw new Error('delivery unavailable') }
  const service = new NotificationService({
    events, store, projects: { get: id => id === projectId ? project : null },
    runs: { get: id => id === runId ? run : null }, results: { getByRun: id => id === runId ? result : null },
    terminals: { get: id => id === sessionId ? { id: sessionId, projectId, nodeId, status: 'STOPPED', cwd: 'C:/Sentinela', processId: null, logPath: null, createdAt: run.createdAt, updatedAt: run.updatedAt } : null },
    handoffs: { get: () => null }, checklist: { get: id => id === itemId ? { id: itemId, noteId, projectId, identityKey: 'item', ordinal: 0, text: 'Run verification', status: 'DONE', active: true, runId, handoffId: null, lastReason: null, createdAt: run.createdAt, updatedAt: run.updatedAt } : null },
    notes: { get: id => id === noteId ? { id: noteId, projectId, nodeId, markdown: '- [x] Run verification', version: 1, createdAt: run.createdAt, updatedAt: run.updatedAt } : null },
    nodes: { get: id => nodeAvailable && id === nodeId ? { id: nodeId, projectId, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 300, height: 200 }, configuration: {}, visualState: {}, createdAt: run.createdAt, updatedAt: run.updatedAt } : null },
    workSessions: { forEntity: () => workSessionId }, activity: { find: () => '90000000-0000-4000-8000-000000000001' },
    presentation: {
      changed: record => { throwIfRequested(); changed.push(record.id) },
      toast: value => { throwIfRequested(); toasts.push(value) },
      native: value => { throwIfRequested(); native.push(value) },
    },
    capabilities: { nativeSupported: true, soundSupported: true, osDndObservable: false, conversationResponseSupported: false, localOnly: true },
    createId: (() => { let n = 0; return () => `a0000000-0000-4000-8000-${String(++n).padStart(12, '0')}` })(),
  })
  service.attach()
  return { service, store, events, changed, toasts, native, removeNode: () => { nodeAvailable = false } }
}

describe('EV10 NotificationService', () => {
  it('projects one grouped execution lineage and presents only the first terminal outcome', async () => {
    const { events, store, changed, toasts, native } = setup()
    await events.publish({ type: 'RUN_STARTED', occurredAt: '2026-09-11T10:00:00.000Z', payload: { projectId, runId } })
    await events.publish({ type: 'RUN_COMPLETED', occurredAt: '2026-09-11T10:00:42.000Z', payload: { projectId, runId, exitCode: 0 } })
    await events.publish({ type: 'VALIDATION_PASSED', occurredAt: '2026-09-11T10:00:43.000Z', payload: { projectId, runId } })
    await events.publish({ type: 'CHECKLIST_ITEM_COMPLETED', occurredAt: '2026-09-11T10:00:44.000Z', payload: { projectId, noteId, itemId, runId } })
    await events.publish({ type: 'CHECKLIST_ITEM_COMPLETED', occurredAt: '2026-09-11T10:00:44.000Z', payload: { projectId, noteId, itemId, runId } })

    const rows = store.list({ projectId, limit: 50 })
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ groupCount: 4, sourceEventType: 'CHECKLIST_ITEM_COMPLETED', severity: 'success', deepLink: { projectId, workSessionId, nodeId, runId, noteId, checklistItemId: itemId } })
    expect(rows[0]?.body).toContain('Sentinela')
    expect(changed).toHaveLength(4)
    expect(toasts).toHaveLength(1)
    expect(native).toHaveLength(1)
    expect(native[0]).toMatchObject({ notificationId: rows[0]?.id, silent: false })
  })

  it('ignores high-frequency output and applies event classifications to attention events', async () => {
    const { events, store, toasts, native } = setup()
    for (let index = 0; index < 500; index += 1) await events.publish({ type: 'RUN_OUTPUT', occurredAt: `2026-09-11T10:00:${String(index % 60).padStart(2, '0')}.000Z`, payload: { projectId, runId, byteLength: 8 } })
    expect(store.list({ projectId, limit: 500 })).toHaveLength(0)
    await events.publish({ type: 'RUN_WAITING', occurredAt: '2026-09-11T10:01:00.000Z', payload: { projectId, runId } })
    await events.publish({ type: 'PERMISSION_REQUESTED', occurredAt: '2026-09-11T10:02:00.000Z', payload: { projectId, permissionRequestId: 'b0000000-0000-4000-8000-000000000001' } })
    await events.publish({ type: 'SESSION_ORPHANED', occurredAt: '2026-09-11T10:03:00.000Z', payload: { projectId, sessionId } })
    expect(store.list({ projectId, limit: 50 }).map(row => row.severity)).toEqual(['warning', 'action-required', 'action-required'])
    expect(toasts).toHaveLength(3); expect(native).toHaveLength(3)
  })

  it('preserves records while app DND, category policy and project override suppress presentation', async () => {
    const { events, store, toasts, native } = setup()
    const muted: NotificationPreferences = { ...store.globalPreferences(), mutedUntil: '2026-09-11T11:00:00.000Z' }
    store.saveGlobalPreferences(muted, '2026-09-11T09:00:00.000Z')
    await events.publish({ type: 'RUN_FAILED', occurredAt: '2026-09-11T10:00:42.000Z', payload: { projectId, runId, reason: 'Exit code 1' } })
    expect(store.list({ projectId, limit: 50 })).toHaveLength(1)
    expect(toasts).toHaveLength(0); expect(native).toHaveLength(0)

    store.saveProjectOverride(projectId, { ...muted, mutedUntil: null, deliveryMode: 'IN_APP', importance: 'IMPORTANT_ONLY', categories: { ...muted.categories, permissionRequests: false } }, '2026-09-11T11:00:00.000Z')
    await events.publish({ type: 'PERMISSION_REQUESTED', occurredAt: '2026-09-11T11:01:00.000Z', payload: { projectId, permissionRequestId: 'b0000000-0000-4000-8000-000000000002' } })
    await events.publish({ type: 'HANDOFF_FAILED', occurredAt: '2026-09-11T11:02:00.000Z', payload: { projectId, handoffId: 'c0000000-0000-4000-8000-000000000001', reason: 'Destination missing' } })
    expect(store.list({ projectId, limit: 50 })).toHaveLength(3)
    expect(toasts).toHaveLength(1); expect(native).toHaveLength(0)
  })

  it('contains presentation failures and exposes safe snapshots/read operations', async () => {
    const { events, store, service } = setup({ failDelivery: true })
    await expect(events.publish({ type: 'RUN_FAILED', occurredAt: '2026-09-11T10:00:42.000Z', payload: { projectId, runId, reason: 'Exit code 1' } })).resolves.toEqual({ noncriticalFailures: 0 })
    expect(store.list({ projectId, limit: 50 })).toHaveLength(1)
    const snapshot = service.snapshot(projectId)
    expect(snapshot).toMatchObject({ unreadCount: 1, capabilities: { nativeSupported: true, osDndObservable: false, conversationResponseSupported: false } })
    service.markRead(snapshot.notifications[0]!.id)
    expect(service.snapshot(projectId).unreadCount).toBe(0)
  })

  it('degrades a deleted exact Canvas target to preserved historical context', async () => {
    const { events, service, removeNode } = setup()
    await events.publish({ type: 'RUN_COMPLETED', occurredAt: '2026-09-11T10:00:42.000Z', payload: { projectId, runId, exitCode: 0 } })
    expect(service.snapshot(projectId).notifications[0]?.deepLink).toMatchObject({ nodeId, fallback: 'PROJECT' })
    removeNode()
    expect(service.snapshot(projectId).notifications[0]?.deepLink).toMatchObject({ nodeId: null, runId, fallback: 'HISTORICAL' })
  })
})

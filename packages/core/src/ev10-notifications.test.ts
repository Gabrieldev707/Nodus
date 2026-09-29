import { mkdtempSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import type { NotificationPresentation } from '@nodus/orchestration'
import { createCoreApplication } from './application.js'

const directories: string[] = []
afterEach(async () => { await Promise.all(directories.splice(0).map(path => rm(path, { recursive: true, force: true }))) })

describe('EV10 Core notification projection', () => {
  it('attaches after Activity, persists across restart and never fails the source event when delivery throws', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nodus-ev10-core-')); directories.push(directory)
    const databasePath = join(directory, 'nodus.sqlite'); const delivered: NotificationPresentation[] = []
    const first = createCoreApplication({
      databasePath,
      notificationCapabilities: { nativeSupported: true, soundSupported: true, osDndObservable: false, conversationResponseSupported: false, localOnly: true },
      notificationPresentation: {
        changed() { throw new Error('renderer absent') }, toast() { throw new Error('renderer absent') },
        native(value) { delivered.push(value) },
      },
    })
    first.start()
    const project = await first.projectService.create({ name: 'Nodus', workspacePath: directory })
    await expect(first.events.publish({ type: 'PERMISSION_REQUESTED', occurredAt: '2026-09-11T12:00:00.000Z', payload: { projectId: project.id, permissionRequestId: '10000000-0000-4000-8000-000000000001' } })).resolves.toEqual({ noncriticalFailures: 0 })
    const snapshot = first.notificationService.snapshot(project.id)
    expect(snapshot.notifications).toHaveLength(1)
    expect(snapshot.notifications[0]).toMatchObject({ severity: 'action-required', sourceEventType: 'PERMISSION_REQUESTED', deepLink: { permissionRequestId: '10000000-0000-4000-8000-000000000001', activityEventId: expect.any(String) } })
    expect(first.repositories.activity.listByProject(project.id).map(event => event.type)).toContain('PERMISSION_REQUESTED')
    expect(delivered).toHaveLength(1)
    const otherProject = await first.projectService.create({ name: 'Other', workspacePath: join(directory, 'other') })
    await first.events.publish({ type: 'SESSION_ORPHANED', occurredAt: '2026-09-11T12:01:00.000Z', payload: { projectId: otherProject.id, sessionId: '20000000-0000-4000-8000-000000000001' } })
    expect(first.notificationService.snapshot()).toMatchObject({ unreadCount: 2, notifications: [{ projectId: otherProject.id }, { projectId: project.id }] })
    expect(first.notificationService.snapshot(project.id).notifications).toHaveLength(1)
    expect(first.notificationService.snapshot(otherProject.id).notifications).toHaveLength(1)
    await first.stop()

    const reopened = createCoreApplication({ databasePath })
    reopened.start()
    expect(reopened.notificationService.snapshot(project.id)).toMatchObject({ unreadCount: 1, notifications: [{ sourceEventType: 'PERMISSION_REQUESTED' }] })
    expect(reopened.notificationService.snapshot()).toMatchObject({ unreadCount: 2 })
    reopened.notificationService.markAllRead(project.id)
    expect(reopened.notificationService.snapshot(project.id).unreadCount).toBe(0)
    await reopened.stop()
  })
})

import { EventBus } from '@nodus/events'
import { ActivityRepository, migrate, openNodusDatabase, ProjectRepository } from '@nodus/persistence'
import { afterEach, describe, expect, it } from 'vitest'

import { attachActivityProjector } from './activity-projector.js'

describe('Activity projection', () => {
  const databases: ReturnType<typeof openNodusDatabase>[] = []

  afterEach(() => {
    for (const database of databases.splice(0)) database.close()
  })

  it('persists human-readable lifecycle entries with entity provenance', async () => {
    const database = openNodusDatabase(':memory:')
    databases.push(database)
    migrate(database)
    const projects = new ProjectRepository(database.db)
    const activity = new ActivityRepository(database.db)
    projects.insert({
      id: '9d74067e-3df0-44d2-b214-f9debf646c95', name: 'Nodus', workspacePath: 'C:/work/nodus',
      repository: null, createdAt: '2026-09-04T04:00:00.000Z', updatedAt: '2026-09-04T04:00:00.000Z',
    })
    const bus = new EventBus()
    attachActivityProjector(bus, activity)

    await bus.publish({
      type: 'PROJECT_CREATED', occurredAt: '2026-09-04T04:00:00.000Z',
      payload: { projectId: '9d74067e-3df0-44d2-b214-f9debf646c95', name: 'Nodus' },
    })
    await bus.publish({
      type: 'RUN_STARTED', occurredAt: '2026-09-04T04:01:00.000Z',
      payload: { projectId: '9d74067e-3df0-44d2-b214-f9debf646c95', runId: '56b4dbfb-b030-4e68-ac44-409d270dd97b' },
    })
    await bus.publish({
      type: 'SOURCE_CREATED', occurredAt: '2026-09-04T04:02:00.000Z',
      payload: { projectId: '9d74067e-3df0-44d2-b214-f9debf646c95', sourceId: 'ec4e939f-706a-4b4f-a1f3-d43a2ed43f93', sourceType: 'FILE' },
    })
    await bus.publish({
      type: 'SOURCE_SELECTION_CHANGED', occurredAt: '2026-09-04T04:03:00.000Z',
      payload: { projectId: '9d74067e-3df0-44d2-b214-f9debf646c95', sourceId: 'ec4e939f-706a-4b4f-a1f3-d43a2ed43f93', selected: false },
    })
    await bus.publish({
      type: 'SOURCE_REMOVED', occurredAt: '2026-09-04T04:04:00.000Z',
      payload: { projectId: '9d74067e-3df0-44d2-b214-f9debf646c95', sourceId: 'ec4e939f-706a-4b4f-a1f3-d43a2ed43f93' },
    })
    await bus.publish({
      type: 'VALIDATION_STARTED', occurredAt: '2026-09-04T04:05:00.000Z',
      payload: { projectId: '9d74067e-3df0-44d2-b214-f9debf646c95', runId: '56b4dbfb-b030-4e68-ac44-409d270dd97b' },
    })
    await bus.publish({
      type: 'VALIDATION_FAILED', occurredAt: '2026-09-04T04:06:00.000Z',
      payload: { projectId: '9d74067e-3df0-44d2-b214-f9debf646c95', runId: '56b4dbfb-b030-4e68-ac44-409d270dd97b', reason: 'exit 1' },
    })
    await bus.publish({
      type: 'HANDOFF_FAILED', occurredAt: '2026-09-04T04:07:00.000Z',
      payload: { projectId: '9d74067e-3df0-44d2-b214-f9debf646c95', handoffId: 'handoff-1', reason: 'adapter unavailable' },
    })
    await bus.publish({
      type: 'TERMINAL_SESSION_STATUS_CHANGED', occurredAt: '2026-09-04T04:08:00.000Z',
      payload: { projectId: '9d74067e-3df0-44d2-b214-f9debf646c95', sessionId: 'terminal-1', status: 'ORPHANED' },
    })
    await bus.publish({
      type: 'RESOURCE_SAMPLE_RECORDED', occurredAt: '2026-09-04T04:09:00.000Z',
      payload: { projectId: '9d74067e-3df0-44d2-b214-f9debf646c95', resourceSampleId: 'resource-1' },
    })

    expect(activity.listByProject('9d74067e-3df0-44d2-b214-f9debf646c95')).toMatchObject([
      { type: 'PROJECT_CREATED', summary: 'Project Nodus created', entityType: 'Project', entityId: '9d74067e-3df0-44d2-b214-f9debf646c95' },
      { type: 'RUN_STARTED', summary: 'Run started', entityType: 'Run', entityId: '56b4dbfb-b030-4e68-ac44-409d270dd97b' },
      { type: 'SOURCE_CREATED', summary: 'File Source added', entityType: 'Source', entityId: 'ec4e939f-706a-4b4f-a1f3-d43a2ed43f93' },
      { type: 'SOURCE_SELECTION_CHANGED', summary: 'Source removed from context', entityType: 'Source', entityId: 'ec4e939f-706a-4b4f-a1f3-d43a2ed43f93' },
      { type: 'SOURCE_REMOVED', summary: 'Source deleted', entityType: 'Source', entityId: 'ec4e939f-706a-4b4f-a1f3-d43a2ed43f93' },
      { type: 'VALIDATION_STARTED', summary: 'Validation started', entityType: 'Run', entityId: '56b4dbfb-b030-4e68-ac44-409d270dd97b' },
      { type: 'VALIDATION_FAILED', summary: 'Validation failed: exit 1', entityType: 'Run', entityId: '56b4dbfb-b030-4e68-ac44-409d270dd97b' },
      { type: 'HANDOFF_FAILED', summary: 'Handoff failed: adapter unavailable', entityType: 'Handoff', entityId: 'handoff-1' },
      { type: 'TERMINAL_SESSION_STATUS_CHANGED', summary: 'Terminal session orphaned', entityType: 'TerminalSession', entityId: 'terminal-1' },
      { type: 'RESOURCE_SAMPLE_RECORDED', summary: 'Managed process resources sampled', entityType: 'ResourceSample', entityId: 'resource-1' },
    ])
  })
})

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

    expect(activity.listByProject('9d74067e-3df0-44d2-b214-f9debf646c95')).toMatchObject([
      { type: 'PROJECT_CREATED', summary: 'Project Nodus created', entityType: 'Project', entityId: '9d74067e-3df0-44d2-b214-f9debf646c95' },
      { type: 'RUN_STARTED', summary: 'Run started', entityType: 'Run', entityId: '56b4dbfb-b030-4e68-ac44-409d270dd97b' },
    ])
  })
})

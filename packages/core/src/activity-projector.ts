import { randomUUID } from 'node:crypto'

import type { ActivityEvent } from '@nodus/domain'
import type { EventBus, EventType } from '@nodus/events'
import type { ActivityRepository } from '@nodus/persistence'

interface Projection {
  readonly projectId: string
  readonly type: EventType
  readonly summary: string
  readonly entityType: string
  readonly entityId: string | null
  readonly occurredAt: string
}

function persist(repository: ActivityRepository, projection: Projection): void {
  const activity: ActivityEvent = {
    id: randomUUID(),
    projectId: projection.projectId,
    type: projection.type,
    summary: projection.summary,
    entityType: projection.entityType,
    entityId: projection.entityId,
    metadata: {},
    occurredAt: projection.occurredAt,
  }
  repository.insert(activity)
}

export function attachActivityProjector(bus: EventBus, repository: ActivityRepository): () => void {
  const unsubscribe = [
    bus.subscribe('BROWSER_SESSION_CREATED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Isolated Browser session created',
      entityType: 'BrowserSession', entityId: event.payload.sessionId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('BROWSER_NAVIGATED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Browser navigated within granted origin',
      entityType: 'BrowserSession', entityId: event.payload.sessionId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('BROWSER_OBSERVED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Untrusted Browser page observation captured',
      entityType: 'BrowserObservation', entityId: event.payload.observationId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('BROWSER_BLOCKED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Browser request blocked by origin policy',
      entityType: 'BrowserSession', entityId: event.payload.sessionId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('BROWSER_STOPPED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Browser session stopped',
      entityType: 'BrowserSession', entityId: event.payload.sessionId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('BROWSER_FAILED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Browser session failed',
      entityType: 'BrowserSession', entityId: event.payload.sessionId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('PROJECT_CREATED', (event) =>
      persist(repository, {
        projectId: event.payload.projectId, type: event.type, summary: `Project ${event.payload.name} created`,
        entityType: 'Project', entityId: event.payload.projectId, occurredAt: event.occurredAt,
      }),
    ),
    bus.subscribe('PROJECT_OPENED', (event) =>
      persist(repository, {
        projectId: event.payload.projectId, type: event.type, summary: 'Project opened',
        entityType: 'Project', entityId: event.payload.projectId, occurredAt: event.occurredAt,
      }),
    ),
    bus.subscribe('RUN_CREATED', (event) =>
      persist(repository, {
        projectId: event.payload.projectId, type: event.type, summary: 'Run created',
        entityType: 'Run', entityId: event.payload.runId, occurredAt: event.occurredAt,
      }),
    ),
    bus.subscribe('RUN_STARTED', (event) =>
      persist(repository, {
        projectId: event.payload.projectId, type: event.type, summary: 'Run started',
        entityType: 'Run', entityId: event.payload.runId, occurredAt: event.occurredAt,
      }),
    ),
    bus.subscribe('RUN_WAITING', (event) =>
      persist(repository, {
        projectId: event.payload.projectId, type: event.type, summary: 'Run waiting for input',
        entityType: 'Run', entityId: event.payload.runId, occurredAt: event.occurredAt,
      }),
    ),
    bus.subscribe('RUN_COMPLETED', (event) =>
      persist(repository, {
        projectId: event.payload.projectId, type: event.type, summary: 'Run completed',
        entityType: 'Run', entityId: event.payload.runId, occurredAt: event.occurredAt,
      }),
    ),
    bus.subscribe('RUN_FAILED', (event) =>
      persist(repository, {
        projectId: event.payload.projectId, type: event.type, summary: 'Run failed',
        entityType: 'Run', entityId: event.payload.runId, occurredAt: event.occurredAt,
      }),
    ),
    bus.subscribe('RUN_INTERRUPTED', (event) =>
      persist(repository, {
        projectId: event.payload.projectId, type: event.type, summary: 'Run interrupted',
        entityType: 'Run', entityId: event.payload.runId, occurredAt: event.occurredAt,
      }),
    ),
    bus.subscribe('HANDOFF_CREATED', (event) =>
      persist(repository, {
        projectId: event.payload.projectId, type: event.type, summary: 'Handoff created',
        entityType: 'Handoff', entityId: event.payload.handoffId, occurredAt: event.occurredAt,
      }),
    ),
    bus.subscribe('HANDOFF_SENT', (event) =>
      persist(repository, {
        projectId: event.payload.projectId, type: event.type, summary: 'Handoff sent',
        entityType: 'Handoff', entityId: event.payload.handoffId, occurredAt: event.occurredAt,
      }),
    ),
  ]

  return () => {
    for (const detach of unsubscribe) detach()
  }
}

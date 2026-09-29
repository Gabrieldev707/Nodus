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
    bus.subscribe('NODE_CREATED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Canvas node created',
      entityType: 'Node', entityId: event.payload.nodeId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('CONNECTION_CREATED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Operational Connection created',
      entityType: 'Connection', entityId: event.payload.connectionId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('TERMINAL_SESSION_STATUS_CHANGED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: `Terminal session ${event.payload.status.toLowerCase()}`,
      entityType: 'TerminalSession', entityId: event.payload.sessionId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('SESSION_FAILED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: `Session failed: ${event.payload.reason}`,
      entityType: 'TerminalSession', entityId: event.payload.sessionId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('SESSION_ORPHANED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Session orphaned after restart',
      entityType: 'TerminalSession', entityId: event.payload.sessionId, occurredAt: event.occurredAt,
    })),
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
    bus.subscribe('RUN_RESUMED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Run resumed',
      entityType: 'Run', entityId: event.payload.runId, occurredAt: event.occurredAt,
    })),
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
    bus.subscribe('HANDOFF_FAILED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: `Handoff failed: ${event.payload.reason}`,
      entityType: 'Handoff', entityId: event.payload.handoffId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('CHECKLIST_ITEM_STARTED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Executable Note item started',
      entityType: 'ExecutableChecklistItem', entityId: event.payload.itemId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('CHECKLIST_ITEM_COMPLETED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Executable Note item completed',
      entityType: 'ExecutableChecklistItem', entityId: event.payload.itemId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('CHECKLIST_ITEM_BLOCKED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: `Executable Note blocked: ${event.payload.reason}`,
      entityType: 'ExecutableChecklistItem', entityId: event.payload.itemId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('CHECKLIST_ITEM_SKIPPED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Executable Note item skipped',
      entityType: 'ExecutableChecklistItem', entityId: event.payload.itemId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('VALIDATION_STARTED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Validation started',
      entityType: 'Run', entityId: event.payload.runId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('VALIDATION_PASSED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Validation passed',
      entityType: 'Run', entityId: event.payload.runId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('VALIDATION_FAILED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: `Validation failed: ${event.payload.reason}`,
      entityType: 'Run', entityId: event.payload.runId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('PERMISSION_REQUESTED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Permission requested',
      entityType: 'PermissionRequest', entityId: event.payload.permissionRequestId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('PERMISSION_GRANTED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Permission granted',
      entityType: 'PermissionRequest', entityId: event.payload.permissionRequestId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('PERMISSION_DENIED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Permission denied',
      entityType: 'PermissionRequest', entityId: event.payload.permissionRequestId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('WORKSPACE_RECOVERED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: `Workspace recovered · ${event.payload.summary.runs} run(s) interrupted`,
      entityType: 'Project', entityId: event.payload.projectId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('SOURCE_CREATED', (event) =>
      persist(repository, {
        projectId: event.payload.projectId, type: event.type, summary: `${event.payload.sourceType.charAt(0)}${event.payload.sourceType.slice(1).toLowerCase().replaceAll('_', ' ')} Source added`,
        entityType: 'Source', entityId: event.payload.sourceId, occurredAt: event.occurredAt,
      }),
    ),
    bus.subscribe('SOURCE_SELECTION_CHANGED', (event) =>
      persist(repository, {
        projectId: event.payload.projectId, type: event.type, summary: event.payload.selected ? 'Source added to context' : 'Source removed from context',
        entityType: 'Source', entityId: event.payload.sourceId, occurredAt: event.occurredAt,
      }),
    ),
    bus.subscribe('SOURCE_REMOVED', (event) =>
      persist(repository, {
        projectId: event.payload.projectId, type: event.type, summary: 'Source deleted',
        entityType: 'Source', entityId: event.payload.sourceId, occurredAt: event.occurredAt,
      }),
    ),
    bus.subscribe('FILE_SELECTION_CHANGED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: event.payload.selected ? 'File selected for context' : 'File removed from context',
      entityType: 'Node', entityId: event.payload.nodeId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('NOTE_UPDATED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: `Note saved at version ${event.payload.version}`,
      entityType: 'Note', entityId: event.payload.noteId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('DIAGRAM_UPDATED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: `Diagram saved at version ${event.payload.version}`,
      entityType: 'Diagram', entityId: event.payload.diagramId, occurredAt: event.occurredAt,
    })),
    bus.subscribe('RESOURCE_SAMPLE_RECORDED', (event) => persist(repository, {
      projectId: event.payload.projectId, type: event.type, summary: 'Managed process resources sampled',
      entityType: 'ResourceSample', entityId: event.payload.resourceSampleId, occurredAt: event.occurredAt,
    })),
  ]

  return () => {
    for (const detach of unsubscribe) detach()
  }
}

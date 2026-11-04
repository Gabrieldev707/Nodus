import type { ActivityEvent, Project, Run, TerminalSession } from '@nodus/domain'
import { afterEach, describe, expect, it } from 'vitest'

import { openNodusDatabase } from './database.js'
import { migrate } from './migrations.js'
import {
  ActivityRepository,
  ProjectRepository,
  ResourceSampleRepository,
  RunRepository,
  TerminalSessionRepository,
} from './repositories.js'

const databases: ReturnType<typeof openNodusDatabase>[] = []

afterEach(() => {
  for (const database of databases.splice(0)) database.close()
})

function createDatabase() {
  const database = openNodusDatabase(':memory:')
  databases.push(database)
  return database
}

describe('Gate 1 migrations', () => {
  it('creates every required metadata table and remains idempotent', () => {
    const database = createDatabase()

    migrate(database)
    migrate(database)

    const names = database.sqlite
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
      .all()
      .map((row) => (row as { name: string }).name)

    expect(names).toEqual([
      'activity_events',
      'agent_responses',
      'agent_sessions',
      'archive_capture_policy',
      'archive_metadata_audit',
      'browser_observations',
      'browser_policies',
      'browser_sessions',
      'bundle_references',
      'canvas_documents',
      'connections',
      'conversation_archive',
      'conversation_sessions',
      'diagrams',
      'executable_checklist_items',
      'executable_note_configs',
      'execution_contracts',
      'execution_presentation',
      'execution_profiles',
      'execution_workspace_preferences',
      'file_selections',
      'handoff_context_items',
      'handoffs',
      'hidden_projects',
      'library_blueprints',
      'library_drafts',
      'library_favorites',
      'library_paths',
      'native_conversation_messages',
      'native_conversation_selection',
      'native_conversations',
      'navigation_state',
      'nodes',
      'notes',
      'notification_settings',
      'notification_sources',
      'notifications',
      'permission_requests',
      'permission_rules',
      'project_settings',
      'projects',
      'provider_settings',
      'purged_canvas_nodes',
      'recovery_state',
      'resource_samples',
      'run_results',
      'runs',
      'schema_migrations',
      'sources',
      'terminal_sessions',
      'work_sessions',
    ])
  })
})

describe('repositories', () => {
  it('roundtrips a Project without changing repository metadata', () => {
    const database = createDatabase()
    migrate(database)
    const projects = new ProjectRepository(database.db)
    const project: Project = {
      id: '9d74067e-3df0-44d2-b214-f9debf646c95',
      name: 'Nodus',
      workspacePath: 'C:/work/nodus',
      repository: { root: 'C:/work/nodus', isGit: true },
      createdAt: '2026-09-04T04:00:00.000Z',
      updatedAt: '2026-09-04T04:00:00.000Z',
    }

    projects.insert(project)

    expect(projects.get(project.id)).toEqual(project)
    expect(projects.list()).toEqual([project])
  })

  it('persists a Run and updates only through a guarded repository method', () => {
    const database = createDatabase()
    migrate(database)
    const projects = new ProjectRepository(database.db)
    const runs = new RunRepository(database.db)
    projects.insert({
      id: '9d74067e-3df0-44d2-b214-f9debf646c95', name: 'Nodus', workspacePath: 'C:/work/nodus',
      repository: null, createdAt: '2026-09-04T04:00:00.000Z', updatedAt: '2026-09-04T04:00:00.000Z',
    })
    database.sqlite.prepare(
      `INSERT INTO terminal_sessions
        (id, project_id, node_id, status, cwd, process_id, log_path, created_at, updated_at)
       VALUES (?, ?, NULL, 'CREATED', ?, NULL, NULL, ?, ?)`,
    ).run(
      '93e04cd7-ad83-48d3-ac62-4093730d4764',
      '9d74067e-3df0-44d2-b214-f9debf646c95',
      'C:/work/nodus',
      '2026-09-04T04:01:00.000Z',
      '2026-09-04T04:01:00.000Z',
    )
    const run: Run = {
      id: '56b4dbfb-b030-4e68-ac44-409d270dd97b', projectId: '9d74067e-3df0-44d2-b214-f9debf646c95',
      terminalSessionId: '93e04cd7-ad83-48d3-ac62-4093730d4764', handoffId: null, adapterId: 'shell',
      status: 'CREATED', startedAt: null, completedAt: null, exitCode: null, logPath: 'runs/test.log',
      metadata: {}, createdAt: '2026-09-04T04:01:00.000Z', updatedAt: '2026-09-04T04:01:00.000Z',
    }

    runs.insert(run)
    runs.updateStatus(run.id, 'STARTING', '2026-09-04T04:02:00.000Z')

    expect(runs.get(run.id)).toMatchObject({ status: 'STARTING', updatedAt: '2026-09-04T04:02:00.000Z' })
  })

  it('orders Activity chronologically for one project', () => {
    const database = createDatabase()
    migrate(database)
    const projects = new ProjectRepository(database.db)
    const activity = new ActivityRepository(database.db)
    projects.insert({
      id: '9d74067e-3df0-44d2-b214-f9debf646c95', name: 'Nodus', workspacePath: 'C:/work/nodus',
      repository: null, createdAt: '2026-09-04T04:00:00.000Z', updatedAt: '2026-09-04T04:00:00.000Z',
    })
    const later: ActivityEvent = {
      id: 'd808fc78-c110-49b7-90ed-a39ccdb48f50', projectId: '9d74067e-3df0-44d2-b214-f9debf646c95',
      type: 'RUN_STARTED', summary: 'Run started', entityType: 'Run', entityId: '56b4dbfb-b030-4e68-ac44-409d270dd97b',
      metadata: {}, occurredAt: '2026-09-04T04:02:00.000Z',
    }
    const earlier: ActivityEvent = {
      ...later, id: '31dd675a-322f-497c-9be6-31f6edce28fb', type: 'PROJECT_CREATED', summary: 'Project created',
      entityType: 'Project', entityId: later.projectId, occurredAt: '2026-09-04T04:01:00.000Z',
    }

    activity.insert(later)
    activity.insert(earlier)

    expect(activity.listByProject(later.projectId).map((item) => item.id)).toEqual([earlier.id, later.id])
  })

  it('bounds recent Activity in SQL and returns newest entries first', () => {
    const database = createDatabase()
    migrate(database)
    const projects = new ProjectRepository(database.db)
    const activity = new ActivityRepository(database.db)
    const projectId = '9d74067e-3df0-44d2-b214-f9debf646c95'
    projects.insert({
      id: projectId, name: 'Nodus', workspacePath: 'C:/work/nodus', repository: null,
      createdAt: '2026-09-04T04:00:00.000Z', updatedAt: '2026-09-04T04:00:00.000Z',
    })
    for (const [index, occurredAt] of ['2026-09-04T04:01:00.000Z', '2026-09-04T04:02:00.000Z', '2026-09-04T04:03:00.000Z'].entries()) {
      activity.insert({
        id: `10000000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`, projectId,
        type: 'RUN_STARTED', summary: `Run ${index + 1}`, entityType: 'Run', entityId: null,
        metadata: {}, occurredAt,
      })
    }

    expect(activity.listRecentByProject(projectId, 2).map((item) => item.summary)).toEqual(['Run 3', 'Run 2'])
  })

  it('persists terminal metadata, recovers active sessions as orphaned, and records resources', () => {
    const database = createDatabase()
    migrate(database)
    const projects = new ProjectRepository(database.db)
    const terminals = new TerminalSessionRepository(database.db)
    const resources = new ResourceSampleRepository(database.db)
    const projectId = '9d74067e-3df0-44d2-b214-f9debf646c95'
    projects.insert({
      id: projectId, name: 'Nodus', workspacePath: 'C:/work/nodus', repository: null,
      createdAt: '2026-09-04T04:00:00.000Z', updatedAt: '2026-09-04T04:00:00.000Z',
    })
    const terminal: TerminalSession = {
      id: '93e04cd7-ad83-48d3-ac62-4093730d4764', projectId, nodeId: null, status: 'ACTIVE',
      cwd: 'C:/work/nodus', processId: 4242, logPath: 'terminal.log',
      createdAt: '2026-09-04T04:01:00.000Z', updatedAt: '2026-09-04T04:01:00.000Z',
    }
    terminals.insert(terminal)
    expect(terminals.markLiveAsOrphaned('2026-09-04T04:02:00.000Z')).toBe(1)
    expect(terminals.get(terminal.id)).toMatchObject({ status: 'ORPHANED', processId: null })

    resources.insert({
      id: 'c23564f8-f432-4fcc-b47b-735d387bcae9', projectId, sessionId: terminal.id,
      processId: null, runtimeMs: 100, ramBytes: null, cpuPercent: null,
      sampledAt: '2026-09-04T04:03:00.000Z',
    })
    expect(resources.listBySession(terminal.id)).toHaveLength(1)
  })
})

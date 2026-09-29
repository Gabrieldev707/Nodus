import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'

import type { PermissionRequest, PermissionRule, Project } from '@nodus/domain'
import { openNodusDatabase } from './database.js'
import { migrate } from './migrations.js'
import { PermissionRequestRepository, PermissionRuleRepository, ProjectRepository, RecoveryRepository } from './index.js'

const roots: string[] = []
afterEach(() => { for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true }) })

const projectId = '10000000-0000-4000-8000-000000000001'
const now = '2026-09-13T12:00:00.000Z'
const project: Project = { id: projectId, name: 'EV12', workspacePath: 'C:/EV12', repository: null, createdAt: now, updatedAt: now }

describe('EV12 persistence', () => {
  it('makes WAL and synchronous FULL explicit on a real temporary database', () => {
    const root = mkdtempSync(join(tmpdir(), 'nodus-ev12-db-')); roots.push(root)
    const database = openNodusDatabase(join(root, 'nodus.sqlite'))
    expect(database.sqlite.prepare('PRAGMA journal_mode').get()).toEqual({ journal_mode: 'wal' })
    expect(database.sqlite.prepare('PRAGMA synchronous').get()).toEqual({ synchronous: 2 })
    database.close()
  })

  it('persists exact scoped rules and replaces only the same capability/scope key', () => {
    const database = openNodusDatabase(':memory:'); migrate(database)
    const rules = new PermissionRuleRepository(database.db)
    const first: PermissionRule = { id: '20000000-0000-4000-8000-000000000001', capability: 'PROCESS_START', decision: 'ASK', scope: 'GLOBAL', scopeId: null, createdAt: now, updatedAt: now }
    rules.upsert(first)
    rules.upsert({ ...first, id: '20000000-0000-4000-8000-000000000002', decision: 'ALLOW', updatedAt: '2026-09-13T12:01:00.000Z' })
    rules.upsert({ ...first, id: '20000000-0000-4000-8000-000000000003', capability: 'GIT_DESTRUCTIVE', decision: 'DENY' })
    expect(rules.list()).toEqual([
      expect.objectContaining({ capability: 'GIT_DESTRUCTIVE', decision: 'DENY' }),
      expect.objectContaining({ capability: 'PROCESS_START', decision: 'ALLOW' }),
    ])
    database.close()
  })

  it('deduplicates pending intents, resolves them, and expires only remaining pending rows', () => {
    const database = openNodusDatabase(':memory:'); migrate(database)
    new ProjectRepository(database.db).insert(project)
    const requests = new PermissionRequestRepository(database.db)
    const request: PermissionRequest = {
      id: '30000000-0000-4000-8000-000000000001', projectId, runId: null, sessionId: null, workSessionId: null, nodeId: null,
      capability: 'OUTSIDE_WORKSPACE_ACCESS', resource: 'C:/outside/export.nodus', action: 'Export project', reason: 'User selected external destination',
      intentKey: 'stable-intent', status: 'PENDING', decisionScope: null, resolvedByRuleId: null, createdAt: now, resolvedAt: null,
    }
    requests.insert(request)
    expect(requests.findPending('stable-intent')?.id).toBe(request.id)
    requests.resolve(request.id, 'GRANTED', 'PROJECT', null, '2026-09-13T12:01:00.000Z')
    requests.insert({ ...request, id: '30000000-0000-4000-8000-000000000002', intentKey: 'second-intent' })
    expect(requests.expirePending('2026-09-13T12:02:00.000Z')).toBe(1)
    expect(requests.recent(projectId, 10).map(row => row.status)).toEqual(['EXPIRED', 'GRANTED'])
    database.close()
  })

  it('distinguishes clean and unclean epochs durably across reopen', () => {
    const root = mkdtempSync(join(tmpdir(), 'nodus-ev12-recovery-')); roots.push(root)
    const path = join(root, 'nodus.sqlite')
    let database = openNodusDatabase(path); migrate(database)
    let recovery = new RecoveryRepository(database.db)
    expect(recovery.beginStartup(now)).toMatchObject({ unclean: false, epoch: 1 })
    recovery.markClean(1, '2026-09-13T12:01:00.000Z'); database.close()

    database = openNodusDatabase(path); migrate(database); recovery = new RecoveryRepository(database.db)
    expect(recovery.beginStartup('2026-09-13T12:02:00.000Z')).toMatchObject({ unclean: false, epoch: 2 })
    database.close()

    database = openNodusDatabase(path); migrate(database); recovery = new RecoveryRepository(database.db)
    expect(recovery.beginStartup('2026-09-13T12:03:00.000Z')).toMatchObject({ unclean: true, epoch: 3 })
    recovery.recordSummary(3, { recovered: true, terminalSessions: 1, browserSessions: 0, runs: 1, permissionRequests: 1, checklistItems: 0, occurredAt: '2026-09-13T12:03:00.000Z' })
    expect(recovery.snapshot()?.summary).toMatchObject({ recovered: true, runs: 1 })
    database.close()
  })
})

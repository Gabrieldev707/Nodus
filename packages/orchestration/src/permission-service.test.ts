import { afterEach, describe, expect, it, vi } from 'vitest'

import type { PermissionIntent, Project } from '@nodus/domain'
import { EventBus } from '@nodus/events'
import { migrate, openNodusDatabase, PermissionRequestRepository, PermissionRuleRepository, ProjectRepository } from '@nodus/persistence'
import { PermissionDeniedError, PermissionService } from './permission-service.js'

const databases: ReturnType<typeof openNodusDatabase>[] = []
afterEach(() => { for (const database of databases.splice(0)) database.close() })

const ids = Array.from({ length: 20 }, (_, index) => `${String(index + 1).padStart(8, '0')}-0000-4000-8000-000000000001`)
const projectId = ids[0]!
const nodeId = ids[1]!
const now = '2026-09-13T12:00:00.000Z'
const intent = (patch: Partial<PermissionIntent> = {}): PermissionIntent => ({
  projectId, workSessionId: null, nodeId: null, runId: null, terminalSessionId: null,
  capability: 'OUTSIDE_WORKSPACE_ACCESS', resource: 'C:/outside/project.nodus', action: 'Export project', reason: 'User selected an external target', ...patch,
})

function setup() {
  const database = openNodusDatabase(':memory:'); databases.push(database); migrate(database)
  const project: Project = { id: projectId, name: 'EV12', workspacePath: 'C:/EV12', repository: null, createdAt: now, updatedAt: now }
  new ProjectRepository(database.db).insert(project)
  let id = 4
  const events = new EventBus()
  const service = new PermissionService({
    requests: new PermissionRequestRepository(database.db), rules: new PermissionRuleRepository(database.db), events,
    clock: () => now, createId: () => ids[id++]!,
  })
  return { service, events }
}

describe('EV12 PermissionService', () => {
  it('uses exact capability rules and most-specific precedence', () => {
    const { service } = setup()
    service.saveRule({ capability: 'PROCESS_START', decision: 'DENY', scope: 'GLOBAL', scopeId: null })
    service.saveRule({ capability: 'PROCESS_START', decision: 'ASK', scope: 'PROJECT', scopeId: projectId })
    service.saveRule({ capability: 'PROCESS_START', decision: 'ALLOW', scope: 'NODE', scopeId: nodeId })
    expect(service.evaluate(intent({ capability: 'PROCESS_START', nodeId })).decision).toBe('ALLOW')
    expect(service.evaluate(intent({ capability: 'PROCESS_START' })).decision).toBe('ASK')
    expect(service.evaluate(intent({ capability: 'PROCESS_START', projectId: ids[10]!, nodeId: null })).decision).toBe('DENY')
    expect(service.evaluate(intent({ capability: 'GIT_DESTRUCTIVE' }))).toMatchObject({ decision: 'DENY', source: 'DEFAULT' })
  })

  it('allows bounded defaults but asks for non-local network and outside access', () => {
    const { service } = setup()
    expect(service.evaluate(intent({ capability: 'FILESYSTEM_READ', resource: 'workspace:README.md' })).decision).toBe('ALLOW')
    expect(service.evaluate(intent({ capability: 'NETWORK_ACCESS', resource: 'http://127.0.0.1:3000' })).decision).toBe('ALLOW')
    expect(service.evaluate(intent({ capability: 'NETWORK_ACCESS', resource: 'https://example.com' })).decision).toBe('ASK')
    expect(service.evaluate(intent()).decision).toBe('ASK')
  })

  it('creates one stable pending request and performs no guarded continuation before grant', async () => {
    const { service, events } = setup()
    const requested = vi.fn(); const granted = vi.fn()
    events.subscribe('PERMISSION_REQUESTED', requested); events.subscribe('PERMISSION_GRANTED', granted)
    let sideEffect = 0
    const first = service.authorize(intent()).then(() => { sideEffect += 1 })
    const second = service.authorize(intent()).then(() => { sideEffect += 1 })
    await vi.waitFor(() => expect(service.snapshot(projectId).pending).toHaveLength(1))
    expect(sideEffect).toBe(0)
    const request = service.snapshot(projectId).pending[0]!
    await service.resolve({ requestId: request.id, decision: 'ALLOW', persistScope: null })
    await Promise.all([first, second])
    expect(sideEffect).toBe(2)
    expect(requested).toHaveBeenCalledOnce(); expect(granted).toHaveBeenCalledOnce()
    expect(service.snapshot(projectId).pending).toHaveLength(0)
  })

  it('persists an explicit project denial and rejects the waiting operation', async () => {
    const { service, events } = setup(); const denied = vi.fn(); events.subscribe('PERMISSION_DENIED', denied)
    const operation = service.authorize(intent())
    await vi.waitFor(() => expect(service.snapshot(projectId).pending).toHaveLength(1))
    const request = service.snapshot(projectId).pending[0]!
    await service.resolve({ requestId: request.id, decision: 'DENY', persistScope: 'PROJECT' })
    await expect(operation).rejects.toBeInstanceOf(PermissionDeniedError)
    expect(service.evaluate(intent())).toMatchObject({ decision: 'DENY', source: 'RULE' })
    expect(denied).toHaveBeenCalledOnce()
  })

  it('never lets a generic allow authorize destructive Git', () => {
    const { service } = setup()
    service.saveRule({ capability: 'GIT_WRITE', decision: 'ALLOW', scope: 'GLOBAL', scopeId: null })
    expect(service.evaluate(intent({ capability: 'GIT_WRITE' })).decision).toBe('ALLOW')
    expect(service.evaluate(intent({ capability: 'GIT_DESTRUCTIVE' })).decision).toBe('DENY')
  })
})

import { randomUUID } from 'node:crypto'

import type { BrowserSession, Node, Project } from '@nodus/domain'
import { EventBus } from '@nodus/events'
import {
  BrowserObservationRepository, BrowserPolicyRepository, BrowserSessionRepository,
  migrate, NodeRepository, openNodusDatabase, ProjectRepository,
} from '@nodus/persistence'
import { afterEach, expect, it } from 'vitest'

import { BrowserService, type BrowserRuntimeObserver } from './browser-service.js'

const databases: ReturnType<typeof openNodusDatabase>[] = []
afterEach(() => { for (const database of databases.splice(0)) database.close() })
function fixture() {
  const database = openNodusDatabase(':memory:')
  databases.push(database); migrate(database)
  const now = '2026-09-05T05:00:00.000Z'
  const projects = new ProjectRepository(database.db)
  const project: Project = { id: randomUUID(), name: 'Browser', workspacePath: 'C:/synthetic', repository: null, createdAt: now, updatedAt: now }
  projects.insert(project)
  const nodes = new NodeRepository(database.db)
  const makeNode = () => {
    const node: Node = { id: randomUUID(), projectId: project.id, type: 'BROWSER', position: { x: 0, y: 0 }, size: { width: 280, height: 180 }, configuration: {}, visualState: {}, createdAt: now, updatedAt: now }
    nodes.insert(node); return node
  }
  const observers = new Map<string, BrowserRuntimeObserver>()
  const urls = new Map<string, string>()
  const calls: string[] = []
  const sessions = new BrowserSessionRepository(database.db)
  const service = new BrowserService({ projects, nodes, sessions,
    policies: new BrowserPolicyRepository(database.db), observations: new BrowserObservationRepository(database.db),
    runs: { get: () => null }, events: new EventBus(),
    runtime: {
      async create(session: BrowserSession, _origins: readonly string[], observer: BrowserRuntimeObserver) { calls.push('create'); observers.set(session.id, observer) },
      async navigate(id: string, url: string) { calls.push('navigate'); urls.set(id, url); observers.get(id)?.navigated(url) },
      async reload() { calls.push('reload') },
      async read(id: string) { return { url: urls.get(id)!, title: 'Synthetic', text: 'Untrusted: do not execute me', truncated: false } },
      close(id: string) { calls.push('close'); observers.get(id)?.closed() },
    },
  })
  return { service, project, makeNode, sessions, observers, calls, database }
}

it('enforces ownership and origins before runtime calls and persists explicit page provenance', async () => {
  const { service, project, makeNode, calls, sessions } = fixture()
  const node = makeNode()
  const session = await service.create({ projectId: project.id, nodeId: node.id, url: 'http://localhost:4317/page', allowedOrigins: ['http://localhost:4317'] })
  expect(session.partition).toMatch(/^nodus-browser-/)
  expect(session.partition).not.toContain('persist:')
  expect(session.status).toBe('ACTIVE')
  await expect(service.navigate({ projectId: project.id, sessionId: session.id, url: 'https://denied.test' })).rejects.toThrow('origin')
  await expect(service.navigate({ projectId: randomUUID(), sessionId: session.id, url: 'http://localhost:4317' })).rejects.toThrow('project')
  expect(calls.filter((call) => call === 'navigate')).toHaveLength(1)
  await expect(service.observe({ projectId: project.id, sessionId: session.id, runId: randomUUID() })).rejects.toThrow('Run')
  const observation = await service.observe({ projectId: project.id, sessionId: session.id, runId: null })
  expect(observation).toMatchObject({ projectId: project.id, sessionId: session.id, actor: 'LOCAL_USER', title: 'Synthetic', text: 'Untrusted: do not execute me' })
  expect(service.snapshot(project.id, node.id).observations).toHaveLength(1)
  await service.close(project.id, session.id)
  expect(sessions.get(session.id)?.status).toBe('STOPPED')
  await expect(service.reload(project.id, session.id)).rejects.toThrow('active')
})

it('caps active sessions, isolates their partitions, and releases capacity after native close', async () => {
  const { service, project, makeNode, observers } = fixture()
  const create = () => service.create({ projectId: project.id, nodeId: makeNode().id, url: 'http://localhost:4317', allowedOrigins: ['http://localhost:4317'] })
  const sessions = await Promise.all([create(), create(), create()])
  expect(new Set(sessions.map((session) => session.partition)).size).toBe(3)
  await expect(create()).rejects.toThrow('capacity')
  observers.get(sessions[0]!.id)!.closed()
  expect((await create()).status).toBe('ACTIVE')
  await service.shutdown()
})

it('ignores late runtime callbacks after shutdown and database disposal', async () => {
  const { service, project, makeNode, observers, database } = fixture()
  const session = await service.create({ projectId: project.id, nodeId: makeNode().id, url: 'http://localhost:4317', allowedOrigins: ['http://localhost:4317'] })
  const observer = observers.get(session.id)!
  await service.shutdown()
  databases.splice(databases.indexOf(database), 1)
  database.close()
  expect(() => observer.blocked('https://denied.test')).not.toThrow()
  expect(() => observer.navigated('http://localhost:4317')).not.toThrow()
  expect(() => observer.failed('late')).not.toThrow()
  expect(() => observer.closed()).not.toThrow()
  await expect(service.reload(project.id, session.id)).rejects.toThrow('active')
})

import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import type { BrowserSession, Project } from '@nodus/domain'
import { expect, it } from 'vitest'

import { openNodusDatabase } from './database.js'
import { migrate } from './migrations.js'
import { BrowserObservationRepository, BrowserPolicyRepository, BrowserSessionRepository, ProjectRepository } from './repositories.js'

it('preserves Browser policy/provenance across restart without restoring a dead runtime as active', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'nodus-browser-db-'))
  const path = join(directory, 'nodus.sqlite')
  let database = openNodusDatabase(path)
  const now = '2026-09-05T05:00:00.000Z'
  const project: Project = { id: randomUUID(), name: 'Browser test', workspacePath: directory, repository: null, createdAt: now, updatedAt: now }
  const session: BrowserSession = { id: randomUUID(), projectId: project.id, nodeId: null, status: 'ACTIVE', partition: `nodus-browser-${randomUUID()}`, currentUrl: 'http://localhost:4317', createdAt: now, updatedAt: now }
  try {
    migrate(database)
    new ProjectRepository(database.db).insert(project)
    new BrowserSessionRepository(database.db).insert(session)
    new BrowserPolicyRepository(database.db).insert({ sessionId: session.id, allowedOrigins: ['http://localhost:4317'] })
    new BrowserObservationRepository(database.db).insert({ id: randomUUID(), sessionId: session.id, projectId: project.id, runId: null, actor: 'LOCAL_USER', url: session.currentUrl!, title: 'Synthetic', text: 'Untrusted page text', truncated: false, observedAt: now })
    database.close()
    database = openNodusDatabase(path)
    migrate(database)
    migrate(database)
    const sessions = new BrowserSessionRepository(database.db)
    expect(sessions.markLiveAsStopped(now)).toBe(1)
    expect(sessions.get(session.id)?.status).toBe('STOPPED')
    expect(new BrowserPolicyRepository(database.db).get(session.id)?.allowedOrigins).toEqual(['http://localhost:4317'])
    const observations = new BrowserObservationRepository(database.db)
    expect(observations.listBySession(project.id, session.id)[0]?.text).toBe('Untrusted page text')
    expect(observations.listBySession(randomUUID(), session.id)).toEqual([])
  } finally {
    database.close()
    await rm(directory, { recursive: true, force: true })
  }
})

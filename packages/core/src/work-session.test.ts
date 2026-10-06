import { mkdtempSync, existsSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { createCoreApplication } from './application.js'
import { navigationCommandSchema, localProfileSchema } from '@nodus/domain'

describe('historical work continuity', () => {
  it('accepts legacy local profiles and keeps optional profile text bounded without accepting remote avatar URLs', () => {
    expect(localProfileSchema.parse({ name: 'Legacy', avatar: null })).toEqual({ name: 'Legacy', avatar: null })
    expect(localProfileSchema.parse({ name: ' Ana ', avatar: null, role: ' Developer ', bio: ' Construção local. ' })).toEqual({ name: 'Ana', avatar: null, role: 'Developer', bio: 'Construção local.' })
    expect(localProfileSchema.safeParse({ name: 'Ana', avatar: 'https://example.com/avatar.png' }).success).toBe(false)
    expect(localProfileSchema.safeParse({ name: 'Ana', avatar: null, role: 'x'.repeat(81) }).success).toBe(false)
    expect(localProfileSchema.safeParse({ name: 'Ana', avatar: null, bio: 'x'.repeat(281) }).success).toBe(false)
    expect(localProfileSchema.safeParse({ name: 'Ana', avatar: null, token: 'not-allowed' }).success).toBe(false)
  })
  it('upgrades a populated frozen EV1 schema without replacing historical rows', async () => {
    const core = createCoreApplication({ databasePath: ':memory:' })
    core.database.sqlite.exec(readFileSync(new URL('./fixtures/ev1-schema.sql', import.meta.url), 'utf8'))
    const projectId = randomUUID(); const now = new Date().toISOString()
    core.repositories.projects.insert({ id: projectId, name: 'EV1 preserved', workspacePath: tmpdir(), repository: null, createdAt: now, updatedAt: now })
    const previous = core.repositories.projects.get(projectId)
    const migrations = core.database.sqlite.prepare('SELECT * FROM schema_migrations ORDER BY id').all()
    core.start()
    try {
      expect(core.repositories.projects.get(projectId)).toEqual(previous)
      expect(core.database.sqlite.prepare('SELECT * FROM schema_migrations ORDER BY id').all().slice(0, 3)).toEqual(migrations)
      expect(core.workSessions.create(projectId).projectId).toBe(projectId)
      expect(core.database.sqlite.prepare('PRAGMA foreign_key_check').all()).toEqual([])
    } finally { await core.stop() }
  })
  it('restores around a real local PTY exit without respawning or claiming it remains ACTIVE', async () => {
    const root = mkdtempSync(join(tmpdir(), 'nodus-ev2-pty-'))
    const core = createCoreApplication({ databasePath: ':memory:', terminal: { logRoot: join(root, 'logs') } }); core.start()
    try {
      const project = await core.projectService.create({ name: 'Local PTY', workspacePath: root })
      const terminal = core.terminals.spawn({ projectId: project.id, cwd: root })
      const session = core.workSessions.create(project.id)
      expect(core.workSessions.restore(session.id).runtime.find(item => item.id === terminal.id)?.status).toBe('ACTIVE')
      core.terminals.write(terminal.id, 'exit\r')
      await expect.poll(() => core.terminals.listLive().length, { timeout: 20000 }).toBe(0)
      const restored = core.workSessions.restore(session.id)
      expect(restored.runtime.find(item => item.id === terminal.id)?.status).toBe('STOPPED')
      expect(core.repositories.terminals.listByProject(project.id)).toHaveLength(1)
      expect(core.terminals.listLive()).toEqual([])
    } finally { await core.stop() }
  }, 30000)
  it('keeps visible recents when a hidden project has more than 200 newer sessions', async () => {
    const core = createCoreApplication({ databasePath: ':memory:' }); core.start()
    try {
      const a = await core.projectService.create({ name: 'Hidden', workspacePath: tmpdir() })
      const b = await core.projectService.create({ name: 'Visible', workspacePath: tmpdir() })
      const saved = core.workSessions.create(b.id)
      core.database.sqlite.prepare('UPDATE work_sessions SET last_opened_at = ? WHERE id = ?').run('2020-01-01T00:00:00.000Z', saved.id)
      for (let i = 0; i < 201; i++) core.workSessions.create(a.id)
      const reopened = core.workSessions.command(navigationCommandSchema.parse({ type: 'OPEN_PROJECT', projectId: b.id }))
      expect(reopened).toMatchObject({ session: { id: saved.id } })
      core.database.sqlite.prepare('UPDATE work_sessions SET last_opened_at = ? WHERE id = ?').run('2020-01-01T00:00:00.000Z', saved.id)
      core.workSessions.hideProject(a.id)
      expect(core.workSessions.snapshot().sessions.map(item => item.id)).toContain(saved.id)
    } finally { await core.stop() }
  })
  it('preserves more than 2000 Core-owned historical references without blocking saves', async () => {
    const core = createCoreApplication({ databasePath: ':memory:' }); core.start()
    try {
      const project = await core.projectService.create({ name: 'History', workspacePath: tmpdir() })
      const now = new Date().toISOString(); const terminalId = randomUUID()
      core.repositories.terminals.insert({ id: terminalId, projectId: project.id, nodeId: null, status: 'STOPPED', cwd: tmpdir(), processId: null, logPath: null, createdAt: now, updatedAt: now })
      const ids = Array.from({ length: 2001 }, () => randomUUID())
      for (const id of ids) core.repositories.runs.insert({ id, projectId: project.id, terminalSessionId: terminalId, handoffId: null, adapterId: 'shell', status: 'COMPLETED', startedAt: now, completedAt: now, exitCode: 0, logPath: 'history.log', metadata: {}, createdAt: now, updatedAt: now })
      const work = core.workSessions.create(project.id)
      const saved = core.workSessions.save({ id: work.id, expectedVersion: work.version, visual: work.visual })
      expect(new Set(saved.runIds)).toEqual(new Set(ids))
    } finally { await core.stop() }
  })
  it('fails persistence atomically and leaves the previous session available for retry', async () => {
    const core = createCoreApplication({ databasePath: ':memory:' }); core.start()
    try {
      const project = await core.projectService.create({ name: 'Read only', workspacePath: tmpdir() })
      const work = core.workSessions.create(project.id)
      core.database.sqlite.exec('PRAGMA query_only = ON')
      expect(() => core.workSessions.rename({ id: work.id, title: 'Must not persist' })).toThrow()
      expect(() => core.workSessions.preferences({ collapsed: true })).toThrow()
      expect(core.repositories.navigation.get(work.id)).toEqual(work)
      expect(core.workSessions.snapshot().preferences.collapsed).toBe(false)
      core.database.sqlite.exec('PRAGMA query_only = OFF')
      expect(core.workSessions.rename({ id: work.id, title: 'Retry' }).title).toBe('Retry')
    } finally { await core.stop() }
  })
  it('exposes validated navigation through the GraphQL boundary', async () => {
    const core = createCoreApplication({ databasePath: ':memory:' }); core.start()
    try {
      const response = await core.graphql.fetch('http://localhost/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: '{ navigationSnapshot }' }) })
      const payload = await response.json() as { data?: { navigationSnapshot: string } }
      expect(payload.data?.navigationSnapshot).toBeTypeOf('string')
      expect(JSON.parse(payload.data!.navigationSnapshot).preferences.profile.name).toBe('Nodus User')
      const bad = await core.graphql.fetch('http://localhost/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: 'mutation($input: String!) { navigationCommand(inputJson: $input) }', variables: { input: JSON.stringify({ type: 'SPAWN', command: 'bad' }) } }) })
      expect((await bad.json() as { errors: unknown[] }).errors.length).toBeGreaterThan(0)
    } finally { await core.stop() }
  })
  it('persists visual context, pins, profile and history through restart without spawning', async () => {
    const root = mkdtempSync(join(tmpdir(), 'nodus-work-session-'))
    const path = join(root, 'state.sqlite')
    const core = createCoreApplication({ databasePath: path })
    core.start()
    try {
      const project = await core.projectService.create({ name: 'Nodus', workspacePath: root })
      const node = await core.canvasService.createNode({ projectId: project.id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 280, height: 180 } })
      const session = core.workSessions.create(project.id)
      expect(session.title).toContain('Nodus')
      const saved = core.workSessions.save({ id: session.id, expectedVersion: session.version, visual: { ...session.visual, viewport: { x: 125, y: -40, zoom: 1.2 }, selectedNodeId: node.id, noteDrafts: { [node.id]: { markdown: 'Unsaved context', baseVersion: null } } } })
      core.workSessions.rename({ id: saved.id, title: 'Gate 2 — context' })
      core.workSessions.pin({ id: saved.id, pinned: true })
      core.workSessions.preferences({ collapsed: true, profile: { name: 'Gabriel Nodus', avatar: null, role: 'Developer', bio: 'Build with explicit context.' } })
      expect(() => core.workSessions.save({ id: session.id, expectedVersion: session.version, visual: session.visual })).toThrow(/version/i)
      await core.stop()
      const next = createCoreApplication({ databasePath: path })
      next.start()
      try {
        const restored = next.workSessions.restore(saved.id)
        expect(restored.session.title).toBe('Gate 2 — context')
        expect(restored.session.pinned).toBe(true)
        expect(restored.session.visual.viewport).toEqual({ x: 125, y: -40, zoom: 1.2 })
        expect(restored.session.visual.noteDrafts[node.id]?.markdown).toBe('Unsaved context')
        expect(next.workSessions.snapshot().preferences).toMatchObject({ collapsed: true, profile: { name: 'Gabriel Nodus', role: 'Developer', bio: 'Build with explicit context.' } })
        expect(next.repositories.terminals.listByProject(project.id)).toEqual([])
        expect(next.contextSurfaces.getNote(project.id, node.id)).toBeNull()
      } finally { await next.stop() }
    } finally { if (core.runtime.snapshot().state === 'STARTED') await core.stop() }
  })

  it('hides only navigation membership, preserves folders/history and rejects cross-project drafts', async () => {
    const root = mkdtempSync(join(tmpdir(), 'nodus-nav-hide-'))
    const core = createCoreApplication({ databasePath: ':memory:' }); core.start()
    try {
      const a = await core.projectService.create({ name: 'A', workspacePath: root })
      const b = await core.projectService.create({ name: 'B', workspacePath: root })
      const other = await core.canvasService.createNode({ projectId: b.id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 280, height: 180 } })
      const work = core.workSessions.create(a.id)
      expect(() => core.workSessions.save({ id: work.id, expectedVersion: work.version, visual: { ...work.visual, selectedNodeId: other.id } })).toThrow(/project/i)
      core.workSessions.hideProject(a.id)
      expect(core.workSessions.snapshot().projects.map(item => item.id)).not.toContain(a.id)
      expect(core.repositories.projects.get(a.id)).not.toBeNull()
      expect(existsSync(root)).toBe(true)
      expect(() => core.workSessions.restore(work.id)).toThrow(/hidden/i)
      core.workSessions.showProject(a.id)
      expect(core.workSessions.restore(work.id).session.id).toBe(work.id)
    } finally { await core.stop() }
  })

  it('restores stale terminal/run references as historical, never ACTIVE and never respawns', async () => {
    const core = createCoreApplication({ databasePath: ':memory:' }); core.start()
    try {
      const project = await core.projectService.create({ name: 'Dead process', workspacePath: tmpdir() })
      const node = await core.canvasService.createNode({ projectId: project.id, type: 'TERMINAL', position: { x: 0, y: 0 }, size: { width: 280, height: 180 } })
      const now = new Date().toISOString(); const terminalId = randomUUID(); const runId = randomUUID()
      core.repositories.terminals.insert({ id: terminalId, projectId: project.id, nodeId: node.id, status: 'ACTIVE', cwd: tmpdir(), processId: 99999999, logPath: null, createdAt: now, updatedAt: now })
      core.repositories.runs.insert({ id: runId, projectId: project.id, terminalSessionId: terminalId, handoffId: null, adapterId: 'shell', status: 'RUNNING', startedAt: now, completedAt: null, exitCode: null, logPath: 'historical.log', metadata: {}, createdAt: now, updatedAt: now })
      const work = core.workSessions.create(project.id)
      const restored = core.workSessions.restore(work.id)
      expect(restored.session.runIds).toContain(runId)
      expect(restored.runtime.find(item => item.id === terminalId)?.status).toBe('ORPHANED')
      expect(restored.runs.find(item => item.id === runId)?.status).toBe('INTERRUPTED')
      expect(core.repositories.terminals.listByProject(project.id)).toHaveLength(1)
      expect(core.repositories.runs.get(runId)?.logPath).toBe('historical.log')
    } finally { await core.stop() }
  })
})

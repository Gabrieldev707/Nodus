import { mkdtemp, rm } from 'node:fs/promises'
import { EventEmitter } from 'node:events'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it } from 'vitest'

import { createCoreApplication } from './application.js'
import type { PtyProcess } from '@nodus/terminal-runtime'

const temporaryDirectories: string[] = []

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true })))
})

async function graphql(application: ReturnType<typeof createCoreApplication>, query: string, variables?: object) {
  const response = await application.graphql.fetch('http://nodus.local/graphql', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }),
  })
  return response.json() as Promise<{ data?: Record<string, unknown>; errors?: unknown[] }>
}

describe('Core application composition', () => {
  it('owns migrations, GraphQL services, Activity, and durable project history', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'nodus-core-'))
    temporaryDirectories.push(directory)
    const databasePath = join(directory, 'nodus.sqlite')
    const first = createCoreApplication({ databasePath, clock: () => '2026-09-04T04:00:00.000Z' })

    first.start()
    expect(await graphql(first, '{ health }')).toEqual({ data: { health: 'READY' } })
    const created = await graphql(
      first,
      'mutation($input: CreateProjectInput!) { createProject(input: $input) { id name workspacePath } }',
      { input: { name: 'Nodus', workspacePath: directory } },
    )
    expect(created.errors).toBeUndefined()
    const projectId = (created.data?.['createProject'] as { id: string }).id
    expect(first.repositories.activity.listByProject(projectId)).toMatchObject([
      { type: 'PROJECT_CREATED', entityId: projectId },
    ])
    await first.stop()

    const reopened = createCoreApplication({ databasePath })
    reopened.start()
    const listed = await graphql(reopened, '{ projects { id name workspacePath } }')
    expect(listed.data?.['projects']).toEqual([created.data?.['createProject']])
    await reopened.stop()
  })

  it('keeps an interactive terminal owned by Core across independent GraphQL operations', async () => {
    class FakePty extends EventEmitter implements PtyProcess {
      readonly pid = 4242
      readonly process = 'fake'
      readonly writes: string[] = []
      write(data: string): void { this.writes.push(data) }
      resize(): void {}
      kill(): void { this.emit('exit', { exitCode: 0 }) }
      pause(): void {}
      resume(): void {}
      onData(listener: (data: string) => void) { this.on('data', listener); return { dispose: () => this.off('data', listener) } }
      onExit(listener: (event: { exitCode: number }) => void) { this.on('exit', listener); return { dispose: () => this.off('exit', listener) } }
    }
    const directory = await mkdtemp(join(tmpdir(), 'nodus-core-terminal-'))
    temporaryDirectories.push(directory)
    const pty = new FakePty()
    const application = createCoreApplication({
      databasePath: join(directory, 'nodus.sqlite'),
      terminal: { logRoot: join(directory, 'logs'), ptyFactory: { spawn: () => pty } },
    })
    application.start()
    const project = await graphql(
      application,
      'mutation($input: CreateProjectInput!) { createProject(input: $input) { id } }',
      { input: { name: 'Nodus', workspacePath: directory } },
    )
    const projectId = (project.data?.['createProject'] as { id: string }).id
    const started = await graphql(
      application,
      'mutation($projectId: ID!, $cwd: String!) { startTerminal(projectId: $projectId, cwd: $cwd) { id status } }',
      { projectId, cwd: directory },
    )
    const sessionId = (started.data?.['startTerminal'] as { id: string }).id

    expect(application.terminals.listLive()).toHaveLength(1)
    const firstMount: string[] = []
    const detachFirstMount = application.terminals.observe(sessionId, (event) => firstMount.push(event.data))
    pty.emit('data', 'before-remount\n')
    detachFirstMount()
    const secondMount: string[] = []
    application.terminals.observe(sessionId, (event) => secondMount.push(event.data))
    pty.emit('data', 'after-remount\n')
    expect(firstMount).toEqual(['before-remount\n'])
    expect(secondMount).toEqual(['after-remount\n'])
    expect(application.terminals.listLive()).toHaveLength(1)
    expect(await graphql(application, '{ health }')).toEqual({ data: { health: 'READY' } })
    await graphql(
      application,
      'mutation($id: ID!) { writeTerminal(sessionId: $id, data: "echo alive\\r") { status } }',
      { id: sessionId },
    )
    expect(pty.writes).toContain('echo alive\r')
    expect(application.repositories.terminals.get(sessionId)?.status).toBe('ACTIVE')
    await application.stop()
  })

  it('records startup reconciliation for only sessions that were live before restart', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'nodus-core-recovery-'))
    temporaryDirectories.push(directory)
    const databasePath = join(directory, 'nodus.sqlite')
    const first = createCoreApplication({ databasePath, clock: () => '2026-09-04T04:00:00.000Z' })
    first.start()
    const project = await first.projectService.create({ name: 'Nodus', workspacePath: directory })
    first.repositories.terminals.insert({
      id: '10000000-0000-4000-8000-000000000001', projectId: project.id, nodeId: null, status: 'ACTIVE',
      cwd: directory, processId: 42, logPath: null, createdAt: '2026-09-04T04:01:00.000Z', updatedAt: '2026-09-04T04:01:00.000Z',
    })
    first.repositories.terminals.insert({
      id: '10000000-0000-4000-8000-000000000002', projectId: project.id, nodeId: null, status: 'STOPPED',
      cwd: directory, processId: null, logPath: null, createdAt: '2026-09-04T04:02:00.000Z', updatedAt: '2026-09-04T04:02:00.000Z',
    })
    first.repositories.browsers.insert({
      id: '10000000-0000-4000-8000-000000000003', projectId: project.id, nodeId: null, status: 'ACTIVE',
      partition: 'persist:nodus-test', currentUrl: 'https://example.com', createdAt: '2026-09-04T04:03:00.000Z', updatedAt: '2026-09-04T04:03:00.000Z',
    })
    first.database.close()

    const reopened = createCoreApplication({ databasePath, clock: () => '2026-09-04T05:00:00.000Z' })
    reopened.start()
    expect(reopened.repositories.terminals.get('10000000-0000-4000-8000-000000000001')?.status).toBe('ORPHANED')
    expect(reopened.repositories.browsers.get('10000000-0000-4000-8000-000000000003')?.status).toBe('STOPPED')
    const recoveryActivity = reopened.repositories.activity.listByProject(project.id).filter(item => item.occurredAt === '2026-09-04T05:00:00.000Z')
    expect(recoveryActivity).toHaveLength(3)
    expect(recoveryActivity).toEqual(expect.arrayContaining([
      expect.objectContaining({ type: 'TERMINAL_SESSION_STATUS_CHANGED', entityId: '10000000-0000-4000-8000-000000000001' }),
      expect.objectContaining({ type: 'BROWSER_STOPPED', entityId: '10000000-0000-4000-8000-000000000003' }),
      expect.objectContaining({ type: 'WORKSPACE_RECOVERED', entityId: project.id }),
    ]))
    await reopened.stop()

    const secondRestart = createCoreApplication({ databasePath, clock: () => '2026-09-04T06:00:00.000Z' })
    secondRestart.start()
    expect(secondRestart.repositories.activity.listByProject(project.id).filter(item => item.occurredAt === '2026-09-04T06:00:00.000Z')).toEqual([])
    await secondRestart.stop()
  })
})

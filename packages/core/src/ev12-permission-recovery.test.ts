import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BrowserRuntimeObserver, BrowserRuntimePort } from '@nodus/orchestration'

import { createCoreApplication } from './application.js'

const temporaryDirectories: string[] = []
afterEach(async () => { await Promise.all(temporaryDirectories.splice(0).map(path => rm(path, { recursive: true, force: true }))) })

describe('EV12 Core permission and recovery boundaries', () => {
  it('blocks external Browser creation before runtime side effects and resumes only after a human grant', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'nodus-ev12-core-')); temporaryDirectories.push(directory)
    const create = vi.fn(async (_session: unknown, _origins: readonly string[], observer: BrowserRuntimeObserver) => { observer.navigated('https://example.com/') })
    const runtime: BrowserRuntimePort = { create, async navigate() {}, async reload() {}, async read() { return { url: 'https://example.com/', title: 'Example', text: 'Untrusted', truncated: false } }, close() {} }
    const application = createCoreApplication({ databasePath: join(directory, 'nodus.sqlite'), browser: runtime })
    application.start()
    const project = await application.projectService.create({ name: 'EV12', workspacePath: directory })
    const node = await application.canvasService.createNode({ projectId: project.id, type: 'BROWSER', position: { x: 0, y: 0 }, size: { width: 360, height: 260 } })
    let continued = false
    const operation = application.browserActions.create({ projectId: project.id, nodeId: node.id, url: 'https://example.com', allowedOrigins: ['https://example.com'] }).then(value => { continued = true; return value })
    await vi.waitFor(() => expect(application.permissionService.snapshot(project.id).pending).toHaveLength(1))
    expect(create).not.toHaveBeenCalled(); expect(continued).toBe(false)
    const request = application.permissionService.snapshot(project.id).pending[0]!
    expect(request.capability).toBe('NETWORK_ACCESS')
    await application.permissionService.resolve({ requestId: request.id, decision: 'ALLOW', persistScope: 'PROJECT' })
    await operation
    expect(create).toHaveBeenCalledOnce(); expect(continued).toBe(true)
    expect(application.repositories.activity.listByProject(project.id).map(event => event.type)).toEqual(expect.arrayContaining(['PERMISSION_REQUESTED', 'PERMISSION_GRANTED', 'BROWSER_SESSION_CREATED']))
    await application.stop()
  })

  it('expires dead-epoch permission prompts and exposes a truthful bounded recovery summary', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'nodus-ev12-recovery-')); temporaryDirectories.push(directory); const databasePath = join(directory, 'nodus.sqlite')
    const first = createCoreApplication({ databasePath, clock: () => '2026-09-13T12:00:00.000Z' }); first.start()
    const project = await first.projectService.create({ name: 'Recovery', workspacePath: directory })
    void first.permissionService.authorize({ projectId: project.id, workSessionId: null, nodeId: null, runId: null, terminalSessionId: null, capability: 'OUTSIDE_WORKSPACE_ACCESS', resource: 'C:/outside/backup.nodus', action: 'Export project', reason: 'Outside workspace' }).catch(() => undefined)
    await vi.waitFor(() => expect(first.permissionService.snapshot(project.id).pending).toHaveLength(1))
    first.database.close()

    const reopened = createCoreApplication({ databasePath, clock: () => '2026-09-13T12:01:00.000Z' }); reopened.start()
    expect(reopened.permissionService.snapshot(project.id).pending).toEqual([])
    expect(reopened.permissionService.snapshot(project.id).recent[0]?.status).toBe('EXPIRED')
    expect(reopened.recoveryService.snapshot()?.summary).toMatchObject({ recovered: true, permissionRequests: 1, terminalSessions: 0, browserSessions: 0, runs: 0 })
    expect(reopened.repositories.activity.listByProject(project.id).some(event => event.type === 'WORKSPACE_RECOVERED')).toBe(true)
    await reopened.stop()

    const clean = createCoreApplication({ databasePath, clock: () => '2026-09-13T12:02:00.000Z' }); clean.start()
    expect(clean.recoveryService.snapshot()?.summary?.recovered).toBe(false)
    await clean.stop()
  })
})

import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import type { BrowserRuntimeObserver, BrowserRuntimePort } from '@nodus/orchestration'
import { expect, it } from 'vitest'

import { createCoreApplication } from './application.js'

it('composes Browser GraphQL, Activity and restart provenance using a simulated runtime port', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'nodus-browser-core-'))
  const observers = new Map<string, BrowserRuntimeObserver>()
  const urls = new Map<string, string>()
  const browser: BrowserRuntimePort = {
    async create(session, _origins, observer) { observers.set(session.id, observer) },
    async navigate(id, url) { urls.set(id, url); observers.get(id)!.navigated(url) },
    async reload() {},
    async read(id) { return { url: urls.get(id)!, title: 'Synthetic', text: 'Untrusted snapshot', truncated: false } },
    close(id) { observers.get(id)?.closed() },
  }
  const options = { databasePath: join(directory, 'nodus.sqlite'), browser }
  let core = createCoreApplication(options)
  core.start()
  const execute = async (query: string, variables: object) => {
    const response = await core.graphql.fetch('http://nodus.local/graphql', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }),
    })
    return response.json() as Promise<{ data?: Record<string, unknown>; errors?: { message: string }[] }>
  }
  try {
    const project = await core.projectService.create({ name: 'Browser', workspacePath: directory })
    const node = await core.canvasService.createNode({ projectId: project.id, type: 'BROWSER', position: { x: 0, y: 0 }, size: { width: 280, height: 180 } })
    const created = await execute('mutation($input: CreateBrowserSessionInput!) { createBrowserSession(input: $input) { id status } }', { input: { projectId: project.id, nodeId: node.id, url: 'http://localhost:4317', allowedOrigins: ['http://localhost:4317'] } })
    expect(created.errors).toBeUndefined()
    const session = created.data?.['createBrowserSession'] as { id: string; status: string }
    expect(session.status).toBe('ACTIVE')
    const observed = await execute('mutation($input: ObserveBrowserInput!) { observeBrowser(input: $input) { text actor } }', { input: { projectId: project.id, sessionId: session.id } })
    expect(observed).toEqual({ data: { observeBrowser: { text: 'Untrusted snapshot', actor: 'LOCAL_USER' } } })
    await core.stop()
    core = createCoreApplication(options); core.start()
    const snapshot = core.browserService.snapshot(project.id, node.id)
    expect(snapshot.session?.status).toBe('STOPPED')
    expect(snapshot.observations[0]?.text).toBe('Untrusted snapshot')
    expect(core.repositories.activity.listByProject(project.id).filter((event) => event.type.startsWith('BROWSER_')).map((event) => event.type)).toEqual(expect.arrayContaining(['BROWSER_SESSION_CREATED', 'BROWSER_NAVIGATED', 'BROWSER_OBSERVED', 'BROWSER_STOPPED']))
    expect(core.repositories.runs.listByProject(project.id)).toEqual([])
  } finally { await core.stop(); await rm(directory, { recursive: true, force: true }) }
})

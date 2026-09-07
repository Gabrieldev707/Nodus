import { mkdtemp } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, it } from 'vitest'
import { createCoreApplication } from './application.js'

it('exposes durable context metrics through composed GraphQL without dispatching an adapter', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'nodus-usage-core-'))
  const options = { databasePath: join(directory, 'nodus.sqlite') }
  let core = createCoreApplication(options); core.start()
  try {
    const project = await core.projectService.create({ name: 'Synthetic Usage', workspacePath: directory })
    const { handoff } = await core.handoffService.create({ projectId: project.id, source: { kind: 'NOTE', id: null }, destination: { kind: 'TERMINAL', id: null }, instruction: 'Synthetic only',
      context: [{ id: 'note', type: 'NOTE', ordinal: 0, included: true, source: {}, content: 'ação' }],
    })
    const initial = await core.usageService.snapshot()
    expect(initial.context[0]?.prepared).toMatchObject({ characters: 4, bytes: 6, estimatedTokens: 1 })
    expect(initial.context[0]?.transferred.handoffs).toBe(0)
    // Simulate the already-tested dispatch event; this test must never invoke a provider.
    await core.handoffService.markSent(handoff.id)
    await core.stop(); core = createCoreApplication(options); core.start()
    const response = await core.graphql.fetch('http://nodus.local/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: '{ usage { sessions { state processId } context { transferred { characters bytes estimatedTokens } omittedEstimatedTokens } } }' }) })
    expect(await response.json()).toEqual({ data: { usage: { sessions: [], context: [{ transferred: { characters: 4, bytes: 6, estimatedTokens: 1 }, omittedEstimatedTokens: null }] } } })
    expect(core.repositories.runs.listByProject(project.id)).toEqual([])
  } finally { await core.stop() }
})

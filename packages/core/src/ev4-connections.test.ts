import { randomUUID } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ContextHandoffService } from '@nodus/orchestration'
import { describe, expect, it } from 'vitest'
import { createCoreApplication } from './application.js'

describe('EV4 connection policy and exact preview', () => {
  it('preserves settings and exact confirmed manifest across restart through the GraphQL boundary', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nodus-ev4-'))
    const options = { databasePath: join(directory, 'state.sqlite') }
    let app = createCoreApplication(options); app.start()
    try {
      const project = await app.projectService.create({ name: 'EV4 persistence', workspacePath: directory })
      const source = await app.canvasService.createNode({ projectId: project.id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 280, height: 180 } })
      const target = await app.canvasService.createNode({ projectId: project.id, type: 'TERMINAL', position: { x: 400, y: 0 }, size: { width: 280, height: 180 } })
      const connection = await app.canvasService.createConnection({ projectId: project.id, sourceNodeId: source.id, targetNodeId: target.id })
      const request = async (query: string, input: unknown) => {
        const response = await app.graphql.fetch('http://nodus.local/graphql', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query, variables: { input } }) })
        return response.json() as Promise<{ data?: Record<string, string>; errors?: unknown }>
      }
      const settings = { projectId: project.id, connectionId: connection.id, routing: 'STRAIGHT', eligibleContextTypes: ['NOTE'] }
      const update = await request('mutation($input: UpdateCanvasConnectionInput!) { updateCanvasConnection(input: $input) { id contextPolicyJson } }', settings)
      expect(update.errors).toBeUndefined()
      const invalid = await request('mutation($input: UpdateCanvasConnectionInput!) { updateCanvasConnection(input: $input) { id } }', { ...settings, eligibleContextTypes: ['INVALID'] })
      expect(invalid.errors).toBeDefined()
      await app.contextSurfaces.saveNote({ projectId: project.id, nodeId: source.id, markdown: 'Persist exact bytes', expectedVersion: null })
      const input = { projectId: project.id, nodeId: source.id, destinationNodeId: target.id, instruction: 'Inspect' }
      const response = await request('mutation($input: CreateSurfaceHandoffInput!) { previewSurfaceHandoff(input: $input) }', input)
      expect(response.errors).toBeUndefined()
      const preview = JSON.parse(response.data!['previewSurfaceHandoff']!) as { previewId: string; snapshot: { serialization: string } }
      const confirmation = await request('mutation($input: ConfirmSurfaceHandoffInput!) { confirmSurfaceHandoff(input: $input) }', { projectId: project.id, previewId: preview.previewId })
      expect(confirmation.errors).toBeUndefined()
      const captured = JSON.parse(confirmation.data!['confirmSurfaceHandoff']!) as { handoff: { id: string } }
      expect(app.repositories.connections.get(connection.id)).toMatchObject({
        lastHandoffId: captured.handoff.id,
        state: 'HANDOFF',
      })
      expect(app.canvasService.snapshot(project.id).connections.find((item) => item.id === connection.id)).toMatchObject({
        lastHandoffId: captured.handoff.id,
        state: 'HANDOFF',
      })
      const expiring = new ContextHandoffService({ nodes: app.repositories.nodes, connections: app.repositories.connections, surfaces: app.contextSurfaces, handoffs: app.handoffService, now: () => now })
      let now = 1_000
      const expired = await expiring.preview(input)
      now += 600_001
      await expect(expiring.confirm({ projectId: project.id, previewId: expired.previewId })).rejects.toThrow(/expired/)
      const concurrent = await app.contextHandoffs.preview(input)
      const results = await Promise.allSettled([app.contextHandoffs.confirm({ projectId: project.id, previewId: concurrent.previewId }), app.contextHandoffs.confirm({ projectId: project.id, previewId: concurrent.previewId })])
      expect(results.map(result => result.status).sort()).toEqual(['fulfilled', 'rejected'])
      const concurrentCreated = results.find((result) => result.status === 'fulfilled')
      expect(concurrentCreated?.status).toBe('fulfilled')
      await app.stop(); app = createCoreApplication(options); app.start()
      expect(app.repositories.connections.get(connection.id)?.contextPolicy).toMatchObject({ routing: 'STRAIGHT', eligibleContextTypes: ['NOTE'] })
      expect(app.repositories.connections.get(connection.id)).toMatchObject({
        lastHandoffId: concurrentCreated?.status === 'fulfilled' ? concurrentCreated.value.handoff.id : null,
        state: 'HANDOFF',
      })
      expect(app.handoffService.snapshot(captured.handoff.id).serialization).toBe(preview.snapshot.serialization)
      expect(app.repositories.runs.listByProject(project.id)).toEqual([])
    } finally { await app.stop() }
  })
  it('validates ownership and settings, persists eligibility, confirms only preview bytes once', async () => {
    const app = createCoreApplication({ databasePath: ':memory:' }); app.start()
    try {
      const project = await app.projectService.create({ name: 'EV4', workspacePath: process.cwd() })
      const other = await app.projectService.create({ name: 'Other', workspacePath: process.cwd() })
      const source = await app.canvasService.createNode({ projectId: project.id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 280, height: 180 } })
      const target = await app.canvasService.createNode({ projectId: project.id, type: 'TERMINAL', position: { x: 400, y: 0 }, size: { width: 280, height: 180 } })
      const connection = await app.canvasService.createConnection({ projectId: project.id, sourceNodeId: source.id, targetNodeId: target.id })
      const settings = { projectId: project.id, connectionId: connection.id, routing: 'STEP' as const, eligibleContextTypes: ['NOTE' as const] }
      await expect(app.canvasService.updateConnection({ ...settings, projectId: other.id })).rejects.toThrow(/project/)
      await expect(app.canvasService.updateConnection({ ...settings, routing: 'INVALID' as 'STEP' })).rejects.toThrow()
      await app.canvasService.updateConnection(settings)
      expect(app.repositories.connections.get(connection.id)?.contextPolicy).toMatchObject({ explicit: true, routing: 'STEP', eligibleContextTypes: ['NOTE'] })
      await app.contextSurfaces.saveNote({ projectId: project.id, nodeId: source.id, markdown: 'Original bytes', expectedVersion: null })
      const preview = await app.contextHandoffs.preview({ projectId: project.id, nodeId: source.id, destinationNodeId: target.id, instruction: 'Review' })
      expect(preview.snapshot.serialization).toContain('Original bytes')
      await expect(app.contextHandoffs.confirm({ projectId: other.id, previewId: preview.previewId })).rejects.toThrow()
      await app.contextSurfaces.saveNote({ projectId: project.id, nodeId: source.id, markdown: 'Changed bytes', expectedVersion: 1 })
      const captured = await app.contextHandoffs.confirm({ projectId: project.id, previewId: preview.previewId })
      expect(captured.snapshot.serialization).toBe(preview.snapshot.serialization)
      expect(captured.handoff.status).toBe('READY')
      expect(captured.handoff.sentAt).toBeNull()
      expect(app.repositories.runs.listByProject(project.id)).toEqual([])
      await expect(app.contextHandoffs.confirm({ projectId: project.id, previewId: preview.previewId })).rejects.toThrow()
      const stale = await app.contextHandoffs.preview({ projectId: project.id, nodeId: source.id, destinationNodeId: target.id, instruction: 'Review' })
      await app.canvasService.updateConnection({ ...settings, eligibleContextTypes: [] })
      await expect(app.contextHandoffs.confirm({ projectId: project.id, previewId: stale.previewId })).rejects.toThrow(/changed/)
      const excluded = await app.contextHandoffs.preview({ projectId: project.id, nodeId: source.id, destinationNodeId: target.id, instruction: 'Review' })
      expect(excluded.snapshot.items).toHaveLength(0)
      expect(excluded.excluded).toHaveLength(1)
      await expect(app.contextHandoffs.confirm({ projectId: project.id, previewId: excluded.previewId })).rejects.toThrow(/context/)
      await expect(app.contextHandoffs.confirm({ projectId: project.id, previewId: randomUUID() })).rejects.toThrow()
    } finally { await app.stop() }
  })

  it('rolls back Handoff persistence when its Connection cannot be linked', async () => {
    const app = createCoreApplication({ databasePath: ':memory:' }); app.start()
    try {
      const project = await app.projectService.create({ name: 'Atomic Handoff', workspacePath: process.cwd() })
      await expect(app.handoffService.create({
        projectId: project.id,
        connectionId: randomUUID(),
        source: { kind: 'NOTE', id: randomUUID() },
        destination: { kind: 'TERMINAL', id: randomUUID() },
        instruction: 'Must roll back',
        context: [{ id: randomUUID(), type: 'NOTE', ordinal: 0, included: true, source: {}, content: 'Exact bytes' }],
      })).rejects.toThrow(/connection/i)
      expect(app.repositories.handoffs.listByProject(project.id)).toEqual([])
    } finally { await app.stop() }
  })
})


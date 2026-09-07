import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { expect, it } from 'vitest'

import { createCoreApplication } from './application.js'

it('snapshots explicitly connected Files/Note/Diagram locally and preserves history across restart', async () => {
  const workspace = await mkdtemp(join(tmpdir(), 'nodus-context-roundtrip-'))
  const options = { databasePath: join(workspace, 'context.sqlite') }
  let core = createCoreApplication(options)
  core.start()
  try {
    const project = await core.projectService.create({ name: 'Gate 7', workspacePath: workspace })
    const makeNode = (type: 'FILES' | 'NOTE' | 'DIAGRAM' | 'TERMINAL') => core.canvasService.createNode({
      projectId: project.id, type, position: { x: 0, y: 0 }, size: { width: 280, height: 180 },
    })
    const files = await makeNode('FILES')
    const note = await makeNode('NOTE')
    const diagram = await makeNode('DIAGRAM')
    const terminal = await makeNode('TERMINAL')
    await writeFile(join(workspace, 'selected.txt'), 'original file')
    await core.contextSurfaces.setFileSelection({ projectId: project.id, nodeId: files.id, path: 'selected.txt', selected: true })
    const savedNote = await core.contextSurfaces.saveNote({ projectId: project.id, nodeId: note.id, markdown: '- [ ] verify', expectedVersion: null })
    await core.contextSurfaces.toggleChecklistItem({ projectId: project.id, noteId: savedNote.id, line: 0, expectedVersion: 1 })
    await core.contextSurfaces.saveDiagram({ projectId: project.id, nodeId: diagram.id, title: 'Flow', elements: [{ id: 'a', kind: 'CONCEPT', label: 'Original' }], edges: [], expectedVersion: null })

    const input = { projectId: project.id, nodeId: files.id, destinationNodeId: terminal.id, instruction: 'Review saved context' }
    await expect(core.contextHandoffs.create(input)).rejects.toThrow('connection')
    const ids: string[] = []
    for (const source of [files, note, diagram]) {
      await core.canvasService.createConnection({ projectId: project.id, sourceNodeId: source.id, targetNodeId: terminal.id })
      const result = await core.contextHandoffs.create({ ...input, nodeId: source.id })
      expect(result.handoff.status).toBe('READY')
      expect(result.snapshot.items).toHaveLength(1)
      ids.push(result.handoff.id)
    }
    const response = await core.graphql.fetch('http://nodus.local/graphql', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ query: 'mutation($input: CreateSurfaceHandoffInput!) { createSurfaceHandoff(input: $input) { id status } }', variables: { input } }),
    })
    const apiResult = await response.json() as { data?: { createSurfaceHandoff: { status: string } }; errors?: unknown }
    expect(apiResult.errors).toBeUndefined()
    expect(apiResult.data?.createSurfaceHandoff.status).toBe('READY')
    await expect(core.contextHandoffs.create({ ...input, nodeId: terminal.id, destinationNodeId: files.id })).rejects.toThrow('connection')
    await writeFile(join(workspace, 'selected.txt'), 'changed file')
    await core.contextSurfaces.saveNote({ projectId: project.id, nodeId: note.id, markdown: 'changed note', expectedVersion: 2 })
    await core.stop()
    core = createCoreApplication(options)
    core.start()
    expect(core.contextSurfaces.getNote(project.id, note.id)?.markdown).toBe('changed note')
    expect(core.contextSurfaces.getDiagram(project.id, diagram.id)?.elements[0]?.label).toBe('Original')
    expect(core.repositories.fileSelections.list(project.id, files.id).map((item) => item.path)).toEqual(['selected.txt'])
    const contents = ids.map((id) => core.handoffService.snapshot(id).items[0]?.content)
    expect(contents[0]).toBe('original file')
    expect(contents[1]).toBe('- [x] verify')
    expect(contents[2]).toContain('Original')
    expect(core.repositories.runs.listByProject(project.id)).toEqual([])
    expect(core.repositories.activity.listByProject(project.id).filter((item) => item.type === 'HANDOFF_CREATED')).toHaveLength(4)
  } finally {
    await core.stop()
    await rm(workspace, { recursive: true, force: true })
  }
})

import type { Diagram, FileSelection, Node, Note, Project } from '@nodus/domain'
import { afterEach, describe, expect, it } from 'vitest'

import { openNodusDatabase } from './database.js'
import { migrate } from './migrations.js'
import {
  DiagramRepository,
  FileSelectionRepository,
  NodeRepository,
  NoteRepository,
  ProjectRepository,
} from './repositories.js'

const databases: ReturnType<typeof openNodusDatabase>[] = []
afterEach(() => { for (const database of databases.splice(0)) database.close() })

function setup() {
  const database = openNodusDatabase(':memory:')
  databases.push(database)
  migrate(database)
  const project: Project = {
    id: '9d74067e-3df0-44d2-b214-f9debf646c95', name: 'Nodus', workspacePath: 'C:/work/nodus', repository: null,
    createdAt: '2026-09-04T23:00:00.000Z', updatedAt: '2026-09-04T23:00:00.000Z',
  }
  new ProjectRepository(database.db).insert(project)
  const base: Node = {
    id: '2539baf9-af3c-42b4-982d-ea64baa76440', projectId: project.id, type: 'FILES',
    position: { x: 0, y: 0 }, size: { width: 280, height: 180 }, configuration: {}, visualState: {},
    createdAt: project.createdAt, updatedAt: project.updatedAt,
  }
  const nodes = new NodeRepository(database.db)
  nodes.insert(base)
  nodes.insert({ ...base, id: '54148376-f6b7-4ecc-9a9e-6e9f033c3bc6', type: 'NOTE' })
  nodes.insert({ ...base, id: '56b4dbfb-b030-4e68-ac44-409d270dd97b', type: 'DIAGRAM' })
  return { database, project, fileNode: base, noteNodeId: '54148376-f6b7-4ecc-9a9e-6e9f033c3bc6', diagramNodeId: '56b4dbfb-b030-4e68-ac44-409d270dd97b' }
}

describe('Gate 7 context-surface repositories', () => {
  it('orders explicit file selections and removes only the scoped path', () => {
    const { database, project, fileNode } = setup()
    const repository = new FileSelectionRepository(database.db)
    const selection = (id: string, path: string): FileSelection => ({
      id, projectId: project.id, nodeId: fileNode.id, path, createdAt: '2026-09-04T23:01:00.000Z',
    })
    repository.insert(selection('10000000-0000-4000-8000-000000000003', 'src/z.ts'))
    repository.insert(selection('10000000-0000-4000-8000-000000000004', 'README.md'))

    expect(repository.list(project.id, fileNode.id).map((item) => item.path)).toEqual(['README.md', 'src/z.ts'])
    expect(repository.remove(project.id, fileNode.id, 'README.md')).toBe(true)
    expect(repository.list(project.id, fileNode.id).map((item) => item.path)).toEqual(['src/z.ts'])
  })

  it('persists Markdown with guarded monotonic versions', () => {
    const { database, project, noteNodeId } = setup()
    const repository = new NoteRepository(database.db)
    const note: Note = {
      id: '10000000-0000-4000-8000-000000000005', projectId: project.id, nodeId: noteNodeId,
      markdown: '- [ ] verify', version: 1,
      createdAt: '2026-09-04T23:01:00.000Z', updatedAt: '2026-09-04T23:01:00.000Z',
    }
    repository.insert(note)
    expect(repository.updateMarkdown(note.id, project.id, '- [x] verify', 1, '2026-09-04T23:02:00.000Z')).toMatchObject({
      markdown: '- [x] verify', version: 2,
    })
    expect(() => repository.updateMarkdown(note.id, project.id, 'stale', 1, '2026-09-04T23:03:00.000Z'))
      .toThrow('Note version conflict')
    expect(repository.getByNode(project.id, noteNodeId)?.version).toBe(2)
  })

  it('roundtrips a structured Diagram with guarded monotonic versions', () => {
    const { database, project, diagramNodeId } = setup()
    const repository = new DiagramRepository(database.db)
    const diagram: Diagram = {
      id: '10000000-0000-4000-8000-000000000006', projectId: project.id, nodeId: diagramNodeId,
      title: 'Flow', elements: [{ id: 'a', kind: 'CONCEPT', label: 'Context' }], edges: [], formatVersion: 2, version: 1,
      createdAt: '2026-09-04T23:01:00.000Z', updatedAt: '2026-09-04T23:01:00.000Z',
    }
    repository.insert(diagram)
    const updated = repository.update({
      ...diagram, elements: [...diagram.elements, { id: 'b', kind: 'PROCESS', label: 'Run' }], version: 2,
      updatedAt: '2026-09-04T23:02:00.000Z',
    }, 1)
    expect(updated.elements.map((item) => item.id)).toEqual(['a', 'b'])
    expect(updated.formatVersion).toBe(2)
    expect(() => repository.update({ ...updated, version: 3 }, 1)).toThrow('Diagram version conflict')
    expect(repository.getByNode(project.id, diagramNodeId)).toEqual(updated)
  })
})

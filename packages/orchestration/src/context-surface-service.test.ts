import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import type { Node, Project, WorkspaceEntry } from '@nodus/domain'
import { EventBus } from '@nodus/events'
import {
  DiagramRepository,
  FileSelectionRepository,
  HandoffRepository,
  migrate,
  NodeRepository,
  NoteRepository,
  openNodusDatabase,
  ProjectRepository,
} from '@nodus/persistence'
import { afterEach, describe, expect, it } from 'vitest'

import { ContextSurfaceService } from './context-surface-service.js'
import { GitService } from './git-service.js'
import { HandoffService } from './handoff-service.js'

const temporaryDirectories: string[] = []
const databases: ReturnType<typeof openNodusDatabase>[] = []
afterEach(async () => {
  for (const database of databases.splice(0)) database.close()
  await Promise.all(temporaryDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true })))
})

function flatten(entries: readonly WorkspaceEntry[]): WorkspaceEntry[] {
  return entries.flatMap((entry) => [entry, ...flatten(entry.children)])
}

function setup() {
  const workspace = mkdtempSync(join(tmpdir(), 'nodus-gate7-'))
  temporaryDirectories.push(workspace)
  mkdirSync(join(workspace, 'src'))
  writeFileSync(join(workspace, 'src', 'tracked.ts'), 'export const before = 1\n')
  const git = (...args: string[]) => execFileSync('git', args, { cwd: workspace, stdio: 'ignore' })
  git('init')
  git('config', 'user.email', 'nodus@example.invalid')
  git('config', 'user.name', 'Nodus Test')
  git('add', '.')
  git('commit', '-m', 'baseline')
  writeFileSync(join(workspace, 'src', 'tracked.ts'), 'export const after = 2\n')
  writeFileSync(join(workspace, 'new.txt'), 'new context\n')

  const database = openNodusDatabase(':memory:')
  databases.push(database)
  migrate(database)
  const project: Project = {
    id: '9d74067e-3df0-44d2-b214-f9debf646c95', name: 'Nodus', workspacePath: workspace, repository: null,
    createdAt: '2026-09-04T23:00:00.000Z', updatedAt: '2026-09-04T23:00:00.000Z',
  }
  const projects = new ProjectRepository(database.db)
  projects.insert(project)
  const nodes = new NodeRepository(database.db)
  const base: Node = {
    id: '2539baf9-af3c-42b4-982d-ea64baa76440', projectId: project.id, type: 'FILES',
    position: { x: 0, y: 0 }, size: { width: 280, height: 180 }, configuration: {}, visualState: {},
    createdAt: project.createdAt, updatedAt: project.updatedAt,
  }
  nodes.insert(base)
  nodes.insert({ ...base, id: '54148376-f6b7-4ecc-9a9e-6e9f033c3bc6', type: 'NOTE' })
  nodes.insert({ ...base, id: '56b4dbfb-b030-4e68-ac44-409d270dd97b', type: 'DIAGRAM' })
  const events = new EventBus()
  const service = new ContextSurfaceService({
    projects, nodes,
    selections: new FileSelectionRepository(database.db),
    notes: new NoteRepository(database.db),
    diagrams: new DiagramRepository(database.db),
    git: new GitService(), events,
    artifactsRoot: join(workspace, '.artifacts'),
    createId: (() => { let value = 0; return () => `10000000-0000-4000-8000-${String(++value).padStart(12, '0')}` })(),
    clock: () => '2026-09-04T23:01:00.000Z',
  })
  return { database, workspace, project, nodes: { files: base.id, note: '54148376-f6b7-4ecc-9a9e-6e9f033c3bc6', diagram: '56b4dbfb-b030-4e68-ac44-409d270dd97b' }, service, events }
}

describe('ContextSurfaceService', () => {
  it('views unselected text and real tracked diff without changing selection or executing files', async () => {
    const { project, nodes, service } = setup()
    expect(await service.viewFile(project.id, nodes.files, 'src/tracked.ts')).toMatchObject({ status: 'TEXT', text: 'export const after = 2\n' })
    expect((await service.fileDiff(project.id, nodes.files, 'src/tracked.ts')).text).toContain('+export const after = 2')
    expect((await service.fileDiff(project.id, nodes.files, 'new.txt')).reason).toContain('Untracked')
    expect(flatten(await service.filesSnapshot(project.id, nodes.files)).every(entry => !entry.selected)).toBe(true)
    expect(flatten(await service.filesSnapshot(project.id, nodes.files, 'src')).map(entry => entry.path)).toEqual(['src/tracked.ts'])
    await expect(service.filesSnapshot(project.id, nodes.files, '../outside')).rejects.toThrow('outside')
    await expect(service.viewFile(project.id, nodes.files, '../outside.txt')).rejects.toThrow('outside')
    await expect(service.viewFile(project.id, nodes.note, 'new.txt')).rejects.toThrow('FILES')
  })

  it('reports missing, binary, large and redacted files explicitly with no partial full-file payload', async () => {
    const { workspace, project, nodes, service } = setup()
    writeFileSync(join(workspace, 'binary.bin'), Buffer.from([0xff, 0, 0xfe]))
    writeFileSync(join(workspace, 'large.txt'), 'x'.repeat(2_000_001))
    const syntheticKey = ['sk', 'or', 'v1'].join('-') + '-' + 'test'.repeat(16)
    writeFileSync(join(workspace, 'credential.txt'), `Example: ${syntheticKey}`)
    expect(await service.viewFile(project.id, nodes.files, 'binary.bin')).toMatchObject({ status: 'BINARY', text: null })
    expect(await service.viewFile(project.id, nodes.files, 'large.txt')).toMatchObject({ status: 'TOO_LARGE', text: null })
    expect(await service.viewFile(project.id, nodes.files, 'gone.txt')).toMatchObject({ status: 'UNAVAILABLE', text: null })
    expect(await service.viewFile(project.id, nodes.files, 'credential.txt')).toMatchObject({ status: 'TEXT', text: 'Example: [REDACTED]', redactions: 1 })
  })
  it('projects a real bounded file tree with Git status and exports only explicit selections', async () => {
    const { project, nodes, service } = setup()
    await service.setFileSelection({ projectId: project.id, nodeId: nodes.files, path: 'new.txt', selected: true })
    await service.setFileSelection({ projectId: project.id, nodeId: nodes.files, path: 'src/tracked.ts', selected: true })

    const entries = flatten(await service.filesSnapshot(project.id, nodes.files))
    expect(entries.find((entry) => entry.path === 'new.txt')).toMatchObject({ gitStatus: 'UNTRACKED', selected: true })
    expect(entries.find((entry) => entry.path === 'src/tracked.ts')).toMatchObject({ gitStatus: 'MODIFIED', selected: true })
    const context = await service.fileContext(project.id, nodes.files, 3)
    expect(context.map((item) => [item.ordinal, item.type, item.source['path'], item.content])).toEqual([
      [3, 'FILE', 'new.txt', 'new context\n'],
      [4, 'FILE', 'src/tracked.ts', 'export const after = 2\n'],
    ])
  })

  it('persists checklist state and deterministically exports Notes and structured Diagrams into a Handoff', async () => {
    const { database, project, nodes, service, events } = setup()
    const note = await service.saveNote({ projectId: project.id, nodeId: nodes.note, markdown: '# Work\n- [ ] verify\ntext', expectedVersion: null })
    const checked = await service.toggleChecklistItem({ projectId: project.id, noteId: note.id, line: 1, expectedVersion: 1 })
    expect(checked).toMatchObject({ markdown: '# Work\n- [x] verify\ntext', version: 2 })
    await service.saveDiagram({
      projectId: project.id, nodeId: nodes.diagram, title: 'Context flow', expectedVersion: null,
      elements: [
        { id: 'b', kind: 'PROCESS', label: 'Run' },
        { id: 'a', kind: 'CONCEPT', label: 'Context' },
      ],
      edges: [{ id: 'e', sourceId: 'a', targetId: 'b', label: 'dispatches' }],
    })
    const diagramContext = service.diagramContext(project.id, nodes.diagram, 1)
    expect(diagramContext.content).toBe(
      'NODUS_DIAGRAM_V2\nformat=2\ntitle="Context flow"\nelements:\nelement a kind=CONCEPT label="Context" x=228 y=48 width=148 height=72 rotation=0 z=1 parent=- fill="#f4f5f7" stroke="#626975" strokeWidth=1.5 textColor="#17191d"\nelement b kind=PROCESS label="Run" x=48 y=48 width=148 height=72 rotation=0 z=0 parent=- fill="#f4f5f7" stroke="#626975" strokeWidth=1.5 textColor="#17191d"\nrelationships:\nrelationship e kind=ARROW source=a target=b label="dispatches" stroke="#626975" strokeWidth=1.5',
    )
    const handoffs = new HandoffRepository(database.db)
    const handoffService = new HandoffService({ handoffs, events, createId: () => crypto.randomUUID() })
    const result = await handoffService.create({
      projectId: project.id, source: { kind: 'CANVAS', id: nodes.note }, destination: { kind: 'TERMINAL', id: null },
      instruction: 'Use explicit context', context: [service.noteContext(project.id, nodes.note, 0), diagramContext],
    })
    expect(result.snapshot.items.map((item) => item.type)).toEqual(['NOTE', 'DIAGRAM_EXPORT'])
    expect(result.snapshot.serialization).toContain('- [x] verify')
    await service.saveDiagram({
      projectId: project.id, nodeId: nodes.diagram, title: 'Changed later', expectedVersion: 1,
      elements: [{ id: 'future', kind: 'TEXT', label: 'Future text' }], edges: [], formatVersion: 2,
    })
    expect(handoffService.snapshot(result.handoff.id).items[1]?.content).toBe(diagramContext.content)
  })

  it('stores Diagram images as safe referenced artifacts and restores their bytes', async () => {
    const { workspace, project, nodes, service } = setup()
    const source = join(workspace, 'architecture.png')
    const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('deterministic-png-fixture')])
    writeFileSync(source, png)
    const asset = await service.importDiagramAsset(project.id, nodes.diagram, source)
    expect(asset.artifactRef).toMatch(new RegExp(`^diagram-assets/${project.id}/[a-f0-9]{64}\\.png$`))
    const saved = await service.saveDiagram({
      projectId: project.id, nodeId: nodes.diagram, title: 'Assets', expectedVersion: null, formatVersion: 2,
      elements: [{ id: 'image1', kind: 'IMAGE', label: 'Screenshot', asset }], edges: [],
    })
    expect(saved.elements[0]?.asset).toEqual(asset)
    expect(await service.diagramAssetData(project.id, nodes.diagram, asset.artifactRef)).toBe(`data:image/png;base64,${png.toString('base64')}`)
    await expect(service.diagramAssetData(project.id, nodes.diagram, `diagram-assets/not-this-project/${'0'.repeat(64)}.png`)).rejects.toThrow('another project')
    const disguised = join(workspace, 'not-an-image.png')
    writeFileSync(disguised, Buffer.from('plain text with a png extension'))
    await expect(service.importDiagramAsset(project.id, nodes.diagram, disguised)).rejects.toThrow('does not match')
  })

  it('rejects traversal and a resolved junction escape before persisting selection', async () => {
    const { workspace, project, nodes, service } = setup()
    const outside = mkdtempSync(join(tmpdir(), 'nodus-gate7-outside-'))
    temporaryDirectories.push(outside)
    writeFileSync(join(outside, 'secret.txt'), 'private')
    symlinkSync(outside, join(workspace, 'escape'), 'junction')
    await expect(service.filesSnapshot(project.id, nodes.files, 'escape')).rejects.toThrow('inside the project workspace')
    expect(await service.viewFile(project.id, nodes.files, 'escape/secret.txt')).toMatchObject({ status: 'UNAVAILABLE', text: null, reason: expect.stringContaining('outside') })

    await expect(service.setFileSelection({ projectId: project.id, nodeId: nodes.files, path: '../secret.txt', selected: true }))
      .rejects.toThrow('outside the project workspace')
    await expect(service.setFileSelection({ projectId: project.id, nodeId: nodes.files, path: 'escape/secret.txt', selected: true }))
      .rejects.toThrow('outside the project workspace')
  })

  it('rejects binary content instead of silently replacing bytes in a text snapshot', async () => {
    const { workspace, project, nodes, service } = setup()
    writeFileSync(join(workspace, 'binary.bin'), Buffer.from([0xff, 0x00, 0xfe]))
    await service.setFileSelection({ projectId: project.id, nodeId: nodes.files, path: 'binary.bin', selected: true })
    await expect(service.fileContext(project.id, nodes.files)).rejects.toThrow('UTF-8 text')
  })

  it('keeps a missing selected file visible so the user can explicitly remove it', async () => {
    const { workspace, project, nodes, service } = setup()
    await service.setFileSelection({ projectId: project.id, nodeId: nodes.files, path: 'src/tracked.ts', selected: true })
    unlinkSync(join(workspace, 'src', 'tracked.ts'))
    const entries = flatten(await service.filesSnapshot(project.id, nodes.files))
    expect(entries.find((entry) => entry.path === 'src/tracked.ts')).toMatchObject({ selected: true, gitStatus: 'DELETED' })
    await service.setFileSelection({ projectId: project.id, nodeId: nodes.files, path: 'src/tracked.ts', selected: false })
    expect(await service.fileContext(project.id, nodes.files)).toEqual([])
  })
})

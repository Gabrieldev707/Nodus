import { afterEach, expect, it } from 'vitest'
import type { Connection, Diagram, Node, Note, Project, WorkSession } from '@nodus/domain'
import { defaultCanvasPreferences, defaultNotificationPreferences, emptySessionVisual, projectBundleV1Schema } from '@nodus/domain'

import { CanvasStructureRepository } from './canvas-structure-repository.js'
import { openNodusDatabase } from './database.js'
import { migrate } from './migrations.js'
import { NavigationRepository } from './navigation-repository.js'
import { ProjectBundleRepository } from './project-bundle-repository.js'
import { ConnectionRepository, DiagramRepository, FileSelectionRepository, NodeRepository, NoteRepository, NotificationRepository, ProjectRepository } from './repositories.js'

const databases: ReturnType<typeof openNodusDatabase>[] = []
afterEach(() => { for (const database of databases.splice(0)) database.close() })
const ids = Array.from({ length: 60 }, (_, index) => `${String(index + 1).padStart(8, '0')}-0000-4000-8000-000000000001`)
const at = '2026-09-13T12:00:00.000Z'
function omitKeys<Value extends object, Key extends keyof Value>(value: Value, keys: readonly Key[]): Omit<Value, Key> { const copy = { ...value }; for (const key of keys) delete copy[key]; return copy }

it('roundtrips representative persisted project data with fresh identities and no process execution', () => {
  const database = openNodusDatabase(':memory:'); databases.push(database); migrate(database)
  const project: Project = { id: ids[0]!, name: 'Representative', workspacePath: 'C:/private/original', repository: { root: 'C:/private/original', isGit: true }, createdAt: at, updatedAt: at }
  new ProjectRepository(database.db).insert(project)
  const nodes = new NodeRepository(database.db)
  const noteNode: Node = { id: ids[1]!, projectId: project.id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 360, height: 260 }, configuration: { title: 'Note' }, visualState: {}, createdAt: at, updatedAt: at }
  const diagramNode: Node = { ...noteNode, id: ids[2]!, type: 'DIAGRAM', position: { x: 500, y: 0 }, configuration: { title: 'Diagram' } }
  nodes.insert(noteNode); nodes.insert(diagramNode)
  const connection: Connection = { id: ids[3]!, projectId: project.id, sourceNodeId: noteNode.id, targetNodeId: diagramNode.id, direction: 'FORWARD', contextPolicy: { explicit: true }, capabilities: ['HANDOFF'], lastHandoffId: null, state: 'IDLE', createdAt: at, updatedAt: at }
  new ConnectionRepository(database.db).insert(connection)
  const note: Note = { id: ids[4]!, projectId: project.id, nodeId: noteNode.id, markdown: '# Draft', version: 2, createdAt: at, updatedAt: at }
  new NoteRepository(database.db).insert(note)
  const diagram: Diagram = { id: ids[5]!, projectId: project.id, nodeId: diagramNode.id, title: 'Flow', elements: [{ id: 'a', kind: 'CONCEPT', label: 'Safe' }], edges: [], formatVersion: 2, version: 1, createdAt: at, updatedAt: at }
  new DiagramRepository(database.db).insert(diagram)
  new FileSelectionRepository(database.db).insert({ id: ids[6]!, projectId: project.id, nodeId: noteNode.id, path: 'src/index.ts', createdAt: at })
  new CanvasStructureRepository(database.db).save({ projectId: project.id, version: 3, updatedAt: at, structure: { nodes: [noteNode, diagramNode].map(node => ({ id: node.id, type: node.type, position: node.position, size: node.size, frameId: null })), frames: [], preferences: defaultCanvasPreferences() } })
  const session: WorkSession = { id: ids[7]!, projectId: project.id, title: 'Draft session', pinned: true, version: 1, visual: { ...emptySessionVisual(), selectedNodeId: noteNode.id, noteDrafts: { [noteNode.id]: { markdown: '# Unsaved', baseVersion: 2 } } }, runIds: [], handoffIds: [], createdAt: at, updatedAt: at, lastOpenedAt: at }
  new NavigationRepository(database.db).insert(session)
  new NavigationRepository(database.db).savePreferences({ collapsed: false, activeSessionId: session.id, profile: { name: 'Not exported', avatar: null }, layouts: [], favorites: [{ id: 'fav', target: { kind: 'NODE', projectId: project.id, entityId: noteNode.id }, label: 'Draft', createdAt: at }] })
  new NotificationRepository(database.db).saveProjectOverride(project.id, defaultNotificationPreferences(), at)

  const repository = new ProjectBundleRepository(database.db); let next = 20
  const loaded = repository.load(project.id)
  const bundleNodes = loaded.nodes.map(value => omitKeys(value, ['projectId']))
  const bundleConnections = loaded.connections.map(value => ({ ...omitKeys(value, ['projectId', 'lastHandoffId', 'state']), lastHandoffId: null, state: 'IDLE' as const }))
  const bundleNotes = loaded.notes.map(value => omitKeys(value, ['projectId']))
  const bundleDiagrams = loaded.diagrams.map(value => ({ ...omitKeys(value, ['projectId']), formatVersion: value.formatVersion ?? 1 }))
  const bundleSessions = loaded.workSessions.map(value => ({ ...omitKeys(value, ['projectId']), runIds: [], handoffIds: [] }))
  const portableReferences = [...loaded.references, { id: ids[8]!, nodeId: noteNode.id, kind: 'FOLDER' as const, classification: 'EXTERNAL_REFERENCE' as const, path: null, externalLabel: 'Original external folder', relinkRequired: true }]
  const bundle = projectBundleV1Schema.parse({ format: 'NODUS_PROJECT_BUNDLE', formatVersion: 1, manifest: { exportedAt: at, sourceProjectLabel: project.name, sections: ['PROJECT'], secretsIncluded: false, artifactPolicy: 'NONE', counts: { nodes: bundleNodes.length, connections: bundleConnections.length, notes: bundleNotes.length, diagrams: bundleDiagrams.length, workSessions: bundleSessions.length, layouts: 0, favorites: loaded.navigation.favorites?.length ?? 0, references: portableReferences.length } }, project: { name: project.name }, canvas: loaded.canvas, nodes: bundleNodes, connections: bundleConnections, notes: bundleNotes, diagrams: bundleDiagrams, workSessions: bundleSessions, layouts: [], favorites: loaded.navigation.favorites ?? [], settings: { notifications: loaded.notificationPreferences }, references: portableReferences })
  const text = `${JSON.stringify(bundle)}\n`
  expect(text).not.toContain(project.workspacePath); expect(text).not.toContain('Not exported')
  const imported = repository.import(projectBundleV1Schema.parse(JSON.parse(text)), 'C:/restored', () => ids[next++]!, at)
  expect(imported).toMatchObject({ name: project.name, workspacePath: 'C:/restored', repository: null })
  expect(imported.id).not.toBe(project.id)
  const restored = repository.load(imported.id)
  expect(restored.nodes).toHaveLength(2); expect(restored.nodes.every(node => ![noteNode.id, diagramNode.id].includes(node.id))).toBe(true)
  expect(restored.connections[0]).toMatchObject({ state: 'IDLE', lastHandoffId: null })
  expect(restored.notes[0]?.markdown).toBe('# Draft'); expect(restored.diagrams[0]?.title).toBe('Flow')
  expect(restored.workSessions[0]?.visual.noteDrafts[restored.nodes.find(node => node.type === 'NOTE')!.id]?.markdown).toBe('# Unsaved')
  expect(restored.references[0]?.path).toBe('src/index.ts')
  expect(restored.references).toEqual(expect.arrayContaining([expect.objectContaining({ classification: 'EXTERNAL_REFERENCE', path: null, externalLabel: 'Original external folder', relinkRequired: true })]))
  expect(database.sqlite.prepare('select count(*) as count from terminal_sessions').get()).toEqual({ count: 0 })
  expect(database.sqlite.prepare('select count(*) as count from browser_sessions').get()).toEqual({ count: 0 })
})

import {
  defaultNavigationPreferences,
  navigationPreferencesSchema,
  projectBundleV1Schema,
  type BundleReference,
  type NavigationPreferences,
  type Project,
  type ProjectBundleV1,
} from '@nodus/domain'
import { asc, eq } from 'drizzle-orm'

import { canvasDocuments } from './canvas-structure-repository.js'
import type { NodusOrm } from './database.js'
import { navigationState, workSessions } from './navigation-repository.js'
import { bundleReferences, connections, diagrams, fileSelections, nodes, notes, notificationSettings, projects } from './schema.js'

function remapRecord<Value>(value: Readonly<Record<string, Value>>, ids: Map<string, string>): Record<string, Value> {
  return Object.fromEntries(Object.entries(value).flatMap(([id, entry]) => ids.has(id) ? [[ids.get(id)!, entry]] : []))
}

export class ProjectBundleRepository {
  constructor(private readonly db: NodusOrm) {}

  load(projectId: string) {
    const project = this.db.select().from(projects).where(eq(projects.id, projectId)).get()
    if (!project) throw new Error('Project not found')
    const canvas = this.db.select().from(canvasDocuments).where(eq(canvasDocuments.projectId, projectId)).get()?.structure ?? null
    const projectNodes = this.db.select().from(nodes).where(eq(nodes.projectId, projectId)).orderBy(asc(nodes.createdAt), asc(nodes.id)).all()
    const sessions = this.db.select().from(workSessions).where(eq(workSessions.projectId, projectId)).orderBy(asc(workSessions.createdAt), asc(workSessions.id)).all()
    const navigationRow = this.db.select().from(navigationState).where(eq(navigationState.id, 1)).get()
    const navigation = navigationRow ? navigationPreferencesSchema.parse(navigationRow.value) : defaultNavigationPreferences()
    const notification = this.db.select().from(notificationSettings).where(eq(notificationSettings.scopeKey, `PROJECT:${projectId}`)).get()?.value ?? null
    const references: BundleReference[] = [
      ...this.db.select().from(fileSelections).where(eq(fileSelections.projectId, projectId)).orderBy(asc(fileSelections.path), asc(fileSelections.id)).all().map(row => ({ id: row.id, nodeId: row.nodeId, kind: 'FILE' as const, classification: 'WORKSPACE_RELATIVE' as const, path: row.path, externalLabel: null, relinkRequired: false })),
      ...this.db.select().from(bundleReferences).where(eq(bundleReferences.projectId, projectId)).orderBy(asc(bundleReferences.id)).all().map(reference => ({ id: reference.id, nodeId: reference.nodeId, kind: reference.kind, classification: reference.classification, path: reference.path, externalLabel: reference.externalLabel, relinkRequired: reference.relinkRequired })),
    ]
    return {
      project, canvas, nodes: projectNodes,
      connections: this.db.select().from(connections).where(eq(connections.projectId, projectId)).orderBy(asc(connections.createdAt), asc(connections.id)).all(),
      notes: this.db.select().from(notes).where(eq(notes.projectId, projectId)).orderBy(asc(notes.createdAt), asc(notes.id)).all(),
      diagrams: this.db.select().from(diagrams).where(eq(diagrams.projectId, projectId)).orderBy(asc(diagrams.createdAt), asc(diagrams.id)).all(),
      workSessions: sessions, navigation, notificationPreferences: notification, references,
    }
  }

  import(bundleInput: ProjectBundleV1, workspacePath: string, createId: () => string, occurredAt: string): Project {
    const bundle = projectBundleV1Schema.parse(bundleInput)
    return this.db.transaction(transaction => {
      const projectId = createId()
      const project: Project = { id: projectId, name: bundle.project.name, workspacePath, repository: null, createdAt: occurredAt, updatedAt: occurredAt }
      transaction.insert(projects).values(project).run()
      const nodeIds = new Map(bundle.nodes.map(node => [node.id, createId()]))
      const frameIds = new Map((bundle.canvas?.frames ?? []).map(frame => [frame.id, createId()]))
      const noteIds = new Map(bundle.notes.map(note => [note.id, createId()]))
      const diagramIds = new Map(bundle.diagrams.map(diagram => [diagram.id, createId()]))
      const sessionIds = new Map(bundle.workSessions.map(session => [session.id, createId()]))
      for (const node of bundle.nodes) transaction.insert(nodes).values({ ...node, id: nodeIds.get(node.id)!, projectId, createdAt: occurredAt, updatedAt: occurredAt }).run()
      for (const connection of bundle.connections) transaction.insert(connections).values({ ...connection, id: createId(), projectId, sourceNodeId: nodeIds.get(connection.sourceNodeId)!, targetNodeId: nodeIds.get(connection.targetNodeId)!, createdAt: occurredAt, updatedAt: occurredAt }).run()
      for (const note of bundle.notes) transaction.insert(notes).values({ ...note, id: noteIds.get(note.id)!, projectId, nodeId: note.nodeId ? nodeIds.get(note.nodeId) ?? null : null, createdAt: occurredAt, updatedAt: occurredAt }).run()
      for (const diagram of bundle.diagrams) transaction.insert(diagrams).values({ ...diagram, id: diagramIds.get(diagram.id)!, projectId, nodeId: nodeIds.get(diagram.nodeId)!, createdAt: occurredAt, updatedAt: occurredAt }).run()
      if (bundle.canvas) transaction.insert(canvasDocuments).values({ projectId, version: 0, updatedAt: occurredAt, structure: {
        ...bundle.canvas,
        nodes: bundle.canvas.nodes.map(node => ({ ...node, id: nodeIds.get(node.id)!, frameId: node.frameId ? frameIds.get(node.frameId) ?? null : null })),
        frames: bundle.canvas.frames.map(frame => ({ ...frame, id: frameIds.get(frame.id)! })),
      } }).run()
      for (const session of bundle.workSessions) {
        const mapNode = (value: string | null) => value ? nodeIds.get(value) ?? null : null
        transaction.insert(workSessions).values({ ...session, id: sessionIds.get(session.id)!, projectId, title: session.title, version: 0, runIds: [], handoffIds: [], createdAt: occurredAt, updatedAt: occurredAt, lastOpenedAt: occurredAt, visual: {
          ...session.visual, selectedNodeId: mapNode(session.visual.selectedNodeId),
          selectedNodeIds: session.visual.selectedNodeIds?.flatMap(id => nodeIds.has(id) ? [nodeIds.get(id)!] : []),
          selectedFrameIds: session.visual.selectedFrameIds?.flatMap(id => frameIds.has(id) ? [frameIds.get(id)!] : []),
          noteDrafts: remapRecord(session.visual.noteDrafts, nodeIds), diagramDrafts: remapRecord(session.visual.diagramDrafts, nodeIds),
          conversationDrafts: Object.fromEntries(Object.entries(remapRecord(session.visual.conversationDrafts, nodeIds)).map(([id, draft]) => [id, { ...draft, destinationId: nodeIds.get(draft.destinationId) ?? '' }])),
        } }).run()
      }
      const existingNavigation = transaction.select().from(navigationState).where(eq(navigationState.id, 1)).get()
      const preferences: NavigationPreferences = existingNavigation ? navigationPreferencesSchema.parse(existingNavigation.value) : defaultNavigationPreferences()
      const layouts = bundle.layouts.map(layout => ({ ...layout, id: createId(), projectId, version: 0, createdAt: occurredAt, updatedAt: occurredAt, presentation: {
        ...layout.presentation,
        nodes: layout.presentation.nodes.flatMap(node => nodeIds.has(node.id) ? [{ ...node, id: nodeIds.get(node.id)!, frameId: node.frameId ? frameIds.get(node.frameId) ?? null : null }] : []),
        frames: layout.presentation.frames.flatMap(frame => frameIds.has(frame.id) ? [{ ...frame, id: frameIds.get(frame.id)! }] : []),
        selectedNodeIds: layout.presentation.selectedNodeIds.flatMap(id => nodeIds.has(id) ? [nodeIds.get(id)!] : []),
        selectedFrameIds: layout.presentation.selectedFrameIds.flatMap(id => frameIds.has(id) ? [frameIds.get(id)!] : []),
        inspectorId: layout.presentation.inspectorId ? nodeIds.get(layout.presentation.inspectorId) ?? frameIds.get(layout.presentation.inspectorId) ?? null : null,
      } }))
      const entityMaps: Record<string, Map<string, string>> = { SESSION: sessionIds, NODE: nodeIds, NOTE: noteIds, DIAGRAM: diagramIds }
      const favorites = bundle.favorites.flatMap(favorite => {
        const entityId = favorite.target.kind === 'PROJECT' ? projectId : entityMaps[favorite.target.kind]?.get(favorite.target.entityId)
        return entityId ? [{ ...favorite, id: createId(), target: { ...favorite.target, projectId, entityId }, createdAt: occurredAt }] : []
      })
      const nextNavigation = navigationPreferencesSchema.parse({ ...preferences, layouts: [...(preferences.layouts ?? []), ...layouts].slice(-100), favorites: [...(preferences.favorites ?? []), ...favorites].slice(-200) })
      transaction.insert(navigationState).values({ id: 1, value: nextNavigation }).onConflictDoUpdate({ target: navigationState.id, set: { value: nextNavigation } }).run()
      if (bundle.settings.notifications) transaction.insert(notificationSettings).values({ scopeKey: `PROJECT:${projectId}`, projectId, value: bundle.settings.notifications, updatedAt: occurredAt }).run()
      for (const reference of bundle.references) if (reference.classification === 'WORKSPACE_RELATIVE' && reference.path && nodeIds.has(reference.nodeId)) transaction.insert(fileSelections).values({ id: createId(), projectId, nodeId: nodeIds.get(reference.nodeId)!, path: reference.path, createdAt: occurredAt }).run()
      for (const reference of bundle.references) if (reference.classification !== 'WORKSPACE_RELATIVE' && nodeIds.has(reference.nodeId)) transaction.insert(bundleReferences).values({ ...reference, id: createId(), projectId, nodeId: nodeIds.get(reference.nodeId)! }).run()
      return project
    })
  }
}

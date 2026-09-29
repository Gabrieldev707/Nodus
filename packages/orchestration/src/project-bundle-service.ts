import { randomUUID } from 'node:crypto'
import { readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

import {
  NODUS_BUNDLE_MAX_BYTES,
  parseProjectBundle,
  projectBundleV1Schema,
  type BundleReference,
  type CanvasStructure,
  type Connection,
  type Diagram,
  type NavigationPreferences,
  type Node,
  type Note,
  type NotificationPreferences,
  type Project,
  type ProjectBundleV1,
  type WorkSession,
} from '@nodus/domain'

import type { PermissionService } from './permission-service.js'

export interface ProjectBundleSource {
  readonly project: Project
  readonly canvas: CanvasStructure | null
  readonly nodes: readonly Node[]
  readonly connections: readonly Connection[]
  readonly notes: readonly Note[]
  readonly diagrams: readonly Diagram[]
  readonly workSessions: readonly WorkSession[]
  readonly navigation: NavigationPreferences
  readonly notificationPreferences: NotificationPreferences | null
  readonly references: readonly BundleReference[]
}

export interface ProjectBundlePreview {
  readonly projectName: string
  readonly manifest: ProjectBundleV1['manifest']
  readonly relinkRequired: number
}

function omitKeys<Value extends object, Key extends keyof Value>(value: Value, keys: readonly Key[]): Omit<Value, Key> {
  const copy = { ...value }
  for (const key of keys) delete copy[key]
  return copy
}

export class ProjectBundleService {
  private readonly clock: () => string
  private readonly createId: () => string

  constructor(private readonly d: {
    readonly load: (projectId: string) => ProjectBundleSource
    readonly persist: (bundle: ProjectBundleV1, workspacePath: string, createId: () => string, occurredAt: string) => Project
    readonly permissions: PermissionService
    readonly clock?: () => string
    readonly createId?: () => string
  }) {
    this.clock = d.clock ?? (() => new Date().toISOString())
    this.createId = d.createId ?? randomUUID
  }

  create(projectId: string): ProjectBundleV1 {
    const source = this.d.load(projectId)
    const layouts = (source.navigation.layouts ?? []).filter(layout => layout.projectId === projectId).map(layout => omitKeys(layout, ['projectId']))
    const favorites = (source.navigation.favorites ?? []).filter(favorite => favorite.target.projectId === projectId)
    const workSessions = source.workSessions.map(session => ({ ...omitKeys(session, ['projectId']), runIds: [], handoffIds: [] }))
    const nodes = source.nodes.map(node => omitKeys(node, ['projectId']))
    const connections = source.connections.map(connection => ({ ...omitKeys(connection, ['projectId', 'lastHandoffId', 'state']), lastHandoffId: null, state: 'IDLE' as const }))
    const notes = source.notes.map(note => omitKeys(note, ['projectId']))
    const diagrams = source.diagrams.map(diagram => ({ ...omitKeys(diagram, ['projectId']), formatVersion: diagram.formatVersion ?? 1 }))
    const counts = { nodes: nodes.length, connections: connections.length, notes: notes.length, diagrams: diagrams.length, workSessions: workSessions.length, layouts: layouts.length, favorites: favorites.length, references: source.references.length }
    return projectBundleV1Schema.parse({
      format: 'NODUS_PROJECT_BUNDLE', formatVersion: 1,
      manifest: { exportedAt: this.clock(), sourceProjectLabel: source.project.name, sections: ['PROJECT', 'CANVAS', 'NODES', 'CONNECTIONS', 'NOTES', 'DIAGRAMS', 'WORK_SESSIONS', 'LAYOUTS', 'FAVORITES', 'SETTINGS', 'REFERENCES'], secretsIncluded: false, artifactPolicy: 'NONE', counts },
      project: { name: source.project.name }, canvas: source.canvas, nodes, connections, notes, diagrams, workSessions, layouts, favorites,
      settings: { notifications: source.notificationPreferences }, references: source.references,
    })
  }

  serialize(projectId: string): string { return `${JSON.stringify(this.create(projectId), null, 2)}\n` }

  previewText(text: string): ProjectBundlePreview {
    const bundle = parseProjectBundle(text)
    return { projectName: bundle.project.name, manifest: bundle.manifest, relinkRequired: bundle.references.filter(reference => reference.relinkRequired).length }
  }

  importText(text: string, workspacePath: string): Project {
    const bundle = parseProjectBundle(text)
    return this.d.persist(bundle, workspacePath, this.createId, this.clock())
  }

  async exportFile(projectId: string, targetPath: string): Promise<ProjectBundlePreview> {
    await this.d.permissions.authorize({ projectId, workSessionId: null, nodeId: null, runId: null, terminalSessionId: null, capability: 'OUTSIDE_WORKSPACE_ACCESS', resource: targetPath, action: 'Export Nodus project bundle', reason: 'The selected bundle destination is outside the managed workspace boundary' })
    const text = this.serialize(projectId)
    const temporary = join(dirname(targetPath), `.${this.createId()}.nodus.tmp`)
    try { await writeFile(temporary, text, { encoding: 'utf8', flag: 'wx' }); await rename(temporary, targetPath) }
    catch (error) { await unlink(temporary).catch(() => undefined); throw error }
    return this.previewText(text)
  }

  async previewFile(authorityProjectId: string, sourcePath: string): Promise<ProjectBundlePreview> {
    await this.d.permissions.authorize({ projectId: authorityProjectId, workSessionId: null, nodeId: null, runId: null, terminalSessionId: null, capability: 'OUTSIDE_WORKSPACE_ACCESS', resource: sourcePath, action: 'Read Nodus project bundle', reason: 'The selected bundle source is outside the managed workspace boundary' })
    const metadata = await stat(sourcePath)
    if (!metadata.isFile() || metadata.size > NODUS_BUNDLE_MAX_BYTES) throw new Error('Nodus bundle must be a file no larger than 25 MB')
    return this.previewText(await readFile(sourcePath, 'utf8'))
  }

  async importFile(authorityProjectId: string, sourcePath: string, workspacePath: string): Promise<Project> {
    await this.d.permissions.authorize({ projectId: authorityProjectId, workSessionId: null, nodeId: null, runId: null, terminalSessionId: null, capability: 'OUTSIDE_WORKSPACE_ACCESS', resource: sourcePath, action: 'Import Nodus project bundle', reason: 'The selected bundle source is outside the managed workspace boundary' })
    const metadata = await stat(sourcePath)
    if (!metadata.isFile() || metadata.size > NODUS_BUNDLE_MAX_BYTES) throw new Error('Nodus bundle must be a file no larger than 25 MB')
    return this.importText(await readFile(sourcePath, 'utf8'), workspacePath)
  }
}

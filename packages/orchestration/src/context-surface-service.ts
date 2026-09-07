import { randomUUID } from 'node:crypto'
import { open, readdir, realpath, stat } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'

import type {
  Diagram,
  FileSelection,
  Node,
  Note,
  Project,
  SaveDiagramInput,
  SaveNoteInput,
  SetFileSelectionInput,
  ToggleChecklistItemInput,
  WorkspaceEntry,
  WorkspaceGitStatus,
} from '@nodus/domain'
import type { EventBus } from '@nodus/events'

import type { ContextSelection } from './context-service.js'

interface ProjectStore { get(id: string): Project | null }
interface NodeStore { get(id: string): Node | null }
interface FileSelectionStore {
  insert(selection: FileSelection): void
  remove(projectId: string, nodeId: string, path: string): boolean
  list(projectId: string, nodeId: string): FileSelection[]
}
interface NoteStore {
  insert(note: Note): void
  get(id: string): Note | null
  getByNode(projectId: string, nodeId: string): Note | null
  updateMarkdown(id: string, projectId: string, markdown: string, expectedVersion: number, updatedAt: string): Note
}
interface DiagramStore {
  insert(diagram: Diagram): void
  getByNode(projectId: string, nodeId: string): Diagram | null
  update(diagram: Diagram, expectedVersion: number): Diagram
}
interface WorkspaceGitObserver { statuses(cwd: string): Promise<ReadonlyMap<string, WorkspaceGitStatus> | null> }

const excludedDirectories = new Set(['.git', '.data', 'coverage', 'dist', 'dist-electron', 'node_modules'])
const compareIds = (left: { readonly id: string }, right: { readonly id: string }) => left.id < right.id ? -1 : left.id > right.id ? 1 : 0

export class ContextSurfaceService {
  private readonly createId: () => string
  private readonly clock: () => string

  constructor(private readonly dependencies: {
    readonly projects: ProjectStore
    readonly nodes: NodeStore
    readonly selections: FileSelectionStore
    readonly notes: NoteStore
    readonly diagrams: DiagramStore
    readonly git: WorkspaceGitObserver
    readonly events: EventBus
    readonly createId?: () => string
    readonly clock?: () => string
  }) {
    this.createId = dependencies.createId ?? randomUUID
    this.clock = dependencies.clock ?? (() => new Date().toISOString())
  }

  async filesSnapshot(projectId: string, nodeId: string): Promise<readonly WorkspaceEntry[]> {
    const { project } = this.requireNode(projectId, nodeId, 'FILES')
    const root = await realpath(project.workspacePath)
    const selected = new Set(this.dependencies.selections.list(projectId, nodeId).map((item) => item.path))
    const statuses = await this.dependencies.git.statuses(root)
    const visibleFiles = new Set<string>()
    let count = 0
    const walk = async (directory: string, depth: number): Promise<WorkspaceEntry[]> => {
      if (depth > 12) throw new Error('Workspace tree exceeds the 12-level Gate 7 limit')
      const items = (await readdir(directory, { withFileTypes: true }))
        .filter((entry) => !entry.isSymbolicLink() && !(entry.isDirectory() && excludedDirectories.has(entry.name)))
        .sort((left, right) => left.isDirectory() === right.isDirectory()
          ? left.name.localeCompare(right.name) : left.isDirectory() ? -1 : 1)
      const entries: WorkspaceEntry[] = []
      for (const item of items) {
        count += 1
        if (count > 2_000) throw new Error('Workspace tree exceeds the 2000-entry Gate 7 limit')
        const absolutePath = resolve(directory, item.name)
        const path = relative(root, absolutePath).replaceAll('\\', '/')
        if (item.isDirectory()) {
          const children = await walk(absolutePath, depth + 1)
          entries.push({
            path, name: item.name, kind: 'DIRECTORY', size: null, selected: false, children,
            gitStatus: !statuses ? 'UNAVAILABLE' : statuses.get(`${path}/`) ?? (children.some((child) => !['CLEAN', 'IGNORED'].includes(child.gitStatus)) ? 'MODIFIED' : 'CLEAN'),
          })
        } else if (item.isFile()) {
          visibleFiles.add(path)
          entries.push({
            path, name: item.name, kind: 'FILE', size: (await stat(absolutePath)).size,
            gitStatus: !statuses ? 'UNAVAILABLE' : statuses.get(path) ?? ([...statuses].some(([prefix, status]) => status === 'IGNORED' && prefix.endsWith('/') && path.startsWith(prefix)) ? 'IGNORED' : 'CLEAN'), selected: selected.has(path), children: [],
          })
        }
      }
      return entries
    }
    const entries = await walk(root, 0)
    // Never strand a persisted selection after its source was removed, renamed, or excluded.
    for (const path of selected) {
      if (!visibleFiles.has(path)) entries.push({
        path, name: `${path} (selected source unavailable)`, kind: 'FILE', size: null,
        selected: true, children: [], gitStatus: statuses?.get(path) ?? 'UNAVAILABLE',
      })
    }
    return entries
  }

  async setFileSelection(input: SetFileSelectionInput): Promise<readonly FileSelection[]> {
    this.requireNode(input.projectId, input.nodeId, 'FILES')
    this.assertRelativePath(input.path)
    const existing = this.dependencies.selections.list(input.projectId, input.nodeId)
    if (input.selected) {
      await this.safeFile(input.projectId, input.path)
      if (!existing.some((item) => item.path === input.path)) {
        this.dependencies.selections.insert({
          id: this.createId(), projectId: input.projectId, nodeId: input.nodeId,
          path: input.path, createdAt: this.clock(),
        })
      }
    } else {
      this.dependencies.selections.remove(input.projectId, input.nodeId, input.path)
    }
    await this.dependencies.events.publish({
      type: 'FILE_SELECTION_CHANGED', occurredAt: this.clock(),
      payload: { projectId: input.projectId, nodeId: input.nodeId, path: input.path, selected: input.selected },
    })
    return this.dependencies.selections.list(input.projectId, input.nodeId)
  }

  async fileContext(projectId: string, nodeId: string, firstOrdinal = 0): Promise<ContextSelection[]> {
    this.requireNode(projectId, nodeId, 'FILES')
    const selections = this.dependencies.selections.list(projectId, nodeId)
    let totalBytes = 0
    const context: ContextSelection[] = []
    for (const [index, selection] of selections.entries()) {
      const path = await this.safeFile(projectId, selection.path)
      const fileStat = await stat(path)
      if (fileStat.size > 2_000_000) throw new Error(`Selected file exceeds the 2 MB context limit: ${selection.path}`)
      const handle = await open(path, 'r')
      const buffer = Buffer.alloc(2_000_001)
      let bytes = 0
      try {
        while (bytes < buffer.length) {
          const result = await handle.read(buffer, bytes, buffer.length - bytes, bytes)
          if (!result.bytesRead) break
          bytes += result.bytesRead
        }
      } finally { await handle.close() }
      if (bytes > 2_000_000) throw new Error(`Selected file exceeds the 2 MB context limit: ${selection.path}`)
      let content: string
      try {
        content = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(buffer.subarray(0, bytes))
        if (content.includes('\0')) throw new Error('Binary content')
      } catch { throw new Error(`Selected context requires UTF-8 text: ${selection.path}`) }
      totalBytes += bytes
      if (totalBytes > 10_000_000) throw new Error('Selected files exceed the 10 MB context limit')
      context.push({
        id: selection.id, type: 'FILE', ordinal: firstOrdinal + index, included: true,
        source: { nodeId, path: selection.path }, content,
      })
    }
    return context
  }

  async saveNote(input: SaveNoteInput): Promise<Note> {
    this.requireNode(input.projectId, input.nodeId, 'NOTE')
    const existing = this.dependencies.notes.getByNode(input.projectId, input.nodeId)
    const now = this.clock()
    let note: Note
    if (!existing) {
      if (input.expectedVersion !== null) throw new Error(`Note version conflict: ${input.nodeId}`)
      note = { id: this.createId(), projectId: input.projectId, nodeId: input.nodeId, markdown: input.markdown, version: 1, createdAt: now, updatedAt: now }
      this.dependencies.notes.insert(note)
    } else {
      if (input.expectedVersion === null) throw new Error(`Note version conflict: ${existing.id}`)
      note = this.dependencies.notes.updateMarkdown(existing.id, input.projectId, input.markdown, input.expectedVersion, now)
    }
    await this.noteUpdated(note)
    return note
  }

  getNote(projectId: string, nodeId: string): Note | null {
    this.requireNode(projectId, nodeId, 'NOTE')
    return this.dependencies.notes.getByNode(projectId, nodeId)
  }

  async toggleChecklistItem(input: ToggleChecklistItemInput): Promise<Note> {
    const note = this.dependencies.notes.get(input.noteId)
    if (!note || note.projectId !== input.projectId) throw new Error(`Note not found: ${input.noteId}`)
    const lines = note.markdown.split('\n')
    const line = lines[input.line]
    if (line === undefined || !/^(\s*[-*+]\s+\[)( |x|X)(\])/u.test(line)) {
      throw new Error(`Checklist item not found at line ${input.line}`)
    }
    lines[input.line] = line.replace(/^(\s*[-*+]\s+\[)( |x|X)(\])/u, (_match, start: string, state: string, end: string) =>
      `${start}${state.toLowerCase() === 'x' ? ' ' : 'x'}${end}`,
    )
    const updated = this.dependencies.notes.updateMarkdown(note.id, note.projectId, lines.join('\n'), input.expectedVersion, this.clock())
    await this.noteUpdated(updated)
    return updated
  }

  noteContext(projectId: string, nodeId: string, ordinal = 0): ContextSelection {
    this.requireNode(projectId, nodeId, 'NOTE')
    const note = this.dependencies.notes.getByNode(projectId, nodeId)
    if (!note) throw new Error(`Note not found for node: ${nodeId}`)
    return {
      id: note.id, type: 'NOTE', ordinal, included: true,
      source: { nodeId, noteId: note.id, version: note.version }, content: note.markdown,
    }
  }

  async saveDiagram(input: SaveDiagramInput): Promise<Diagram> {
    this.requireNode(input.projectId, input.nodeId, 'DIAGRAM')
    const existing = this.dependencies.diagrams.getByNode(input.projectId, input.nodeId)
    const now = this.clock()
    let diagram: Diagram
    if (!existing) {
      if (input.expectedVersion !== null) throw new Error(`Diagram version conflict: ${input.nodeId}`)
      diagram = {
        id: this.createId(), projectId: input.projectId, nodeId: input.nodeId,
        title: input.title, elements: input.elements, edges: input.edges, version: 1, createdAt: now, updatedAt: now,
      }
      this.dependencies.diagrams.insert(diagram)
    } else {
      if (input.expectedVersion === null) throw new Error(`Diagram version conflict: ${existing.id}`)
      diagram = this.dependencies.diagrams.update({
        ...existing, title: input.title, elements: input.elements, edges: input.edges,
        version: input.expectedVersion + 1, updatedAt: now,
      }, input.expectedVersion)
    }
    await this.dependencies.events.publish({
      type: 'DIAGRAM_UPDATED', occurredAt: now,
      payload: { projectId: diagram.projectId, diagramId: diagram.id, version: diagram.version },
    })
    return diagram
  }

  getDiagram(projectId: string, nodeId: string): Diagram | null {
    this.requireNode(projectId, nodeId, 'DIAGRAM')
    return this.dependencies.diagrams.getByNode(projectId, nodeId)
  }

  async contextForNode(projectId: string, nodeId: string, ordinal = 0): Promise<readonly ContextSelection[]> {
    if (!Number.isSafeInteger(ordinal) || ordinal < 0) throw new Error('Invalid context ordinal')
    const node = this.dependencies.nodes.get(nodeId)
    if (!node || node.projectId !== projectId) throw new Error(`Canvas node not found in project: ${nodeId}`)
    if (node.type === 'FILES') return this.fileContext(projectId, nodeId, ordinal)
    if (node.type === 'NOTE') return [this.noteContext(projectId, nodeId, ordinal)]
    if (node.type === 'DIAGRAM') return [this.diagramContext(projectId, nodeId, ordinal)]
    throw new Error(`Node type does not export Gate 7 context: ${node.type}`)
  }

  diagramContext(projectId: string, nodeId: string, ordinal = 0): ContextSelection {
    this.requireNode(projectId, nodeId, 'DIAGRAM')
    const diagram = this.dependencies.diagrams.getByNode(projectId, nodeId)
    if (!diagram) throw new Error(`Diagram not found for node: ${nodeId}`)
    return {
      id: diagram.id, type: 'DIAGRAM_EXPORT', ordinal, included: true,
      source: { nodeId, diagramId: diagram.id, version: diagram.version }, content: this.exportDiagram(diagram),
    }
  }

  exportDiagram(diagram: Diagram): string {
    return [
      'NODUS_DIAGRAM_V1',
      `title=${diagram.title}`,
      ...[...diagram.elements].sort(compareIds).map((item) => `element ${item.id} ${item.kind} ${item.label}`),
      ...[...diagram.edges].sort(compareIds).map((edge) => `edge ${edge.id} ${edge.sourceId} -> ${edge.targetId}${edge.label ? ` ${edge.label}` : ''}`),
    ].join('\n')
  }

  private requireNode(projectId: string, nodeId: string, type: Node['type']): { project: Project; node: Node } {
    const project = this.dependencies.projects.get(projectId)
    const node = this.dependencies.nodes.get(nodeId)
    if (!project || !node || node.projectId !== projectId || node.type !== type) {
      throw new Error(`${type} node not found in project: ${nodeId}`)
    }
    return { project, node }
  }

  private assertRelativePath(path: string): void {
    if (isAbsolute(path) || path.includes('\\') || path.includes(':') || path.includes('\0') || path.split('/').some((segment) => !segment || segment === '.' || segment === '..')) {
      throw new Error(`Path is outside the project workspace: ${path}`)
    }
  }

  private async safeFile(projectId: string, relativePath: string): Promise<string> {
    this.assertRelativePath(relativePath)
    const project = this.dependencies.projects.get(projectId)
    if (!project) throw new Error(`Project not found: ${projectId}`)
    const root = await realpath(project.workspacePath)
    const target = await realpath(resolve(root, ...relativePath.split('/')))
    const comparableRoot = process.platform === 'win32' ? root.toLowerCase() : root
    const comparableTarget = process.platform === 'win32' ? target.toLowerCase() : target
    if (comparableTarget !== comparableRoot && !comparableTarget.startsWith(`${comparableRoot}${sep}`)) {
      throw new Error(`Path is outside the project workspace: ${relativePath}`)
    }
    if (!(await stat(target)).isFile()) throw new Error(`Workspace file not found: ${relativePath}`)
    return target
  }

  private async noteUpdated(note: Note): Promise<void> {
    await this.dependencies.events.publish({
      type: 'NOTE_UPDATED', occurredAt: note.updatedAt,
      payload: { projectId: note.projectId, noteId: note.id, version: note.version },
    })
  }
}

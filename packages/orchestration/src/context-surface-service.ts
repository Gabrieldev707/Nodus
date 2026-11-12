import { createHash, randomUUID } from 'node:crypto'
import { execFile } from 'node:child_process'
import { lstat, mkdir, open, readFile, readdir, realpath, stat, writeFile } from 'node:fs/promises'
import { extname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { promisify } from 'node:util'

import type {
  Diagram,
  DiagramAssetReference,
  DiagramElement,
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
import { redactContextContent } from './source-service.js'
import { generateDependencyDiagram } from './dependency-diagram.js'

export interface WorkspaceFileView {
  readonly path: string
  readonly status: 'TEXT' | 'BINARY' | 'TOO_LARGE' | 'UNAVAILABLE'
  readonly byteSize: number | null
  readonly text: string | null
  readonly reason: string | null
  readonly redactions: number
}
export interface WorkspaceFileDiff {
  readonly path: string
  readonly status: 'AVAILABLE' | 'UNAVAILABLE'
  readonly text: string | null
  readonly reason: string | null
}
const executeFile = promisify(execFile)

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

const excludedDirectories = new Set(['.git', '.data', '.tmp', 'coverage', 'dist', 'dist-electron', 'node_modules'])
const compareIds = (left: { readonly id: string }, right: { readonly id: string }) => left.id < right.id ? -1 : left.id > right.id ? 1 : 0
const diagramMimeTypes = new Map<string, DiagramAssetReference['mimeType']>([
  ['.png', 'image/png'], ['.jpg', 'image/jpeg'], ['.jpeg', 'image/jpeg'], ['.webp', 'image/webp'], ['.gif', 'image/gif'],
] as const)
const defaultGeometry = (index: number) => ({ x: 48 + index % 4 * 180, y: 48 + Math.floor(index / 4) * 112, width: 148, height: 72, rotation: 0 })
const defaultStyle = { fill: '#f4f5f7', stroke: '#626975', strokeWidth: 1.5, textColor: '#17191d' } as const

function assertDiagramImageBytes(bytes: Buffer, mimeType: DiagramAssetReference['mimeType']): void {
  const matches = mimeType === 'image/png'
    ? bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
    : mimeType === 'image/jpeg'
      ? bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff
      : mimeType === 'image/gif'
        ? bytes.length >= 6 && ['GIF87a', 'GIF89a'].includes(bytes.subarray(0, 6).toString('ascii'))
        : bytes.length >= 12 && bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP'
  if (!matches) throw new Error('Diagram image content does not match its supported raster type')
}

export function normalizeDiagramElement(element: DiagramElement, index: number): DiagramElement {
  const normalized: DiagramElement = {
    ...element,
    geometry: element.geometry ?? defaultGeometry(index),
    style: element.style ?? defaultStyle,
    parentId: element.parentId ?? null,
    zIndex: element.zIndex ?? index,
    asset: element.asset ?? null,
  }
  return element.kind === 'FREEHAND' ? { ...normalized, points: element.points ?? [{ x: 0, y: 0 }, { x: 1, y: 1 }] } : normalized
}

export function normalizeDiagram(diagram: Diagram): Diagram {
  return {
    ...diagram,
    formatVersion: 2,
    elements: diagram.elements.map(normalizeDiagramElement),
    edges: diagram.edges.map((edge) => ({ ...edge, kind: edge.kind ?? 'ARROW', stroke: edge.stroke ?? '#626975', strokeWidth: edge.strokeWidth ?? 1.5 })),
  }
}

const exportNumber = (value: number) => Number(value.toFixed(3)).toString()
const quoted = (value: string) => JSON.stringify(value)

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
    readonly artifactsRoot?: string
    readonly createId?: () => string
    readonly clock?: () => string
  }) {
    this.createId = dependencies.createId ?? randomUUID
    this.clock = dependencies.clock ?? (() => new Date().toISOString())
  }

  async dependencyDiagram(projectId: string, nodeId: string) {
    const { project } = this.requireNode(projectId, nodeId, 'DIAGRAM')
    return generateDependencyDiagram(project.workspacePath)
  }

  async filesSnapshot(projectId: string, nodeId: string, directoryPath?: string): Promise<readonly WorkspaceEntry[]> {
    const { project } = this.requireNode(projectId, nodeId, 'FILES')
    const root = await realpath(project.workspacePath)
    let directoryRoot = root
    if (directoryPath) {
      this.assertRelativePath(directoryPath)
      directoryRoot = await realpath(resolve(root, ...directoryPath.split('/')))
      const normalize = (value: string) => process.platform === 'win32' ? value.toLowerCase() : value
      if (!normalize(directoryRoot).startsWith(`${normalize(root)}${sep}`) || !(await stat(directoryRoot)).isDirectory()) throw new Error('Browse folder must be inside the project workspace')
    }
    const selected = new Set(this.dependencies.selections.list(projectId, nodeId).map((item) => item.path).filter(path => !directoryPath || path.startsWith(`${directoryPath}/`)))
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
    const entries = await walk(directoryRoot, 0)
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

  /** Read-only and independent of Source inclusion. A bounded read also handles growth after stat. */
  async viewFile(projectId: string, nodeId: string, path: string): Promise<WorkspaceFileView> {
    this.requireNode(projectId, nodeId, 'FILES')
    this.assertRelativePath(path)
    const unavailable = (reason: string): WorkspaceFileView => ({ path, status: 'UNAVAILABLE', byteSize: null, text: null, reason, redactions: 0 })
    try {
      const target = await this.safeFile(projectId, path)
      const file = await open(target, 'r')
      try {
        const info = await file.stat()
        if (info.size > 2_000_000) return { path, status: 'TOO_LARGE', byteSize: info.size, text: null, reason: 'File exceeds the 2 MB text limit. Provide a smaller explicit excerpt as captured context.', redactions: 0 }
        const buffer = Buffer.alloc(2_000_001)
        const { bytesRead } = await file.read(buffer, 0, buffer.length, 0)
        if (bytesRead > 2_000_000) return { path, status: 'TOO_LARGE', byteSize: bytesRead, text: null, reason: 'File grew beyond the 2 MB viewer limit.', redactions: 0 }
        let text: string
        try { text = new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, bytesRead)); if (text.includes('\0')) throw new Error('Binary') }
        catch { return { path, status: 'BINARY', byteSize: bytesRead, text: null, reason: 'Binary or unsupported encoding. Only UTF-8 text/code is displayed; no automatic conversion or execution.', redactions: 0 } }
        const redacted = redactContextContent(text)
        return { path, status: 'TEXT', byteSize: bytesRead, text: redacted.content, reason: null, redactions: redacted.redactions }
      } finally { await file.close() }
    } catch (error) { return unavailable(error instanceof Error ? error.message : 'Workspace file unavailable') }
  }

  async fileDiff(projectId: string, nodeId: string, path: string): Promise<WorkspaceFileDiff> {
    const { project } = this.requireNode(projectId, nodeId, 'FILES')
    const view = await this.viewFile(projectId, nodeId, path)
    if (view.status !== 'TEXT') return { path, status: 'UNAVAILABLE', text: null, reason: view.reason }
    try {
      const options = { cwd: project.workspacePath, encoding: 'utf8' as const, timeout: 5_000, maxBuffer: 1_000_000, windowsHide: true }
      const common = ['--literal-pathspecs', 'diff', '--no-ext-diff', '--no-textconv', '--no-color', '--relative']
      const staged = await executeFile('git', [...common, '--cached', '--', path], options)
      const working = await executeFile('git', [...common, '--', path], options)
      const text = [staged.stdout ? `STAGED\n${staged.stdout}` : '', working.stdout ? `WORKING TREE\n${working.stdout}` : ''].filter(Boolean).join('\n')
      return { path, status: 'AVAILABLE', text: redactContextContent(text).content, reason: text ? null : 'No tracked staged or working-tree diff. Untracked files have no Git baseline.' }
    } catch { return { path, status: 'UNAVAILABLE', text: null, reason: 'Git diff unavailable, timed out, or exceeded the 1 MB output limit. No partial diff was included.' } }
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
      diagram = normalizeDiagram({
        id: this.createId(), projectId: input.projectId, nodeId: input.nodeId,
        title: input.title, elements: input.elements, edges: input.edges, formatVersion: 2, version: 1, createdAt: now, updatedAt: now,
      })
      this.dependencies.diagrams.insert(diagram)
    } else {
      if (input.expectedVersion === null) throw new Error(`Diagram version conflict: ${existing.id}`)
      diagram = this.dependencies.diagrams.update(normalizeDiagram({
        ...existing, title: input.title, elements: input.elements, edges: input.edges,
        formatVersion: 2, version: input.expectedVersion + 1, updatedAt: now,
      }), input.expectedVersion)
    }
    await this.dependencies.events.publish({
      type: 'DIAGRAM_UPDATED', occurredAt: now,
      payload: { projectId: diagram.projectId, diagramId: diagram.id, version: diagram.version },
    })
    return diagram
  }

  getDiagram(projectId: string, nodeId: string): Diagram | null {
    this.requireNode(projectId, nodeId, 'DIAGRAM')
    const diagram = this.dependencies.diagrams.getByNode(projectId, nodeId)
    return diagram ? normalizeDiagram(diagram) : null
  }

  async importDiagramAsset(projectId: string, nodeId: string, sourcePath: string): Promise<DiagramAssetReference> {
    this.requireNode(projectId, nodeId, 'DIAGRAM')
    if (!this.dependencies.artifactsRoot) throw new Error('Diagram artifact storage is unavailable')
    if (!isAbsolute(sourcePath)) throw new Error('Diagram image source must be an absolute file path')
    const sourceStat = await lstat(sourcePath)
    if (!sourceStat.isFile() || sourceStat.isSymbolicLink()) throw new Error('Diagram image source must be a regular file')
    if (sourceStat.size <= 0 || sourceStat.size > 10_000_000) throw new Error('Diagram image must be between 1 byte and 10 MB')
    const extension = extname(sourcePath).toLowerCase()
    const mimeType = diagramMimeTypes.get(extension)
    if (!mimeType) throw new Error('Diagram image must be PNG, JPEG, WebP or GIF')
    const bytes = await readFile(sourcePath)
    assertDiagramImageBytes(bytes, mimeType)
    const digest = createHash('sha256').update(bytes).digest('hex')
    const storedExtension = extension === '.jpeg' ? '.jpg' : extension
    const directory = join(this.dependencies.artifactsRoot, 'diagram-assets', projectId)
    await mkdir(directory, { recursive: true })
    const target = join(directory, `${digest}${storedExtension}`)
    await writeFile(target, bytes)
    return { artifactRef: `diagram-assets/${projectId}/${digest}${storedExtension}`, mimeType, byteLength: bytes.byteLength }
  }

  async diagramAssetData(projectId: string, nodeId: string, artifactRef: string): Promise<string> {
    this.requireNode(projectId, nodeId, 'DIAGRAM')
    if (!this.dependencies.artifactsRoot) throw new Error('Diagram artifact storage is unavailable')
    if (!/^diagram-assets\/[A-Za-z0-9_-]+\/[a-f0-9]{64}\.(png|jpg|jpeg|webp|gif)$/.test(artifactRef)) throw new Error('Invalid Diagram artifact reference')
    const segments = artifactRef.split('/')
    if (segments[1] !== projectId) throw new Error('Diagram artifact belongs to another project')
    const target = resolve(this.dependencies.artifactsRoot, ...segments)
    const root = resolve(this.dependencies.artifactsRoot)
    const comparableRoot = process.platform === 'win32' ? root.toLowerCase() : root
    const comparableTarget = process.platform === 'win32' ? target.toLowerCase() : target
    if (!comparableTarget.startsWith(`${comparableRoot}${sep}`)) throw new Error('Diagram artifact is outside artifact storage')
    const file = await readFile(target)
    if (file.byteLength > 10_000_000) throw new Error('Diagram artifact exceeds the 10 MB limit')
    const extension = extname(target).toLowerCase()
    const mimeType = diagramMimeTypes.get(extension)
    if (!mimeType) throw new Error('Unsupported Diagram artifact type')
    assertDiagramImageBytes(file, mimeType)
    return `data:${mimeType};base64,${file.toString('base64')}`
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
    const stored = this.dependencies.diagrams.getByNode(projectId, nodeId)
    const diagram = stored ? normalizeDiagram(stored) : null
    if (!diagram) throw new Error(`Diagram not found for node: ${nodeId}`)
    return {
      id: diagram.id, type: 'DIAGRAM_EXPORT', ordinal, included: true,
      source: { nodeId, diagramId: diagram.id, version: diagram.version }, content: this.exportDiagram(diagram),
    }
  }

  exportDiagram(diagram: Diagram): string {
    const normalized = normalizeDiagram(diagram)
    return [
      'NODUS_DIAGRAM_V2',
      'format=2',
      `title=${quoted(normalized.title)}`,
      'elements:',
      ...[...normalized.elements].sort(compareIds).map((item) => {
        const geometry = item.geometry!
        const style = item.style!
        const fields = [
          `element ${item.id}`, `kind=${item.kind}`, `label=${quoted(item.label)}`,
          `x=${exportNumber(geometry.x)}`, `y=${exportNumber(geometry.y)}`, `width=${exportNumber(geometry.width)}`, `height=${exportNumber(geometry.height)}`,
          `rotation=${exportNumber(geometry.rotation)}`, `z=${item.zIndex}`, `parent=${item.parentId ?? '-'}`,
          `fill=${quoted(style.fill)}`, `stroke=${quoted(style.stroke)}`, `strokeWidth=${exportNumber(style.strokeWidth)}`, `textColor=${quoted(style.textColor)}`,
        ]
        if (item.points?.length) fields.push(`points=${item.points.map(point => `${exportNumber(point.x)},${exportNumber(point.y)}`).join(';')}`)
        if (item.asset) fields.push(`asset=${quoted(item.asset.artifactRef)}`, `mime=${item.asset.mimeType}`, `bytes=${item.asset.byteLength}`)
        return fields.join(' ')
      }),
      'relationships:',
      ...[...normalized.edges].sort(compareIds).map((edge) => `relationship ${edge.id} kind=${edge.kind} source=${edge.sourceId} target=${edge.targetId} label=${quoted(edge.label)} stroke=${quoted(edge.stroke!)} strokeWidth=${exportNumber(edge.strokeWidth!)}`),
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

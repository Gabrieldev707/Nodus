import { createHash, randomUUID } from 'node:crypto'
import { lstat, mkdir, readFile, readdir, realpath, rm, stat, writeFile } from 'node:fs/promises'
import { isAbsolute, resolve, sep } from 'node:path'

import {
  createSourceInputSchema,
  type CreateSourceInput,
  type Diagram,
  type Note,
  type Project,
  type RunResult,
  type Source,
  type SourceInspection,
  type SourceLocator,
  type SourceType,
} from '@nodus/domain'
import type { EventBus } from '@nodus/events'

import type { ContextSelection } from './context-service.js'
import type { GitService } from './git-service.js'
import type { HandoffService } from './handoff-service.js'

interface SourceStore {
  insert(source: Source): void
  get(id: string): Source | null
  listByProject(projectId: string): Source[]
  setSelected(id: string, projectId: string, selected: boolean, updatedAt: string): Source
  remove(id: string, projectId: string): boolean
}

interface Resolution {
  readonly content: string
  readonly revision: string | null
  readonly pathOrUrl: string | null
}

export interface SourceExclusion {
  readonly sourceId: string
  readonly sourceType: SourceType
  readonly reasonCode: 'SOURCE_MISSING' | 'SOURCE_TOO_LARGE' | 'SOURCE_CORRUPT' | 'SOURCE_UNAVAILABLE' | 'SOURCE_NOT_SELECTED'
  readonly message: string
}

export interface SourceCompilation {
  readonly selections: readonly ContextSelection[]
  readonly excluded: readonly SourceExclusion[]
}

class SourceResolutionError extends Error {
  constructor(readonly reasonCode: SourceExclusion['reasonCode'], message: string) { super(message) }
}

const MAX_ITEM_BYTES = 2_000_000
const MAX_TOTAL_BYTES = 10_000_000
const PAYLOAD_ARTIFACT_THRESHOLD = 256 * 1024
const untrustedTypes = new Set<SourceType>(['RUN_RESULT', 'CAPTURED_TRANSCRIPT_SELECTION', 'WEB_SOURCE', 'DOCUMENTATION_URL', 'EXTERNAL_INTEGRATION'])
const capturedTypes = new Set<SourceType>(['CAPTURED_TRANSCRIPT_SELECTION', 'GIT_COMMIT', 'RUN_RESULT', 'CONVERSATION_SELECTION', 'WEB_SOURCE', 'DOCUMENTATION_URL', 'EXTERNAL_INTEGRATION'])

function stableValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stableValue)
  if (value !== null && typeof value === 'object') return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([key, item]) => [key, stableValue(item)]))
  return value
}

const stableJson = (value: unknown) => JSON.stringify(stableValue(value), null, 2)
const sha256 = (value: string | Buffer) => createHash('sha256').update(value).digest('hex')

export function redactContextContent(value: string): { readonly content: string; readonly redactions: number } {
  let redactions = 0
  const replace = (pattern: RegExp, replacement: string | ((...args: string[]) => string), content: string) => content.replace(pattern, (...args) => {
    const next = typeof replacement === 'string' ? replacement : replacement(...args.map(String))
    if (next !== args[0]) redactions += 1
    return next
  })
  let content = value
  content = replace(/(\b(?:[A-Z][A-Z0-9]*_)*(?:API_KEY|ACCESS_TOKEN|REFRESH_TOKEN|CLIENT_SECRET|PASSWORD|SECRET)\b\s*[:=]\s*)(["']?)[^\s"',;&]+\2/gu, (_match, prefix, quote) => `${prefix}${quote}[REDACTED]${quote}`, content)
  content = replace(/(\b(?:api[_-]?key|access[_-]?token|refresh[_-]?token|oauth[_-]?(?:code|token)|client[_-]?secret|session[_-]?cookie|cookie|password|secret|token)\b["']?\s*[:=]\s*)(["']?)[^\s"',;&]+\2/giu, (_match, prefix, quote) => `${prefix}${quote}[REDACTED]${quote}`, content)
  content = replace(/([?&](?:code|access_token|refresh_token|oauth_code)=)[^&\s"'<>]+/giu, (_match, prefix) => `${prefix}[REDACTED]`, content)
  content = replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/gu, '[REDACTED]', content)
  content = replace(/((?:set-)?cookie\s*:\s*)[^\r\n]+/giu, (_match, prefix) => `${prefix}[REDACTED]`, content)
  content = replace(/(\b(?:access[_-]?token|refresh[_-]?token|oauth[_-]?(?:code|token)|client[_-]?secret|session[_-]?cookie)\b\s*[:=]\s*)(["']?)[^\s"',;&]+\2/giu, (_match, prefix) => `${prefix}[REDACTED]`, content)
  content = replace(/\b(?:sk-(?:or-v1-|ant-api\d+-|proj-)?[A-Za-z0-9_-]{20,}|nvapi-[A-Za-z0-9_-]{20,})\b/gu, '[REDACTED]', content)
  content = replace(/(authorization\s*:\s*)(?:bearer\s+)?[^\s,;]+/giu, (_match, prefix) => `${prefix}[REDACTED]`, content)
  content = replace(/(\b(?:api[_-]?key|token|password|secret|github[_-]?token)\b\s*[:=]\s*)(["']?)[^\s"',;]+\2/giu, (_match, prefix) => `${prefix}[REDACTED]`, content)
  content = replace(/\b(?:gh[opusr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/gu, '[REDACTED]', content)
  content = replace(/\bbearer\s+[A-Za-z0-9._~+/-]{12,}\b/giu, 'Bearer [REDACTED]', content)
  return { content, redactions }
}

const sensitiveMetadataKey = /(?:^|[_-])(?:authorization|api[_-]?key|access[_-]?token|refresh[_-]?token|token|password|secret|github[_-]?token|(?:set[_-]?)?cookie|session[_-]?cookie|oauth[_-]?(?:code|token)|client[_-]?secret)$/iu

export function redactMetadataValue(value: unknown, key?: string): { readonly value: unknown; readonly redactions: number } {
  if (key && sensitiveMetadataKey.test(key) && value !== '[REDACTED]') return { value: '[REDACTED]', redactions: 1 }
  if (typeof value === 'string') {
    const redacted = redactContextContent(value)
    return { value: redacted.content, redactions: redacted.redactions }
  }
  if (Array.isArray(value)) {
    let redactions = 0
    const items = value.map((item) => {
      const redacted = redactMetadataValue(item)
      redactions += redacted.redactions
      return redacted.value
    })
    return { value: items, redactions }
  }
  if (value !== null && typeof value === 'object') {
    let redactions = 0
    const entries = Object.entries(value).map(([entryKey, item]) => {
      const redacted = redactMetadataValue(item, entryKey)
      redactions += redacted.redactions
      return [entryKey, redacted.value] as const
    })
    return { value: Object.fromEntries(entries), redactions }
  }
  return { value, redactions: 0 }
}

export class SourceService {
  private readonly createId: () => string
  private readonly clock: () => string

  constructor(private readonly dependencies: {
    readonly projects: { get(id: string): Project | null }
    readonly sources: SourceStore
    readonly notes: { get(id: string): Note | null }
    readonly diagrams: { get(id: string): Diagram | null }
    readonly results: { getByRun(runId: string): RunResult | null }
    readonly git: Pick<GitService, 'contextSource'>
    readonly exportDiagram: (diagram: Diagram) => string
    readonly handoffs: HandoffService
    readonly events: EventBus
    readonly artifactsRoot: string
    readonly verifyNativeSource?: (projectId: string, metadata: Readonly<Record<string,unknown>>, content?: string) => void
    readonly verifyArchiveSource?: (projectId: string, metadata: Readonly<Record<string, unknown>>, content?: string) => void
    readonly createId?: () => string
    readonly clock?: () => string
  }) {
    this.createId = dependencies.createId ?? randomUUID
    this.clock = dependencies.clock ?? (() => new Date().toISOString())
  }

  async create(input: CreateSourceInput): Promise<Source> {
    const value = createSourceInputSchema.parse(input)
    this.project(value.projectId)
    if(value.metadata['nativeMessageId']) { if(value.metadata['role']==='USER' ? value.type!=='CONVERSATION_SELECTION'||value.origin!=='conversation'||value.metadata['captureMethod']!=='LOCAL_USER_MESSAGE' : value.type!=='EXTERNAL_INTEGRATION'||value.origin!=='external'||value.locator.integrationKind!=='native-conversation')throw new Error('Native Conversation provenance requires an untrusted external Source');if(!this.dependencies.verifyNativeSource)throw new Error('Native Conversation provenance cannot be verified');this.dependencies.verifyNativeSource(value.projectId,value.metadata,value.content) }
    if (value.type === 'CAPTURED_TRANSCRIPT_SELECTION') this.verifyArchive(value.projectId, value.metadata, value.content)
    if (value.locator.path) this.assertRelativePath(value.locator.path)
    const locator = Object.fromEntries(Object.entries(value.locator).filter(([, item]) => item !== undefined)) as SourceLocator
    const identityKey = sha256(`${value.type}\n${value.origin}\n${stableJson(locator)}`)
    if (this.dependencies.sources.listByProject(value.projectId).some((source) => source.identityKey === identityKey)) throw new Error('Duplicate Source identity')
    const id = this.createId()
    const createdAt = this.clock()
    const captured = value.content === undefined ? null : redactContextContent(value.content)
    const sanitizedMetadata = redactMetadataValue(value.metadata) as { readonly value: Record<string, unknown>; readonly redactions: number }
    let payload = captured?.content ?? null
    let payloadArtifact: string | null = null
    const payloadBytes = payload === null ? null : Buffer.byteLength(payload, 'utf8')
    const payloadSha256 = payload === null ? null : sha256(payload)
    if (payload !== null && payloadBytes! > PAYLOAD_ARTIFACT_THRESHOLD) {
      payloadArtifact = `source-payloads/${value.projectId}/${id}/${payloadSha256}.txt`
      const target = this.resolveArtifact(payloadArtifact, 'source-payloads')
      await mkdir(resolve(target, '..'), { recursive: true })
      await writeFile(target, payload, 'utf8')
      payload = null
    }
    const provisional: Source = {
      id, projectId: value.projectId, type: value.type, origin: value.origin,
      identityKey,
      locator, metadata: {
        ...sanitizedMetadata.value,
        ...(captured?.redactions ? { redactionsAppliedAtCapture: captured.redactions } : {}),
        ...(sanitizedMetadata.redactions ? { metadataRedactionsApplied: sanitizedMetadata.redactions } : {}),
      },
      trust: untrustedTypes.has(value.type) || value.type === 'CONVERSATION_SELECTION' && value.metadata['captureMethod'] !== 'LOCAL_USER_MESSAGE' ? 'UNTRUSTED_DATA' : 'TRUSTED_LOCAL',
      referenceMode: capturedTypes.has(value.type) ? 'CAPTURED_REFERENCE' : 'LIVE_REFERENCE',
      selected: value.selected, payload, payloadArtifact, payloadSha256, payloadBytes,
      baselineSha256: null, baselineBytes: null, createdAt, updatedAt: createdAt,
    }
    let baselineSha256: string | null = payloadSha256
    let baselineBytes: number | null = payloadBytes
    if (payloadSha256 === null) {
      try {
        const resolved = await this.resolve(provisional)
        baselineSha256 = sha256(resolved.content)
        baselineBytes = Buffer.byteLength(resolved.content, 'utf8')
      } catch (error) {
        if (!(error instanceof SourceResolutionError && error.reasonCode === 'SOURCE_TOO_LARGE')) throw error
        const target = value.locator.path ? await this.safePath(value.projectId, value.locator.path) : null
        baselineBytes = target ? (await stat(target)).size : null
      }
    }
    const source = { ...provisional, baselineSha256, baselineBytes }
    try {
      this.dependencies.sources.insert(source)
    } catch (error) {
      if (payloadArtifact) await rm(resolve(this.resolveArtifact(payloadArtifact, 'source-payloads'), '..'), { recursive: true, force: true })
      throw error
    }
    await this.dependencies.events.publish({ type: 'SOURCE_CREATED', occurredAt: createdAt, payload: { projectId: source.projectId, sourceId: source.id, sourceType: source.type } })
    return source
  }

  list(projectId: string): Source[] {
    this.project(projectId)
    return this.dependencies.sources.listByProject(projectId).map(source=>source.type==='CONVERSATION_SELECTION'&&source.metadata['captureMethod']!=='LOCAL_USER_MESSAGE'?{...source,trust:'UNTRUSTED_DATA' as const}:source)
  }

  async setSelected(projectId: string, sourceId: string, selected: boolean): Promise<Source> {
    this.project(projectId)
    const source = this.requireSource(projectId, sourceId)
    const updated = this.dependencies.sources.setSelected(source.id, projectId, selected, this.clock())
    await this.dependencies.events.publish({ type: 'SOURCE_SELECTION_CHANGED', occurredAt: updated.updatedAt, payload: { projectId, sourceId, selected } })
    return updated
  }

  async remove(projectId: string, sourceId: string): Promise<void> {
    const source = this.requireSource(projectId, sourceId)
    if (!this.dependencies.sources.remove(sourceId, projectId)) throw new Error('Source not found in project')
    if (source.payloadArtifact) await rm(resolve(this.resolveArtifact(source.payloadArtifact, 'source-payloads'), '..'), { recursive: true, force: true })
    await this.dependencies.events.publish({ type: 'SOURCE_REMOVED', occurredAt: this.clock(), payload: { projectId, sourceId } })
  }

  async inspect(projectId: string, sourceId: string): Promise<SourceInspection> {
    const source = this.requireSource(projectId, sourceId)
    try {
      const resolved = await this.resolve(source)
      const currentSha256 = sha256(resolved.content)
      const currentBytes = Buffer.byteLength(resolved.content, 'utf8')
      const changedSinceCapture = source.baselineSha256 !== null && currentSha256 !== source.baselineSha256
      return { source, status: changedSinceCapture ? 'CHANGED' : 'AVAILABLE', currentSha256, currentBytes, changedSinceCapture, reasonCode: null }
    } catch (error) {
      const reasonCode = error instanceof SourceResolutionError ? error.reasonCode : 'SOURCE_UNAVAILABLE'
      const status = reasonCode === 'SOURCE_MISSING' ? 'MISSING' : reasonCode === 'SOURCE_TOO_LARGE' ? 'TOO_LARGE' : reasonCode === 'SOURCE_CORRUPT' ? 'CORRUPT' : 'MISSING'
      return { source, status, currentSha256: null, currentBytes: source.baselineBytes, changedSinceCapture: false, reasonCode }
    }
  }

  async compile(projectId: string, sourceIds?: readonly string[]): Promise<SourceCompilation> {
    this.project(projectId)
    const selectedIds = sourceIds ?? this.list(projectId).filter((source) => source.selected).map((source) => source.id)
    if (new Set(selectedIds).size !== selectedIds.length) throw new Error('Duplicate Source id')
    const selections: ContextSelection[] = []
    const excluded: SourceExclusion[] = []
    let totalBytes = 0
    for (const sourceId of selectedIds) {
      const source = this.requireSource(projectId, sourceId)
      try {
        const resolved = await this.resolve(source)
        const currentSha256 = sha256(resolved.content)
        const redacted = redactContextContent(resolved.content)
        const content = redacted.content
        const bytes = Buffer.byteLength(content, 'utf8')
        if (bytes > MAX_ITEM_BYTES && source.type === 'FILE') throw new SourceResolutionError('SOURCE_TOO_LARGE', `Source exceeds the 2 MB item limit: ${source.locator.path}`)
        if (totalBytes + bytes > MAX_TOTAL_BYTES) throw new SourceResolutionError('SOURCE_TOO_LARGE', 'Compiled Sources exceed the 10 MB context limit')
        totalBytes += bytes
        selections.push({
          id: source.id, type: this.contextType(source.type), ordinal: selections.length, included: true, content,
          contentSha256: sha256(content),
          source: {
            ...(source.type === 'CAPTURED_TRANSCRIPT_SELECTION' ? source.metadata : {}),
            sourceId: source.id, sourceType: source.type, origin: source.origin,
            pathOrUrl: resolved.pathOrUrl, capturedAt: source.type === 'CAPTURED_TRANSCRIPT_SELECTION' ? source.metadata['capturedAt'] : this.clock(), selectedRange: source.locator.range ?? null,
            gitRevision: resolved.revision, inclusionReason: 'USER_SELECTED', trust: source.type === 'CONVERSATION_SELECTION' && source.metadata['captureMethod'] !== 'LOCAL_USER_MESSAGE' ? 'UNTRUSTED_DATA' : source.trust,
            executable: false, referenceMode: source.referenceMode,
            changedSinceCapture: source.baselineSha256 !== null && source.baselineSha256 !== currentSha256,
            metadata: source.metadata,
            redactionsApplied: redacted.redactions + (typeof source.metadata['redactionsAppliedAtCapture'] === 'number' ? source.metadata['redactionsAppliedAtCapture'] : 0),
          },
        })
      } catch (error) {
        const reasonCode = error instanceof SourceResolutionError ? error.reasonCode : 'SOURCE_UNAVAILABLE'
        excluded.push({ sourceId: source.id, sourceType: source.type, reasonCode, message: error instanceof Error ? error.message : String(error) })
      }
    }
    return { selections, excluded }
  }

  async createSnapshotHandoff(input: Readonly<{ projectId: string; instruction: string; sourceIds: readonly string[] }>) {
    const compilation = await this.compile(input.projectId, input.sourceIds)
    if (compilation.excluded.length) throw new Error(`Cannot snapshot excluded Sources: ${compilation.excluded.map((item) => item.reasonCode).join(', ')}`)
    return this.dependencies.handoffs.create({
      projectId: input.projectId, source: { kind: 'SOURCE_COLLECTION', id: null }, destination: { kind: 'LOCAL_SNAPSHOT', id: null },
      instruction: input.instruction, context: compilation.selections,
    })
  }

  private contextType(type: SourceType): ContextSelection['type'] {
    if (type === 'DIAGRAM') return 'DIAGRAM_EXPORT'
    if (type === 'FOLDER' || type === 'WEB_SOURCE' || type === 'DOCUMENTATION_URL' || type === 'REPOSITORY_REFERENCE' || type === 'EXTERNAL_INTEGRATION') return 'FILE_REFERENCE'
    if (type === 'GIT_COMMIT') return 'GIT_STATUS'
    return type
  }

  private verifyArchive(projectId: string, metadata: Readonly<Record<string, unknown>>, content?: string): void {
    try {
      if (!this.dependencies.verifyArchiveSource) throw new Error('Archive integration unavailable')
      this.dependencies.verifyArchiveSource(projectId, metadata, content)
    } catch { throw new SourceResolutionError('SOURCE_CORRUPT', 'Referenced archive is missing or corrupt; Source cannot compile') }
  }

  private async resolve(source: Source): Promise<Resolution> {
    if(source.metadata['nativeMessageId']) { if(!this.dependencies.verifyNativeSource)throw new SourceResolutionError('SOURCE_CORRUPT','Native Conversation provenance cannot be verified');try{this.dependencies.verifyNativeSource(source.projectId,{...source.metadata,_nativePayloadSha:source.payloadSha256},source.payload??undefined)}catch{throw new SourceResolutionError('SOURCE_CORRUPT','Native Conversation Source is missing, foreign or corrupt')} }
    if (source.type === 'CAPTURED_TRANSCRIPT_SELECTION') this.verifyArchive(source.projectId, source.metadata)
    if (source.payload !== null || source.payloadArtifact) {
      const content = source.payloadArtifact ? await readFile(this.resolveArtifact(source.payloadArtifact, 'source-payloads'), 'utf8') : source.payload!
      if (source.payloadSha256 && sha256(content) !== source.payloadSha256) throw new SourceResolutionError('SOURCE_CORRUPT', `Source payload hash mismatch: ${source.id}`)
      return { content, revision: source.locator.revision ?? null, pathOrUrl: source.locator.path ?? source.locator.url ?? source.locator.reference ?? null }
    }
    if (source.type === 'FILE') {
      const target = await this.safePath(source.projectId, source.locator.path!)
      const fileStat = await stat(target)
      if (!fileStat.isFile()) throw new SourceResolutionError('SOURCE_MISSING', `Workspace file not found: ${source.locator.path}`)
      if (fileStat.size > MAX_ITEM_BYTES) throw new SourceResolutionError('SOURCE_TOO_LARGE', `Source exceeds the 2 MB item limit: ${source.locator.path}`)
      const bytes = await readFile(target)
      let content: string
      try { content = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes) }
      catch { throw new SourceResolutionError('SOURCE_CORRUPT', `Source requires UTF-8 text: ${source.locator.path}`) }
      if (content.includes('\0')) throw new SourceResolutionError('SOURCE_CORRUPT', `Source requires UTF-8 text: ${source.locator.path}`)
      if (source.locator.range) {
        const lines = content.split(/\r?\n/u)
        const { startLine, endLine } = source.locator.range
        if (startLine > lines.length) throw new SourceResolutionError('SOURCE_MISSING', `Selected range starts after end of file: ${source.locator.path}`)
        content = lines.slice(startLine - 1, Math.min(endLine, lines.length)).join('\n')
      }
      return { content, revision: null, pathOrUrl: source.locator.path! }
    }
    if (source.type === 'FOLDER') {
      const target = await this.safePath(source.projectId, source.locator.path!)
      if (!(await stat(target)).isDirectory()) throw new SourceResolutionError('SOURCE_MISSING', `Workspace folder not found: ${source.locator.path}`)
      const items: string[] = []
      const walk = async (directory: string, prefix: string, depth: number): Promise<void> => {
        if (depth > 12) throw new SourceResolutionError('SOURCE_TOO_LARGE', 'Folder Source exceeds 12 levels')
        for (const entry of (await readdir(directory, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name))) {
          if (entry.isSymbolicLink()) continue
          const path = prefix ? `${prefix}/${entry.name}` : entry.name
          items.push(`${entry.isDirectory() ? 'D' : 'F'} ${path}`)
          if (items.length > 2_000) throw new SourceResolutionError('SOURCE_TOO_LARGE', 'Folder Source exceeds 2,000 entries')
          if (entry.isDirectory()) await walk(resolve(directory, entry.name), path, depth + 1)
        }
      }
      await walk(target, '', 0)
      return { content: items.join('\n'), revision: null, pathOrUrl: source.locator.path! }
    }
    if (source.type === 'NOTE') {
      const note = this.dependencies.notes.get(source.locator.noteId!)
      if (!note || note.projectId !== source.projectId) throw new SourceResolutionError('SOURCE_MISSING', `Note Source is missing: ${source.locator.noteId}`)
      return { content: note.markdown, revision: `note-v${note.version}`, pathOrUrl: note.id }
    }
    if (source.type === 'DIAGRAM') {
      const diagram = this.dependencies.diagrams.get(source.locator.diagramId!)
      if (!diagram || diagram.projectId !== source.projectId) throw new SourceResolutionError('SOURCE_MISSING', `Diagram Source is missing: ${source.locator.diagramId}`)
      return { content: this.dependencies.exportDiagram(diagram), revision: `diagram-v${diagram.version}`, pathOrUrl: diagram.id }
    }
    if (source.type === 'RUN_RESULT') {
      const result = this.dependencies.results.getByRun(source.locator.runId!)
      if (!result) throw new SourceResolutionError('SOURCE_MISSING', `Run result Source is missing: ${source.locator.runId}`)
      return { content: stableJson(result), revision: result.createdAt, pathOrUrl: result.runId }
    }
    if (source.type === 'GIT_STATUS' || source.type === 'GIT_DIFF' || source.type === 'GIT_COMMIT') {
      try {
        const result = await this.dependencies.git.contextSource(this.project(source.projectId).workspacePath, source.type, source.locator.revision)
        return { ...result, pathOrUrl: source.locator.revision ?? '.' }
      } catch (error) { throw new SourceResolutionError('SOURCE_MISSING', error instanceof Error ? error.message : String(error)) }
    }
    if (source.type === 'DOCUMENTATION_URL') return { content: source.locator.url!, revision: null, pathOrUrl: source.locator.url! }
    if (source.type === 'REPOSITORY_REFERENCE') return { content: source.locator.reference!, revision: source.locator.revision ?? null, pathOrUrl: source.locator.reference! }
    throw new SourceResolutionError('SOURCE_MISSING', `Source content is unavailable: ${source.id}`)
  }

  private project(projectId: string): Project {
    const project = this.dependencies.projects.get(projectId)
    if (!project) throw new Error(`Project not found: ${projectId}`)
    return project
  }

  private requireSource(projectId: string, sourceId: string): Source {
    const source = this.dependencies.sources.get(sourceId)
    if (!source || source.projectId !== projectId) throw new Error('Source not found in project')
    return source
  }

  private assertRelativePath(path: string): void {
    if (isAbsolute(path) || path.includes('\\') || path.includes(':') || path.includes('\0') || path.split('/').some((part) => !part || part === '.' || part === '..')) {
      throw new Error(`Source path is outside the project workspace: ${path}`)
    }
  }

  private async safePath(projectId: string, path: string): Promise<string> {
    this.assertRelativePath(path)
    const root = await realpath(this.project(projectId).workspacePath)
    let target: string
    try { target = await realpath(resolve(root, ...path.split('/'))) }
    catch { throw new SourceResolutionError('SOURCE_MISSING', `Workspace Source is missing: ${path}`) }
    const comparableRoot = process.platform === 'win32' ? root.toLowerCase() : root
    const comparableTarget = process.platform === 'win32' ? target.toLowerCase() : target
    if (comparableTarget !== comparableRoot && !comparableTarget.startsWith(`${comparableRoot}${sep}`)) throw new Error(`Source symlink is outside the project workspace: ${path}`)
    const targetStat = await lstat(target)
    if (!targetStat.isFile() && !targetStat.isDirectory()) throw new SourceResolutionError('SOURCE_MISSING', `Unsupported workspace Source: ${path}`)
    return target
  }

  private resolveArtifact(artifact: string, prefix: 'source-payloads'): string {
    const pattern = new RegExp(`^${prefix}/[A-Za-z0-9_-]+/[A-Za-z0-9_-]+/[a-f0-9]{64}\\.txt$`, 'u')
    if (!pattern.test(artifact)) throw new Error('Invalid Source artifact reference')
    const root = resolve(this.dependencies.artifactsRoot)
    const target = resolve(root, ...artifact.split('/'))
    const comparableRoot = process.platform === 'win32' ? root.toLowerCase() : root
    const comparableTarget = process.platform === 'win32' ? target.toLowerCase() : target
    if (!comparableTarget.startsWith(`${comparableRoot}${sep}`)) throw new Error('Source artifact is outside artifact storage')
    return target
  }
}

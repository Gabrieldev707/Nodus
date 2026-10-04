import { createHash, randomUUID } from 'node:crypto'
import { archiveCaptureSchema, archiveQuerySchema, archiveScopeSchema, archiveSelectionSchema, capturePolicySchema, type ArchiveCaptureInput, type ArchiveCaptureResult, type ArchiveEntryView, type ArchiveQuery, type ArchiveSelectionInput, type CapturedTranscript } from '@nodus/domain'
import type { ArchiveRepository } from '@nodus/persistence'
import { ContextService, redactContextContent, type HandoffService, type SourceService } from '@nodus/orchestration'

const hash = (text: string) => createHash('sha256').update(text,'utf8').digest('hex')
export const canonicalTranscript = (text: string) => text.replace(/\r\n?/g,'\n')
function immutableRecord(entry: CapturedTranscript): string {
  const { pinned: _pin, metadataVersion: _version, recordHash: _hash, ...immutable } = entry
  void _pin; void _version; void _hash
  return JSON.stringify(Object.fromEntries(Object.entries(immutable).sort(([a],[b]) => a.localeCompare(b))))
}
export class ArchiveService {
  constructor(private readonly dependencies: {
    store: ArchiveRepository; projects: { get(id: string): unknown }; nodes: { get(id: string): { projectId: string; type: string } | null };
    sources: SourceService; handoffs: HandoffService; clock?: () => string;
  }) {}
  policy() { return this.dependencies.store.policy() }
  setPolicy(value: unknown) { const policy = capturePolicySchema.parse(value); this.dependencies.store.setPolicy(policy); return policy }
  private project(id: string) { if (!this.dependencies.projects.get(id)) throw new Error('Archive project not found') }
  capture(input: ArchiveCaptureInput): ArchiveCaptureResult {
    const value = archiveCaptureSchema.parse(input); this.project(value.projectId)
    const expected = { CHATGPT_WEB: 'chatgpt', CLAUDE_WEB: 'claude', GEMINI_WEB: 'gemini' } as const
    const provider = expected[value.sourceKind as keyof typeof expected] ?? null
    if (value.sourceKind === 'CODEX_CLI' || value.sourceKind === 'CLAUDE_CODE' || value.sourceKind === 'TERMINAL') throw new Error('Automatic/official CLI capture is not supported; explicitly import as Manual import')
    if (value.providerId !== provider && value.sourceKind !== 'MANUAL_IMPORT') throw new Error('Archive provider label does not match capture source')
    if (value.captureMethod === 'EXPLICIT_TEXT_IMPORT' && value.sourceKind !== 'MANUAL_IMPORT') throw new Error('Text file imports are Manual import, not verified provider history')
    if (value.originNodeId) {
      const node = this.dependencies.nodes.get(value.originNodeId)
      if (!node || node.projectId !== value.projectId || node.type !== 'CONVERSATION') throw new Error('Archive origin Conversation node not found in project')
    }
    const content = canonicalTranscript(value.content)
    if (!content.trim() || content.includes('\0') || /[\uD800-\uDFFF]/u.test(content) || Buffer.byteLength(content,'utf8') > 2_000_000) throw new Error('Choose nonempty UTF-8 transcript text up to 2 MB')
    const prior = this.dependencies.store.byRequest(value.requestId)
    if (prior) {
      if (prior.entry.projectId !== value.projectId || prior.entry.contentHash !== hash(content) || prior.entry.sourceKind !== value.sourceKind || prior.entry.title !== value.title || prior.entry.providerId !== value.providerId || prior.entry.originNodeId !== value.originNodeId || prior.entry.captureMethod !== value.captureMethod) throw new Error('Capture request identity already finalized with different content or provenance')
      const read = this.read({ projectId: value.projectId, archiveId: prior.entry.id }); if (read.integrity !== 'VERIFIED') throw new Error('Archive integrity failed')
      return { status: 'CAPTURED', entry: read.entry }
    }
    if (value.mode === 'ELIGIBLE_LOCAL_EVENT') {
      if (!value.originNodeId || value.captureMethod !== 'EXPLICIT_USER_PASTE') throw new Error('Eligible local event requires an explicit Conversation capture')
      const policy = this.policy()
      if (policy === 'OFF' || value.decision === false) return { status: 'NOT_ARCHIVED' }
      if (policy === 'ASK' && value.decision !== true) return { status: 'ASK_REQUIRED' }
    }
    const entry: CapturedTranscript = {
      id: randomUUID(), requestId: value.requestId, projectId: value.projectId, title: value.title,
      sourceKind: value.sourceKind, providerId: value.providerId, originNodeId: value.originNodeId,
      capturedAt: this.dependencies.clock?.() ?? new Date().toISOString(), version: 1, metadataVersion: 1, pinned: false,
      contentHash: hash(content), recordHash: '', contentLength: content.length, contentBytes: Buffer.byteLength(content,'utf8'),
      captureMethod: value.captureMethod, authentication: 'UNKNOWN', remoteSessionId: null, officialRemoteSessionIdStatus: 'UNAVAILABLE', remoteHistorySynced: false,
    }
    const finalized = { ...entry, recordHash: hash(immutableRecord(entry)) }
    this.dependencies.store.insert(finalized,content)
    return { status: 'CAPTURED', entry: finalized }
  }
  list(input: ArchiveQuery = {}) { const value = archiveQuerySchema.parse(input); if (value.projectId) this.project(value.projectId); return this.dependencies.store.list(value) }
  read(input: { projectId: string; archiveId: string }): ArchiveEntryView {
    const value = archiveScopeSchema.parse(input); this.project(value.projectId)
    const stored = this.dependencies.store.get(value.archiveId)
    if (!stored || stored.entry.projectId !== value.projectId) throw new Error('Archive entry missing in project')
    const { entry, content } = stored
    const valid = hash(content) === entry.contentHash && hash(immutableRecord(entry)) === entry.recordHash && content.length === entry.contentLength && Buffer.byteLength(content,'utf8') === entry.contentBytes
    return { entry, content, integrity: valid ? 'VERIFIED' : 'CORRUPT' }
  }
  pin(input: { projectId: string; archiveId: string }, pinned: boolean) {
    this.read(input); this.dependencies.store.pin(input.archiveId,pinned,this.dependencies.clock?.() ?? new Date().toISOString()); return this.read(input).entry
  }
  selection(input: ArchiveSelectionInput) {
    const value = archiveSelectionSchema.parse(input); const read = this.read({ projectId: value.projectId, archiveId: value.archiveId })
    if (read.integrity !== 'VERIFIED') throw new Error('Archive integrity failed; historical content cannot compile')
    const range = value.range ?? { start: 0, end: read.content.length }
    if (range.end > read.content.length) throw new Error('Historical selection is outside transcript')
    const splitsSurrogate = (offset: number) => offset > 0 && /[\uD800-\uDBFF]/.test(read.content[offset-1]!) && /[\uDC00-\uDFFF]/.test(read.content[offset] ?? '')
    if (splitsSurrogate(range.start) || splitsSurrogate(range.end)) throw new Error('Selection must not split a Unicode character')
    const content = read.content.slice(range.start,range.end)
    const { entry } = read
    return { id: `${entry.id}:${range.start}:${range.end}`, type: 'CAPTURED_TRANSCRIPT_SELECTION' as const, ordinal: 0, included: true, content,
      source: { archiveId: entry.id, archiveVersion: entry.version, contentHash: entry.contentHash, selectionHash: hash(content),
        range: { ...range, unit: 'UTF16_CODE_UNITS', endExclusive: true }, sourceKind: entry.sourceKind, captureMethod: entry.captureMethod,
        projectId: entry.projectId, capturedAt: entry.capturedAt, sourceType: 'CAPTURED_TRANSCRIPT_SELECTION', origin: 'archive', trust: 'UNTRUSTED_DATA', remoteSessionId: null, officialRemoteSessionIdStatus: 'UNAVAILABLE' },
    }
  }
  continuation(input: ArchiveSelectionInput) {
    const value = archiveSelectionSchema.parse(input); const selection = this.selection(value)
    // Existing context security redaction applies on derivation; the immutable archive stays exact.
    const sanitized = redactContextContent(selection.content)
    return new ContextService().compile([
      { ...selection, content: sanitized.content, source: { ...selection.source, derivedContentHash: hash(sanitized.content), redactionsApplied: sanitized.redactions } },
      ...(value.instruction ? [{ id: 'history-instruction', type: 'USER_INSTRUCTION' as const, ordinal: 1, included: true, content: value.instruction, source: { origin: 'user', inclusionReason: 'EXPLICIT_INSTRUCTION' } }] : []),
    ])
  }
  async useAsSource(input: ArchiveSelectionInput) {
    const value = archiveSelectionSchema.parse(input); const selection = this.selection(value)
    return this.dependencies.sources.create({ projectId: value.projectId, type: 'CAPTURED_TRANSCRIPT_SELECTION', origin: 'archive', locator: { reference: selection.id }, metadata: selection.source, content: selection.content, selected: true })
  }
  async handoff(input: ArchiveSelectionInput) {
    const value = archiveSelectionSchema.parse(input); const snapshot = this.continuation(value)
    return this.dependencies.handoffs.create({ projectId: value.projectId, source: { kind: 'SOURCE_COLLECTION', id: null }, destination: { kind: 'LOCAL_SNAPSHOT', id: null }, instruction: value.instruction, context: snapshot.items.map(item => ({ ...item, included: true })) })
  }
  verifySource(projectId: string, metadata: Readonly<Record<string, unknown>>, content?: string): void {
    if (typeof metadata['archiveId'] !== 'string') throw new Error('Archive provenance missing')
    const read = this.read({ projectId, archiveId: metadata['archiveId'] })
    if (read.integrity !== 'VERIFIED' || read.entry.contentHash !== metadata['contentHash'] || read.entry.version !== metadata['archiveVersion']) throw new Error('Archive integrity/provenance failed')
    const range = metadata['range'] as { start: number; end: number } | undefined
    const selected = this.selection({ projectId, archiveId: read.entry.id, range: range ? { start: range.start, end: range.end } : null })
    for (const [key, expected] of Object.entries(selected.source)) { if (JSON.stringify(metadata[key]) !== JSON.stringify(expected)) throw new Error('Archive capture provenance field mismatch') }
    if (content !== undefined && redactContextContent(content).content !== redactContextContent(selected.content).content) throw new Error('Archive Source content does not match selected history')
    if (selected.source.selectionHash !== metadata['selectionHash']) throw new Error('Archive selection provenance failed')
  }
}

import type { ArchiveQuery, CapturedTranscript, CapturePolicy } from '@nodus/domain'
import type { NodusDatabase } from './database.js'

export class ArchiveRepository {
  constructor(private readonly database: NodusDatabase) {}
  policy(): CapturePolicy { return (this.database.sqlite.prepare('SELECT policy FROM archive_capture_policy WHERE id=1').get() as { policy: CapturePolicy }).policy }
  setPolicy(policy: CapturePolicy): void { this.database.sqlite.prepare('UPDATE archive_capture_policy SET policy=? WHERE id=1').run(policy) }
  private entry(row: Record<string, unknown>): CapturedTranscript {
    return { ...JSON.parse(String(row['record'])) as CapturedTranscript, pinned: Boolean(row['pinned']), metadataVersion: Number(row['metadata_version']) }
  }
  get(id: string): { entry: CapturedTranscript; content: string } | null {
    const row = this.database.sqlite.prepare('SELECT record,pinned,metadata_version,content FROM conversation_archive WHERE id=?').get(id)
    return row ? { entry: this.entry(row), content: String(row['content']) } : null
  }
  byRequest(requestId: string): { entry: CapturedTranscript; content: string } | null {
    const row = this.database.sqlite.prepare('SELECT record,pinned,metadata_version,content FROM conversation_archive WHERE request_id=?').get(requestId)
    return row ? { entry: this.entry(row), content: String(row['content']) } : null
  }
  insert(entry: CapturedTranscript, content: string): void {
    this.database.sqlite.prepare('INSERT INTO conversation_archive(id,request_id,project_id,title,source_kind,provider_id,captured_at,content,record) VALUES (?,?,?,?,?,?,?,?,?)').run(entry.id,entry.requestId,entry.projectId,entry.title,entry.sourceKind,entry.providerId,entry.capturedAt,content,JSON.stringify(entry))
  }
  list(input: ArchiveQuery & { query: string; offset: number; limit: number; pinnedOnly: boolean }): CapturedTranscript[] {
    const where: string[] = []; const values: (string | number)[] = []
    if (input.projectId) { where.push('project_id=?'); values.push(input.projectId) }
    if (input.sourceKind) { where.push('source_kind=?'); values.push(input.sourceKind) }
    if (input.providerId) { where.push(input.providerId === 'local' ? 'provider_id IS NULL' : 'provider_id=?'); if (input.providerId !== 'local') values.push(input.providerId) }
    if (input.pinnedOnly) where.push('pinned=1')
    // Literal, deterministic local search. No wildcard language, ranking, JS content cache or embeddings.
    if (input.query) { where.push("instr(lower(title || char(10) || content || char(10) || source_kind || char(10) || coalesce(provider_id,'local')),lower(?))>0"); values.push(input.query) }
    return this.database.sqlite.prepare(`SELECT record,pinned,metadata_version FROM conversation_archive${where.length ? ` WHERE ${where.join(' AND ')}` : ''} ORDER BY captured_at DESC,id DESC LIMIT ? OFFSET ?`).all(...values,input.limit,input.offset).map(row => this.entry(row))
  }
  pin(id: string, pinned: boolean, changedAt: string): void {
    this.database.sqlite.exec('BEGIN IMMEDIATE')
    try {
      this.database.sqlite.prepare('UPDATE conversation_archive SET pinned=?,metadata_version=metadata_version+1 WHERE id=? AND pinned<>?').run(Number(pinned),id,Number(pinned))
      this.database.sqlite.prepare('INSERT OR IGNORE INTO archive_metadata_audit SELECT id,metadata_version,pinned,? FROM conversation_archive WHERE id=?').run(changedAt,id)
      this.database.sqlite.exec('COMMIT')
    } catch (error) { this.database.sqlite.exec('ROLLBACK'); throw error }
  }
}

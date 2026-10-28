import { blueprintSchema, builderDraftSchema, pathSchema, type Blueprint, type BuilderDraft, type LibraryPath } from '@nodus/domain'
import type { NodusDatabase } from './database.js'

/** Versioned definitions retain snapshots referenced by old Paths. Contains no account secrets. */
export class LibraryRepository {
  constructor(private readonly database: NodusDatabase) {}
  definitions(): Blueprint[] {
    return this.database.sqlite.prepare('SELECT record FROM library_blueprints WHERE deleted=0 ORDER BY id,version').all().map(row => blueprintSchema.parse(JSON.parse(String(row['record']))))
  }
  definition(id: string, version: number): Blueprint | null {
    const row = this.database.sqlite.prepare('SELECT record FROM library_blueprints WHERE id=? AND version=?').get(id, version)
    return row ? blueprintSchema.parse(JSON.parse(String(row['record']))) : null
  }
  latestVersion(id: string): number { const row = this.database.sqlite.prepare('SELECT MAX(version) AS version FROM library_blueprints WHERE id=?').get(id); return Number(row?.['version'] ?? 0) }
  saveDefinition(value: Blueprint): void {
    const parsed = blueprintSchema.parse(value)
    this.database.sqlite.prepare('INSERT INTO library_blueprints(id,version,record,deleted) VALUES(?,?,?,0)').run(parsed.id, parsed.version, JSON.stringify(parsed))
  }
  deleteDefinition(id: string): void { this.database.sqlite.prepare('UPDATE library_blueprints SET deleted=1 WHERE id=?').run(id) }
  favorites(): string[] { return this.database.sqlite.prepare('SELECT blueprint_id FROM library_favorites ORDER BY blueprint_id').all().map(row => String(row['blueprint_id'])) }
  favorite(id: string, enabled: boolean): void {
    if (enabled) this.database.sqlite.prepare('INSERT OR IGNORE INTO library_favorites(blueprint_id) VALUES(?)').run(id)
    else this.database.sqlite.prepare('DELETE FROM library_favorites WHERE blueprint_id=?').run(id)
  }
  paths(projectId: string): LibraryPath[] { return this.database.sqlite.prepare('SELECT record FROM library_paths WHERE project_id=? ORDER BY created_at,id').all(projectId).map(row => pathSchema.parse(JSON.parse(String(row['record'])))) }
  path(id: string): LibraryPath | null { const row = this.database.sqlite.prepare('SELECT record FROM library_paths WHERE id=?').get(id); return row ? pathSchema.parse(JSON.parse(String(row['record']))) : null }
  savePath(value: LibraryPath): void { const parsed = pathSchema.parse(value); this.database.sqlite.prepare('INSERT INTO library_paths(id,project_id,created_at,record) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET record=excluded.record').run(parsed.id, parsed.projectId, parsed.createdAt, JSON.stringify(parsed)) }
  draft(id: string): BuilderDraft | null { const row = this.database.sqlite.prepare('SELECT record FROM library_drafts WHERE id=?').get(id); return row ? builderDraftSchema.parse(JSON.parse(String(row['record']))) : null }
  drafts(projectId: string): BuilderDraft[] { return this.database.sqlite.prepare("SELECT record FROM library_drafts WHERE project_id=? ORDER BY updated_at DESC,id").all(projectId).map(row => builderDraftSchema.parse(JSON.parse(String(row['record'])))) }
  saveDraft(value: BuilderDraft): void { const parsed = builderDraftSchema.parse(value); this.database.sqlite.prepare('INSERT INTO library_drafts(id,project_id,updated_at,record) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET record=excluded.record,updated_at=excluded.updated_at').run(parsed.id, parsed.projectId, parsed.updatedAt, JSON.stringify(parsed)) }
  discardDraft(id: string): void { this.database.sqlite.prepare("DELETE FROM library_drafts WHERE id=? AND json_extract(record,'$.status')='DRAFT'").run(id) }
}

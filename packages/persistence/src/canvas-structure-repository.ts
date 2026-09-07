import { eq } from 'drizzle-orm'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { canvasDocumentSchema, type CanvasDocument, type CanvasStructure } from '@nodus/domain'
import type { NodusOrm } from './database.js'
import { projects } from './schema.js'
const documents = sqliteTable('canvas_documents', { projectId: text('project_id').primaryKey().references(() => projects.id), version: integer('version').notNull(), structure: text('structure', { mode: 'json' }).$type<CanvasStructure>().notNull(), updatedAt: text('updated_at').notNull() })
export class CanvasStructureRepository {
  constructor(private readonly db: NodusOrm) {}
  transaction(action: () => CanvasDocument): CanvasDocument { return this.db.transaction(action) }
  get(projectId: string): CanvasDocument | null { const row = this.db.select().from(documents).where(eq(documents.projectId, projectId)).get(); return row ? canvasDocumentSchema.parse(row) : null }
  save(value: CanvasDocument): void { this.db.insert(documents).values(canvasDocumentSchema.parse(value)).onConflictDoUpdate({ target: documents.projectId, set: value }).run() }
}

import { eq } from 'drizzle-orm'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { canvasDocumentSchema, type CanvasDocument, type CanvasStructure } from '@nodus/domain'
import type { NodusOrm } from './database.js'
import { projects } from './schema.js'
export const canvasDocuments = sqliteTable('canvas_documents', { projectId: text('project_id').primaryKey().references(() => projects.id), version: integer('version').notNull(), structure: text('structure', { mode: 'json' }).$type<CanvasStructure>().notNull(), updatedAt: text('updated_at').notNull() })
export class CanvasStructureRepository {
  constructor(private readonly db: NodusOrm) {}
  transaction<T>(action: () => T): T { return this.db.transaction((): unknown => action()) as T }
  get(projectId: string): CanvasDocument | null { const row = this.db.select().from(canvasDocuments).where(eq(canvasDocuments.projectId, projectId)).get(); return row ? canvasDocumentSchema.parse(row) : null }
  save(value: CanvasDocument): void { this.db.insert(canvasDocuments).values(canvasDocumentSchema.parse(value)).onConflictDoUpdate({ target: canvasDocuments.projectId, set: value }).run() }
}

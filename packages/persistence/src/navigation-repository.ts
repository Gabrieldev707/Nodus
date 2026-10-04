import { and, count, desc, eq, notInArray } from 'drizzle-orm'
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { defaultNavigationPreferences, navigationPreferencesSchema, workSessionSchema, type NavigationPreferences, type WorkSession, type WorkSessionSummary } from '@nodus/domain'
import type { NodusOrm } from './database.js'
import { projects } from './schema.js'

export const workSessions = sqliteTable('work_sessions', {
  id: text('id').primaryKey(), projectId: text('project_id').notNull().references(() => projects.id),
  title: text('title').notNull(), pinned: integer('pinned', { mode: 'boolean' }).notNull(), version: integer('version').notNull(),
  visual: text('visual', { mode: 'json' }).$type<WorkSession['visual']>().notNull(),
  runIds: text('run_ids', { mode: 'json' }).$type<string[]>().notNull(), handoffIds: text('handoff_ids', { mode: 'json' }).$type<string[]>().notNull(),
  createdAt: text('created_at').notNull(), updatedAt: text('updated_at').notNull(), lastOpenedAt: text('last_opened_at').notNull(),
})
export const navigationState = sqliteTable('navigation_state', { id: integer('id').primaryKey(), value: text('value', { mode: 'json' }).$type<NavigationPreferences>().notNull() })
const hiddenProjects = sqliteTable('hidden_projects', { projectId: text('project_id').primaryKey().references(() => projects.id) })

export class NavigationRepository {
  constructor(private readonly db: NodusOrm) {}
  transaction(action: () => void): void { this.db.transaction(action) }
  get(id: string): WorkSession | null { const row = this.db.select().from(workSessions).where(eq(workSessions.id, id)).get(); return row ? workSessionSchema.parse(row) : null }
  insert(value: WorkSession): void { this.db.insert(workSessions).values(workSessionSchema.parse(value)).run() }
  update(value: WorkSession, expectedVersion: number): void {
    const result = this.db.update(workSessions).set(workSessionSchema.parse(value)).where(and(eq(workSessions.id, value.id), eq(workSessions.version, expectedVersion))).run()
    if (!result.changes) throw new Error('Session version conflict; reload before saving')
  }
  summaries(): WorkSessionSummary[] {
    return this.db.select({ id: workSessions.id, projectId: workSessions.projectId, title: workSessions.title, pinned: workSessions.pinned, version: workSessions.version, createdAt: workSessions.createdAt, updatedAt: workSessions.updatedAt, lastOpenedAt: workSessions.lastOpenedAt }).from(workSessions).where(notInArray(workSessions.projectId, this.db.select({ id: hiddenProjects.projectId }).from(hiddenProjects))).orderBy(desc(workSessions.pinned), desc(workSessions.lastOpenedAt), desc(workSessions.id)).limit(200).all()
  }
  pinCount(): number { return this.db.select({ total: count() }).from(workSessions).where(eq(workSessions.pinned, true)).get()!.total }
  latest(projectId: string): string | null { return this.db.select({ id: workSessions.id }).from(workSessions).where(eq(workSessions.projectId, projectId)).orderBy(desc(workSessions.lastOpenedAt), desc(workSessions.id)).limit(1).get()?.id ?? null }
  forEntity(projectId: string, input: Readonly<{ runId: string | null; handoffId: string | null }>): string | null {
    return this.db.select().from(workSessions).where(eq(workSessions.projectId, projectId)).orderBy(desc(workSessions.lastOpenedAt), desc(workSessions.id)).all()
      .find(session => input.runId && session.runIds.includes(input.runId) || input.handoffId && session.handoffIds.includes(input.handoffId))?.id ?? null
  }
  preferences(): NavigationPreferences {
    try {
      const row = this.db.select().from(navigationState).where(eq(navigationState.id, 1)).get()
      const parsed = navigationPreferencesSchema.safeParse(row?.value)
      return parsed.success ? parsed.data : defaultNavigationPreferences()
    } catch (error) {
      if (error instanceof SyntaxError) return defaultNavigationPreferences()
      throw error
    }
  }
  savePreferences(value: NavigationPreferences): void { this.db.insert(navigationState).values({ id: 1, value: navigationPreferencesSchema.parse(value) }).onConflictDoUpdate({ target: navigationState.id, set: { value } }).run() }
  hidden(): string[] { return this.db.select().from(hiddenProjects).all().map(row => row.projectId) }
  hide(projectId: string): void { this.db.insert(hiddenProjects).values({ projectId }).onConflictDoNothing().run() }
  show(projectId: string): void { this.db.delete(hiddenProjects).where(eq(hiddenProjects.projectId, projectId)).run() }
}

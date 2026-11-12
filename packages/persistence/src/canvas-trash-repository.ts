import type { DatabaseSync } from 'node:sqlite'

/** Retained history is never implicitly deleted with a Canvas block. */
export class CanvasTrashRepository {
  constructor(private readonly db: DatabaseSync) {}
  isPurged(id: string): boolean { return Boolean(this.db.prepare('SELECT 1 FROM purged_canvas_nodes WHERE id=?').get(id)) }
  blocker(projectId: string, nodeId: string): 'REFERENCED' | 'HISTORY' | null {
    const exists = (sql: string, ...values: string[]) => Boolean(this.db.prepare(sql).get(...values))
    if (exists('SELECT 1 FROM bundle_references WHERE project_id=? AND node_id=? LIMIT 1', projectId, nodeId)) return 'REFERENCED'
    if (exists('SELECT 1 FROM permission_requests WHERE project_id=? AND node_id=? LIMIT 1', projectId, nodeId)) return 'HISTORY'
    if (exists('SELECT 1 FROM library_paths WHERE project_id=? AND instr(record,?)>0 LIMIT 1', projectId, nodeId)) return 'REFERENCED'
    const identities = [nodeId, ...this.db.prepare('SELECT id FROM notes WHERE project_id=? AND node_id=? UNION ALL SELECT id FROM diagrams WHERE project_id=? AND node_id=?').all(projectId, nodeId, projectId, nodeId).map(row => String(row['id']))]
    for (const identity of identities) {
      if (exists('SELECT 1 FROM sources WHERE project_id=? AND (instr(locator,?)>0 OR instr(metadata,?)>0) LIMIT 1', projectId, identity, identity)) return 'REFERENCED'
      if (exists('SELECT 1 FROM handoffs WHERE project_id=? AND (instr(source,?)>0 OR instr(destination,?)>0) LIMIT 1', projectId, identity, identity)) return 'HISTORY'
      if (exists('SELECT 1 FROM handoff_context_items c JOIN handoffs h ON h.id=c.handoff_id WHERE h.project_id=? AND instr(c.source,?)>0 LIMIT 1', projectId, identity)) return 'HISTORY'
      if (exists('SELECT 1 FROM conversation_archive WHERE project_id=? AND instr(record,?)>0 LIMIT 1', projectId, identity)) return 'HISTORY'
    }
    for (const table of ['terminal_sessions', 'browser_sessions', 'conversation_sessions', 'native_conversation_messages']) {
      if (exists(`SELECT 1 FROM ${table} WHERE project_id=? AND node_id=? LIMIT 1`, projectId, nodeId)) return 'HISTORY'
    }
    if (exists('SELECT 1 FROM executable_checklist_items WHERE project_id=? AND note_id IN (SELECT id FROM notes WHERE node_id=?) AND (run_id IS NOT NULL OR handoff_id IS NOT NULL) LIMIT 1', projectId, nodeId)) return 'HISTORY'
    return null
  }
  purge(projectId: string, nodeId: string, at: string, assertHiddenAndStopped: () => void): void {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      assertHiddenAndStopped()
      if (this.blocker(projectId, nodeId)) throw new Error('TRASH_REFERENCED')
      this.db.prepare('DELETE FROM native_conversation_selection WHERE project_id=? AND node_id=?').run(projectId, nodeId)
      this.db.prepare('DELETE FROM native_conversations WHERE project_id=? AND node_id=?').run(projectId, nodeId)
      this.db.prepare('DELETE FROM notes WHERE project_id=? AND node_id=?').run(projectId, nodeId)
      this.db.prepare('DELETE FROM diagrams WHERE project_id=? AND node_id=?').run(projectId, nodeId)
      const result = this.db.prepare('DELETE FROM nodes WHERE project_id=? AND id=?').run(projectId, nodeId)
      if (Number(result.changes) !== 1) throw new Error('TRASH_NODE_NOT_FOUND')
      this.db.prepare('INSERT INTO purged_canvas_nodes(id,project_id,purged_at) VALUES(?,?,?)').run(nodeId, projectId, at)
      this.db.exec('COMMIT')
    } catch (error) { this.db.exec('ROLLBACK'); throw error }
  }
}

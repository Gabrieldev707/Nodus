import { describe, expect, it } from 'vitest'
import { openNodusDatabase } from './database.js'
import { migrate } from './migrations.js'

describe('EV15-C nondestructive archive migration', () => {
  it('migrates an EV15-B-shaped schema without changing existing project data or prior migration identities', () => {
    const database = openNodusDatabase(':memory:')
    try {
      migrate(database)
      database.sqlite.exec("DROP TRIGGER conversation_archive_immutable; DROP TABLE conversation_archive; DROP TABLE archive_metadata_audit; DROP TABLE archive_capture_policy; DELETE FROM schema_migrations WHERE id='0011_ev15_conversation_archive';")
      const prior = database.sqlite.prepare('SELECT * FROM schema_migrations ORDER BY id').all()
      database.sqlite.exec("INSERT INTO projects(id,name,workspace_path,repository,created_at,updated_at) VALUES ('existing-project','EV15-B retained','C:/fixture',NULL,'2026-10-04','2026-10-04')")
      const project = database.sqlite.prepare('SELECT * FROM projects').all()
      migrate(database); migrate(database)
      expect(database.sqlite.prepare('SELECT * FROM projects').all()).toEqual(project)
      expect(database.sqlite.prepare("SELECT * FROM schema_migrations WHERE id<>'0011_ev15_conversation_archive' ORDER BY id").all()).toEqual(prior)
      expect(database.sqlite.prepare('SELECT policy FROM archive_capture_policy').get()).toEqual({ policy: 'OFF' })
    } finally { database.close() }
  })
  it('rolls back only the new migration transaction when conflicting schema causes failure', () => {
    const database = openNodusDatabase(':memory:')
    try {
      migrate(database)
      database.sqlite.exec("DROP TRIGGER conversation_archive_immutable; DROP TABLE conversation_archive; DROP TABLE archive_metadata_audit; DROP TABLE archive_capture_policy; DELETE FROM schema_migrations WHERE id='0011_ev15_conversation_archive'; CREATE TABLE archive_capture_policy (existing TEXT);")
      expect(() => migrate(database)).toThrow()
      expect(database.sqlite.prepare("SELECT name FROM sqlite_master WHERE name='conversation_archive'").get()).toBeUndefined()
      expect(database.sqlite.prepare("SELECT id FROM schema_migrations WHERE id='0011_ev15_conversation_archive'").get()).toBeUndefined()
      database.sqlite.exec('DROP TABLE archive_capture_policy'); migrate(database)
      expect(database.sqlite.prepare('SELECT policy FROM archive_capture_policy').get()).toEqual({ policy: 'OFF' })
    } finally { database.close() }
  })
})

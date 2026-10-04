import { describe, expect, it } from 'vitest'
import { mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { defaultNavigationPreferences, defaultNotificationPreferences } from '@nodus/domain'
import { openNodusDatabase } from './database.js'
import { migrate } from './migrations.js'
import { NavigationRepository } from './navigation-repository.js'
import { NotificationRepository } from './repositories.js'

describe('EV15-E settings and migration safety', () => {
  it('fails closed on corrupt SQLite without erasing it or retaining a file lock', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nodus-ev15e-corrupt-')), file = join(root, 'state.sqlite'), content = new Uint8Array([0, 255, 3, 4, 5])
    try {
      await writeFile(file, content)
      expect(() => openNodusDatabase(file)).toThrow(/database/i)
      expect(await readFile(file)).toEqual(Buffer.from(content))
      await rename(file, join(root, 'preserved-corrupt.sqlite'))
    } finally { await rm(root, { recursive: true, force: true }) }
  })
  it.each(['{}', '{"density":"invalid"}', 'not-json'])('recovers invalid stored settings %s without erasing the original record', value => {
    const database = openNodusDatabase(':memory:'); migrate(database)
    try {
      database.sqlite.prepare('INSERT INTO navigation_state(id,value) VALUES(1,?)').run(value)
      database.sqlite.prepare('INSERT INTO notification_settings(scope_key,project_id,value,updated_at) VALUES(\'GLOBAL\',null,?,?)').run(value, new Date().toISOString())
      expect(new NavigationRepository(database.db).preferences()).toEqual(defaultNavigationPreferences())
      expect(new NotificationRepository(database.db).globalPreferences()).toEqual(defaultNotificationPreferences())
      expect(database.sqlite.prepare('SELECT value FROM navigation_state').get()?.['value']).toBe(value)
    } finally { database.close() }
  })
  it('applies the fresh migration inventory idempotently without changing stored records', () => {
    const database = openNodusDatabase(':memory:'); migrate(database)
    try {
      const before = database.sqlite.prepare('SELECT * FROM schema_migrations ORDER BY id').all()
      expect(before).toHaveLength(13); migrate(database)
      expect(database.sqlite.prepare('SELECT * FROM schema_migrations ORDER BY id').all()).toEqual(before)
      expect(database.sqlite.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' })
    } finally { database.close() }
  })
  it('rolls back a partial migration without deleting earlier archive or Handoff tables', () => {
    const database = openNodusDatabase(':memory:'); migrate(database)
    try {
      database.sqlite.exec("DELETE FROM schema_migrations WHERE id='0012_post_ev15_c_library'; DROP TABLE library_blueprints;")
      expect(() => migrate(database)).toThrow(/already exists/)
      expect(database.sqlite.prepare("SELECT name FROM sqlite_master WHERE name='library_blueprints'").get()).toBeUndefined()
      expect(database.sqlite.prepare("SELECT name FROM sqlite_master WHERE name IN ('conversation_archive','handoffs')").all()).toHaveLength(2)
      expect(database.sqlite.prepare('SELECT * FROM schema_migrations').all()).toHaveLength(12)
      expect(database.sqlite.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' })
    } finally { database.close() }
  })
})

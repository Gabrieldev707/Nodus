import { drizzle } from 'drizzle-orm/node-sqlite'
import { DatabaseSync } from 'node:sqlite'

export function openNodusDatabase(path: string) {
  const sqlite = new DatabaseSync(path)
  try {
    sqlite.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL;')
    const db = drizzle({ client: sqlite })
    return { sqlite, db, close: () => sqlite.close() }
  } catch (error) {
    sqlite.close()
    throw error
  }
}

export type NodusDatabase = ReturnType<typeof openNodusDatabase>
export type NodusOrm = NodusDatabase['db']

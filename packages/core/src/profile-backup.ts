import { createHash } from 'node:crypto'
import { constants, createReadStream, existsSync } from 'node:fs'
import { copyFile, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, join, normalize, relative, sep } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export const PROFILE_BACKUP_FORMAT = 'NODUS_PROFILE_BACKUP' as const
export const PROFILE_BACKUP_VERSION = 1 as const
export const PROFILE_BACKUP_MANIFEST = 'manifest.json'
const PAYLOAD = 'profile'
const DATABASE = 'nodus.sqlite'
const STAGING = 'restore-staging'
const READY_MARKER = 'READY.json'
const FAILED_MARKER = 'FAILED.json'
const STATE_FILE = 'backup-state.json'
const INCLUDED_DIRECTORIES = ['.data', 'terminal-logs'] as const
const INCLUDED_FILES = ['locale-preference.json'] as const
/** Credentials are encrypted for this Windows account only and Chromium partitions are disposable cache. */
export const PROFILE_BACKUP_EXCLUDED = ['credentials', 'provider-sessions', 'browser-cache'] as const

export interface ProfileBackupFile { readonly path: string; readonly bytes: number; readonly sha256: string }
export interface ProfileBackupManifest {
  readonly format: typeof PROFILE_BACKUP_FORMAT
  readonly formatVersion: typeof PROFILE_BACKUP_VERSION
  readonly createdAt: string
  readonly appVersion: string
  readonly migrations: readonly string[]
  readonly counts: { readonly projects: number }
  readonly excluded: readonly string[]
  readonly files: readonly ProfileBackupFile[]
}
export interface ProfileBackupPreview {
  readonly path: string
  readonly createdAt: string
  readonly appVersion: string
  readonly projects: number
  readonly files: number
  readonly bytes: number
  readonly excluded: readonly string[]
}
export interface ProfileBackupState {
  readonly lastBackup: { readonly at: string; readonly path: string } | null
  readonly lastRestore: { readonly at: string; readonly backupCreatedAt: string; readonly previousDataPath: string } | null
  readonly pendingRestore: { readonly backupCreatedAt: string } | null
  readonly failedRestore: { readonly at: string; readonly reason: string } | null
}
export type PendingRestoreOutcome =
  | { readonly status: 'NONE' }
  | { readonly status: 'RESTORED'; readonly previousDataPath: string }
  | { readonly status: 'FAILED'; readonly reason: string }

const stamp = (iso: string) => iso.slice(0, 19).replace('T', '-').replaceAll(':', '')
/** Errors carry a stable code prefix so the UI can localize them without parsing English prose. */
const failure = (code: string, detail: string) => new Error(`${code}: ${detail}`)

async function sha256(path: string): Promise<string> {
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk as Buffer)
  return hash.digest('hex')
}

function safeRelative(path: string): string {
  const normalized = normalize(path)
  if (!path || isAbsolute(path) || normalized.startsWith('..') || normalized.includes(`${sep}..`) || /[:\0]/u.test(path)) throw failure("BACKUP_DAMAGED", `Unsafe backup path: ${path}`)
  return path
}

async function listFiles(root: string, prefix: string): Promise<string[]> {
  if (!existsSync(join(root, prefix))) return []
  const found: string[] = []
  for (const entry of await readdir(join(root, prefix), { withFileTypes: true })) {
    const path = `${prefix}/${entry.name}`
    if (entry.isDirectory()) found.push(...await listFiles(root, path))
    else if (entry.isFile()) found.push(path)
  }
  return found
}

async function copyInto(source: string, target: string): Promise<ProfileBackupFile> {
  await mkdir(dirname(target), { recursive: true })
  await copyFile(source, target, constants.COPYFILE_EXCL)
  return { path: '', bytes: (await stat(target)).size, sha256: await sha256(target) }
}

function readDatabaseFacts(path: string): { migrations: string[]; projects: number } {
  const database = new DatabaseSync(path, { readOnly: true })
  try {
    const migrations = (database.prepare('SELECT id FROM schema_migrations ORDER BY id').all() as Array<{ id: string }>).map(row => row.id)
    const projects = Number((database.prepare('SELECT COUNT(*) AS count FROM projects').get() as { count: number }).count)
    return { migrations, projects }
  } finally { database.close() }
}

/** Opens a database read-only and proves it is a healthy Nodus database before anything is replaced. */
function readValidatedDatabase(path: string): { migrations: string[]; projects: number } {
  let database: DatabaseSync
  try { database = new DatabaseSync(path, { readOnly: true }) } catch { throw failure('BACKUP_DAMAGED', 'Backup database cannot be opened') }
  try {
    const check = database.prepare('PRAGMA integrity_check').all() as Array<Record<string, unknown>>
    if (check.length !== 1 || Object.values(check[0]!)[0] !== 'ok') throw failure('BACKUP_DAMAGED', 'Backup database failed its integrity check')
    const migrations = (database.prepare('SELECT id FROM schema_migrations ORDER BY id').all() as Array<{ id: string }>).map(row => row.id)
    const projects = Number((database.prepare('SELECT COUNT(*) AS count FROM projects').get() as { count: number }).count)
    return { migrations, projects }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('BACKUP_')) throw error
    throw failure('BACKUP_DAMAGED', 'Backup database is not a Nodus database')
  } finally { database.close() }
}

function parseManifest(value: unknown): ProfileBackupManifest {
  const manifest = value as Partial<ProfileBackupManifest> | null
  if (!manifest || manifest.format !== PROFILE_BACKUP_FORMAT) throw failure('BACKUP_NOT_A_BACKUP', 'This folder is not a Nodus backup')
  if (manifest.formatVersion !== PROFILE_BACKUP_VERSION) throw failure('BACKUP_UNSUPPORTED_VERSION', `Unsupported Nodus backup version: ${String(manifest.formatVersion)}`)
  if (typeof manifest.createdAt !== 'string' || typeof manifest.appVersion !== 'string' || !Array.isArray(manifest.migrations) || !Array.isArray(manifest.files) || !Array.isArray(manifest.excluded) || typeof manifest.counts?.projects !== 'number') throw failure('BACKUP_DAMAGED', 'Nodus backup manifest is malformed')
  for (const file of manifest.files) {
    if (typeof file?.path !== 'string' || typeof file.bytes !== 'number' || typeof file.sha256 !== 'string' || !/^[0-9a-f]{64}$/u.test(file.sha256)) throw failure('BACKUP_DAMAGED', 'Nodus backup manifest is malformed')
    safeRelative(file.path)
  }
  if (!manifest.files.some(file => file.path === DATABASE)) throw failure('BACKUP_DAMAGED', 'Nodus backup has no database')
  return manifest as ProfileBackupManifest
}

async function verifyFiles(root: string, files: readonly ProfileBackupFile[]): Promise<void> {
  for (const file of files) {
    const target = join(root, safeRelative(file.path))
    const info = await stat(target).catch(() => null)
    if (!info?.isFile()) throw failure('BACKUP_DAMAGED', `Backup file is missing: ${file.path}`)
    if (info.size !== file.bytes || await sha256(target) !== file.sha256) throw failure('BACKUP_DAMAGED', `Backup file is damaged: ${file.path}`)
  }
}

export class ProfileBackupService {
  constructor(private readonly d: {
    /** Directory that holds nodus.sqlite and the managed data folders. */
    readonly profileRoot: string
    readonly sqlite: DatabaseSync
    readonly appVersion: string
    readonly knownMigrations: readonly string[]
    readonly clock?: () => string
  }) {}

  private now() { return (this.d.clock ?? (() => new Date().toISOString()))() }

  async state(): Promise<ProfileBackupState> {
    const stored = await readFile(join(this.d.profileRoot, STATE_FILE), 'utf8').then(text => JSON.parse(text) as Partial<ProfileBackupState>).catch(() => ({} as Partial<ProfileBackupState>))
    const ready = await readFile(join(this.d.profileRoot, STAGING, READY_MARKER), 'utf8').then(text => JSON.parse(text) as { backupCreatedAt: string }).catch(() => null)
    const failed = await readFile(join(this.d.profileRoot, STAGING, FAILED_MARKER), 'utf8').then(text => JSON.parse(text) as { at: string; reason: string }).catch(() => null)
    return {
      lastBackup: stored.lastBackup ?? null, lastRestore: stored.lastRestore ?? null,
      pendingRestore: ready ? { backupCreatedAt: ready.backupCreatedAt } : null,
      failedRestore: failed ?? stored.failedRestore ?? null,
    }
  }

  /** Writes a complete, hash-verified profile copy into a new folder inside `destinationDirectory`. */
  async create(destinationDirectory: string): Promise<ProfileBackupPreview> {
    const createdAt = this.now()
    if (isInsideProfile(this.d.profileRoot, destinationDirectory)) throw failure('BACKUP_INSIDE_PROFILE', 'Choose a folder outside the Nodus data folder for the backup')
    const baseName = join(destinationDirectory, `Nodus-backup-${stamp(createdAt)}`)
    let finalPath = baseName
    for (let attempt = 2; existsSync(finalPath) || existsSync(`${finalPath}.partial`); attempt++) finalPath = `${baseName}-${attempt}`
    const partial = `${finalPath}.partial`
    await rm(partial, { recursive: true, force: true })
    try {
      const payload = join(partial, PAYLOAD)
      await mkdir(payload, { recursive: true })
      const databaseCopy = join(payload, DATABASE)
      this.d.sqlite.exec(`VACUUM INTO '${databaseCopy.replaceAll("'", "''")}'`)
      const files: ProfileBackupFile[] = [{ path: DATABASE, bytes: (await stat(databaseCopy)).size, sha256: await sha256(databaseCopy) }]
      const sources: string[] = INCLUDED_FILES.filter(file => existsSync(join(this.d.profileRoot, file)))
      for (const directory of INCLUDED_DIRECTORIES) sources.push(...await listFiles(this.d.profileRoot, directory))
      for (const path of sources) files.push({ ...await copyInto(join(this.d.profileRoot, path), join(payload, path)), path })
      const facts = readDatabaseFacts(databaseCopy)
      const manifest: ProfileBackupManifest = {
        format: PROFILE_BACKUP_FORMAT, formatVersion: PROFILE_BACKUP_VERSION, createdAt, appVersion: this.d.appVersion,
        migrations: facts.migrations, counts: { projects: facts.projects }, excluded: [...PROFILE_BACKUP_EXCLUDED], files,
      }
      await writeFile(join(partial, PROFILE_BACKUP_MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' })
      await rename(partial, finalPath)
      await this.saveState({ lastBackup: { at: createdAt, path: finalPath } })
      return this.preview(finalPath, manifest)
    } catch (error) {
      await rm(partial, { recursive: true, force: true }).catch(() => undefined)
      throw error
    }
  }

  /** Validates manifest, every file hash and schema compatibility without changing anything. */
  async inspect(backupPath: string): Promise<ProfileBackupPreview> {
    const text = await readFile(join(backupPath, PROFILE_BACKUP_MANIFEST), 'utf8').catch(() => { throw failure('BACKUP_NOT_A_BACKUP', 'This folder is not a Nodus backup') })
    let parsed: unknown
    try { parsed = JSON.parse(text) } catch { throw failure('BACKUP_DAMAGED', 'Nodus backup manifest is malformed') }
    const manifest = parseManifest(parsed)
    await verifyFiles(join(backupPath, PAYLOAD), manifest.files)
    // The manifest is only a claim: judge compatibility by what the database itself says it contains.
    const facts = readValidatedDatabase(join(backupPath, PAYLOAD, DATABASE))
    if (facts.migrations.some(id => !this.d.knownMigrations.includes(id)) || manifest.migrations.some(id => !this.d.knownMigrations.includes(id))) throw failure('BACKUP_NEWER_VERSION', 'This backup was made by a newer Nodus version; update Nodus before restoring it')
    if (facts.projects !== manifest.counts.projects) throw failure('BACKUP_DAMAGED', 'Backup database does not match its manifest')
    return this.preview(backupPath, manifest)
  }

  /** Copies a verified backup into the profile staging area; it is applied on the next start. */
  async scheduleRestore(backupPath: string): Promise<ProfileBackupPreview> {
    const preview = await this.inspect(backupPath)
    const manifest = parseManifest(JSON.parse(await readFile(join(backupPath, PROFILE_BACKUP_MANIFEST), 'utf8')))
    const staging = join(this.d.profileRoot, STAGING)
    await rm(staging, { recursive: true, force: true })
    try {
      for (const file of manifest.files) {
        const target = join(staging, PAYLOAD, file.path)
        await mkdir(dirname(target), { recursive: true })
        await copyFile(join(backupPath, PAYLOAD, file.path), target, constants.COPYFILE_EXCL)
      }
      await writeFile(join(staging, PROFILE_BACKUP_MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`, { flag: 'wx' })
      await verifyFiles(join(staging, PAYLOAD), manifest.files)
      await writeFile(join(staging, READY_MARKER), `${JSON.stringify({ backupCreatedAt: manifest.createdAt, scheduledAt: this.now() })}\n`, { flag: 'wx' })
      return preview
    } catch (error) {
      await rm(staging, { recursive: true, force: true }).catch(() => undefined)
      throw error
    }
  }

  async cancelRestore(): Promise<void> {
    await rm(join(this.d.profileRoot, STAGING), { recursive: true, force: true })
  }

  private preview(path: string, manifest: ProfileBackupManifest): ProfileBackupPreview {
    return {
      path, createdAt: manifest.createdAt, appVersion: manifest.appVersion, projects: manifest.counts.projects,
      files: manifest.files.length, bytes: manifest.files.reduce((total, file) => total + file.bytes, 0), excluded: manifest.excluded,
    }
  }

  private async saveState(patch: Partial<ProfileBackupState>) { await writeProfileBackupState(this.d.profileRoot, patch) }
}

async function writeProfileBackupState(profileRoot: string, patch: Partial<ProfileBackupState>) {
  const path = join(profileRoot, STATE_FILE)
  const current = await readFile(path, 'utf8').then(text => JSON.parse(text) as object).catch(() => ({}))
  const temporary = `${path}.${process.pid}.tmp`
  await writeFile(temporary, `${JSON.stringify({ ...current, ...patch }, null, 2)}\n`)
  await rename(temporary, path)
}

/**
 * Runs before the database is opened. Moves the current data aside into `pre-restore-<time>`
 * and puts the staged backup in place; any failure moves the original data back.
 */
export async function applyPendingProfileRestore(profileRoot: string, clock: () => string = () => new Date().toISOString()): Promise<PendingRestoreOutcome> {
  const staging = join(profileRoot, STAGING)
  if (!existsSync(join(staging, READY_MARKER))) return { status: 'NONE' }
  const at = clock()
  const previousBase = join(profileRoot, `pre-restore-${at.slice(0, 19).replace('T', '-').replaceAll(':', '')}`)
  let previous = previousBase
  for (let attempt = 2; existsSync(previous); attempt++) previous = `${previousBase}-${attempt}`
  const moved: string[] = []
  let manifest: ProfileBackupManifest
  try {
    manifest = parseManifest(JSON.parse(await readFile(join(staging, PROFILE_BACKUP_MANIFEST), 'utf8')))
    await verifyFiles(join(staging, PAYLOAD), manifest.files)
    readValidatedDatabase(join(staging, PAYLOAD, DATABASE))
  } catch (error) {
    return failRestore(profileRoot, at, error)
  }
  const replaced = [DATABASE, `${DATABASE}-wal`, `${DATABASE}-shm`, ...INCLUDED_DIRECTORIES, ...INCLUDED_FILES]
  const placed: string[] = []
  try {
    await mkdir(previous)
    for (const name of replaced) {
      if (!existsSync(join(profileRoot, name))) continue
      await rename(join(profileRoot, name), join(previous, name))
      moved.push(name)
    }
    for (const name of [DATABASE, ...INCLUDED_DIRECTORIES, ...INCLUDED_FILES]) {
      if (!existsSync(join(staging, PAYLOAD, name))) continue
      await rename(join(staging, PAYLOAD, name), join(profileRoot, name))
      placed.push(name)
    }
  } catch (error) {
    for (const name of placed) await rename(join(profileRoot, name), join(staging, PAYLOAD, name)).catch(() => rm(join(profileRoot, name), { recursive: true, force: true }))
    for (const name of moved) await rename(join(previous, name), join(profileRoot, name)).catch(() => undefined)
    await rm(previous, { recursive: true, force: true }).catch(() => undefined)
    return failRestore(profileRoot, at, error)
  }
  await rm(staging, { recursive: true, force: true }).catch(() => undefined)
  await writeProfileBackupState(profileRoot, { lastRestore: { at, backupCreatedAt: manifest.createdAt, previousDataPath: previous }, failedRestore: null })
  return { status: 'RESTORED', previousDataPath: previous }
}

async function failRestore(profileRoot: string, at: string, error: unknown): Promise<PendingRestoreOutcome> {
  const reason = error instanceof Error ? error.message : String(error)
  const staging = join(profileRoot, STAGING)
  await rm(join(staging, READY_MARKER), { force: true }).catch(() => undefined)
  await writeFile(join(staging, FAILED_MARKER), `${JSON.stringify({ at, reason })}\n`).catch(() => undefined)
  await writeProfileBackupState(profileRoot, { failedRestore: { at, reason } }).catch(() => undefined)
  return { status: 'FAILED', reason }
}

function isInsideProfile(profileRoot: string, path: string): boolean {
  const location = relative(profileRoot, path)
  return !location.startsWith('..') && !isAbsolute(location)
}

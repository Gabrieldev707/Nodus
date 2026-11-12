import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it } from 'vitest'

import { createCoreApplication } from './application.js'
import { applyPendingProfileRestore } from './profile-backup.js'

const temporaryDirectories: string[] = []
afterEach(async () => { await Promise.all(temporaryDirectories.splice(0).map(path => rm(path, { recursive: true, force: true }))) })

async function profile() {
  const root = await mkdtemp(join(tmpdir(), 'nodus-backup-'))
  temporaryDirectories.push(root)
  const data = join(root, 'userData'), destination = join(root, 'backups'), workspace = join(root, 'workspace')
  await Promise.all([mkdir(data), mkdir(destination), mkdir(workspace)])
  const open = () => { const app = createCoreApplication({ databasePath: join(data, 'nodus.sqlite'), appVersion: '0.0.1-test', clock: () => '2026-10-28T12:00:00.000Z' }); app.start(); return app }
  return { data, destination, workspace, open }
}

describe('profile backup and restore', () => {
  it('backs up the whole profile, restores it on next start and keeps the replaced data aside', async () => {
    const { data, destination, workspace, open } = await profile()
    const first = open()
    first.projectService.create({ name: 'Before backup', workspacePath: workspace })
    await mkdir(join(data, '.data', 'projects', 'p1'), { recursive: true })
    await writeFile(join(data, '.data', 'projects', 'p1', 'result.log'), 'ação concluída ✓')
    await writeFile(join(data, 'locale-preference.json'), '{"locale":"pt-BR"}')
    await writeFile(join(data, 'builder-credential.encrypted'), 'secret-bytes')

    const backup = await first.profileBackup.create(destination)
    expect(backup).toMatchObject({ appVersion: '0.0.1-test', projects: 1, files: 3 })
    expect((await first.profileBackup.state()).lastBackup?.path).toBe(backup.path)
    const manifest = JSON.parse(await readFile(join(backup.path, 'manifest.json'), 'utf8')) as { files: Array<{ path: string }> }
    expect(manifest.files.map(file => file.path).sort()).toEqual(['.data/projects/p1/result.log', 'locale-preference.json', 'nodus.sqlite'])

    first.projectService.create({ name: 'After backup', workspacePath: workspace })
    await writeFile(join(data, '.data', 'projects', 'p1', 'result.log'), 'changed later')
    expect(await first.profileBackup.inspect(backup.path)).toMatchObject({ projects: 1 })
    await first.profileBackup.scheduleRestore(backup.path)
    expect((await first.profileBackup.state()).pendingRestore).toEqual({ backupCreatedAt: '2026-10-28T12:00:00.000Z' })
    await first.stop()

    const outcome = await applyPendingProfileRestore(data, () => '2026-10-28T12:30:00.000Z')
    expect(outcome.status).toBe('RESTORED')
    const second = open()
    expect(second.projectService.list().map(project => project.name)).toEqual(['Before backup'])
    expect(await readFile(join(data, '.data', 'projects', 'p1', 'result.log'), 'utf8')).toBe('ação concluída ✓')
    expect(await readFile(join(data, 'builder-credential.encrypted'), 'utf8')).toBe('secret-bytes')
    const previous = (outcome as { previousDataPath: string }).previousDataPath
    expect(await readFile(join(previous, '.data', 'projects', 'p1', 'result.log'), 'utf8')).toBe('changed later')
    expect((await second.profileBackup.state())).toMatchObject({ pendingRestore: null, lastRestore: { previousDataPath: previous } })
    await second.stop()
  })

  it('rejects damaged backups, backups from newer versions and destinations inside the profile', async () => {
    const { data, destination, workspace, open } = await profile()
    const app = open()
    app.projectService.create({ name: 'Project', workspacePath: workspace })
    await expect(app.profileBackup.create(join(data, 'inside'))).rejects.toThrow('outside the Nodus data folder')
    const backup = await app.profileBackup.create(destination)

    const manifestPath = join(backup.path, 'manifest.json')
    const original = await readFile(manifestPath, 'utf8')
    await writeFile(manifestPath, original.replace('"migrations": [', '"migrations": [\n    "9999_future",'))
    await expect(app.profileBackup.inspect(backup.path)).rejects.toThrow('newer Nodus version')
    await writeFile(manifestPath, original)

    await writeFile(join(backup.path, 'profile', 'nodus.sqlite'), 'tampered')
    await expect(app.profileBackup.inspect(backup.path)).rejects.toThrow('damaged: nodus.sqlite')
    await expect(app.profileBackup.scheduleRestore(backup.path)).rejects.toThrow('damaged')
    expect((await app.profileBackup.state()).pendingRestore).toBeNull()
    await expect(app.profileBackup.inspect(destination)).rejects.toThrow('not a Nodus backup')
    await app.stop()
  })

  it('leaves the current data untouched when the staged copy fails verification at startup', async () => {
    const { data, destination, workspace, open } = await profile()
    const app = open()
    app.projectService.create({ name: 'Kept', workspacePath: workspace })
    const backup = await app.profileBackup.create(destination)
    app.projectService.create({ name: 'Also kept', workspacePath: workspace })
    await app.profileBackup.scheduleRestore(backup.path)
    await app.stop()
    await writeFile(join(data, 'restore-staging', 'profile', 'nodus.sqlite'), 'corrupted after scheduling')

    const outcome = await applyPendingProfileRestore(data)
    expect(outcome).toMatchObject({ status: 'FAILED', reason: expect.stringContaining('damaged') })
    expect((await readdir(data)).some(name => name.startsWith('pre-restore-'))).toBe(false)
    expect(await applyPendingProfileRestore(data)).toEqual({ status: 'NONE' })
    const reopened = open()
    expect(reopened.projectService.list().map(project => project.name).sort()).toEqual(['Also kept', 'Kept'])
    expect((await reopened.profileBackup.state()).failedRestore?.reason).toContain('damaged')
    await reopened.profileBackup.cancelRestore()
    expect(existsSync(join(data, 'restore-staging'))).toBe(false)
    await reopened.stop()
  })
})

describe('profile backup hardening', () => {
  it('never refuses a second backup in the same instant and keeps both', async () => {
    const { destination, workspace, open } = await profile(), core = open()
    core.projectService.create({ name: 'P', workspacePath: workspace })
    const a = await core.profileBackup.create(destination), b = await core.profileBackup.create(destination)
    expect(a.path).not.toBe(b.path)
    expect(existsSync(a.path) && existsSync(b.path)).toBe(true)
    core.stop()
  })
  it('refuses a self-consistent backup whose database is not a healthy Nodus database', async () => {
    const { destination, workspace, open } = await profile(), core = open()
    core.projectService.create({ name: 'P', workspacePath: workspace })
    const backup = await core.profileBackup.create(destination)
    const { createHash } = await import('node:crypto')
    const junk = Buffer.from('this is not sqlite at all'), manifestPath = join(backup.path, 'manifest.json')
    await writeFile(join(backup.path, 'profile', 'nodus.sqlite'), junk)
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
    manifest.files = manifest.files.map((file: { path: string }) => file.path === 'nodus.sqlite' ? { ...file, bytes: junk.length, sha256: createHash('sha256').update(junk).digest('hex') } : file)
    await writeFile(manifestPath, JSON.stringify(manifest))
    await expect(core.profileBackup.inspect(backup.path)).rejects.toThrow(/^BACKUP_DAMAGED/)
    await expect(core.profileBackup.scheduleRestore(backup.path)).rejects.toThrow(/^BACKUP_DAMAGED/)
    core.stop()
  })
  it('judges version compatibility by the database, not by the manifest claim', async () => {
    const { destination, workspace, open } = await profile(), core = open()
    core.projectService.create({ name: 'P', workspacePath: workspace })
    const backup = await core.profileBackup.create(destination)
    const { DatabaseSync } = await import('node:sqlite'), { createHash } = await import('node:crypto')
    const databasePath = join(backup.path, 'profile', 'nodus.sqlite'), db = new DatabaseSync(databasePath)
    db.exec("INSERT INTO schema_migrations(id, applied_at) VALUES('999_future', '2026-10-28T00:00:00.000Z')"); db.close()
    const bytes = await readFile(databasePath), manifestPath = join(backup.path, 'manifest.json')
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))
    manifest.files = manifest.files.map((file: { path: string }) => file.path === 'nodus.sqlite' ? { ...file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') } : file)
    await writeFile(manifestPath, JSON.stringify(manifest))
    await expect(core.profileBackup.inspect(backup.path)).rejects.toThrow(/^BACKUP_NEWER_VERSION/)
    core.stop()
  })
})

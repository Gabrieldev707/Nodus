import { mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtemp } from 'node:fs/promises'
import { describe, expect, it, vi } from 'vitest'
import type { Project } from '@nodus/domain'

import { ProjectBundleService } from './project-bundle-service.js'

const id = '10000000-0000-4000-8000-000000000001'
const time = '2026-09-13T12:00:00.000Z'
const project: Project = { id, name: 'Portable', workspacePath: 'C:/private/original', repository: { root: 'C:/private/original', isGit: true }, createdAt: time, updatedAt: time }
const source = { project, canvas: null, nodes: [], connections: [], notes: [], diagrams: [], workSessions: [], navigation: { collapsed: false, activeSessionId: null, profile: { name: 'Private User', avatar: null }, layouts: [], favorites: [] }, notificationPreferences: null, references: [] }

describe('EV12 ProjectBundleService', () => {
  it('exports portable metadata without workspace, repository, profile, grants, credentials, or live state', () => {
    const service = new ProjectBundleService({ load: () => source, persist: vi.fn(), permissions: { authorize: vi.fn() } as never, clock: () => time })
    const text = service.serialize(id)
    expect(text).not.toContain('C:/private/original'); expect(text).not.toContain('Private User')
    expect(text).not.toMatch(/permissionRules|executionProfiles|terminalSessions|browserSessions|credentials/u)
    expect(service.previewText(text)).toMatchObject({ projectName: 'Portable', relinkRequired: 0 })
  })

  it('checks permission before any external file write', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'nodus-ev12-')); await mkdir(join(directory, 'export'))
    const target = join(directory, 'export', 'portable.nodus'); let allowed = false
    const authorize = vi.fn(async () => { allowed = true })
    const service = new ProjectBundleService({ load: () => { expect(allowed).toBe(true); return source }, persist: vi.fn(), permissions: { authorize } as never, clock: () => time, createId: () => 'temp' })
    await service.exportFile(id, target)
    expect(authorize).toHaveBeenCalledOnce(); expect(JSON.parse(await readFile(target, 'utf8')).formatVersion).toBe(1)
  })

  it('fully validates before atomic import mutation and performs no executor side effect', () => {
    const persist = vi.fn(() => ({ ...project, id: '20000000-0000-4000-8000-000000000001', workspacePath: 'C:/new' }))
    const service = new ProjectBundleService({ load: () => source, persist, permissions: { authorize: vi.fn() } as never, clock: () => time })
    expect(() => service.importText('{', 'C:/new')).toThrow('malformed JSON'); expect(persist).not.toHaveBeenCalled()
    expect(service.importText(service.serialize(id), 'C:/new').workspacePath).toBe('C:/new'); expect(persist).toHaveBeenCalledOnce()
  })
})

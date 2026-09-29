import { afterEach, describe, expect, it } from 'vitest'
import type { ExecutableChecklistItem, ExecutionProfile, Note, Project } from '@nodus/domain'
import { openNodusDatabase } from './database.js'
import { migrate } from './migrations.js'
import { ExecutableNoteRepository, ExecutionProfileRepository, NoteRepository, ProjectRepository } from './repositories.js'

const databases: ReturnType<typeof openNodusDatabase>[] = []
afterEach(() => { for (const database of databases.splice(0)) database.close() })

describe('EV8 execution persistence', () => {
  it('roundtrips profiles, executable configuration and restart-queryable checklist history', () => {
    const database = openNodusDatabase(':memory:'); databases.push(database); migrate(database)
    const project: Project = { id: '10000000-0000-4000-8000-000000000001', name: 'Nodus', workspacePath: '.', repository: null, createdAt: '2026-09-10T12:00:00.000Z', updatedAt: '2026-09-10T12:00:00.000Z' }
    new ProjectRepository(database.db).insert(project)
    const note: Note = { id: '10000000-0000-4000-8000-000000000002', projectId: project.id, nodeId: null, markdown: '- [ ] Work', version: 1, createdAt: project.createdAt, updatedAt: project.updatedAt }
    new NoteRepository(database.db).insert(note)
    const profiles = new ExecutionProfileRepository(database.db)
    const profile: ExecutionProfile = { id: '10000000-0000-4000-8000-000000000003', projectId: project.id, name: 'Custom', kind: 'CUSTOM', executorId: 'shell', model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: true, version: 1, createdAt: project.createdAt, updatedAt: project.updatedAt }
    profiles.insert(profile)
    expect(profiles.update({ ...profile, name: 'Edited', version: 2 }, 1)).toMatchObject({ name: 'Edited', version: 2 })
    const replacement: ExecutionProfile = { ...profile, id: '10000000-0000-4000-8000-000000000005', name: 'Replacement', version: 1 }
    profiles.insertDefault(replacement)
    expect(profiles.list(project.id).filter(item => item.isDefault).map(item => item.id)).toEqual([replacement.id])
    expect(() => profiles.updateDefault({ ...profile, isDefault: true, version: 3 }, 1)).toThrow(/version conflict/i)
    expect(profiles.list(project.id).filter(item => item.isDefault).map(item => item.id)).toEqual([replacement.id])
    const executable = new ExecutableNoteRepository(database.db)
    executable.saveConfig({ noteId: note.id, projectId: project.id, enabled: true, profileId: profile.id, advancePolicy: 'MANUAL', updatedAt: project.updatedAt })
    const item: ExecutableChecklistItem = { id: '10000000-0000-4000-8000-000000000004', noteId: note.id, projectId: project.id, identityKey: 'Work\u00000', ordinal: 0, text: 'Work', status: 'RUNNING', active: true, runId: null, handoffId: null, lastReason: null, createdAt: project.createdAt, updatedAt: project.updatedAt }
    executable.insertItem(item)
    expect(executable.getConfig(note.id)).toMatchObject({ enabled: true, advancePolicy: 'MANUAL' })
    expect(executable.listRunning(project.id)).toEqual([item])
  })
})

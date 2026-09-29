import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { createCoreApplication } from './application.js'

const roots: string[] = []
afterEach(async () => { await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true }))) })

describe('EV8 executable checklist Handoff Preview', () => {
  it('freezes Context and Profile, rejects stale confirmations and has no direct execution bypass', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nodus-ev8-preview-')); roots.push(root)
    const core = createCoreApplication({ databasePath: join(root, 'nodus.sqlite'), artifactsRoot: join(root, '.data') })
    core.start()
    try {
      const project = await core.projectService.create({ name: 'Preview', workspacePath: root })
      const node = await core.canvasService.createNode({ projectId: project.id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 280, height: 180 } })
      let note = await core.contextSurfaces.saveNote({ projectId: project.id, nodeId: node.id, markdown: '- [ ] Confirm this work', expectedVersion: null })
      const source = await core.sources.create({ projectId: project.id, type: 'CONVERSATION_SELECTION', origin: 'conversation', locator: { reference: 'preview-context' }, content: 'frozen context', selected: true })
      const profile = await core.execution.saveProfile({ projectId: project.id, id: null, name: 'Preview Shell', kind: 'CUSTOM', executorId: 'shell', model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: false, expectedVersion: null })
      await core.execution.configureNote(project.id, note.id, true, profile.id, 'MANUAL')
      const item = core.execution.note(project.id, note.id).items[0]!

      await expect(core.execution.executeItem(project.id, note.id, item.id, '10000000-0000-4000-8000-000000000099')).rejects.toThrow('preview not found')
      const first = await core.execution.previewItem(project.id, note.id, item.id)
      expect(Object.isFrozen(first.executionConfig)).toBe(true)
      expect(Object.isFrozen(first.executionConfig.capabilities)).toBe(true)
      expect(first.snapshot.items).toMatchObject([
        { id: item.id, type: 'USER_INSTRUCTION', content: 'Confirm this work' },
        { type: 'CONVERSATION_SELECTION', content: 'frozen context', source: { sourceId: source.id } },
      ])
      await core.execution.saveProfile({ ...profile, name: 'Changed after preview', expectedVersion: profile.version })
      await expect(core.execution.executeItem(project.id, note.id, item.id, first.previewId)).rejects.toThrow('Execution Profile changed; preview again')
      expect(core.execution.note(project.id, note.id).items[0]?.status).toBe('TODO')

      const second = await core.execution.previewItem(project.id, note.id, item.id)
      note = await core.contextSurfaces.saveNote({ projectId: project.id, nodeId: node.id, markdown: '- [ ] Confirm this work\nAdditional detail', expectedVersion: note.version })
      await expect(core.execution.executeItem(project.id, note.id, item.id, second.previewId)).rejects.toThrow('Note changed; preview again')
      expect(core.execution.note(project.id, note.id).items[0]?.status).toBe('TODO')
    } finally { await core.stop() }
  })
})

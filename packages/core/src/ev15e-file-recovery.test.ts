import { mkdtemp, mkdir, rename, rm, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { createCoreApplication } from './application.js'

describe('EV15-E file and Source lifecycle', () => {
  it.each(['deleted', 'renamed', 'binary', 'oversized', 'workspace-moved', 'source-deleted'] as const)('reports %s live context honestly after restart while retaining the old Handoff', async mode => {
    const root = await mkdtemp(join(tmpdir(), 'nodus-ev15e-files-')), workspace = join(root, 'workspace'), databasePath = join(root, 'state.sqlite')
    await mkdir(workspace); await writeFile(join(workspace, 'selected.txt'), 'EV15E immutable original file')
    let core = createCoreApplication({ databasePath }); core.start()
    try {
      const project = await core.projectService.create({ name: 'File recovery', workspacePath: workspace })
      const files = await core.canvasService.createNode({ projectId: project.id, type: 'FILES', position: { x: 0, y: 0 }, size: { width: 300, height: 200 } })
      await core.contextSurfaces.setFileSelection({ projectId: project.id, nodeId: files.id, path: 'selected.txt', selected: true })
      const source = await core.sources.create({ projectId: project.id, type: 'FILE', origin: 'workspace', locator: { path: 'selected.txt' }, selected: true })
      const historical = await core.sources.createSnapshotHandoff({ projectId: project.id, instruction: 'Retain the exact original', sourceIds: [source.id] })
      if (mode === 'source-deleted') await core.sources.remove(project.id, source.id)
      await core.stop()
      if (mode === 'deleted') await unlink(join(workspace, 'selected.txt'))
      if (mode === 'renamed') await rename(join(workspace, 'selected.txt'), join(workspace, 'renamed.txt'))
      if (mode === 'binary') await writeFile(join(workspace, 'selected.txt'), new Uint8Array([255, 0, 254]))
      if (mode === 'oversized') await writeFile(join(workspace, 'selected.txt'), 'x'.repeat(2_000_001))
      if (mode === 'workspace-moved') await rename(workspace, join(root, 'moved'))
      core = createCoreApplication({ databasePath }); core.start()
      expect(core.handoffService.snapshot(historical.handoff.id).serialization).toBe(historical.snapshot.serialization)
      expect(core.repositories.fileSelections.list(project.id, files.id)[0]?.path).toBe('selected.txt')
      if (mode === 'source-deleted') await expect(core.sources.compile(project.id, [source.id])).rejects.toThrow(/not found/i)
      else {
        const compiled = await core.sources.compile(project.id, [source.id])
        expect(compiled.selections).toEqual([])
        expect(compiled.excluded[0]?.reasonCode).toBe(mode === 'oversized' ? 'SOURCE_TOO_LARGE' : mode === 'binary' ? 'SOURCE_CORRUPT' : mode === 'workspace-moved' ? 'SOURCE_UNAVAILABLE' : 'SOURCE_MISSING')
        await expect(core.sources.createSnapshotHandoff({ projectId: project.id, instruction: 'Do not substitute stale content', sourceIds: [source.id] })).rejects.toThrow('excluded Sources')
      }
      if (mode === 'deleted' || mode === 'renamed') expect((await core.contextSurfaces.filesSnapshot(project.id, files.id)).find(item => item.path === 'selected.txt')).toMatchObject({ selected: true, size: null, gitStatus: 'UNAVAILABLE' })
    } finally { await core.stop(); await rm(root, { recursive: true, force: true }) }
  })
})

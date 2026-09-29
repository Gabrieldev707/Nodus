import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { createCoreApplication } from './application.js'

const roots: string[] = []
afterEach(async () => { await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true }))) })

describe('PRE-EV13 structured Run composition', () => {
  it('previews saved Note context through an actual AI CLI profile without changing Terminal behavior', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nodus-pre-ev13-run-')); roots.push(root)
    const core = createCoreApplication({ databasePath: join(root, 'nodus.sqlite'), artifactsRoot: join(root, '.data'), codex: { detect: async () => ({ version: '1.0.0' }) } })
    core.start()
    try {
      const project = await core.projectService.create({ name: 'Structured Run', workspacePath: root })
      const noteNode = await core.canvasService.createNode({ projectId: project.id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 320, height: 220 } })
      const note = await core.contextSurfaces.saveNote({ projectId: project.id, nodeId: noteNode.id, markdown: '# Saved instructions\nReview the parser.', expectedVersion: null })
      await core.sources.create({ projectId: project.id, type: 'CONVERSATION_SELECTION', origin: 'conversation', locator: { reference: 'selected-context' }, content: 'immutable selected context', selected: true })
      const profile = await core.execution.saveProfile({ projectId: project.id, id: null, name: 'Codex Review', kind: 'CUSTOM', executorId: 'codex', model: 'gpt-5', reasoningMode: null, sandboxMode: 'workspace-write', permissionMode: 'ask', isDefault: false, expectedVersion: null })

      const preview = await core.execution.previewRun({ projectId: project.id, profileId: profile.id, source: { kind: 'NOTE', id: note.id }, instruction: 'Implement the saved Note safely' })

      expect(preview).toMatchObject({
        projectId: project.id, profileName: 'Codex Review', executorLabel: 'Codex',
        executionConfig: { executorId: 'codex', model: 'gpt-5', reasoningMode: null },
        context: { itemCount: 3, sourceTypes: ['CONVERSATION_SELECTION', 'NOTE', 'USER_INSTRUCTION'] },
        scope: { kind: 'PROJECT', workspacePath: root },
      })
      expect(core.repositories.runs.listByProject(project.id)).toEqual([])
      expect(core.repositories.terminals.listByProject(project.id)).toEqual([])
    } finally { await core.stop() }
  })

  it('reuses an immutable confirmed Handoff snapshot instead of recompiling current Sources', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nodus-pre-ev13-handoff-run-')); roots.push(root)
    const core = createCoreApplication({ databasePath: join(root, 'nodus.sqlite'), artifactsRoot: join(root, '.data'), codex: { detect: async () => ({ version: '1.0.0' }) } })
    core.start()
    try {
      const project = await core.projectService.create({ name: 'Handoff Run', workspacePath: root })
      const profile = await core.execution.saveProfile({ projectId: project.id, id: null, name: 'Codex Handoff', kind: 'CUSTOM', executorId: 'codex', model: null, reasoningMode: null, sandboxMode: 'workspace-write', permissionMode: 'ask', isDefault: false, expectedVersion: null })
      const created = await core.handoffService.create({ projectId: project.id, source: { kind: 'CONVERSATION', id: 'conversation-1' }, destination: { kind: 'LOCAL_SNAPSHOT', id: null }, instruction: 'Review exact snapshot', context: [{ id: 'selection-1', type: 'CONVERSATION_SELECTION', ordinal: 0, included: true, source: { providerId: 'manual' }, content: 'frozen handoff bytes' }] })

      const preview = await core.execution.previewRun({ projectId: project.id, profileId: profile.id, source: { kind: 'HANDOFF', id: created.handoff.id }, instruction: 'ignored replacement' })

      expect(preview.instruction).toBe('Review exact snapshot')
      expect(preview.context).toMatchObject({ itemCount: 1, sourceTypes: ['CONVERSATION_SELECTION'] })
    } finally { await core.stop() }
  })

  it('returns only a project-owned bounded diff and deterministic conversation text', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nodus-pre-ev13-result-')); roots.push(root)
    const artifactsRoot = join(root, '.data')
    const core = createCoreApplication({ databasePath: join(root, 'nodus.sqlite'), artifactsRoot })
    core.start()
    try {
      const project = await core.projectService.create({ name: 'Run result', workspacePath: root })
      const other = await core.projectService.create({ name: 'Other', workspacePath: root })
      const createdAt = '2026-09-28T12:00:00.000Z'
      const sessionId = '10000000-0000-4000-8000-000000000101'
      const runId = '10000000-0000-4000-8000-000000000102'
      const diffPath = join(artifactsRoot, 'projects', project.id, 'runs', runId, 'diff.patch')
      await mkdir(join(diffPath, '..'), { recursive: true })
      await writeFile(diffPath, 'diff --git a/a.ts b/a.ts\n+export const ready = true\n', 'utf8')
      core.repositories.terminals.insert({ id: sessionId, projectId: project.id, nodeId: null, status: 'STOPPED', cwd: root, processId: null, logPath: null, createdAt, updatedAt: createdAt })
      core.repositories.runs.insert({ id: runId, projectId: project.id, terminalSessionId: sessionId, handoffId: null, adapterId: 'codex', status: 'COMPLETED', startedAt: createdAt, completedAt: createdAt, exitCode: 0, logPath: join(artifactsRoot, 'terminal.log'), metadata: {}, executionConfig: null, createdAt, updatedAt: createdAt })
      core.repositories.results.insert({ id: '10000000-0000-4000-8000-000000000103', runId, status: 'COMPLETED', changedFiles: ['a.ts'], diffArtifact: diffPath, testResults: null, durationMs: 1250, exitCode: 0, sourcesConsulted: [], artifacts: [diffPath], createdAt })

      await expect(core.execution.runDiff(project.id, runId)).resolves.toContain('+export const ready = true')
      expect(core.execution.formatRunResult(project.id, runId)).toContain('a.ts')
      await expect(core.execution.runDiff(other.id, runId)).rejects.toThrow('Run not found in project')
    } finally { await core.stop() }
  })
})

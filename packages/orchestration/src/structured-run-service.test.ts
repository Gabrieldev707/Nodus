import { describe, expect, it } from 'vitest'

import type { Handoff, Run, RunExecutionConfigSnapshot, RunResult, TerminalSession } from '@nodus/domain'
import type { ContextSnapshot } from './context-service.js'
import { StructuredRunService } from './structured-run-service.js'

const projectId = '9d74067e-3df0-44d2-b214-f9debf646c95'
const profileId = '56b4dbfb-b030-4e68-ac44-409d270dd97b'
const handoffId = '2539baf9-af3c-42b4-982d-ea64baa76440'
const sessionId = '17f52b7a-03dc-4f87-98d8-cf70772d9605'
const runId = 'e40a787b-07d5-4d41-80c3-a58769c25d55'
const now = '2026-09-28T12:00:00.000Z'

const config: RunExecutionConfigSnapshot = {
  profileId, profileVersion: 4, executorId: 'claude', model: 'sonnet', reasoningMode: 'extended',
  sandboxMode: 'workspace-write', permissionMode: 'ask', adapterVersion: '1.2.3',
  capabilities: { supportsModelSelection: true }, capturedAt: now,
}
const snapshot: ContextSnapshot = {
  items: [{ id: 'source-1', type: 'FILE', ordinal: 0, included: true, source: { path: 'src/app.ts' }, content: 'export const value = 1', characters: 22, bytes: 22, estimatedTokens: 6, snapshotArtifact: null, contentSha256: 'a'.repeat(64) }],
  serialization: 'FILE\nexport const value = 1',
  metrics: { characters: 22, bytes: 22, estimatedTokens: 6, itemCount: 1 },
  manifest: { version: 1, createdAt: now, serializationSha256: 'b'.repeat(64), items: [{ id: 'source-1', sourceType: 'FILE', origin: 'workspace', pathOrUrl: 'src/app.ts', gitRevision: null, selectedRange: null, capturedAt: now, sha256: 'a'.repeat(64), bytes: 22, trust: 'TRUSTED', inclusionReason: 'EXPLICIT_SELECTION' }] },
}

function fixture(options: { authorize?: () => Promise<void>; clock?: () => string; profile?: () => RunExecutionConfigSnapshot } = {}) {
  const runs = new Map<string, Run>()
  const results = new Map<string, RunResult>()
  let available = true
  let release: (() => void) | null = null
  const completion = new Promise<void>(resolve => { release = resolve })
  const session: TerminalSession = { id: sessionId, projectId, nodeId: null, status: 'CREATED', cwd: 'C:\\workspace', processId: null, logPath: null, createdAt: now, updatedAt: now }
  const service = new StructuredRunService({
    clock: options.clock ?? (() => now),
    createId: (() => { const ids = ['preview-1', handoffId]; return () => ids.shift() ?? 'generated' })(),
    profileSnapshot: async id => { expect(id).toBe(profileId); return options.profile?.() ?? config },
    profileName: id => id === profileId ? 'Deep Work' : null,
    adapterDescriptor: async id => id === 'claude' ? { available, label: 'Claude Code' } : null,
    createHandoff: async input => ({ handoff: { id: handoffId, projectId, source: input.source, destination: input.destination, instruction: input.instruction, status: 'READY', createdAt: now, sentAt: null, metadata: {} } as Handoff, snapshot }),
    createSession: async () => session,
    authorize: options.authorize ?? (async () => undefined),
    execute: async (_executorId, input) => {
      const run: Run = { id: runId, projectId, terminalSessionId: sessionId, handoffId, adapterId: 'claude', status: 'CREATED', startedAt: null, completedAt: null, exitCode: null, logPath: 'terminal.log', metadata: {}, executionConfig: config, createdAt: now, updatedAt: now }
      runs.set(run.id, run)
      await input.onCreated?.(run)
      await completion
      const result: RunResult = { id: 'result-1', runId, status: 'COMPLETED', changedFiles: ['src/app.ts'], diffArtifact: 'diff.patch', testResults: null, durationMs: 1200, exitCode: 0, sourcesConsulted: [], artifacts: ['terminal.log', 'diff.patch'], createdAt: now }
      results.set(runId, result)
      return result
    },
    getRun: id => runs.get(id) ?? null,
    getResult: id => results.get(id) ?? null,
    getSession: id => id === sessionId ? session : null,
  })
  return { service, setAvailable(value: boolean) { available = value }, release: () => release?.() }
}

describe('StructuredRunService', () => {
  it('previews the frozen profile, model, context provenance and project scope', async () => {
    const { service } = fixture()
    const preview = await service.preview({ projectId, profileId, instruction: 'Review this change', source: { kind: 'PROJECT', id: projectId }, snapshot, workspacePath: 'C:\\workspace' })

    expect(preview).toMatchObject({
      previewId: 'preview-1', projectId, instruction: 'Review this change', source: { kind: 'PROJECT', id: projectId },
      profileName: 'Deep Work', executorLabel: 'Claude Code', executionConfig: config,
      scope: { kind: 'PROJECT', workspacePath: 'C:\\workspace' },
      context: { itemCount: 1, characters: 22, bytes: 22, estimatedTokens: 6, sourceTypes: ['FILE'] },
    })
  })

  it('returns a Run handle after CREATED without waiting for execution completion', async () => {
    const { service, release } = fixture()
    const preview = await service.preview({ projectId, profileId, instruction: 'Review this change', source: { kind: 'PROJECT', id: projectId }, snapshot, workspacePath: 'C:\\workspace' })

    const handle = await service.start({ projectId, previewId: preview.previewId })
    expect(handle).toEqual({ runId, handoffId, terminalSessionId: sessionId })
    expect(service.detail(projectId, runId)).toMatchObject({ run: { id: runId, status: 'CREATED' }, result: null, actions: { viewDiff: false, viewLog: true, openTerminal: false } })
    release()
  })

  it('rechecks adapter availability before creating a Handoff or Run', async () => {
    const { service, setAvailable } = fixture()
    const preview = await service.preview({ projectId, profileId, instruction: 'Review this change', source: { kind: 'PROJECT', id: projectId }, snapshot, workspacePath: 'C:\\workspace' })
    setAvailable(false)

    await expect(service.start({ projectId, previewId: preview.previewId })).rejects.toThrow('Claude Code is unavailable')
    expect(service.detail(projectId, runId)).toBeNull()
  })
  it('rejects a profile changed while the user is resolving ASK', async () => {
    let current = config
    const { service } = fixture({ profile: () => current, authorize: async () => { current = { ...config, profileVersion: config.profileVersion + 1 } } })
    const preview = await service.preview({ projectId, profileId, instruction: 'Review', source: { kind: 'PROJECT', id: projectId }, snapshot, workspacePath: 'C:\\workspace' })
    await expect(service.start({ projectId, previewId: preview.previewId })).rejects.toThrow('changed while awaiting permission')
    expect(service.detail(projectId, runId)).toBeNull()
  })
  it('rejects a preview that expires while the user is resolving ASK', async () => {
    let current = now
    const { service } = fixture({ clock: () => current, authorize: async () => { current = '2026-09-28T12:11:00.000Z' } })
    const preview = await service.preview({ projectId, profileId, instruction: 'Review', source: { kind: 'PROJECT', id: projectId }, snapshot, workspacePath: 'C:\\workspace' })
    await expect(service.start({ projectId, previewId: preview.previewId })).rejects.toThrow('expired while awaiting permission')
    expect(service.detail(projectId, runId)).toBeNull()
  })
})

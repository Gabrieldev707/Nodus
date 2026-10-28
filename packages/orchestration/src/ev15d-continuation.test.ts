import { describe, expect, it, vi } from 'vitest'
import type { Run, RunExecutionConfigSnapshot } from '@nodus/domain'
import { ContextService } from './context-service.js'
import { StructuredRunService } from './structured-run-service.js'

const config: RunExecutionConfigSnapshot = { profileId: 'profile', profileVersion: 1, executorId: 'codex', model: null, reasoningMode: null, sandboxMode: 'read-only', permissionMode: 'deny', adapterVersion: '1', capabilities: {}, capturedAt: '2026-10-04T12:00:00Z' }
const officialId = '10000000-0000-4000-8000-000000000001'
const previous: Run = { id: 'previous', projectId: 'project', terminalSessionId: 'local-process', handoffId: null, adapterId: 'codex', status: 'COMPLETED', startedAt: null, completedAt: null, exitCode: 0, logPath: 'terminal.log', metadata: { cwd: '/workspace', vendorSession: { vendor: 'codex', id: officialId, origin: 'CLI_THREAD_STARTED', cwd: '/workspace' } }, executionConfig: config, createdAt: config.capturedAt, updatedAt: config.capturedAt }
const snapshot = new ContextService().compile([{ id: 'context', type: 'NOTE', ordinal: 0, included: true, content: 'Explicit next context', source: { origin: 'note' } }])
function fixture(run: Run = previous, profile = config) {
  const createHandoff = vi.fn()
  const service = new StructuredRunService({ profileSnapshot: async () => profile, profileName: () => 'Read only', adapterDescriptor: async () => ({ available: true, label: 'Codex' }), createHandoff, createSession: vi.fn(), authorize: vi.fn(), execute: vi.fn(), getRun: () => run, getResult: () => null, getSession: () => null })
  return { service, createHandoff }
}
const input = { projectId: 'project', profileId: 'profile', instruction: 'Continue explicit work', source: { kind: 'PROJECT' as const, id: 'project' }, snapshot, workspacePath: '/workspace', resumeRunId: 'previous' }

describe('EV15-D official continuation boundaries', () => {
  it('resolves the official UUID separately from the local Run/process handles without dispatch', async () => {
    const { service, createHandoff } = fixture()
    expect((await service.preview(input)).continuation).toEqual({ vendor: 'codex', vendorSessionId: officialId, previousRunId: 'previous' })
    expect(createHandoff).not.toHaveBeenCalled()
    expect((await service.preview({ ...input, resumeRunId: undefined } as unknown as typeof input)).continuation).toBeNull()
  })
  it.each([
    { name: 'foreign project', run: { ...previous, projectId: 'foreign' }, error: 'this project' },
    { name: 'active Run', run: { ...previous, status: 'RUNNING' as const }, error: 'still active' },
    { name: 'PID session', run: { ...previous, metadata: { cwd: '/workspace', vendorSession: { vendor: 'codex', id: 'codex-81', origin: 'CLI_THREAD_STARTED', cwd: '/workspace' } } }, error: 'No verified' },
    { name: 'invented UUID', run: { ...previous, metadata: { cwd: '/workspace', vendorSession: { vendor: 'codex', id: officialId, origin: 'LOCAL_PID', cwd: '/workspace' } } }, error: 'No verified' },
    { name: 'changed workspace', run: { ...previous, metadata: { ...previous.metadata, cwd: '/other' } }, error: 'workspace changed' },
    { name: 'legacy unverified Run', run: { ...previous, metadata: {} }, error: 'No verified' },
  ])('rejects $name instead of faking resume', async ({ run, error }) => {
    const { service, createHandoff } = fixture(run)
    await expect(service.preview(input)).rejects.toThrow(error)
    expect(createHandoff).not.toHaveBeenCalled()
  })
  it('rejects a changed permission profile', async () => {
    await expect(fixture(previous, { ...config, permissionMode: 'ask' }).service.preview(input)).rejects.toThrow('unchanged original')
  })
})

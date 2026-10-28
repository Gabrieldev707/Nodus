import { EventEmitter } from 'node:events'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { CliProcess } from '@nodus/terminal-runtime'
import { describe, expect, it, vi } from 'vitest'
import { createCoreApplication } from './application.js'

class ControlledCli extends EventEmitter implements CliProcess {
  readonly pid = 88
  readonly terminate = vi.fn(() => { this.emit('exit', { exitCode: 0, signal: null }) })
  readonly interrupt = vi.fn()
  onOutput(listener: (data: string) => void) { this.on('output', listener); return { dispose: () => { this.off('output', listener) } } }
  onExit(listener: (event: { exitCode: number | null; signal: string | null }) => void) { this.on('exit', listener); return { dispose: () => { this.off('exit', listener) } } }
}

describe('Core owned CLI controls through Environment', () => {
  it('checks project ownership and permission before stopping the actual CLI, without a PTY lookup', async () => {
    const root = await mkdtemp(join(tmpdir(), 'nodus-cli-control-')), cli = new ControlledCli()
    const core = createCoreApplication({ databasePath: join(root, 'nodus.sqlite'), artifactsRoot: join(root, '.data'), codex: { detect: async () => ({ version: '1' }), resolveLaunch: async () => ({ file: 'controlled-codex', argsPrefix: [] }), processFactory: { spawn: () => cli } } })
    core.start()
    // Unit fixture only: headed validation still uses the public permission dialog.
    const authorize = vi.spyOn(core.permissionService, 'authorize').mockResolvedValue(undefined)
    try {
      const project = await core.projectService.create({ name: 'Owned Run', workspacePath: root })
      const other = await core.projectService.create({ name: 'Other project', workspacePath: root })
      const profile = await core.execution.saveProfile({ projectId: project.id, id: null, name: 'Controlled Codex', kind: 'CUSTOM', executorId: 'codex', model: 'gpt-5.6-terra', reasoningMode: 'medium', sandboxMode: 'workspace-write', permissionMode: 'ask', isDefault: false, expectedVersion: null })
      const preview = await core.execution.previewRun({ projectId: project.id, profileId: profile.id, source: { kind: 'PROJECT', id: project.id }, instruction: 'Controlled owned process' })
      const handle = await core.execution.startRun(project.id, preview.previewId)
      await vi.waitFor(() => expect(core.repositories.terminals.get(handle.terminalSessionId)?.status).toBe('ACTIVE'))
      await expect(core.environmentService.stop(other.id, handle.terminalSessionId)).rejects.toThrow('not found in project')
      expect(cli.terminate).not.toHaveBeenCalled()
      authorize.mockRejectedValueOnce(new Error('Permission denied'))
      await expect(core.environmentService.stop(project.id, handle.terminalSessionId)).rejects.toThrow('Permission denied')
      expect(cli.terminate).not.toHaveBeenCalled()
      await core.environmentService.interrupt(project.id, handle.terminalSessionId)
      expect(cli.interrupt).toHaveBeenCalledOnce()
      await core.environmentService.stop(project.id, handle.terminalSessionId)
      await vi.waitFor(() => expect(core.repositories.runs.get(handle.runId)?.status).toBe('INTERRUPTED'))
      expect(cli.terminate).toHaveBeenCalledOnce()
      expect(core.repositories.results.getByRun(handle.runId)?.status).toBe('INTERRUPTED')
      expect(core.repositories.runs.get(handle.runId)?.metadata['terminationReason']).toBe('USER_STOP')
      expect(authorize).toHaveBeenLastCalledWith(expect.objectContaining({ projectId: project.id, capability: 'PROCESS_TERMINATE', terminalSessionId: handle.terminalSessionId }))
      await vi.waitFor(() => expect(core.repositories.terminals.get(handle.terminalSessionId)?.status).toBe('STOPPED'))
    } finally { authorize.mockRestore(); await core.stop(); await rm(root, { recursive: true, force: true }) }
  })
})

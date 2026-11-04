import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
import { createCoreApplication } from './application.js'
import { reviewedPermissionAction } from '@nodus/domain'

it.each([false, true])('routes structured Run authorization to its own active session (other project: %s)', async otherProject => {
  const root = await mkdtemp(join(tmpdir(), 'nodus-ev15f-session-'))
  const core = createCoreApplication({ databasePath: join(root, 'state.sqlite'), artifactsRoot: join(root, 'artifacts') })
  core.start()
  try {
    const project = await core.projectService.create({ name: 'Run owner', workspacePath: root })
    const owner = otherProject ? await core.projectService.create({ name: 'Other project', workspacePath: root }) : project
    const active = core.workSessions.create(owner.id)
    const profile = await core.execution.saveProfile({ projectId: project.id, name: 'Session gate', kind: 'REVIEW', executorId: 'shell', model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: false })
    const captured = await core.handoffService.create({ projectId: project.id, source: { kind: 'PROJECT', id: project.id }, destination: { kind: 'LOCAL_SNAPSHOT', id: null }, instruction: 'echo gated', context: [] })
    const preview = await core.execution.previewRun({ projectId: project.id, profileId: profile.id, source: { kind: 'HANDOFF', id: captured.handoff.id }, instruction: 'ignored' })
    const authorize = vi.spyOn(core.permissionService, 'authorize').mockRejectedValue(new Error('Gated before dispatch'))
    await expect(core.execution.startRun(project.id, preview.previewId)).rejects.toThrow('Gated before dispatch')
    expect(authorize).toHaveBeenCalledWith(expect.objectContaining({ projectId: project.id, capability: 'PROCESS_START', workSessionId: otherProject ? null : active.id, action: reviewedPermissionAction('Execute structured Run with shell', preview.previewId) }))
    expect(core.repositories.runs.listByProject(project.id)).toEqual([])
    expect(core.repositories.terminals.listByProject(project.id)).toEqual([])
    expect(core.handoffService.snapshot(captured.handoff.id)).toEqual(captured.snapshot)
  } finally {
    await core.stop()
    await rm(root, { recursive: true, force: true })
  }
})

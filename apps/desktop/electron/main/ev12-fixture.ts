import { win32 } from 'node:path'
import type { CoreApplication } from '@nodus/core'

export function validateEv12Fixture(packaged: boolean, cwd: string, temp: string, databasePath: string): void {
  const relativeWorkspace = win32.relative(win32.resolve(temp), win32.resolve(cwd))
  const relativeDatabase = win32.relative(win32.resolve(cwd), win32.resolve(databasePath))
  if (packaged || !relativeWorkspace || relativeWorkspace.startsWith('..') || win32.isAbsolute(relativeWorkspace) ||
      !win32.basename(cwd).startsWith('nodus-ev12-') || relativeDatabase.startsWith('..') || win32.isAbsolute(relativeDatabase)) {
    throw new Error('EV12 fixture requires an unpackaged local synthetic temp workspace and database')
  }
}

/** Test-only UI evidence seam. It creates policy/request records but performs no external side effect. */
export async function ensureEv12Fixture(core: CoreApplication, packaged: boolean, cwd: string, temp: string, databasePath: string): Promise<void> {
  validateEv12Fixture(packaged, cwd, temp, databasePath)
  const project = core.projectService.list().find(candidate => win32.resolve(candidate.workspacePath) === win32.resolve(cwd))
  if (!project) throw new Error('Synthetic EV12 fixture project missing')
  const node = core.canvasService.snapshot(project.id).nodes.find(candidate => candidate.type === 'BROWSER') ?? core.canvasService.snapshot(project.id).nodes[0]
  if (!node) throw new Error('Synthetic EV12 fixture node missing')

  core.permissionService.saveRule({ capability: 'NETWORK_ACCESS', decision: 'ALLOW', scope: 'GLOBAL', scopeId: null })
  core.permissionService.saveRule({ capability: 'BROWSER_DOWNLOAD', decision: 'ASK', scope: 'GLOBAL', scopeId: null })
  core.permissionService.saveRule({ capability: 'GIT_DESTRUCTIVE', decision: 'DENY', scope: 'GLOBAL', scopeId: null })

  const common = { projectId: project.id, workSessionId: null, nodeId: node.id, runId: null, terminalSessionId: null }
  const snapshot = core.permissionService.snapshot(project.id)
  if (!snapshot.recent.some(request => request.resource === 'fixture:blocked-upload')) {
    const blocked = core.permissionService.authorize({ ...common, capability: 'BROWSER_UPLOAD', resource: 'fixture:blocked-upload', action: 'Upload a local artifact', reason: 'Fixture decision used only to verify recent permission history' })
    const request = core.permissionService.snapshot(project.id).pending.find(candidate => candidate.resource === 'fixture:blocked-upload')
    if (!request) throw new Error('Synthetic EV12 decision request was not persisted')
    await core.permissionService.resolve({ requestId: request.id, decision: 'DENY', persistScope: null })
    await blocked.catch(() => undefined)
  }
  if (!core.permissionService.snapshot(project.id).pending.some(request => request.resource === 'external:backup-location')) {
    void core.permissionService.authorize({ ...common, capability: 'OUTSIDE_WORKSPACE_ACCESS', resource: 'external:backup-location', action: 'Export project backup', reason: 'The selected backup destination is outside this project workspace' }).catch(() => undefined)
  }
}

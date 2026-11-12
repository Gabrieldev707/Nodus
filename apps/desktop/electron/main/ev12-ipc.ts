import { entityIdSchema, resolvePermissionInputSchema, savePermissionRuleInputSchema } from '@nodus/domain'
import type { PermissionService, ProjectBundleService, RecoveryService } from '@nodus/orchestration'
import { z } from 'zod'

import type { ContextIpcMain } from './context-ipc.js'

export const ev12IpcChannels = Object.freeze({
  permissionSnapshot: 'nodus:permissions:snapshot', permissionResolve: 'nodus:permissions:resolve',
  permissionSaveRule: 'nodus:permissions:save-rule', permissionRemoveRule: 'nodus:permissions:remove-rule',
  recoverySnapshot: 'nodus:recovery:snapshot', bundleSummary: 'nodus:bundle:summary',
  bundleExport: 'nodus:bundle:export', bundlePreviewImport: 'nodus:bundle:preview-import', bundleImport: 'nodus:bundle:import',
})

const optionalProject = z.object({ projectId: entityIdSchema.nullish() }).strict()
const projectScope = z.object({ projectId: entityIdSchema }).strict()
const idScope = z.object({ id: entityIdSchema }).strict()
const importScope = z.object({ authorityProjectId: entityIdSchema, sourcePath: z.string().trim().min(1).max(4096) }).strict()

export function registerEv12Ipc(
  ipc: ContextIpcMain,
  services: { readonly permissions: PermissionService; readonly recovery: RecoveryService; readonly bundles: ProjectBundleService },
  dialogs: {
    readonly exportPath: (projectId: string) => Promise<string | null>
    readonly importPath: () => Promise<string | null>
    readonly workspacePath: () => Promise<string | null>
  },
  isTrusted: (event: unknown) => boolean,
): () => void {
  const parse = <Value>(event: unknown, schema: z.ZodType<Value>, input: unknown): Value => {
    if (!isTrusted(event)) throw new Error('Untrusted EV12 IPC sender')
    const parsed = schema.safeParse(input)
    if (!parsed.success) throw new Error('Invalid EV12 capability input')
    return parsed.data
  }
  const handlers: ReadonlyArray<readonly [string, (event: unknown, input?: unknown) => unknown]> = [
    [ev12IpcChannels.permissionSnapshot, (event, input) => { const value = parse(event, optionalProject, input ?? {}); return services.permissions.snapshot(value.projectId ?? undefined) }],
    [ev12IpcChannels.permissionResolve, (event, input) => services.permissions.resolve(parse(event, resolvePermissionInputSchema, input))],
    [ev12IpcChannels.permissionSaveRule, (event, input) => services.permissions.saveRule(parse(event, savePermissionRuleInputSchema, input))],
    [ev12IpcChannels.permissionRemoveRule, (event, input) => services.permissions.removeRule(parse(event, idScope, input).id)],
    [ev12IpcChannels.recoverySnapshot, (event, input) => { parse(event, z.undefined(), input); return services.recovery.snapshot() }],
    [ev12IpcChannels.bundleSummary, (event, input) => services.bundles.create(parse(event, projectScope, input).projectId).manifest],
    [ev12IpcChannels.bundleExport, async (event, input) => { const projectId = parse(event, projectScope, input).projectId; const path = await dialogs.exportPath(projectId); return path ? { path, preview: await services.bundles.exportFile(projectId, path) } : null }],
    [ev12IpcChannels.bundlePreviewImport, async (event, input) => { const authorityProjectId = parse(event, projectScope, input).projectId; const path = await dialogs.importPath(); return path ? { path, preview: await services.bundles.previewFile(authorityProjectId, path) } : null }],
    [ev12IpcChannels.bundleImport, async (event, input) => { const value = parse(event, importScope, input); const workspacePath = await dialogs.workspacePath(); return workspacePath ? services.bundles.importFile(value.authorityProjectId, value.sourcePath, workspacePath) : null }],
  ]
  for (const [channel, handler] of handlers) ipc.handle(channel, handler)
  return () => { for (const [channel] of handlers) ipc.removeHandler(channel) }
}

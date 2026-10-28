import { z } from 'zod'
import { entityIdSchema } from '@nodus/domain'
import type { BrowserWindow } from 'electron'
import { providerIds } from '../shared/provider-surface-policy.js'
import type { ProviderFocusRuntime } from './provider-focus-runtime.js'
import type { ContextIpcMain } from './context-ipc.js'
const bounds = z.object({ x: z.number().int().nonnegative(), y: z.number().int().nonnegative(), width: z.number().int().min(100).max(10000), height: z.number().int().min(100).max(10000) }).strict()
const scope = z.object({ projectId: entityIdSchema, nodeId: entityIdSchema, provider: z.enum(providerIds), owner: entityIdSchema }).strict()
export function registerProviderFocusIpc(ipc: ContextIpcMain, runtime: ProviderFocusRuntime, window: BrowserWindow, trusted: (event: unknown) => boolean, validateScope: (projectId: string, nodeId: string) => void): () => void {
  const operations: Record<string, (input: unknown) => unknown> = {
    snapshot: input => { const v = scope.parse(input); validateScope(v.projectId, v.nodeId); return runtime.snapshot(v.provider) },
    connect: input => { const v = scope.parse(input); validateScope(v.projectId, v.nodeId); return runtime.connect(v.provider) },
    open: input => { const v = scope.extend({ bounds }).strict().parse(input); validateScope(v.projectId, v.nodeId); return runtime.open(v.provider, v.owner, window, v.bounds) },
    bounds: input => { const v = scope.extend({ bounds, visible: z.boolean() }).strict().parse(input); validateScope(v.projectId, v.nodeId); runtime.bounds(v.owner, v.bounds, v.visible) },
    release: input => { const v = scope.parse(input); validateScope(v.projectId, v.nodeId); runtime.release(v.owner) },
    disconnect: input => { const v = scope.parse(input); validateScope(v.projectId, v.nodeId); return runtime.disconnect(v.provider) },
    reset: input => { const v = scope.parse(input); validateScope(v.projectId, v.nodeId); return runtime.reset(v.provider) },
    confirmAuth: input => { const v = scope.extend({ event: z.enum(['USER_SIGNED_IN', 'USER_SIGNED_OUT', 'EXPIRE', 'UNSUPPORTED']) }).strict().parse(input); validateScope(v.projectId, v.nodeId); return runtime.confirmAuth(v.provider, v.owner, v.event) },
  }
  for (const [name, operation] of Object.entries(operations)) ipc.handle(`nodus:provider-focus:${name}`, (event, input) => { if (!trusted(event)) throw new Error('Untrusted provider Focus sender'); return operation(input) })
  return () => { runtime.shutdown(); for (const name of Object.keys(operations)) ipc.removeHandler(`nodus:provider-focus:${name}`) }
}

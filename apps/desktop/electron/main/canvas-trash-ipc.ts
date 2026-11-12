import { z } from 'zod'
import { canvasNodeScopeSchema, entityIdSchema } from '@nodus/domain'
import type { CanvasTrashService } from '@nodus/core'
import type { ContextIpcMain } from './context-ipc.js'

export function registerCanvasTrashIpc(ipc: ContextIpcMain, service: CanvasTrashService, trusted: (event: unknown) => boolean): () => void {
  const operations = {
    list: (input: unknown) => service.list(z.object({ projectId: entityIdSchema }).strict().parse(input).projectId),
    restore: (input: unknown) => { const value = canvasNodeScopeSchema.parse(input); return service.restore(value.projectId, value.nodeId) },
    purge: (input: unknown) => { const value = canvasNodeScopeSchema.extend({ confirmation: z.literal('DELETE') }).strict().parse(input); return service.purge(value.projectId, value.nodeId) },
  }
  for (const [operation, run] of Object.entries(operations)) ipc.handle(`nodus:canvas-trash:${operation}`, (event, input) => {
    if (!trusted(event)) throw new Error('Untrusted Canvas trash sender')
    return run(input)
  })
  return () => { for (const operation of Object.keys(operations)) ipc.removeHandler(`nodus:canvas-trash:${operation}`) }
}

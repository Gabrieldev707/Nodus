import { z } from 'zod'
import { archiveCaptureSchema, archiveQuerySchema, archiveScopeSchema, archiveSelectionSchema, capturePolicySchema } from '@nodus/domain'
import type { ArchiveService } from '@nodus/core'
import type { ContextIpcMain } from './context-ipc.js'

export function registerArchiveIpc(ipc: ContextIpcMain, service: ArchiveService, trusted: (event: unknown) => boolean): () => void {
  const actions = {
    policy: { schema: z.undefined(), run: () => service.policy() },
    'set-policy': { schema: capturePolicySchema, run: (input: unknown) => service.setPolicy(input) },
    capture: { schema: archiveCaptureSchema, run: (input: unknown) => service.capture(archiveCaptureSchema.parse(input)) },
    list: { schema: archiveQuerySchema, run: (input: unknown) => service.list(archiveQuerySchema.parse(input)) },
    read: { schema: archiveScopeSchema, run: (input: unknown) => service.read(archiveScopeSchema.parse(input)) },
    pin: { schema: archiveScopeSchema.extend({ pinned: z.boolean() }).strict(), run: (input: unknown) => { const value = archiveScopeSchema.extend({ pinned: z.boolean() }).strict().parse(input); return service.pin({ projectId: value.projectId, archiveId: value.archiveId }, value.pinned) } },
    source: { schema: archiveSelectionSchema, run: (input: unknown) => service.useAsSource(archiveSelectionSchema.parse(input)) },
    handoff: { schema: archiveSelectionSchema, run: (input: unknown) => service.handoff(archiveSelectionSchema.parse(input)) },
    continuation: { schema: archiveSelectionSchema, run: (input: unknown) => service.continuation(archiveSelectionSchema.parse(input)) },
  }
  for (const [name, action] of Object.entries(actions)) ipc.handle(`nodus:archive:${name}`, (event, input) => {
    if (!trusted(event)) throw new Error('Untrusted History IPC sender')
    const value = action.schema.safeParse(input)
    if (!value.success) throw new Error('Invalid bounded History input')
    return action.run(value.data)
  })
  return () => { for (const name of Object.keys(actions)) ipc.removeHandler(`nodus:archive:${name}`) }
}

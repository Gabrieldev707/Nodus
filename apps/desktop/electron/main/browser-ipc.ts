import {
  browserSessionScopeSchema, createBrowserSessionInputSchema, entityIdSchema,
  navigateBrowserInputSchema, observeBrowserInputSchema,
} from '@nodus/domain'
import type { BrowserService } from '@nodus/orchestration'
import { z } from 'zod'

import type { ContextIpcMain } from './context-ipc.js'

export const browserIpcChannels = Object.freeze({
  snapshot: 'nodus:browser:snapshot', create: 'nodus:browser:create', navigate: 'nodus:browser:navigate',
  reload: 'nodus:browser:reload', observe: 'nodus:browser:observe', close: 'nodus:browser:close',
})
const nodeScope = z.object({ projectId: entityIdSchema, nodeId: entityIdSchema })

export function registerBrowserIpc(
  ipc: ContextIpcMain, service: Pick<BrowserService, 'snapshot' | 'create' | 'navigate' | 'reload' | 'observe' | 'close'>,
  isTrusted: (event: unknown) => boolean,
): () => void {
  const parse = <Value>(event: unknown, schema: z.ZodType<Value>, input: unknown): Value => {
    if (!isTrusted(event)) throw new Error('Untrusted Browser IPC sender')
    const parsed = schema.safeParse(input)
    if (!parsed.success) throw new Error('Invalid Browser capability input')
    return parsed.data
  }
  ipc.handle(browserIpcChannels.snapshot, (event, input) => {
    const value = parse(event, nodeScope, input); return service.snapshot(value.projectId, value.nodeId)
  })
  ipc.handle(browserIpcChannels.create, (event, input) => service.create(parse(event, createBrowserSessionInputSchema, input)))
  ipc.handle(browserIpcChannels.navigate, (event, input) => service.navigate(parse(event, navigateBrowserInputSchema, input)))
  ipc.handle(browserIpcChannels.observe, (event, input) => service.observe(parse(event, observeBrowserInputSchema, input)))
  ipc.handle(browserIpcChannels.reload, (event, input) => {
    const value = parse(event, browserSessionScopeSchema, input); return service.reload(value.projectId, value.sessionId)
  })
  ipc.handle(browserIpcChannels.close, (event, input) => {
    const value = parse(event, browserSessionScopeSchema, input); return service.close(value.projectId, value.sessionId)
  })
  return () => { for (const channel of Object.values(browserIpcChannels)) ipc.removeHandler(channel) }
}

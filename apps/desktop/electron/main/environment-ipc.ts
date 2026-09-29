import { entityIdSchema } from '@nodus/domain'
import { z } from 'zod'

export const environmentIpcChannels = Object.freeze({
  snapshot: 'nodus:environment:snapshot', activity: 'nodus:environment:activity', interrupt: 'nodus:environment:interrupt', stop: 'nodus:environment:stop', log: 'nodus:environment:log',
})
const project = z.object({ projectId: entityIdSchema }).strict()
const session = project.extend({ sessionId: entityIdSchema }).strict()
export interface EnvironmentIpcMain { handle(channel: string, handler: (event: unknown, input?: unknown) => unknown): void; removeHandler(channel: string): void }
export interface EnvironmentIpcService { snapshot(projectId: string): unknown; activity(projectId: string): unknown; interrupt(projectId: string, sessionId: string): unknown; stop(projectId: string, sessionId: string): unknown; log(projectId: string, sessionId: string): unknown }

export function registerEnvironmentIpc(ipc: EnvironmentIpcMain, service: EnvironmentIpcService, trusted: (event: unknown) => boolean): () => void {
  const authorize = (event: unknown) => { if (!trusted(event)) throw new Error('Untrusted environment IPC sender') }
  const parse = <T>(schema: z.ZodType<T>, input: unknown): T => { const result = schema.safeParse(input); if (!result.success) throw new Error('Invalid environment input'); return result.data }
  const handlers: ReadonlyArray<readonly [string, (event: unknown, input?: unknown) => unknown]> = [
    [environmentIpcChannels.snapshot, (event, input) => { authorize(event); return service.snapshot(parse(project, input).projectId) }],
    [environmentIpcChannels.activity, (event, input) => { authorize(event); return service.activity(parse(project, input).projectId) }],
    [environmentIpcChannels.interrupt, (event, input) => { authorize(event); const value = parse(session, input); return service.interrupt(value.projectId, value.sessionId) }],
    [environmentIpcChannels.stop, (event, input) => { authorize(event); const value = parse(session, input); return service.stop(value.projectId, value.sessionId) }],
    [environmentIpcChannels.log, (event, input) => { authorize(event); const value = parse(session, input); return service.log(value.projectId, value.sessionId) }],
  ]
  for (const [channel, handler] of handlers) ipc.handle(channel, handler)
  return () => { for (const [channel] of handlers) ipc.removeHandler(channel) }
}

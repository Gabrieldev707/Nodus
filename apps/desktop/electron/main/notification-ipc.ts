import { entityIdSchema, notificationPreferencesSchema, type NotificationPreferences } from '@nodus/domain'
import { z } from 'zod'

export const notificationIpcChannels = Object.freeze({
  snapshot: 'nodus:notifications:snapshot', markRead: 'nodus:notifications:mark-read',
  markAllRead: 'nodus:notifications:mark-all-read', saveGlobal: 'nodus:notifications:save-global',
  saveProject: 'nodus:notifications:save-project', useGlobal: 'nodus:notifications:use-global',
})

export interface NotificationIpcMain {
  handle(channel: string, handler: (event: unknown, input?: unknown) => unknown): void
  removeHandler(channel: string): void
}
export interface NotificationIpcService {
  snapshot(projectId?: string | null): unknown
  markRead(id: string): unknown
  markAllRead(projectId: string | null): unknown
  saveGlobalPreferences(value: NotificationPreferences): unknown
  saveProjectOverride(projectId: string, value: NotificationPreferences): unknown
  clearProjectOverride(projectId: string): unknown
}

const scope = z.object({ projectId: entityIdSchema.nullable().optional() }).strict()
const project = z.object({ projectId: entityIdSchema }).strict()
const record = z.object({ notificationId: entityIdSchema }).strict()
const globalSettings = z.object({ preferences: notificationPreferencesSchema }).strict()
const projectSettings = z.object({ projectId: entityIdSchema, preferences: notificationPreferencesSchema }).strict()

export function registerNotificationIpc(ipc: NotificationIpcMain, service: NotificationIpcService, trusted: (event: unknown) => boolean): () => void {
  const authorize = (event: unknown) => { if (!trusted(event)) throw new Error('Untrusted notification IPC sender') }
  const parse = <T>(schema: z.ZodType<T>, input: unknown): T => {
    const result = schema.safeParse(input); if (!result.success) throw new Error('Invalid notification input'); return result.data
  }
  const handlers: ReadonlyArray<readonly [string, (event: unknown, input?: unknown) => unknown]> = [
    [notificationIpcChannels.snapshot, (event, input) => { authorize(event); return service.snapshot(parse(scope, input).projectId ?? null) }],
    [notificationIpcChannels.markRead, (event, input) => { authorize(event); return service.markRead(parse(record, input).notificationId) }],
    [notificationIpcChannels.markAllRead, (event, input) => { authorize(event); return service.markAllRead(parse(scope, input).projectId ?? null) }],
    [notificationIpcChannels.saveGlobal, (event, input) => { authorize(event); return service.saveGlobalPreferences(parse(globalSettings, input).preferences) }],
    [notificationIpcChannels.saveProject, (event, input) => { authorize(event); const value = parse(projectSettings, input); return service.saveProjectOverride(value.projectId, value.preferences) }],
    [notificationIpcChannels.useGlobal, (event, input) => { authorize(event); return service.clearProjectOverride(parse(project, input).projectId) }],
  ]
  for (const [channel, handler] of handlers) ipc.handle(channel, handler)
  return () => { for (const [channel] of handlers) ipc.removeHandler(channel) }
}

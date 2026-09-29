import { describe, expect, it, vi } from 'vitest'
import { defaultNotificationPreferences } from '@nodus/domain'
import { notificationIpcChannels, registerNotificationIpc, type NotificationIpcMain } from './notification-ipc.js'

const projectId = '10000000-0000-4000-8000-000000000001'
const notificationId = '20000000-0000-4000-8000-000000000001'

describe('EV10 notification IPC', () => {
  it('exposes validated notification operations and rejects untrusted or oversized input', () => {
    const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
    const ipc: NotificationIpcMain = { handle: (channel, handler) => handlers.set(channel, handler), removeHandler: channel => { handlers.delete(channel) } }
    const preferences = defaultNotificationPreferences()
    const service = {
      snapshot: vi.fn(() => ({ notifications: [] })), markRead: vi.fn(), markAllRead: vi.fn(),
      saveGlobalPreferences: vi.fn(), saveProjectOverride: vi.fn(), clearProjectOverride: vi.fn(),
    }
    const dispose = registerNotificationIpc(ipc, service, event => event === 'trusted')
    expect([...handlers.keys()].sort()).toEqual(Object.values(notificationIpcChannels).sort())
    handlers.get(notificationIpcChannels.snapshot)!('trusted', { projectId })
    handlers.get(notificationIpcChannels.snapshot)!('trusted', { projectId: null })
    handlers.get(notificationIpcChannels.markRead)!('trusted', { notificationId })
    handlers.get(notificationIpcChannels.markAllRead)!('trusted', { projectId })
    handlers.get(notificationIpcChannels.saveGlobal)!('trusted', { preferences })
    handlers.get(notificationIpcChannels.saveProject)!('trusted', { projectId, preferences })
    handlers.get(notificationIpcChannels.useGlobal)!('trusted', { projectId })
    expect(service.snapshot).toHaveBeenNthCalledWith(1, projectId)
    expect(service.markRead).toHaveBeenCalledWith(notificationId)
    expect(service.saveProjectOverride).toHaveBeenCalledWith(projectId, preferences)
    expect(() => handlers.get(notificationIpcChannels.markRead)!('trusted', { notificationId, read: true })).toThrow('Invalid notification input')
    expect(() => handlers.get(notificationIpcChannels.saveGlobal)!('trusted', { preferences: { ...preferences, deliveryMode: 'LOUD' } })).toThrow('Invalid notification input')
    expect(() => handlers.get(notificationIpcChannels.snapshot)!('untrusted', { projectId })).toThrow('Untrusted notification IPC sender')
    dispose(); expect(handlers.size).toBe(0)
  })
})

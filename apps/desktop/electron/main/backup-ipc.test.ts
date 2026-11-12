import { describe, expect, it, vi } from 'vitest'
import type { ProfileBackupService } from '@nodus/core'

import { backupIpcChannels, registerBackupIpc } from './backup-ipc.js'

function harness(source: string | null = 'D:/Backups/Nodus-backup-2026-10-28-1200') {
  const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
  const ipc = { handle: (channel: string, handler: (event: unknown, input?: unknown) => unknown) => { handlers.set(channel, handler) }, removeHandler: (channel: string) => { handlers.delete(channel) } }
  const preview = { path: source, createdAt: '2026-10-28T12:00:00.000Z', appVersion: '0.0.1', projects: 1, files: 3, bytes: 10, excluded: [] }
  const service = { state: vi.fn(), create: vi.fn(async () => preview), inspect: vi.fn(async () => preview), scheduleRestore: vi.fn(async () => preview), cancelRestore: vi.fn(async () => undefined) }
  const restart = vi.fn()
  const dispose = registerBackupIpc(ipc as never, () => service as unknown as ProfileBackupService, { destination: async () => 'D:/Backups', source: async () => source }, restart, event => event === 'trusted')
  const call = (channel: string, event: unknown = 'trusted', input?: unknown) => handlers.get(channel)!(event, input)
  return { handlers, service, restart, dispose, call }
}

describe('backup IPC', () => {
  it('only schedules the folder the user just previewed, once', async () => {
    const { service, call } = harness()
    await expect(call(backupIpcChannels.scheduleRestore)).rejects.toThrow('Choose and review a backup')
    await call(backupIpcChannels.previewRestore)
    await call(backupIpcChannels.scheduleRestore)
    expect(service.scheduleRestore).toHaveBeenCalledWith('D:/Backups/Nodus-backup-2026-10-28-1200')
    await expect(call(backupIpcChannels.scheduleRestore)).rejects.toThrow('Choose and review a backup')
  })

  it('rejects untrusted senders and renderer-supplied input; cancelled dialogs do nothing', async () => {
    const { service, call, restart, handlers, dispose } = harness(null)
    expect(() => call(backupIpcChannels.state, 'other')).toThrow('Untrusted')
    expect(() => call(backupIpcChannels.restart, 'trusted', { path: 'C:/' })).toThrow('not accepted')
    expect(await call(backupIpcChannels.previewRestore)).toBeNull()
    expect(service.inspect).not.toHaveBeenCalled()
    await call(backupIpcChannels.create)
    expect(service.create).toHaveBeenCalledWith('D:/Backups')
    call(backupIpcChannels.restart)
    expect(restart).toHaveBeenCalledOnce()
    dispose()
    expect(handlers.size).toBe(0)
  })
})

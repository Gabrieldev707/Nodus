import type { ProfileBackupService } from '@nodus/core'

import type { ContextIpcMain } from './context-ipc.js'

export const backupIpcChannels = Object.freeze({
  state: 'nodus:backup:state', create: 'nodus:backup:create', previewRestore: 'nodus:backup:preview-restore',
  scheduleRestore: 'nodus:backup:schedule-restore', cancelRestore: 'nodus:backup:cancel-restore', restart: 'nodus:backup:restart',
})

/**
 * Folders are only ever chosen through the native dialogs below; the renderer cannot name a path.
 * A restore can only be scheduled for the folder the user just previewed.
 */
export function registerBackupIpc(
  ipc: ContextIpcMain,
  service: () => ProfileBackupService,
  dialogs: { readonly destination: () => Promise<string | null>; readonly source: () => Promise<string | null> },
  restart: () => void,
  isTrusted: (event: unknown) => boolean,
): () => void {
  let previewed: string | null = null
  const guard = (event: unknown, input: unknown) => {
    if (!isTrusted(event)) throw new Error('Untrusted backup IPC sender')
    if (input !== undefined) throw new Error('Backup input is not accepted')
  }
  const handlers: ReadonlyArray<readonly [string, (event: unknown, input?: unknown) => unknown]> = [
    [backupIpcChannels.state, (event, input) => { guard(event, input); return service().state() }],
    [backupIpcChannels.create, async (event, input) => { guard(event, input); const path = await dialogs.destination(); return path ? service().create(path) : null }],
    [backupIpcChannels.previewRestore, async (event, input) => {
      guard(event, input); previewed = null
      const path = await dialogs.source(); if (!path) return null
      const preview = await service().inspect(path); previewed = path; return preview
    }],
    [backupIpcChannels.scheduleRestore, async (event, input) => {
      guard(event, input)
      if (!previewed) throw new Error('Choose and review a backup before restoring it')
      const path = previewed; previewed = null
      return service().scheduleRestore(path)
    }],
    [backupIpcChannels.cancelRestore, async (event, input) => { guard(event, input); await service().cancelRestore(); return service().state() }],
    [backupIpcChannels.restart, (event, input) => { guard(event, input); restart() }],
  ]
  for (const [channel, handler] of handlers) ipc.handle(channel, handler)
  return () => { for (const [channel] of handlers) ipc.removeHandler(channel) }
}

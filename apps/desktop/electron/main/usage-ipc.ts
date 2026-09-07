import type { UsageSnapshot } from '@nodus/domain'
import type { ContextIpcMain } from './context-ipc.js'

export function registerUsageIpc(ipc: ContextIpcMain, service: { snapshot(): Promise<UsageSnapshot> }, isTrusted: (event: unknown) => boolean): () => void {
  const channel = 'nodus:usage:snapshot'
  ipc.handle(channel, (event, input) => {
    if (!isTrusted(event)) throw new Error('Untrusted Usage IPC sender')
    if (input !== undefined) throw new Error('Usage input is not accepted')
    return service.snapshot()
  })
  return () => ipc.removeHandler(channel)
}

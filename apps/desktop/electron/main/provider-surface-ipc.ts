import { providerId } from '../shared/provider-surface-policy.js'
import type { ProviderExternalRuntime } from './provider-external-runtime.js'
import type { ContextIpcMain } from './context-ipc.js'

export function registerProviderSurfaceIpc(ipc: ContextIpcMain, runtime: Pick<ProviderExternalRuntime, 'snapshot' | 'open'>, trusted: (event: unknown) => boolean): () => void {
  const operations = ['snapshot', 'open'] as const
  for (const operation of operations) ipc.handle(`nodus:provider-surface:${operation}`, async (event, input) => {
    if (!trusted(event)) throw new Error('Untrusted provider surface sender')
    const provider = providerId(input)
    return runtime[operation](provider)
  })
  return () => { for (const operation of operations) ipc.removeHandler(`nodus:provider-surface:${operation}`) }
}

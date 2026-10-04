import { providerId } from '../shared/provider-surface-policy.js'
import type { ProviderSurfaceRuntime } from './provider-surface-runtime.js'
import type { ContextIpcMain } from './context-ipc.js'

export function registerProviderSurfaceIpc(ipc: ContextIpcMain, runtime: Pick<ProviderSurfaceRuntime, 'snapshot' | 'open' | 'close' | 'reset'>, trusted: (event: unknown) => boolean, confirmReset: () => Promise<boolean>): () => void {
  const operations = ['snapshot', 'open', 'close', 'reset'] as const
  for (const operation of operations) ipc.handle(`nodus:provider-surface:${operation}`, async (event, input) => {
    if (!trusted(event)) throw new Error('Untrusted provider surface sender')
    const provider = providerId(input)
    if (operation === 'reset' && !await confirmReset()) return runtime.snapshot(provider)
    return runtime[operation](provider)
  })
  return () => { for (const operation of operations) ipc.removeHandler(`nodus:provider-surface:${operation}`) }
}

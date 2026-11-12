import type { ContextIpcMain } from './context-ipc.js'
import { remoteBuilderCredentialSchema, remoteBuilderConfigSchema, remoteBuilderPrepareSchema, remoteBuilderDecisionSchema } from '../shared/builder-remote.js'
import { requireNoIpcInput } from './ipc-input.js'
import type { BuilderRemoteService } from './builder-remote-service.js'

export function registerBuilderRemoteIpc(ipc: ContextIpcMain, service: BuilderRemoteService, trusted: (event: unknown) => boolean): () => void {
  const operations: Record<string, (value: unknown) => unknown> = {
    status: value => { requireNoIpcInput(value); return service.status() }, configure: value => service.configure(remoteBuilderConfigSchema.parse(value)),
    credential: value => { const parsed = remoteBuilderCredentialSchema.safeParse(value); if (!parsed.success) throw new Error('Invalid OpenRouter credential format'); return service.saveCredential(parsed.data.secret) },
    disconnect: value => { requireNoIpcInput(value); return service.disconnect() }, prepare: value => service.prepare(remoteBuilderPrepareSchema.parse(value)), decide: value => service.decide(remoteBuilderDecisionSchema.parse(value)),
  }
  for (const [name, operation] of Object.entries(operations)) ipc.handle(`nodus:builder-remote:${name}`, (event, input) => { if (!trusted(event)) throw new Error('Untrusted remote Builder sender'); return operation(input) })
  return () => { service.shutdown(); for (const name of Object.keys(operations)) ipc.removeHandler(`nodus:builder-remote:${name}`) }
}

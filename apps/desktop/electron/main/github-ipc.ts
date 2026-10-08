import type { ContextIpcMain } from './context-ipc.js'
import type { GitHubService } from './github-service.js'

export function registerGitHubIpc(ipc: ContextIpcMain, service: GitHubService, trusted: (event: unknown) => boolean): () => void {
  const operations: Record<string, (input: unknown) => unknown> = {
    open: input => service.open(input), status: () => service.status(), connect: () => service.connect(), cancel: () => service.cancel(), disconnect: () => service.disconnect(), refresh: () => service.refresh(),
    repositories: input => service.repositories(input), repository: input => service.repository(input), project: input => service.project(input), source: input => service.source(input),
    activity: input => service.activity(input), cancelActivity: () => service.cancelActivity(),
  }
  for (const [name, operation] of Object.entries(operations)) ipc.handle(`nodus:github:${name}`, (event, input) => { if (!trusted(event)) throw new Error('Untrusted GitHub sender'); return operation(input) })
  return () => { service.shutdown(); for (const name of Object.keys(operations)) ipc.removeHandler(`nodus:github:${name}`) }
}

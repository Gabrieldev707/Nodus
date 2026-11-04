import type { ContextIpcMain } from './context-ipc.js'
import type { GitHubService } from './github-service.js'
import { z } from 'zod'
import { githubActivityQuerySchema, githubProjectSchema, githubQuerySchema, githubRepositoryQuerySchema, githubSourceSchema, repositoryNameSchema } from '../shared/github.js'
import { requireNoIpcInput } from './ipc-input.js'

export function registerGitHubIpc(ipc: ContextIpcMain, service: GitHubService, trusted: (event: unknown) => boolean): () => void {
  const operations: Record<string, (input: unknown) => unknown> = {
    open: input => service.open(z.object({ repository: repositoryNameSchema.optional() }).strict().parse(input)), status: () => service.status(), connect: () => service.connect(), cancel: () => service.cancel(), disconnect: () => service.disconnect(), refresh: () => service.refresh(),
    repositories: input => service.repositories(githubQuerySchema.parse(input)), repository: input => service.repository(githubRepositoryQuerySchema.parse(input)), project: input => service.project(githubProjectSchema.parse(input)), source: input => service.source(githubSourceSchema.parse(input)),
    activity: input => service.activity(githubActivityQuerySchema.parse(input)), cancelActivity: () => service.cancelActivity(),
  }
  const noInput = new Set(['status', 'connect', 'cancel', 'disconnect', 'refresh', 'cancelActivity'])
  for (const [name, operation] of Object.entries(operations)) ipc.handle(`nodus:github:${name}`, (event, input) => { if (!trusted(event)) throw new Error('Untrusted GitHub sender'); if (noInput.has(name)) requireNoIpcInput(input); return operation(input) })
  return () => { service.shutdown(); for (const name of Object.keys(operations)) ipc.removeHandler(`nodus:github:${name}`) }
}

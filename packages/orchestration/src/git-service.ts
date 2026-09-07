import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

import type { WorkspaceGitStatus } from '@nodus/domain'
import type { GitObservation, GitObserver } from './run-service.js'

const execute = promisify(execFile)

export class GitService implements GitObserver {
  async statuses(cwd: string): Promise<ReadonlyMap<string, WorkspaceGitStatus> | null> {
    try {
      const prefixResult = await execute('git', ['-C', cwd, 'rev-parse', '--show-prefix'], { encoding: 'utf8', windowsHide: true })
      const prefix = prefixResult.stdout.replace(/\r?\n$/u, '')
      const result = await execute('git', ['-C', cwd, 'status', '--porcelain=v1', '-z', '--untracked-files=all', '--ignored=matching', '--', '.'], {
        encoding: 'utf8', windowsHide: true, maxBuffer: 10 * 1024 * 1024,
      })
      const statuses = new Map<string, WorkspaceGitStatus>()
      const records = result.stdout.split('\0').filter(Boolean)
      for (let index = 0; index < records.length; index += 1) {
        const line = records[index]!
        const code = line.slice(0, 2)
        const repositoryPath = line.slice(3)
        // Porcelain -z emits the destination first and a separate source for renames/copies.
        if (code.includes('R') || code.includes('C')) index += 1
        if (!repositoryPath.startsWith(prefix)) continue
        const path = repositoryPath.slice(prefix.length)
        const status: WorkspaceGitStatus = code === '!!' ? 'IGNORED' : code === '??' ? 'UNTRACKED'
          : code.includes('D') ? 'DELETED'
            : code.includes('R') ? 'RENAMED'
              : code.includes('A') ? 'ADDED'
                : 'MODIFIED'
        statuses.set(path.replaceAll('\\', '/'), status)
      }
      return statuses
    } catch {
      return null
    }
  }

  async observe(cwd: string): Promise<GitObservation> {
    try {
      const repository = await execute('git', ['-C', cwd, 'rev-parse', '--is-inside-work-tree'], {
        encoding: 'utf8', windowsHide: true,
      })
      if (repository.stdout.trim() !== 'true') return { available: false, changedFiles: [], diff: null }
      const status = await execute('git', ['-C', cwd, 'status', '--porcelain=v1', '--untracked-files=all'], {
        encoding: 'utf8', windowsHide: true, maxBuffer: 10 * 1024 * 1024,
      })
      const changedFiles = status.stdout.split(/\r?\n/u).filter(Boolean).map((line) => {
        const path = line.slice(3)
        const renamed = path.includes(' -> ') ? path.split(' -> ').at(-1)! : path
        return renamed.replace(/^"|"$/gu, '')
      }).sort()
      let diff: string | null = null
      try {
        const result = await execute('git', ['-C', cwd, 'diff', '--binary', 'HEAD'], {
          encoding: 'utf8', windowsHide: true, maxBuffer: 50 * 1024 * 1024,
        })
        diff = result.stdout.length > 0 ? result.stdout : null
      } catch {
        const result = await execute('git', ['-C', cwd, 'diff', '--binary'], {
          encoding: 'utf8', windowsHide: true, maxBuffer: 50 * 1024 * 1024,
        })
        diff = result.stdout.length > 0 ? result.stdout : null
      }
      return { available: true, changedFiles, diff }
    } catch {
      return { available: false, changedFiles: [], diff: null }
    }
  }
}

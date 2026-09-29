import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, renameSync, writeFileSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { GitService } from './git-service.js'

const temporaryDirectories: string[] = []
afterEach(async () => { await Promise.all(temporaryDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true }))) })

describe('GitService', () => {
  it('observes tracked and untracked changes without mutating the repository', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nodus-git-'))
    temporaryDirectories.push(directory)
    const run = (...args: string[]) => execFileSync('git', args, { cwd: directory, stdio: 'ignore' })
    run('init')
    run('config', 'user.email', 'nodus@example.invalid')
    run('config', 'user.name', 'Nodus Test')
    writeFileSync(join(directory, 'tracked.txt'), 'before\n')
    run('add', 'tracked.txt')
    run('commit', '-m', 'baseline')
    writeFileSync(join(directory, 'tracked.txt'), 'after\n')
    writeFileSync(join(directory, 'new.txt'), 'new\n')

    const observation = await new GitService().observe(directory)

    expect(observation.available).toBe(true)
    expect(observation.changedFiles).toEqual(['new.txt', 'tracked.txt'])
    expect(observation.diff).toContain('tracked.txt')
    expect(await new GitService().statuses(directory)).toEqual(new Map([
      ['new.txt', 'UNTRACKED'],
      ['tracked.txt', 'MODIFIED'],
    ]))
    expect(execFileSync('git', ['status', '--porcelain'], { cwd: directory, encoding: 'utf8' })).toContain('new.txt')
  })

  it('reports repository root, branch, revision and counts a rename as one changed file', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nodus-git-info-'))
    temporaryDirectories.push(directory)
    const run = (...args: string[]) => execFileSync('git', args, { cwd: directory, stdio: 'ignore' })
    run('init'); run('config', 'user.email', 'nodus@example.invalid'); run('config', 'user.name', 'Nodus Test')
    writeFileSync(join(directory, 'before.txt'), 'tracked'); run('add', 'before.txt'); run('commit', '-m', 'base')
    renameSync(join(directory, 'before.txt'), join(directory, 'after.txt')); run('add', '-A')
    const info = await new GitService().projectInfo(directory)
    expect(info).toMatchObject({ available: true, root: directory.replaceAll('\\', '/'), changedFiles: 1 })
    expect(info.branch).toBeTruthy(); expect(info.revision).toMatch(/^[0-9a-f]{40}$/u)
  })

  it('reports non-Git directories as unavailable rather than failing a Run', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nodus-not-git-'))
    temporaryDirectories.push(directory)
    expect(await new GitService().observe(directory)).toEqual({ available: false, changedFiles: [], diff: null })
    expect(await new GitService().statuses(directory)).toBeNull()
  })

  it('preserves non-ASCII filenames in the status projection', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nodus-git-unicode-'))
    temporaryDirectories.push(directory)
    execFileSync('git', ['init'], { cwd: directory, stdio: 'ignore' })
    writeFileSync(join(directory, 'direção.txt'), 'context')
    expect(await new GitService().statuses(directory)).toEqual(new Map([['direção.txt', 'UNTRACKED']]))
  })

  it('projects status relative to a workspace nested inside a repository', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nodus-git-nested-'))
    temporaryDirectories.push(directory)
    execFileSync('git', ['init'], { cwd: directory, stdio: 'ignore' })
    const nested = join(directory, 'nested')
    mkdirSync(nested)
    writeFileSync(join(nested, 'context.txt'), 'context')
    writeFileSync(join(directory, 'outside.txt'), 'outside')
    expect(await new GitService().statuses(nested)).toEqual(new Map([['context.txt', 'UNTRACKED']]))
  })
})

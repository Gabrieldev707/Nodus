import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { ProcessManager } from './process-manager.js'

const temporaryDirectories: string[] = []

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true })))
})

describe('real PTY acceptance', () => {
  it('runs an interactive shell in the project directory and streams its output to disk', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'nodus-real-pty-'))
    temporaryDirectories.push(directory)
    const manager = new ProcessManager({ logRoot: join(directory, 'logs') })
    const session = manager.spawn({ projectId: 'project-real', cwd: directory })
    let output = ''
    let resolveMarker!: () => void
    const marker = new Promise<void>((resolve) => { resolveMarker = resolve })
    const timeout = setTimeout(() => resolveMarker(), 10_000)
    const detach = manager.observe(session.id, (event) => {
      output += event.data
      if (output.includes('NODUS_PTY_OK')) resolveMarker()
    })

    manager.write(session.id, `node -e "console.log(process.cwd());console.log('NODUS_PTY_OK')"\r`)
    await marker
    clearTimeout(timeout)
    await manager.flush(session.id)

    expect(output).toContain('NODUS_PTY_OK')
    expect(output.toLowerCase()).toContain(directory.toLowerCase())
    expect(await readFile(session.logPath!, 'utf8')).toContain('NODUS_PTY_OK')
    detach()
    await manager.shutdown()
  }, 15_000)
})

import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { ProcessManager, type PtyProcess } from './process-manager.js'
import { ShellAdapter } from './shell-adapter.js'

const silentPty: PtyProcess = {
  pid: 7,
  process: 'fake',
  write() {}, resize() {}, kill() {}, pause() {}, resume() {},
  onData: () => ({ dispose() {} }),
  onExit: () => ({ dispose() {} }),
}

describe('ShellAdapter', () => {
  it('implements the provider-neutral session contract over ProcessManager', async () => {
    const root = mkdtempSync(join(tmpdir(), 'nodus-shell-adapter-'))
    const manager = new ProcessManager({ logRoot: join(root, 'logs'), ptyFactory: { spawn: () => silentPty } })
    const adapter = new ShellAdapter(manager)

    expect(adapter.id).toBe('shell')
    expect((await adapter.detectAvailability()).available).toBe(true)
    const handle = await adapter.startSession({ projectId: 'project-1', cwd: root })
    await adapter.send(handle, { text: 'pwd\r' })
    await adapter.interrupt(handle)
    await adapter.stop(handle)
    expect(manager.getStatus(handle.sessionId)).toBe('STOPPING')
  })
})

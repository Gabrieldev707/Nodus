import { execFileSync } from 'node:child_process'
import { describe, expect, it } from 'vitest'
import { resolveCodexLaunch } from './codex-adapter.js'
import { resolveProviderLaunch } from './provider-cli-adapter.js'

const installed = (name: string) => { try { execFileSync('where.exe', [name], { stdio: 'ignore' }); return true } catch { return false } }

// node-pty on Windows ignores PATHEXT: a launch file without an extension fails with "File not found".
describe.runIf(process.platform === 'win32')('Windows CLI launch files are directly spawnable', () => {
  it.runIf(installed('codex.cmd') || installed('codex.exe'))('Codex resolves to an .exe', async () => {
    expect((await resolveCodexLaunch()).file).toMatch(/\.exe$/iu)
  })
  it.runIf(installed('claude.exe'))('a native Claude Code install is launched directly', async () => {
    const launch = await resolveProviderLaunch('claude')
    expect(launch.file).toMatch(/claude\.exe$/iu)
    expect(launch.argsPrefix).toEqual([])
  })
})

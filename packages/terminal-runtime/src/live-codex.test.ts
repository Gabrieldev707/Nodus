import { execFileSync } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { afterEach, describe, expect, it } from 'vitest'

import { CodexAdapter } from './codex-adapter.js'

const temporaryDirectories: string[] = []
afterEach(async () => { await Promise.all(temporaryDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true }))) })

describe.runIf(process.env['NODUS_LIVE_CODEX'] === '1')('live Codex CLI adapter', () => {
  it('preserves official auth and maps an ephemeral read-only invocation to deterministic events', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'nodus-live-codex-'))
    temporaryDirectories.push(directory)
    execFileSync('git', ['init'], { cwd: directory, stdio: 'ignore' })
    const contextPath = join(directory, 'context.txt')
    writeFileSync(contextPath, 'Validation token: NODUS_CODEX_ADAPTER_OK\n')
    const adapter = new CodexAdapter({ sandbox: 'read-only' })
    const availability = await adapter.detectAvailability()
    expect(availability.available).toBe(true)
    let output = ''
    let exitCode: number | null = null

    for await (const event of adapter.execute({
      projectId: 'live-validation', cwd: directory, runId: 'live-run', contextPath,
      instruction: 'Read the provided context and respond with exactly NODUS_CODEX_ADAPTER_OK. Do not run tools or change files.',
    })) {
      if (event.type === 'OUTPUT') output += event.data
      if (event.type === 'COMPLETED') exitCode = event.exitCode
    }

    expect(exitCode).toBe(0)
    expect(output).toContain('NODUS_CODEX_ADAPTER_OK')
    expect(adapter.getRunSession('live-run')).toBeNull()
  }, 120_000)
})

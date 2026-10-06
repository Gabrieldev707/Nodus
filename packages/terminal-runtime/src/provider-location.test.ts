import type * as ChildProcess from 'node:child_process'
import { describe, expect, it, vi } from 'vitest'
const detection = vi.hoisted(() => ({ cause: null as unknown }))
vi.mock('node:child_process', async original => ({ ...(await original<typeof ChildProcess>()), execFile: (_file: unknown, _args: unknown, _options: unknown, callback: (cause: unknown) => void) => { callback(detection.cause) } }))
import { locateProviderShim } from './provider-cli-adapter.js'
describe('Windows CLI absence diagnostics', () => {
  it('uses the missing-command exit code without decoding localized console bytes, preserving cause', async () => {
    detection.cause = Object.assign(new Error('localized console bytes unavailable'), { code: 1 })
    await expect(locateProviderShim('missing-provider')).rejects.toMatchObject({ message: 'missing-provider CLI shim was not found on PATH', cause: detection.cause })
  })
  it('preserves timeout and other failures rather than calling them a missing installation', async () => {
    for (const cause of [Object.assign(new Error('timeout'), { killed: true }), Object.assign(new Error('access denied'), { code: 'EACCES' })]) { detection.cause = cause; await expect(locateProviderShim('provider')).rejects.toBe(cause) }
  })
})

import { expect, it, vi } from 'vitest'

import { ev12IpcChannels, registerEv12Ipc } from './ev12-ipc.js'

const projectId = '10000000-0000-4000-8000-000000000001'
it('exposes only validated trusted EV12 capabilities and unregisters them', async () => {
  const handlers = new Map<string, (...args: unknown[]) => unknown>()
  const permissions = { snapshot: vi.fn(() => ({ pending: [], recent: [], rules: [] })), resolve: vi.fn(), saveRule: vi.fn(), removeRule: vi.fn() }
  const recovery = { snapshot: vi.fn(() => null) }
  const bundles = { create: vi.fn(() => ({ manifest: { counts: {} } })), exportFile: vi.fn(), previewFile: vi.fn(), importFile: vi.fn() }
  const dispose = registerEv12Ipc({ handle: (channel, handler) => handlers.set(channel, handler), removeHandler: channel => handlers.delete(channel) }, { permissions, recovery, bundles } as never, { exportPath: vi.fn(async () => null), importPath: vi.fn(async () => null), workspacePath: vi.fn(async () => null) }, event => event === 'trusted')
  expect(handlers.size).toBe(Object.keys(ev12IpcChannels).length)
  expect(await handlers.get(ev12IpcChannels.permissionSnapshot)!('trusted', { projectId })).toEqual({ pending: [], recent: [], rules: [] })
  expect(() => handlers.get(ev12IpcChannels.permissionSnapshot)!('untrusted', {})).toThrow('Untrusted EV12 IPC sender')
  expect(() => handlers.get(ev12IpcChannels.permissionRemoveRule)!('trusted', { id: '../bad' })).toThrow('Invalid EV12 capability input')
  dispose(); expect(handlers.size).toBe(0)
})

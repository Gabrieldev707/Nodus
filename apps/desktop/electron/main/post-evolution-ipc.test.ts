import { describe, expect, it, vi } from 'vitest'
import type { CoreApplication } from '@nodus/core'
import type { BrowserWindow } from 'electron'
import { registerLibraryIpc } from './library-ipc.js'
import { registerProviderFocusIpc } from './provider-focus-ipc.js'
import type { ProviderFocusRuntime } from './provider-focus-runtime.js'
const projectId = '10000000-0000-4000-8000-000000000001', nodeId = '10000000-0000-4000-8000-000000000002', owner = '10000000-0000-4000-8000-000000000003'
function ipcFixture() {
  const handlers = new Map<string, (event: unknown, value?: unknown) => unknown>()
  return { handlers, ipc: { handle: (name: string, handler: (event: unknown, value?: unknown) => unknown) => { handlers.set(name, handler) }, removeHandler: (name: string) => { handlers.delete(name) } } }
}
describe('Post EV15-C trust boundary', () => {
  it('rejects every Library operation from remote senders before invoking Core', () => {
    const { ipc, handlers } = ipcFixture(), propose = vi.fn(), apply = vi.fn()
    const service = { propose, apply } as unknown as CoreApplication['library']
    const dispose = registerLibraryIpc(ipc, service, event => event === 'trusted-main-frame')
    for (const handler of handlers.values()) expect(() => handler('remote-provider')).toThrow('Untrusted Library sender')
    const request = { projectId, blueprintId: 'web_app', blueprintVersion: 1, answers: { idea: 'Fixture', region: '', goal: 'BUILD', research: false, acknowledgedMissing: [] } }
    expect(() => handlers.get('nodus:library:propose')!('trusted-main-frame', { ...request, execute: true })).toThrow()
    expect(() => handlers.get('nodus:library:apply')!('trusted-main-frame', { projectId, draftId: '../escape' })).toThrow()
    expect(propose).not.toHaveBeenCalled(); expect(apply).not.toHaveBeenCalled()
    handlers.get('nodus:library:propose')!('trusted-main-frame', request); expect(propose).toHaveBeenCalledWith(request)
    dispose(); expect(handlers.size).toBe(0)
  })
  it('rejects provider arbitrary URLs, invalid bounds and foreign node ownership', () => {
    const { ipc, handlers } = ipcFixture(), connect = vi.fn(), open = vi.fn(), shutdown = vi.fn()
    const runtime = { connect, open, shutdown } as unknown as ProviderFocusRuntime
    const scope = vi.fn((project: string) => { if (project !== projectId) throw new Error('Foreign project') })
    const dispose = registerProviderFocusIpc(ipc, runtime, {} as BrowserWindow, event => event === 'trusted-main-frame', scope)
    for (const handler of handlers.values()) expect(() => handler('remote-provider')).toThrow('Untrusted provider Focus sender')
    const request = { projectId, nodeId, owner, provider: 'chatgpt' }, bounds = { x: 0, y: 0, width: 600, height: 300 }
    expect(() => handlers.get('nodus:provider-focus:open')!('trusted-main-frame', { ...request, bounds, url: 'https://attacker.invalid' })).toThrow()
    expect(() => handlers.get('nodus:provider-focus:open')!('trusted-main-frame', { ...request, bounds: { ...bounds, x: -1 } })).toThrow()
    expect(() => handlers.get('nodus:provider-focus:connect')!('trusted-main-frame', { ...request, projectId: owner })).toThrow('Foreign project')
    expect(connect).not.toHaveBeenCalled(); expect(open).not.toHaveBeenCalled()
    handlers.get('nodus:provider-focus:connect')!('trusted-main-frame', request); expect(connect).toHaveBeenCalledWith('chatgpt')
    dispose(); expect(shutdown).toHaveBeenCalledOnce(); expect(handlers.size).toBe(0)
  })
})

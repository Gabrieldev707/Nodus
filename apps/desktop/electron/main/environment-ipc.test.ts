import { describe, expect, it, vi } from 'vitest'
import { environmentIpcChannels, registerEnvironmentIpc, type EnvironmentIpcMain } from './environment-ipc.js'

const projectId = '10000000-0000-4000-8000-000000000001'
const sessionId = '10000000-0000-4000-8000-000000000002'

describe('EV9 environment IPC', () => {
  it('exposes only scoped identifiers, validates input and rejects untrusted senders', async () => {
    const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
    const ipc: EnvironmentIpcMain = { handle: (channel, handler) => handlers.set(channel, handler), removeHandler: channel => { handlers.delete(channel) } }
    const service = { snapshot: vi.fn(() => ({ project: { id: projectId } })), activity: vi.fn(() => [{ id: 'activity-1' }]), interrupt: vi.fn(), stop: vi.fn(), log: vi.fn(() => ({ content: 'ok' })) }
    const dispose = registerEnvironmentIpc(ipc, service, event => event === 'trusted')
    expect([...handlers.keys()].sort()).toEqual(Object.values(environmentIpcChannels).sort())
    await handlers.get(environmentIpcChannels.snapshot)!('trusted', { projectId })
    expect(handlers.get(environmentIpcChannels.activity)!('trusted', { projectId })).toEqual([{ id: 'activity-1' }])
    expect(service.activity).toHaveBeenCalledWith(projectId)
    expect(() => handlers.get(environmentIpcChannels.activity)!('untrusted', { projectId })).toThrow('Untrusted environment IPC sender')
    await handlers.get(environmentIpcChannels.interrupt)!('trusted', { projectId, sessionId })
    expect(service.interrupt).toHaveBeenCalledWith(projectId, sessionId)
    expect(() => handlers.get(environmentIpcChannels.stop)!('trusted', { projectId, sessionId, processId: 42 })).toThrow('Invalid environment input')
    expect(() => handlers.get(environmentIpcChannels.log)!('untrusted', { projectId, sessionId })).toThrow('Untrusted environment IPC sender')
    dispose(); expect(handlers.size).toBe(0)
  })
})

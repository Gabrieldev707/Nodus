import { describe, expect, it, vi } from 'vitest'

import { registerTerminalIpc, terminalIpcChannels } from './terminal-ipc.js'

const projectId = '10000000-0000-4000-8000-000000000001'
const nodeId = '10000000-0000-4000-8000-000000000002'
const sessionId = '10000000-0000-4000-8000-000000000003'

describe('EV5 Terminal IPC boundary', () => {
  it('leases visible Shell streams so late disposal cannot detach a replacement view', async () => {
    const handlers = new Map<string,(event: unknown,input?: unknown)=>unknown>()
    const first = {next:vi.fn(()=>new Promise<IteratorResult<never>>(()=>undefined)),return:vi.fn(async()=>({done:true as const,value:undefined}))}
    const second = {next:vi.fn(()=>new Promise<IteratorResult<never>>(()=>undefined)),return:vi.fn(async()=>({done:true as const,value:undefined}))}
    let next=0
    const service={snapshot:vi.fn(),start:vi.fn(),write:vi.fn(),resize:vi.fn(),interrupt:vi.fn(),stop:vi.fn(),observe:vi.fn(()=>({[Symbol.asyncIterator]:()=>[first,second][next++]!}))}
    const dispose=registerTerminalIpc({handle:(channel,handler)=>handlers.set(channel,handler),removeHandler:channel=>handlers.delete(channel)},service,()=>true)
    const event={sender:{send:vi.fn()}}, scope={projectId,nodeId:null,sessionId}, old={...scope,subscriptionId:nodeId}, replacement={...scope,subscriptionId:projectId}
    await handlers.get(terminalIpcChannels.attach)!(event,old); await handlers.get(terminalIpcChannels.attach)!(event,replacement)
    await handlers.get(terminalIpcChannels.detach)!(event,old)
    expect(first.return).toHaveBeenCalledOnce(); expect(second.return).not.toHaveBeenCalled()
    await handlers.get(terminalIpcChannels.attach)!(event,replacement); expect(service.observe).toHaveBeenCalledTimes(2)
    await expect(Promise.resolve().then(()=>handlers.get(terminalIpcChannels.write)!(event,{...scope,data:'echo hi',subscriptionId:nodeId}))).rejects.toThrow('Invalid')
    dispose(); expect(second.return).toHaveBeenCalledOnce()
  })
  it('validates sender and ownership before exposing PTY capabilities', async () => {
    const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
    const service = {
      snapshot: vi.fn(() => ({ session: null, scrollback: '' })),
      start: vi.fn(() => ({ id: sessionId })), write: vi.fn(), resize: vi.fn(), interrupt: vi.fn(), stop: vi.fn(),
      observe: vi.fn((): AsyncIterable<never> => ({ async *[Symbol.asyncIterator]() {} })),
    }
    const dispose = registerTerminalIpc({ handle: (channel, handler) => handlers.set(channel, handler), removeHandler: channel => handlers.delete(channel) }, service, event => event === 'trusted')
    expect([...handlers.keys()].sort()).toEqual(Object.values(terminalIpcChannels).sort())
    await expect(Promise.resolve().then(() => handlers.get(terminalIpcChannels.snapshot)!('guest', { projectId, nodeId }))).rejects.toThrow('Untrusted')
    await expect(Promise.resolve().then(() => handlers.get(terminalIpcChannels.write)!('trusted', { projectId, nodeId, sessionId, data: 'pwd\r' }))).resolves.toBeUndefined()
    expect(service.write).toHaveBeenCalledWith(projectId, nodeId, sessionId, 'pwd\r')
    await expect(Promise.resolve().then(() => handlers.get(terminalIpcChannels.resize)!('trusted', { projectId, nodeId, sessionId, columns: 0, rows: 10 }))).rejects.toThrow('Invalid')
    dispose(); expect(handlers.size).toBe(0)
  })

  it('isolates output observers by sender identity and session', async () => {
    const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
    const iterators = [0, 1].map(() => ({ next: vi.fn(() => new Promise<IteratorResult<never>>(() => undefined)), return: vi.fn(async () => ({ done: true as const, value: undefined })) }))
    let index = 0
    const service = {
      snapshot: vi.fn(), start: vi.fn(), write: vi.fn(), resize: vi.fn(), interrupt: vi.fn(), stop: vi.fn(),
      observe: vi.fn(() => ({ [Symbol.asyncIterator]: () => iterators[index++]! })),
    }
    const dispose = registerTerminalIpc({ handle: (channel, handler) => handlers.set(channel, handler), removeHandler: channel => handlers.delete(channel) }, service, () => true)
    const first = { sender: { send: vi.fn() } }; const second = { sender: { send: vi.fn() } }; const scope = { projectId, nodeId, sessionId }
    await handlers.get(terminalIpcChannels.attach)!(first, scope); await handlers.get(terminalIpcChannels.attach)!(second, scope)
    expect(service.observe).toHaveBeenCalledTimes(2)
    await handlers.get(terminalIpcChannels.detach)!(first, scope)
    expect(iterators[0]!.return).toHaveBeenCalledOnce(); expect(iterators[1]!.return).not.toHaveBeenCalled()
    dispose(); expect(iterators[1]!.return).toHaveBeenCalledOnce()
  })

  it('keeps a replacement stream owned when a detached iterator finishes late', async () => {
    const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>()
    let finishOld!: (result: IteratorResult<never>) => void
    const oldIterator = { next: vi.fn(() => new Promise<IteratorResult<never>>(resolve => { finishOld = resolve })), return: vi.fn(async () => ({ done: true as const, value: undefined })) }
    const newIterator = { next: vi.fn(() => new Promise<IteratorResult<never>>(() => undefined)), return: vi.fn(async () => ({ done: true as const, value: undefined })) }
    let index = 0
    const service = { snapshot: vi.fn(), start: vi.fn(), write: vi.fn(), resize: vi.fn(), interrupt: vi.fn(), stop: vi.fn(), observe: vi.fn(() => ({ [Symbol.asyncIterator]: () => [oldIterator, newIterator][index++]! })) }
    const dispose = registerTerminalIpc({ handle: (channel, handler) => handlers.set(channel, handler), removeHandler: channel => handlers.delete(channel) }, service, () => true)
    const event = { sender: { send: vi.fn() } }; const scope = { projectId, nodeId, sessionId }
    await handlers.get(terminalIpcChannels.attach)!(event, scope)
    await handlers.get(terminalIpcChannels.detach)!(event, scope)
    await handlers.get(terminalIpcChannels.attach)!(event, scope)
    finishOld({ done: true, value: undefined }); await Promise.resolve(); await Promise.resolve()
    await handlers.get(terminalIpcChannels.attach)!(event, scope)
    expect(service.observe).toHaveBeenCalledTimes(2)
    await handlers.get(terminalIpcChannels.detach)!(event, scope)
    expect(newIterator.return).toHaveBeenCalledOnce()
    dispose()
  })
})

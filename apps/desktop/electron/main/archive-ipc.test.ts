import { randomUUID } from 'node:crypto'
import { describe, expect, it, vi } from 'vitest'
import type { ArchiveService } from '@nodus/core'
import { registerArchiveIpc } from './archive-ipc.js'

describe('History IPC capability boundary', () => {
  it('exposes only bounded local operations and denies untrusted frames, arbitrary fields and invalid ranges', () => {
    const handlers = new Map<string,(event: unknown,input?: unknown) => unknown>()
    const list = vi.fn(() => [])
    const capture = vi.fn()
    const source = vi.fn()
    const dispose = registerArchiveIpc({ handle: (name,handler) => handlers.set(name,handler), removeHandler: name => { handlers.delete(name) } }, { list,capture,useAsSource: source } as unknown as ArchiveService, event => event === 'trusted-main-frame')
    expect(handlers.size).toBe(9)
    expect([...handlers.keys()].some(name => /delete|resume|cookie|browser|scrape/.test(name))).toBe(false)
    expect(() => handlers.get('nodus:archive:list')!('remote-frame',{})).toThrow('Untrusted')
    expect(() => handlers.get('nodus:archive:list')!('trusted-main-frame',{ path: 'C:/private',limit: 100000 })).toThrow('Invalid bounded')
    expect(() => handlers.get('nodus:archive:source')!('trusted-main-frame',{ projectId: randomUUID(),archiveId: randomUUID(),range: { start: 8,end: 1 } })).toThrow('Invalid bounded')
    handlers.get('nodus:archive:list')!('trusted-main-frame',{ query: 'literal %_' })
    expect(list).toHaveBeenCalledWith({ query: 'literal %_',offset: 0,limit: 30,pinnedOnly: false })
    expect(capture).not.toHaveBeenCalled(); expect(source).not.toHaveBeenCalled()
    dispose(); expect(handlers.size).toBe(0)
  })
})

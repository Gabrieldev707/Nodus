import { describe, expect, it, vi } from 'vitest'

import { conversationIpcChannels, registerConversationIpc } from './conversation-ipc.js'

const input = {
  projectId: '10000000-0000-4000-8000-000000000001', nodeId: '10000000-0000-4000-8000-000000000002',
  providerId: 'chatgpt', conversationSessionId: null, destination: { kind: 'TERMINAL', id: '10000000-0000-4000-8000-000000000003' },
  instruction: 'Review the selected text', selectedText: 'Keep ownership in Core.',
}

describe('EV5 Conversation capture IPC', () => {
  it('accepts only trusted explicit capture input', async () => {
    const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>(); const capture = vi.fn()
    const dispose = registerConversationIpc({ handle: (channel, handler) => handlers.set(channel, handler), removeHandler: channel => handlers.delete(channel) }, { capture }, event => event === 'trusted')
    expect([...handlers.keys()]).toEqual([conversationIpcChannels.capture])
    await expect(Promise.resolve().then(() => handlers.get(conversationIpcChannels.capture)!('guest', input))).rejects.toThrow('Untrusted')
    await expect(Promise.resolve().then(() => handlers.get(conversationIpcChannels.capture)!('trusted', { ...input, selectedText: '' }))).rejects.toThrow('Invalid')
    await handlers.get(conversationIpcChannels.capture)!('trusted', input)
    expect(capture).toHaveBeenCalledWith(input)
    dispose(); expect(handlers.size).toBe(0)
  })
})

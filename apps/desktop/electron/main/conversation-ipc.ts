import { captureConversationSelectionInputSchema, entityIdSchema, type Handoff } from '@nodus/domain'
import { z } from 'zod'

import type { ContextIpcMain } from './context-ipc.js'

export const conversationIpcChannels = Object.freeze({ capture: 'nodus:conversation:capture', propose: 'nodus:conversation:propose' })
const captureSchema = captureConversationSelectionInputSchema.extend({ nodeId: entityIdSchema })
export type ConversationNodeCaptureInput = z.infer<typeof captureSchema>
const proposeSchema = z.object({ projectId: entityIdSchema, nodeId: entityIdSchema, providerId: z.enum(['manual', 'chatgpt', 'claude', 'gemini']), instruction: z.string().trim().min(1).max(32_768), selectedText: z.string().trim().min(1).max(2_000_000), sourceIds: z.array(entityIdSchema).max(1000).refine(ids => new Set(ids).size === ids.length) }).strict()

export function registerConversationIpc(
  ipc: ContextIpcMain,
  service: { capture(input: ConversationNodeCaptureInput): Handoff | Promise<Handoff>; propose?: (input: z.infer<typeof proposeSchema>) => unknown },
  isTrusted: (event: unknown) => boolean,
): () => void {
  ipc.handle(conversationIpcChannels.capture, (event, input) => {
    if (!isTrusted(event)) throw new Error('Untrusted Conversation IPC sender')
    const parsed = captureSchema.safeParse(input)
    if (!parsed.success) throw new Error('Invalid explicit Conversation capture input')
    return service.capture(parsed.data)
  })
  if (service.propose) ipc.handle(conversationIpcChannels.propose, (event, input) => { if (!isTrusted(event)) throw new Error('Untrusted Conversation IPC sender'); return service.propose!(proposeSchema.parse(input)) })
  return () => { ipc.removeHandler(conversationIpcChannels.capture); if (service.propose) ipc.removeHandler(conversationIpcChannels.propose) }
}

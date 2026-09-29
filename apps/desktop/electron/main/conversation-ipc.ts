import { captureConversationSelectionInputSchema, entityIdSchema, type Handoff } from '@nodus/domain'
import type { z } from 'zod'

import type { ContextIpcMain } from './context-ipc.js'

export const conversationIpcChannels = Object.freeze({ capture: 'nodus:conversation:capture' })
const captureSchema = captureConversationSelectionInputSchema.extend({ nodeId: entityIdSchema })
export type ConversationNodeCaptureInput = z.infer<typeof captureSchema>

export function registerConversationIpc(
  ipc: ContextIpcMain,
  service: { capture(input: ConversationNodeCaptureInput): Handoff | Promise<Handoff> },
  isTrusted: (event: unknown) => boolean,
): () => void {
  ipc.handle(conversationIpcChannels.capture, (event, input) => {
    if (!isTrusted(event)) throw new Error('Untrusted Conversation IPC sender')
    const parsed = captureSchema.safeParse(input)
    if (!parsed.success) throw new Error('Invalid explicit Conversation capture input')
    return service.capture(parsed.data)
  })
  return () => ipc.removeHandler(conversationIpcChannels.capture)
}

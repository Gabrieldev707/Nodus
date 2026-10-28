import type { NativeConversation, NativeConversationSnapshot } from '@nodus/domain'
type Scope = { projectId: string; nodeId: string }
type Port = {
  snapshot(projectId: string, nodeId: string): Promise<NativeConversationSnapshot>
  create(input: unknown): Promise<NativeConversation>
  draft(input: unknown): Promise<NativeConversation>
}
/** Caller flushes mounted editors first. Preserve the authoritative draft and CAS version. */
export async function attachDraftSource(port: Port, scope: Scope, sourceId: string) {
  const snapshot = await port.snapshot(scope.projectId, scope.nodeId)
  let thread = snapshot.conversations.find(item => item.id === snapshot.selectedId)
  if (snapshot.selectedId && !thread) throw Error('Selected conversation is unavailable')
  thread ??= await port.create({ ...scope, provider: 'LOCAL' })
  if (thread.draftSourceIds.includes(sourceId)) return thread
  if (thread.draftSourceIds.length >= 50) throw Error('Conversation already has 50 references. Remove one before adding another.')
  return port.draft({ ...scope, conversationId: thread.id, draft: thread.draft,
    attachments: thread.draftAttachments, sourceIds: [...thread.draftSourceIds, sourceId], expectedVersion: thread.draftVersion })
}

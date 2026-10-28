import type { Handoff } from '@nodus/domain'

/** Follow persisted provenance, never titles or current selection. Reject broken/cross-project/cyclic chains. */
export function conversationOrigin(projectId: string, handoffId: string | null, get: (id: string) => Handoff | null): string | null {
 const visited = new Set<string>()
 while (handoffId && visited.size < 100) {
  if (visited.has(handoffId)) return null
  visited.add(handoffId)
  const handoff = get(handoffId)
  if (!handoff || handoff.projectId !== projectId) return null
  if (handoff.source.kind === 'CONVERSATION') return handoff.source.id
  if (handoff.source.kind !== 'HANDOFF') return null
  handoffId = handoff.source.id
 }
 return null
}

import type { SessionVisual } from '@nodus/domain'

/** Keep unsaved work, never a clean copy that could later overwrite an external edit. */
export function updateNoteDrafts(drafts: SessionVisual['noteDrafts'], nodeId: string, markdown: string, baseVersion: number | null, savedMarkdown: string): SessionVisual['noteDrafts'] {
  const next = { ...drafts }
  if (markdown === savedMarkdown) delete next[nodeId]
  else next[nodeId] = { markdown, baseVersion }
  return next
}

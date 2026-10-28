import type { Source } from '@nodus/domain'

export const NODUS_SOURCE_DRAG_TYPE = 'application/x-nodus-source'
export const contextPreviewText = (content: string): string => content.length > 20_000
  ? `${content.slice(0, 20_000)}\n… preview truncated; exact bytes remain in the snapshot`
  : content

const labels: Readonly<Record<Source['type'], string>> = {
  FILE: 'File', FOLDER: 'Folder', NOTE: 'Note', DIAGRAM: 'Diagram', GIT_STATUS: 'Git status',
  GIT_DIFF: 'Git diff', GIT_COMMIT: 'Git commit', RUN_RESULT: 'Run result',
  CAPTURED_TRANSCRIPT_SELECTION: 'Captured transcript selection', CONVERSATION_SELECTION: 'Conversation selection', WEB_SOURCE: 'Web source',
  DOCUMENTATION_URL: 'Documentation URL', REPOSITORY_REFERENCE: 'Repository reference',
  EXTERNAL_INTEGRATION: 'External integration',
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/iu

export function sourceDragPayload(source: Pick<Source, 'id' | 'projectId'>): string {
  return JSON.stringify({ version: 1, projectId: source.projectId, sourceId: source.id })
}

export function parseSourceDrag(payload: string, projectId: string): { readonly sourceId: string } | null {
  try {
    const value = JSON.parse(payload) as { version?: unknown; projectId?: unknown; sourceId?: unknown }
    return value.version === 1 && value.projectId === projectId && typeof value.sourceId === 'string' && uuid.test(value.sourceId)
      ? { sourceId: value.sourceId } : null
  } catch { return null }
}

export function describeSource(source: Source) {
  const title = source.locator.path ?? source.locator.url ?? source.locator.reference ?? source.locator.noteId ?? source.locator.diagramId ?? source.locator.runId ?? source.id
  return {
    title,
    kind: labels[source.type],
    origin: source.origin,
    range: source.locator.range ? `L${source.locator.range.startLine}–L${source.locator.range.endLine}` : null,
    trust: source.trust === 'UNTRUSTED_DATA' ? 'Untrusted data' : 'Trusted local data',
    reference: source.referenceMode === 'LIVE_REFERENCE' ? 'Live reference' : 'Captured reference',
    size: source.baselineBytes === null ? 'Size unavailable' : `${source.baselineBytes.toLocaleString('en-US')} bytes`,
  }
}

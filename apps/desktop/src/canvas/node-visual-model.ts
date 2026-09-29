import type { Diagram, NodeType, WorkspaceEntry } from '@nodus/domain'

const tabs = Object.freeze({
  TERMINAL: ['Terminal', 'Changes', 'Context', 'Run'],
  CONVERSATION: ['Conversation', 'Sources', 'Handoffs'],
  BROWSER: ['Browser', 'Sources', 'Activity'],
  FILES: ['Files', 'Changes', 'Git'],
  DIAGRAM: ['Canvas', 'Structure', 'Sources'],
  NOTE: ['Note'],
} satisfies Readonly<Record<NodeType, readonly string[]>>)

export function nodeTabs(type: NodeType): readonly string[] { return tabs[type] }

export function previewNote(markdown: string, limit = 5): string[] {
  return markdown.split(/\r?\n/u).map(line => line
    .replace(/^\s{0,3}#{1,6}\s+/u, '')
    .replace(/^\s*[-*+]\s+(?:\[[ xX]\]\s*)?/u, '')
    .replace(/[*_`>#]/gu, '').trim())
    .filter(Boolean).slice(0, limit)
}

export interface FilePreviewItem {
  readonly depth: number
  readonly kind: WorkspaceEntry['kind']
  readonly label: string
  readonly selected: boolean
  readonly gitStatus: WorkspaceEntry['gitStatus']
}

export function previewFiles(entries: readonly WorkspaceEntry[], limit = 7): FilePreviewItem[] {
  const result: FilePreviewItem[] = []
  const visit = (items: readonly WorkspaceEntry[], depth: number) => {
    for (const item of items) {
      if (result.length >= limit) return
      result.push({ depth, kind: item.kind, label: item.name, selected: item.selected, gitStatus: item.gitStatus })
      visit(item.children, depth + 1)
    }
  }
  visit(entries, 0)
  return result
}

export function previewDiagram(diagram: Pick<Diagram, 'elements' | 'edges'> | null, limit = 6): Diagram['elements'] {
  return diagram?.elements.slice(0, limit) ?? []
}

export function terminalDimensions(width: number, height: number): { columns: number; rows: number } {
  return {
    columns: Math.max(20, Math.min(240, Math.floor((width - 46) / 7))),
    rows: Math.max(4, Math.min(80, Math.floor((height - 82) / 13))),
  }
}

export function configurationText(configuration: Readonly<Record<string, unknown>>, key: string, fallback: string): string {
  const value = configuration[key]
  return typeof value === 'string' && value.trim() ? value.trim() : fallback
}

export interface ConversationTranscriptEntry {
  readonly role: 'USER' | 'ASSISTANT' | 'EXCERPT'
  readonly text: string
}

export function conversationTranscript(selection: string): ConversationTranscriptEntry[] {
  const lines = selection.split(/\r?\n/u)
  const entries: { role: ConversationTranscriptEntry['role']; lines: string[] }[] = []
  for (const source of lines) {
    const line = source.trim()
    if (!line) continue
    const speaker = /^(User|Assistant):\s*(.*)$/iu.exec(line)
    if (speaker) {
      entries.push({ role: speaker[1]!.toUpperCase() as 'USER' | 'ASSISTANT', lines: [speaker[2]!] })
      continue
    }
    const current = entries.at(-1)
    if (current) current.lines.push(line)
    else entries.push({ role: 'EXCERPT', lines: [line] })
  }
  return entries.map(entry => ({ role: entry.role, text: entry.lines.join('\n') }))
}

import type { ChecklistItemStatus } from './entities.js'

export interface ParsedChecklistItem {
  readonly line: number
  readonly text: string
  readonly checked: boolean
  readonly occurrence: number
  readonly identityKey: string
}

const checklistTransitions: Readonly<Record<ChecklistItemStatus, readonly ChecklistItemStatus[]>> = {
  TODO: ['RUNNING', 'SKIPPED'],
  RUNNING: ['DONE', 'BLOCKED', 'SKIPPED'],
  DONE: [],
  BLOCKED: ['TODO', 'SKIPPED'],
  SKIPPED: ['TODO'],
}

export function parseExecutableChecklist(markdown: string): ParsedChecklistItem[] {
  const occurrences = new Map<string, number>()
  const items: ParsedChecklistItem[] = []
  for (const [line, content] of markdown.split('\n').entries()) {
    const match = /^(?:\s*[-*+]\s+\[)( |x|X)\]\s*(.*)$/u.exec(content)
    if (!match) continue
    const text = match[2] ?? ''
    const occurrence = occurrences.get(text) ?? 0
    occurrences.set(text, occurrence + 1)
    items.push({ line, text, checked: match[1]?.toLowerCase() === 'x', occurrence, identityKey: `${text}\0${occurrence}` })
  }
  return items
}

export function transitionChecklistItem(current: ChecklistItemStatus, next: ChecklistItemStatus): ChecklistItemStatus {
  if (!checklistTransitions[current].includes(next)) throw new Error(`Illegal checklist transition: ${current} -> ${next}`)
  return next
}

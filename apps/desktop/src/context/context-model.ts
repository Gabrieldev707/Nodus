export interface ChecklistProjection { readonly line: number; readonly checked: boolean; readonly label: string }

export function reconcileSavedDraft(submitted: string, current: string, persisted: string): string {
  return current === submitted ? persisted : current
}

export function checklistItems(markdown: string): ChecklistProjection[] {
  const result: ChecklistProjection[] = []
  for (const [line, content] of markdown.split('\n').entries()) {
    const match = /^(?:\s*[-*+]\s+\[)( |x|X)\]\s*(.*)$/u.exec(content)
    if (match) result.push({ line, checked: match[1]?.toLowerCase() === 'x', label: match[2] ?? '' })
  }
  return result
}

export function nextDiagramElementId(elements: readonly { readonly id: string }[], prefix = 'n'): string {
  const ids = new Set(elements.map((element) => element.id))
  for (let value = 1; ; value += 1) {
    const id = `${prefix}${value}`
    if (!ids.has(id)) return id
  }
}

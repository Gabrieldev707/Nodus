import type { DiagramEdge, DiagramElement } from './entities.js'

export interface DependencyDiagram {
  readonly title: string
  readonly elements: DiagramElement[]
  readonly edges: DiagramEdge[]
  readonly externalImports: number
  readonly unresolvedImports: number
  readonly skippedFiles: number
}

// Mermaid supports decimal entities inside quoted labels. Encode punctuation as
// well as markup so labels can never introduce directives, links or new edges.
const label = (value: string) => [...value].map(char => /[\p{L}\p{N} _./-]/u.test(char) ? char : `#${char.codePointAt(0)};`).join('')

/** Exports documentation only; no click directives, HTML, URLs or executable code. */
export function diagramToMermaid(diagram: { readonly elements: readonly DiagramElement[]; readonly edges: readonly DiagramEdge[] }): string {
  const elements = [...diagram.elements].sort((a, b) => a.id.localeCompare(b.id))
  const ids = new Map(elements.map((element, index) => [element.id, `n${index}`]))
  const lines = ['flowchart LR']
  for (const element of elements) {
    const content = `"${label(element.label)}"`
    const shape = element.kind === 'DECISION' || element.kind === 'DIAMOND' ? `{${content}}` : element.kind === 'ELLIPSE' ? `((${content}))` : `[${content}]`
    lines.push(`  ${ids.get(element.id)}${shape}`)
  }
  for (const edge of [...diagram.edges].sort((a, b) => a.id.localeCompare(b.id))) {
    const source = ids.get(edge.sourceId), target = ids.get(edge.targetId)
    if (!source || !target) continue
    const arrow = edge.kind === 'LINE' ? '---' : '-->'
    lines.push(`  ${source} ${arrow}${edge.label ? `|"${label(edge.label)}"|` : ''} ${target}`)
  }
  return `${lines.join('\n')}\n`
}

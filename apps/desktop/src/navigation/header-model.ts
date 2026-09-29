export type PrimaryView = 'canvas' | 'usage' | 'github' | 'integrations'

interface HeaderProject {
  readonly name: string
  readonly workspacePath: string
}

export function primaryHeader(view: PrimaryView, project: HeaderProject | null, sessionTitle: string | null): { eyebrow: string; title: string } {
  if (view === 'canvas') return {
    eyebrow: sessionTitle ? `Local project · ${sessionTitle}` : 'Local project',
    title: project?.name ?? 'Nodus',
  }
  return { eyebrow: 'General', title: view === 'github' ? 'GitHub' : view === 'integrations' ? 'Integrations' : 'Usage' }
}

export type PrimaryView = 'canvas' | 'library' | 'history' | 'usage' | 'github' | 'integrations'

interface HeaderProject {
  readonly name: string
  readonly workspacePath: string
}

export function primaryHeader(view: PrimaryView, project: HeaderProject | null, sessionTitle: string | null): { eyebrow: string; title: string } {
  if (view === 'canvas') return {
    eyebrow: sessionTitle ? `Local project · ${sessionTitle}` : 'Local project',
    title: project?.name ?? 'Nodus',
  }
  return { eyebrow: 'General', title: view === 'library' ? 'Library' : view === 'history' ? 'History' : view === 'github' ? 'GitHub' : view === 'integrations' ? 'Connections' : 'Usage' }
}

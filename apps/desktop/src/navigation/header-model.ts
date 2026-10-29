import { t } from '../i18n/i18n.js'
export type PrimaryView = 'home' | 'canvas' | 'terminal' | 'agents' | 'library' | 'history' | 'usage' | 'github' | 'integrations'

interface HeaderProject {
  readonly name: string
  readonly workspacePath: string
}

export function primaryHeader(view: PrimaryView, project: HeaderProject | null, sessionTitle: string | null): { eyebrow: string; title: string } {
  if (view === 'home') return { eyebrow: t('ui.general_c910d4'), title: t('home.nav') }
  if (view === 'agents') return { eyebrow: project?.name ?? 'Local project', title: t('polish.agents') }
  if (view === 'terminal') return { eyebrow: project?.name ?? 'Local project', title: 'Terminal' }
  if (view === 'canvas') return {
    eyebrow: sessionTitle ? t('presentation.message_0', { session: sessionTitle }) : t('labels.product_6'),
    title: project?.name ?? 'Nodus',
  }
  return { eyebrow: t('ui.general_c910d4'), title: view === 'library' ? t("ui.library_dc20b3") : view === 'history' ? t("ui.history_0e7696") : view === 'github' ? t("ui.github_f911e4") : view === 'integrations' ? t("ui.connections_dc2731") : t("ui.usage_8d5982") }
}

import { ClipboardCheck, Compass, Layers, type LucideIcon } from 'lucide-react'
import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'

/** The three entry paths. `flowId` must be a built-in Blueprint id (asserted by tests). */
export const homePaths: ReadonlyArray<{ readonly key: 'review' | 'decide' | 'design'; readonly flowId: string; readonly Icon: LucideIcon }> = [
  { key: 'review', flowId: 'arch_layer_review', Icon: Layers },
  { key: 'decide', flowId: 'arch_decision', Icon: ClipboardCheck },
  { key: 'design', flowId: 'arch_new_system', Icon: Compass },
]

export function HomeView({ projectName, onStart, onOpenProject, onLibrary }: {
  projectName: string | null
  onStart: (flowId: string) => void
  onOpenProject: () => void
  onLibrary: () => void
}) {
  useLocale()
  return <section className="home-view" aria-labelledby="home-title">
    <header>
      <h2 id="home-title">{t('home.title')}</h2>
      <p>{t('home.subtitle')}</p>
      <p className="home-project" role="status">{projectName ? t('home.projectOpen', { name: projectName }) : t('home.noProject')}</p>
    </header>
    <ul className="home-paths">
      {homePaths.map(({ key, flowId, Icon }) => <li key={key}>
        <article className="home-card" aria-labelledby={`home-${key}`}>
          <Icon aria-hidden="true" size={22} strokeWidth={1.6} />
          <h3 id={`home-${key}`}>{t(`home.${key}.title`)}</h3>
          <p>{t(`home.${key}.when`)}</p>
          <p className="home-card__gets">{t(`home.${key}.gets`)}</p>
          <Button variant="primary" type="button" onClick={() => onStart(flowId)}>{t(`home.${key}.cta`)}</Button>
        </article>
      </li>)}
    </ul>
    <footer>
      {projectName ? null : <Button variant="secondary" type="button" onClick={onOpenProject}>{t('home.openProject')}</Button>}
      <Button variant="ghost" type="button" onClick={onLibrary}>{t('home.library')}</Button>
      <Button variant="ghost" type="button" onClick={() => window.dispatchEvent(new CustomEvent('nodus:open-setup'))}>{t('home.setup')}</Button>
    </footer>
  </section>
}

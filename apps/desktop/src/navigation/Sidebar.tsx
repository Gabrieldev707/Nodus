import { NodusMark } from '../appearance/NodusMark.js'
import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import type { NavigationSnapshot } from '@nodus/domain'
import { friendlySessionTitle } from '@nodus/domain'
import { BookOpen, House, ChevronLeft, ChevronRight, CircleGauge, Clock3, FolderGit2, LogIn, Pin, Plug, Plus, Search, Settings } from 'lucide-react'
import { profileInitials } from './command-registry.js'

export function Sidebar({ snapshot, collapsed, narrow, selected, activeSessionId, onCommand, onCollapse }: {
  snapshot: NavigationSnapshot | null; collapsed: boolean; narrow: boolean; selected: string; activeSessionId: string | null;
  onCommand: (id: string) => void; onCollapse: () => void;
}) {
  const locale=useLocale()

  const row = (id: string, title: string, icon: React.ReactNode) => <Button variant="ghost" type="button" className="navigation-row" data-selected={selected === id || activeSessionId === id.replace('session.', '')} aria-current={selected === id ? 'page' : undefined} aria-label={title} title={title} onClick={() => onCommand(id)}>{icon}<span className="navigation-label">{title}</span></Button>
  const profile = snapshot?.preferences.profile ?? { name: 'Nodus User', avatar: null }
  const recents = [...(snapshot?.sessions ?? [])].filter(session => !session.pinned).sort((a, b) => b.lastOpenedAt.localeCompare(a.lastOpenedAt)).slice(0, 50)
  return <aside className="navigation-sidebar" aria-label={t("ui.workspace_navigation_30242d")} data-collapsed={collapsed}>
    <header><NodusMark /><span className="navigation-label">{t("ui.nodus_e9fdd3")}</span></header>
    <nav aria-label={t("ui.nodus_navigation_9cc6fb")}>
      <section aria-labelledby="projects-label"><h2 id="projects-label">{t("ui.projects_04e2a9")}</h2><div className="navigation-list">{snapshot?.projects.map(project => <div key={project.id}>{row(`project.${project.id}`, project.name, <FolderGit2 />)}</div>)}</div>
        {row('project.open', t("ui.open_project_folder_703864"), <Plus />)}
      </section>
      <section aria-labelledby="general-label"><h2 id="general-label">{t("ui.general_c910d4")}</h2>{row('view.home', t('home.nav'), <House />)}{row('view.library', t("ui.library_dc20b3"), <BookOpen />)}{row('view.history', t("ui.history_0e7696"), <Clock3 />)}{row('view.usage', t("ui.usage_8d5982"), <CircleGauge />)}{row('view.github', t("ui.github_f911e4"), <GitHubMark />)}{row('view.integrations', t("ui.connections_dc2731"), <Plug />)}</section>
      <section aria-labelledby="pinned-label"><h2 id="pinned-label">{t("ui.fixados_edd6dd")}</h2><div className="navigation-list">{snapshot?.sessions.filter(session => session.pinned).map(session => <div key={session.id}>{row(`session.${session.id}`, friendlySessionTitle(session.title), <Pin />)}</div>)}</div>{!snapshot?.sessions.some(session => session.pinned) && !collapsed ? <p>{t("ui.no_pinned_sessions_c02230")}</p> : null}</section>
      <section aria-labelledby="recent-label"><h2 id="recent-label">{t("ui.recentes_3068eb")}</h2><div className="navigation-list">{recents.map(session => <div key={session.id}>{row(`session.${session.id}`, friendlySessionTitle(session.title), <Clock3 />)}</div>)}</div>{!recents.length && !collapsed ? <p>{t("ui.no_recent_sessions_b2fbba")}</p> : null}</section>
    </nav>
    <footer>
      {row('commands.open', t("ui.commands_b269dc"), <Search />)}
      {row('settings.account',locale==='pt-BR'?'Conta Nodus':'Nodus account',<LogIn/>)}
      <div className="navigation-footer-row">{row('settings.search', t("ui.settings_74a883"), <Settings />)}
        <Button variant="ghost" type="button" className="profile-button" aria-label={t("ui.user_profile_8675f9")} title={profile.name} onClick={() => onCommand('settings.profile')}>
          {profile.avatar ? <img src={profile.avatar} alt="" onLoad={event => { event.currentTarget.hidden = false }} onError={event => { event.currentTarget.hidden = true }} /> : null}<span className="avatar-initials" aria-hidden="true">{profileInitials(profile.name)}</span><span className="navigation-label profile-name">{profile.name}</span>
        </Button>
      </div>
      <Button variant="ghost" className="navigation-collapse" type="button" disabled={narrow} aria-label={narrow ? t("labels.product_9") : collapsed ? t("labels.product_7") : t("labels.product_8")} title={narrow ? t("labels.product_10") : collapsed ? t("labels.product_7") : t("labels.product_8")} onClick={onCollapse}>{collapsed ? <ChevronRight /> : <ChevronLeft />}<span className="navigation-label">{t("ui.collapse_be6eb1")}</span></Button>
    </footer>
  </aside>
}

// GitHub's standard mark; operational integration state is not implied by branding.
export function GitHubMark() { return <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-2.09c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.64-1.25-1.64-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 1.71 2.62 1.22 3.26.93.1-.72.39-1.22.71-1.5-2.5-.29-5.13-1.25-5.13-5.55 0-1.23.44-2.24 1.16-3.03-.12-.28-.5-1.43.11-2.97 0 0 .95-.3 3.08 1.15a10.7 10.7 0 0 1 5.61 0c2.13-1.45 3.07-1.15 3.07-1.15.62 1.54.23 2.69.12 2.97.72.79 1.15 1.8 1.15 3.03 0 4.31-2.63 5.26-5.14 5.54.4.35.76 1.03.76 2.08v3.09c0 .3.2.65.78.54A11.2 11.2 0 0 0 12 .8Z" /></svg> }

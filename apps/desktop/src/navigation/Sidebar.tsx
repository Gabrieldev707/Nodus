import type { NavigationSnapshot } from '@nodus/domain'
import { Bell, BookOpen, ChevronLeft, ChevronRight, CircleGauge, Clock3, FolderGit2, Pin, Plug, Plus, Search, Settings, ShieldCheck, Workflow } from 'lucide-react'
import { profileInitials } from './command-registry.js'

export function Sidebar({ snapshot, collapsed, narrow, selected, activeSessionId, unreadNotifications, onCommand, onCollapse }: {
  snapshot: NavigationSnapshot | null; collapsed: boolean; narrow: boolean; selected: string; activeSessionId: string | null;
  unreadNotifications: number;
  onCommand: (id: string) => void; onCollapse: () => void;
}) {
  const row = (id: string, title: string, icon: React.ReactNode) => <button type="button" className="navigation-row" data-selected={selected === id || activeSessionId === id.replace('session.', '')} aria-current={selected === id ? 'page' : undefined} aria-label={title} title={title} onClick={() => onCommand(id)}>{icon}<span className="navigation-label">{title}</span></button>
  const profile = snapshot?.preferences.profile ?? { name: 'Nodus User', avatar: null }
  const recents = [...(snapshot?.sessions ?? [])].filter(session => !session.pinned).sort((a, b) => b.lastOpenedAt.localeCompare(a.lastOpenedAt)).slice(0, 50)
  return <aside className="navigation-sidebar" aria-label="Workspace navigation" data-collapsed={collapsed}>
    <header><Workflow aria-hidden="true" /><span className="navigation-label">Nodus</span></header>
    <nav aria-label="Nodus navigation">
      <section aria-labelledby="projects-label"><h2 id="projects-label">Projects</h2><div className="navigation-list">{snapshot?.projects.map(project => <div key={project.id}>{row(`project.${project.id}`, project.name, <FolderGit2 />)}</div>)}</div>
        {row('project.open', 'Open project folder', <Plus />)}
      </section>
      <section aria-labelledby="general-label"><h2 id="general-label">General</h2>{row('view.library', 'Library', <BookOpen />)}{row('view.history', 'History', <Clock3 />)}{row('view.notifications', `Notifications${unreadNotifications ? ` (${unreadNotifications})` : ''}`, <Bell />)}{row('view.permissions', 'Permission Center', <ShieldCheck />)}{row('view.usage', 'Usage', <CircleGauge />)}{row('view.github', 'GitHub', <GitHubMark />)}{row('view.integrations', 'Connections', <Plug />)}</section>
      <section aria-labelledby="pinned-label"><h2 id="pinned-label">Fixados</h2><div className="navigation-list">{snapshot?.sessions.filter(session => session.pinned).map(session => <div key={session.id}>{row(`session.${session.id}`, session.title, <Pin />)}</div>)}</div>{!snapshot?.sessions.some(session => session.pinned) && !collapsed ? <p>No pinned sessions.</p> : null}</section>
      <section aria-labelledby="recent-label"><h2 id="recent-label">Recentes</h2><div className="navigation-list">{recents.map(session => <div key={session.id}>{row(`session.${session.id}`, session.title, <Clock3 />)}</div>)}</div>{!recents.length && !collapsed ? <p>No recent sessions.</p> : null}</section>
    </nav>
    <footer>
      {row('commands.open', 'Commands', <Search />)}
      <div className="navigation-footer-row">{row('settings.appearance', 'Settings', <Settings />)}
        <button type="button" className="profile-button" aria-label="User profile" title={profile.name} onClick={() => onCommand('settings.profile')}>
          {profile.avatar ? <img src={profile.avatar} alt="" onError={event => { event.currentTarget.hidden = true }} /> : null}<span className="avatar-initials" aria-hidden="true">{profileInitials(profile.name)}</span><span className="navigation-label profile-name">{profile.name}</span>
        </button>
      </div>
      <button className="navigation-collapse" type="button" disabled={narrow} aria-label={narrow ? 'Sidebar compact for narrow window' : collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={narrow ? 'Widen window to expand sidebar' : collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={onCollapse}>{collapsed ? <ChevronRight /> : <ChevronLeft />}<span className="navigation-label">Collapse</span></button>
    </footer>
  </aside>
}

// GitHub's standard mark; operational integration state is not implied by branding.
function GitHubMark() { return <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-2.09c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.64-1.25-1.64-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 1.71 2.62 1.22 3.26.93.1-.72.39-1.22.71-1.5-2.5-.29-5.13-1.25-5.13-5.55 0-1.23.44-2.24 1.16-3.03-.12-.28-.5-1.43.11-2.97 0 0 .95-.3 3.08 1.15a10.7 10.7 0 0 1 5.61 0c2.13-1.45 3.07-1.15 3.07-1.15.62 1.54.23 2.69.12 2.97.72.79 1.15 1.8 1.15 3.03 0 4.31-2.63 5.26-5.14 5.54.4.35.76 1.03.76 2.08v3.09c0 .3.2.65.78.54A11.2 11.2 0 0 0 12 .8Z" /></svg> }

import { useEffect, useMemo, useRef, useState } from 'react'
import { MoreHorizontal, Pin, Plus, Search } from 'lucide-react'
import { CanvasWorkspace } from './canvas/CanvasWorkspace.js'
import { UsageView } from './usage/UsageView.js'
import { useAppearance } from './appearance/useAppearance.js'
import { AppearanceSettings } from './appearance/AppearanceSettings.js'
import { useNavigation } from './navigation/useNavigation.js'
import { Sidebar } from './navigation/Sidebar.js'
import { CommandRegistry, type Command } from './navigation/command-registry.js'
import { CommandDialog, NavigationDialog, ProfileDialog, SessionDialog } from './navigation/NavigationDialogs.js'
import { SessionContext } from './navigation/SessionContext.js'
import { sessionBoundVisual } from './navigation/session-mutations.js'
import './navigation/navigation.css'

export function App() {
  const navigation = useNavigation()
  const appearance = useAppearance()
  const [canvasCommands, setCanvasCommands] = useState<Command[]>([])
  const latestNavigation = useRef(navigation)
  latestNavigation.current = navigation
  const [view, setView] = useState<'canvas' | 'usage' | 'github' | 'integrations'>('canvas')
  const [dialog, setDialog] = useState<'appearance' | 'profile' | 'session' | 'commands' | 'settings-search' | 'navigation' | 'remove' | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 1080px)').matches)
  const project = navigation.snapshot?.projects.find(item => item.id === navigation.current?.session.projectId) ?? null
  const collapsed = narrow || (navigation.snapshot?.preferences.collapsed ?? false)
  useEffect(() => {
    const media = window.matchMedia('(max-width: 1080px)')
    const changed = () => setNarrow(media.matches)
    media.addEventListener('change', changed); return () => media.removeEventListener('change', changed)
  }, [])
  const openProject = async () => {
    if (!window.nodus || navigation.busy) return
    await navigation.flush()
    const opened = await window.nodus.canvas.openProject()
    if (!opened) return
    await navigation.transition({ type: 'SHOW_PROJECT', id: opened.id })
    await navigation.selectProject(opened.id)
    setView('canvas')
  }
  const commands: Command[] = [
    ...canvasCommands.map(command => ({ ...command, enabled: () => view === 'canvas' && !navigation.busy && (command.enabled?.() ?? true) })),
    { id: 'project.open', title: 'Open project folder', scope: 'Global', shortcut: 'mod+o', run: openProject },
    { id: 'commands.open', title: 'Commands', scope: 'Global', shortcut: 'mod+k', allowInInput: true, run: () => setDialog('commands') },
    { id: 'settings.search', title: 'Search settings', scope: 'Global', description: 'Find local Appearance, Profile and Navigation settings', run: () => setDialog('settings-search') },
    { id: 'settings.appearance', title: 'Appearance', scope: 'Global', description: 'Theme, fonts, density and motion', aliases: ['aparência', 'light', 'dark', 'graphite', 'true black'], shortcut: 'mod+,', allowInInput: true, run: () => setDialog('appearance') },
    { id: 'settings.profile', title: 'User profile', scope: 'Global', description: 'Local display name, avatar and initials', aliases: ['perfil', 'foto'], run: () => setDialog('profile') },
    { id: 'settings.navigation', title: 'Sidebar navigation', scope: 'Global', description: 'Expanded sidebar or compact icon rail', aliases: ['collapsed', 'expanded', 'recolher'], run: () => setDialog('navigation') },
    { id: 'sidebar.toggle', title: collapsed ? 'Expand sidebar' : 'Collapse sidebar', scope: 'Global', enabled: () => !narrow, run: () => navigation.preferences({ collapsed: !collapsed }) },
    { id: 'view.usage', title: 'Usage', scope: 'Global', run: () => setView('usage') },
    { id: 'view.github', title: 'GitHub', scope: 'Global', run: () => setView('github') },
    { id: 'view.integrations', title: 'Integrations', scope: 'Global', run: () => setView('integrations') },
    { id: 'session.new', title: 'New work session', scope: 'Project', enabled: () => Boolean(project), run: async () => { if (project && await navigation.transition({ type: 'CREATE', projectId: project.id })) setView('canvas') } },
    { id: 'session.edit', title: 'Edit work session', scope: 'Session', enabled: () => Boolean(navigation.current), run: () => setDialog('session') },
    { id: 'session.pin', title: navigation.current?.session.pinned ? 'Unpin session' : 'Pin session', scope: 'Session', enabled: () => Boolean(navigation.current), run: async () => { if (navigation.current) await navigation.transition({ type: 'PIN', id: navigation.current.session.id, pinned: !navigation.current.session.pinned }) } },
    { id: 'session.save', title: 'Save session context', scope: 'Session', shortcut: 'mod+s', allowInInput: true, enabled: () => Boolean(navigation.current), run: navigation.flush },
    { id: 'project.hide', title: 'Remove project from Nodus', scope: 'Project', description: 'Keep the repository, files and history', enabled: () => Boolean(project), run: () => setDialog('remove') },
    ...(navigation.snapshot?.projects ?? []).map(item => ({ id: `project.${item.id}`, title: item.name, description: 'Open project', scope: 'Project' as const, run: async () => { await navigation.selectProject(item.id); setView('canvas') } })),
    ...(navigation.snapshot?.sessions ?? []).map(item => ({ id: `session.${item.id}`, title: item.title, description: item.pinned ? 'Pinned work session' : 'Recent work session', scope: 'Session' as const, run: async () => { if (await navigation.transition({ type: 'RESTORE', id: item.id })) setView('canvas') } })),
  ]
  const registry = new CommandRegistry(commands)
  const execute = (id: string) => { void registry.execute(id).catch(() => setActionError('Action could not complete. Current work was not discarded.')) }
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (document.documentElement.inert || event.defaultPrevented || event.isComposing || document.querySelector('dialog[open]')) return
      const target = event.target
      const editable = target instanceof HTMLElement && Boolean(target.closest('input, textarea, select, [contenteditable="true"], .xterm, [data-canvas-keyboard-owner]'))
      const command = registry.shortcut(event, editable)
      const nodeArrow = !editable && target instanceof HTMLElement && Boolean(target.closest('.react-flow__node, .react-flow__nodesselection-rect')) && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)
      if (event.repeat && command?.scope !== 'Canvas') { if (nodeArrow) { event.preventDefault(); event.stopPropagation() } return }
      if (command?.scope === 'Canvas' && !(target instanceof HTMLElement && target.closest('.canvas-workspace'))) return
      if (command) { event.preventDefault(); if (command.scope === 'Canvas') event.stopPropagation(); execute(command.id) }
      else if (nodeArrow) { event.preventDefault(); event.stopPropagation() }
    }
    // Structural shortcuts own the key before React Flow can perform an unsaved local move.
    // Input/editor ownership is checked above and remains untouched.
    window.addEventListener('keydown', handler, true); return () => window.removeEventListener('keydown', handler, true)
  })
  const sessionId = navigation.current?.session.id ?? null
  const context = useMemo(() => ({ ...sessionBoundVisual(sessionId, () => latestNavigation.current.getSessionId(), () => latestNavigation.current.visual.current, patch => latestNavigation.current.changeVisual(patch)), beginMutation: () => latestNavigation.current.beginMutation(), registerFlush: (flush: () => Promise<void>) => latestNavigation.current.registerFlush(flush) }), [sessionId])
  const close = () => setDialog(null)
  const status = navigation.error ?? actionError
  return <>
    <div className="window-chrome" aria-label="Nodus window title">Nodus</div>
    <main className={`workspace-shell navigation-shell${collapsed ? ' navigation-shell--rail' : ''}`}>
      <Sidebar snapshot={navigation.snapshot} collapsed={collapsed} narrow={narrow} selected={view === 'canvas' ? `session.${navigation.current?.session.id ?? ''}` : `view.${view}`} activeSessionId={view === 'canvas' ? navigation.current?.session.id ?? null : null} onCommand={execute} onCollapse={() => execute('sidebar.toggle')} />
      <section className="project-space">
        <header className="project-header">
          <div className="project-title"><span className="project-path">{view === 'canvas' ? project?.workspacePath ?? 'Local workspace' : 'General'}</span><h1>{view === 'canvas' ? project?.name ?? 'Nodus' : view === 'github' ? 'GitHub' : view === 'integrations' ? 'Integrations' : 'Usage'}</h1></div>
          <div className="navigation-actions"><button className="icon-button" type="button" aria-label="Commands" onClick={() => execute('commands.open')}><Search /></button><button className="icon-button" type="button" aria-label="Project commands" onClick={() => execute('commands.open')}><MoreHorizontal /></button></div>
        </header>
        <div className="session-strip">
          {navigation.current && view === 'canvas' ? <><button type="button" className="session-title" title={navigation.current.session.title} onClick={() => execute('session.edit')}>{navigation.current.session.title}</button><button className="icon-button" type="button" aria-label={navigation.current.session.pinned ? 'Unpin session' : 'Pin session'} aria-pressed={navigation.current.session.pinned} disabled={navigation.busy} onClick={() => execute('session.pin')}><Pin /></button><button className="icon-button" type="button" aria-label="New work session" disabled={navigation.busy} onClick={() => execute('session.new')}><Plus /></button></> : <span>{view === 'canvas' ? 'Open a project to begin.' : 'Local-first · no external account requests'}</span>}
          {status ? <span className="navigation-error" role="alert">{status}<button type="button" onClick={() => execute('session.save')}>Retry save</button></span> : null}
        </div>
        <div className="navigation-content" inert={navigation.busy}>
          {project && navigation.current ? <div className="navigation-canvas" hidden={view !== 'canvas'}><SessionContext.Provider value={context}><CanvasWorkspace key={navigation.current.session.id} project={project} onCommands={setCanvasCommands} /></SessionContext.Provider></div> : view === 'canvas' ? <section className="project-empty"><strong>Open a project</strong><span>A local folder becomes your workspace.</span><button type="button" onClick={() => execute('project.open')}>Open project folder</button></section> : null}
          {view === 'usage' ? <UsageView onCanvas={() => setView('canvas')} /> : null}
          {view === 'github' || view === 'integrations' ? <section className="navigation-info"><h2>{view === 'github' ? 'GitHub integration is not connected' : 'Integrations'}</h2><p>{view === 'github' ? 'GitHub integration remains pending in original Gate 10. Opening this surface does not authenticate, inspect accounts or publish anything.' : 'Local shell and the existing official Codex adapter remain available through project execution. No provider availability or authentication check has been performed here.'}</p><p>External integration setup is outside this navigation gate.</p><button type="button" onClick={() => setView('canvas')}>Return to Canvas</button></section> : null}
        </div>
      </section>
    </main>
    {dialog === 'appearance' ? <AppearanceSettings settings={appearance.settings} onChange={appearance.update} error={appearance.error} onClose={close} onSearch={() => setDialog('settings-search')} /> : null}
    {dialog === 'commands' || dialog === 'settings-search' ? <CommandDialog registry={registry} settingsOnly={dialog === 'settings-search'} onClose={close} onRun={id => { close(); execute(id) }} /> : null}
    {dialog === 'profile' && navigation.snapshot ? <ProfileDialog profile={navigation.snapshot.preferences.profile} onClose={close} onSave={async profile => { if (await navigation.preferences({ profile })) close() }} /> : null}
    {dialog === 'session' && navigation.current ? <SessionDialog current={navigation.current} onClose={close} onRename={async title => { if (navigation.current && await navigation.transition({ type: 'RENAME', id: navigation.current.session.id, title })) close() }} /> : null}
    {dialog === 'navigation' ? <NavigationDialog title="Sidebar navigation" onClose={close}><p>Global preference. Narrow windows temporarily use the icon rail without changing your saved choice.</p><button type="button" aria-pressed={!navigation.snapshot?.preferences.collapsed} onClick={() => { void navigation.preferences({ collapsed: false }) }}>Expanded</button><button type="button" aria-pressed={navigation.snapshot?.preferences.collapsed ?? false} onClick={() => { void navigation.preferences({ collapsed: true }) }}>Compact icon rail</button></NavigationDialog> : null}
    {dialog === 'remove' && project ? <NavigationDialog title="Remove project from Nodus" onClose={close}><p>Hide {project.name} from navigation? Its repository, files and all history remain intact. Open its folder again to restore access.</p><button type="button" onClick={async () => { if (await navigation.transition({ type: 'HIDE_PROJECT', id: project.id })) { close(); setView('canvas') } }}>Remove from navigation</button><button type="button" onClick={close}>Cancel</button></NavigationDialog> : null}
  </>
}

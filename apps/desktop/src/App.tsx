import { HistoryView } from './history/HistoryView.js'
import { LibraryView, StartBuilder } from './library/LibraryView.js'
import { ConnectionsView } from './library/ConnectionsView.js'
import type { Blueprint } from '@nodus/domain'
import { CapturePolicyControl } from './history/CaptureControls.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import { addFavorite, removeFavorite, spatialTargetKey, type NotificationDeepLink, type SpatialTarget } from '@nodus/domain'
import { Bell, Boxes, Heart, Pin, Plus, Search, ShieldCheck } from 'lucide-react'
import { CanvasWorkspace } from './canvas/CanvasWorkspace.js'
import { UsageView } from './usage/UsageView.js'
import { useAppearance } from './appearance/useAppearance.js'
import { AppearanceSettings } from './appearance/AppearanceSettings.js'
import { useNavigation } from './navigation/useNavigation.js'
import { Sidebar } from './navigation/Sidebar.js'
import { CommandRegistry, type Command } from './navigation/command-registry.js'
import { CommandDialog, NavigationDialog, ProfileDialog, SessionDialog } from './navigation/NavigationDialogs.js'
import { SessionContext } from './navigation/SessionContext.js'
import { EnvironmentPanel } from './environment/EnvironmentPanel.js'
import { sessionBoundVisual } from './navigation/session-mutations.js'
import { NotificationCenter } from './notifications/NotificationCenter.js'
import { NotificationSettings } from './notifications/NotificationSettings.js'
import { NotificationToasts } from './notifications/NotificationToasts.js'
import { notificationNavigationTarget } from './notifications/notification-model.js'
import { useNotifications } from './notifications/useNotifications.js'
import { primaryHeader } from './navigation/header-model.js'
import { PermissionCenter } from './permissions/PermissionCenter.js'
import { ProjectTransferDialog } from './transfer/ProjectTransferDialog.js'
import { ExecuteWithDialog, type ExecuteWithSource } from './execution/ExecuteWithDialog.js'
import { RunWorkspace } from './execution/RunWorkspace.js'
import { structuredRunCommand } from './execution/run-presentation.js'
import type { StructuredRunHandle } from '@nodus/orchestration'
import './navigation/navigation.css'
import './notifications/notifications.css'
import './permissions/permissions.css'
import './transfer/transfer.css'
import './execution/execution.css'

export function App() {
  const navigation = useNavigation()
  const appearance = useAppearance()
  const [canvasCommands, setCanvasCommands] = useState<Command[]>([])
  const latestNavigation = useRef(navigation)
  latestNavigation.current = navigation
  const [view, setView] = useState<'canvas' | 'library' | 'history' | 'usage' | 'github' | 'integrations'>('canvas')
  const [builder, setBuilder] = useState<{ blueprint: Blueprint | null } | null>(null)
  const [dialog, setDialog] = useState<'history-settings' | 'appearance' | 'profile' | 'session' | 'commands' | 'settings-search' | 'navigation' | 'remove' | 'environment' | 'notifications' | 'notification-settings' | 'permissions' | 'transfer' | 'execute' | null>(null)
  const [executeRequest, setExecuteRequest] = useState<ExecuteWithSource | null>(null)
  const [runHandle, setRunHandle] = useState<StructuredRunHandle | null>(null)
  const [revealNode, setRevealNode] = useState<{ readonly id: string; readonly request: number; readonly focus?: boolean } | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 1080px)').matches)
  const project = navigation.snapshot?.projects.find(item => item.id === navigation.current?.session.projectId) ?? null
  const notifications = useNotifications(project?.id ?? null)
  const notificationDialogOpen = dialog === 'notifications' || dialog === 'notification-settings'
  const [environmentActivityId, setEnvironmentActivityId] = useState<string | null>(null)
  const [focusActive, setFocusActive] = useState(false)
  const [permissionHighlight, setPermissionHighlight] = useState<string | null>(null)
  const [recovery, setRecovery] = useState<Awaited<ReturnType<NonNullable<typeof window.nodus>['recovery']['snapshot']>>>(null)
  const collapsed = narrow || (navigation.snapshot?.preferences.collapsed ?? false)
  const favorites = navigation.snapshot?.preferences.favorites ?? []
  const layouts = useMemo(() => (navigation.snapshot?.preferences.layouts ?? []).filter(item => item.projectId === project?.id), [navigation.snapshot?.preferences.layouts, project?.id])
  const persistNavigationPreferences = useMemo(() => (patch: Parameters<typeof navigation.preferences>[0]) => latestNavigation.current.preferences(patch), [])
  const toggleFavorite = (target: SpatialTarget, label: string) => {
    const existing = favorites.find(item => spatialTargetKey(item.target) === spatialTargetKey(target))
    const next = existing ? removeFavorite(favorites, target) : addFavorite(favorites, { id: crypto.randomUUID(), target, label, createdAt: new Date().toISOString() })
    void navigation.preferences({ favorites: next })
  }
  const projectFavorite = project ? favorites.some(item => spatialTargetKey(item.target) === `PROJECT:${project.id}:${project.id}`) : false
  const currentSession = navigation.current?.session ?? null
  const header = primaryHeader(view, project, currentSession?.title ?? null)
  useEffect(() => {
    const open = () => { if (project) setBuilder({ blueprint: null }) }
    window.addEventListener('nodus:start-builder', open)
    return () => window.removeEventListener('nodus:start-builder', open)
  }, [project?.id])
  const sessionFavorite = currentSession ? favorites.some(item => spatialTargetKey(item.target) === `SESSION:${currentSession.projectId}:${currentSession.id}`) : false
  useEffect(() => {
    const media = window.matchMedia('(max-width: 1080px)')
    const changed = () => setNarrow(media.matches)
    media.addEventListener('change', changed); return () => media.removeEventListener('change', changed)
  }, [])
  useEffect(() => { void window.nodus?.recovery.snapshot().then(setRecovery).catch(() => undefined) }, [])
  const openProject = async () => {
    if (!window.nodus || navigation.busy) return
    await navigation.flush()
    const opened = await window.nodus.canvas.openProject()
    if (!opened) return
    await navigation.transition({ type: 'SHOW_PROJECT', id: opened.id })
    await navigation.selectProject(opened.id)
    setView('canvas')
  }
  const openExecuteWith = (request?: ExecuteWithSource) => {
    if (!project) return
    setExecuteRequest(request ?? { source: { kind: 'PROJECT', id: project.id }, instruction: '', label: project.name })
    setDialog('execute')
  }
  useEffect(() => {
    const open = (event: Event) => {
      const request = (event as CustomEvent<ExecuteWithSource & { projectId: string }>).detail
      if (!request || request.source?.kind !== 'HANDOFF' || !latestNavigation.current.snapshot?.projects.some(item => item.id === request.projectId)) return
      void (async () => { try { await latestNavigation.current.flush(); await latestNavigation.current.selectProject(request.projectId); setView('canvas'); setExecuteRequest(request); setDialog('execute') } catch { setActionError('Handoff project could not be opened. Nothing was executed.') } })()
    }
    window.addEventListener('nodus:execute-request', open)
    return () => window.removeEventListener('nodus:execute-request', open)
  }, [project?.id])
  const commands: Command[] = [
    ...canvasCommands.map(command => ({ ...command, enabled: () => view === 'canvas' && !navigation.busy && (command.enabled?.() ?? true) })),
    { id: 'project.open', title: 'Open project folder', scope: 'Global', shortcut: 'mod+o', run: openProject },
    { id: 'commands.open', title: 'Commands', scope: 'Global', shortcut: 'mod+k', allowInInput: true, run: () => setDialog('commands') },
    { id: 'settings.search', title: 'Search settings', scope: 'Global', description: 'Find local Appearance, Profile and Navigation settings', run: () => setDialog('settings-search') },
    { id: 'settings.appearance', title: 'Appearance', scope: 'Global', description: 'Theme, fonts, density and motion', aliases: ['aparência', 'light', 'dark', 'graphite', 'true black'], shortcut: 'mod+,', allowInInput: true, run: () => setDialog('appearance') },
    { id: 'settings.profile', title: 'User profile', scope: 'Global', description: 'Local display name, avatar and initials', aliases: ['perfil', 'foto'], run: () => setDialog('profile') },
    { id: 'settings.navigation', title: 'Sidebar navigation', scope: 'Global', description: 'Expanded sidebar or compact icon rail', aliases: ['collapsed', 'expanded', 'recolher'], run: () => setDialog('navigation') },
    { id: 'settings.notifications', title: 'Notification settings', scope: 'Global', description: 'In-app, system, sound, priority and project overrides', aliases: ['alerts', 'dnd', 'mute', 'sound'], run: () => setDialog('notification-settings') },
    { id: 'view.notifications', title: 'Notifications', scope: 'Global', description: 'Unread work outcomes and action-required events', aliases: ['alerts', 'center'], run: () => setDialog('notifications') },
    { id: 'view.permissions', title: 'Permission Center', scope: 'Global', description: 'Pending requests, recent decisions and scoped policies', aliases: ['allow', 'deny', 'security'], run: () => { setPermissionHighlight(null); setDialog('permissions') } },
    { id: 'sidebar.toggle', title: collapsed ? 'Expand sidebar' : 'Collapse sidebar', scope: 'Global', enabled: () => !narrow, run: () => navigation.preferences({ collapsed: !collapsed }) },
    { id: 'settings.history', title: 'History capture', scope: 'Global', description: 'Off, Ask or Always for explicit eligible local activity', run: () => setDialog('history-settings') },
    { id: 'view.history', title: 'History', scope: 'Global', description: 'Explicit captured transcripts and new continuation context', run: () => setView('history') },
    { id: 'view.library', title: 'Library', scope: 'Global', description: 'Versioned Blueprints and Recipes; works offline', run: () => setView('library') },
    { id: 'canvas.builder', title: 'Start Builder', scope: 'Canvas', enabled: () => Boolean(project), run: () => setBuilder({ blueprint: null }) },
    { id: 'view.usage', title: 'Usage', scope: 'Global', run: () => setView('usage') },
    { id: 'project.environment', title: 'Project environment', scope: 'Project', description: 'Repository, managed processes and durable Activity', enabled: () => Boolean(project), run: () => setDialog('environment') },
    structuredRunCommand(() => Boolean(project), () => openExecuteWith()),
    { id: 'project.transfer', title: 'Import or export project', scope: 'Project', description: 'Versioned .nodus bundle without secrets or execution', enabled: () => Boolean(project), run: () => setDialog('transfer') },
    { id: 'view.github', title: 'GitHub', scope: 'Global', run: () => setView('github') },
    { id: 'view.integrations', title: 'Connections', scope: 'Global', run: () => setView('integrations') },
    { id: 'session.new', title: 'New work session', scope: 'Project', enabled: () => Boolean(project), run: async () => { if (project && await navigation.transition({ type: 'CREATE', projectId: project.id })) setView('canvas') } },
    { id: 'session.edit', title: 'Edit work session', scope: 'Session', enabled: () => Boolean(navigation.current), run: () => setDialog('session') },
    { id: 'session.pin', title: navigation.current?.session.pinned ? 'Unpin session' : 'Pin session', scope: 'Session', enabled: () => Boolean(navigation.current), run: async () => { if (navigation.current) await navigation.transition({ type: 'PIN', id: navigation.current.session.id, pinned: !navigation.current.session.pinned }) } },
    { id: 'session.save', title: 'Save session context', scope: 'Session', shortcut: 'mod+s', allowInInput: true, enabled: () => Boolean(navigation.current), run: navigation.flush },
    { id: 'favorite.project', title: projectFavorite ? 'Remove current project from Favorites' : 'Add current project to Favorites', scope: 'Project', enabled: () => Boolean(project), run: () => { if (project) toggleFavorite({ kind: 'PROJECT', projectId: project.id, entityId: project.id }, project.name) } },
    { id: 'favorite.session', title: sessionFavorite ? 'Remove current session from Favorites' : 'Add current session to Favorites', scope: 'Session', enabled: () => Boolean(navigation.current), run: () => { if (navigation.current) toggleFavorite({ kind: 'SESSION', projectId: navigation.current.session.projectId, entityId: navigation.current.session.id }, navigation.current.session.title) } },
    { id: 'project.hide', title: 'Remove project from Nodus', scope: 'Project', description: 'Keep the repository, files and history', enabled: () => Boolean(project), run: () => setDialog('remove') },
    ...(navigation.snapshot?.projects ?? []).map(item => ({ id: `project.${item.id}`, title: item.name, description: 'Open project', scope: 'Project' as const, run: async () => { await navigation.selectProject(item.id); setView('canvas') } })),
    ...(navigation.snapshot?.sessions ?? []).map(item => ({ id: `session.${item.id}`, title: item.title, description: item.pinned ? 'Pinned work session' : 'Recent work session', scope: 'Session' as const, run: async () => { if (await navigation.transition({ type: 'RESTORE', id: item.id })) setView('canvas') } })),
    ...favorites.filter(item => item.target.kind === 'PROJECT').map(item => ({ id: `favorite.open.${item.id}`, title: `Favorite: ${item.label}`, description: 'Open existing project', scope: 'Project' as const, enabled: () => Boolean(navigation.snapshot?.projects.some(project => project.id === item.target.projectId)), run: async () => { await navigation.selectProject(item.target.projectId); setView('canvas') } })),
    ...favorites.filter(item => item.target.kind === 'SESSION').map(item => ({ id: `favorite.open.${item.id}`, title: `Favorite: ${item.label}`, description: navigation.snapshot?.sessions.some(session => session.id === item.target.entityId) ? 'Restore existing work session' : 'Target is no longer available', scope: 'Session' as const, enabled: () => Boolean(navigation.snapshot?.sessions.some(session => session.id === item.target.entityId)), run: async () => { if (await navigation.transition({ type: 'RESTORE', id: item.target.entityId })) setView('canvas') } })),
  ]
  const registry = new CommandRegistry(commands)
  const execute = (id: string) => { void registry.execute(id).catch(() => setActionError('Action could not complete. Current work was not discarded.')) }
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (document.documentElement.inert || event.defaultPrevented || event.isComposing || document.querySelector('dialog[open]')) return
      const target = event.target
      if (target instanceof HTMLElement && target.closest('[role="dialog"][aria-modal="true"]')) return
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
  const openNotification = async (notificationId: string, deepLink: NotificationDeepLink, focus = false) => {
    if (!navigation.snapshot || !window.nodus) return
    try {
      await window.nodus.notifications.markRead(notificationId)
      const target = notificationNavigationTarget({ projectId: deepLink.projectId, deepLink }, navigation.snapshot)
      if (target.kind === 'UNAVAILABLE') { setActionError(target.reason); return }
      if (target.kind === 'CANVAS') {
        if (target.workSessionId) await navigation.transition({ type: 'RESTORE', id: target.workSessionId })
        else await navigation.selectProject(target.projectId)
        setRevealNode({ id: target.nodeId, request: Date.now(), focus }); setView('canvas'); setDialog(null)
      } else if (target.kind === 'PERMISSIONS') {
        await navigation.selectProject(target.projectId)
        setPermissionHighlight(target.permissionRequestId); setView('canvas'); setDialog('permissions')
      } else {
        await navigation.selectProject(target.projectId)
        const historicalRun = deepLink.runId ? await window.nodus.execution.runDetail(target.projectId, deepLink.runId) : null
        setView('canvas')
        if (historicalRun?.run.handoffId) {
          setRunHandle({ runId: historicalRun.run.id, handoffId: historicalRun.run.handoffId, terminalSessionId: historicalRun.run.terminalSessionId })
          setDialog(null)
        } else {
          setEnvironmentActivityId(target.activityEventId); setDialog('environment')
        }
      }
      await notifications.refresh()
    } catch (cause) { setActionError(cause instanceof Error ? cause.message : 'Notification target could not be opened safely.') }
  }
  useEffect(() => window.nodus?.notifications.onDeepLink(value => { void openNotification(value.notificationId, value.deepLink) }), [navigation.snapshot])
  useEffect(() => { if (notificationDialogOpen) notifications.clearToasts() }, [notificationDialogOpen, notifications.clearToasts])
  return <>
    <div className="window-chrome" aria-label="Nodus window title">Nodus</div>
    <main className={`workspace-shell navigation-shell${collapsed ? ' navigation-shell--rail' : ''}${focusActive ? ' navigation-shell--focus' : ''}`}>
      <Sidebar snapshot={navigation.snapshot} collapsed={collapsed} narrow={narrow} selected={view === 'canvas' ? `session.${navigation.current?.session.id ?? ''}` : `view.${view}`} activeSessionId={view === 'canvas' ? navigation.current?.session.id ?? null : null} unreadNotifications={notifications.center?.unreadCount ?? 0} onCommand={execute} onCollapse={() => execute('sidebar.toggle')} />
      <section className="project-space">
        <header className="project-header">
          <div className="project-title"><span className="project-path" title={header.eyebrow}>{header.eyebrow}</span><h1 title={header.title}>{header.title}</h1></div>
          <div className="navigation-actions">{view === 'canvas' && project ? <><button className="icon-button" type="button" aria-label={projectFavorite ? 'Remove project from Favorites' : 'Add project to Favorites'} aria-pressed={projectFavorite} onClick={() => execute('favorite.project')}><Heart fill={projectFavorite ? 'currentColor' : 'none'} /></button><button className="icon-button" type="button" aria-label="Project environment" onClick={() => execute('project.environment')}><Boxes /></button></> : null}<button className="icon-button" type="button" aria-label="Permission Center" onClick={() => execute('view.permissions')}><ShieldCheck /></button><button className="icon-button notification-trigger" type="button" aria-label={`${notifications.center?.unreadCount ?? 0} unread notifications`} onClick={() => execute('view.notifications')}><Bell />{notifications.center?.unreadCount ? <span className="notification-badge">{Math.min(99, notifications.center.unreadCount)}</span> : null}</button><button className="icon-button" type="button" aria-label="Commands" onClick={() => execute('commands.open')}><Search /></button></div>
        </header>
        <div className="session-strip">
          {navigation.current && view === 'canvas' ? <><button type="button" className="session-title" title={navigation.current.session.title} onClick={() => execute('session.edit')}>{navigation.current.session.title}</button><button className="icon-button" type="button" aria-label={navigation.current.session.pinned ? 'Unpin session' : 'Pin session'} aria-pressed={navigation.current.session.pinned} disabled={navigation.busy} onClick={() => execute('session.pin')}><Pin /></button><button className="icon-button" type="button" aria-label={sessionFavorite ? 'Remove session from Favorites' : 'Add session to Favorites'} aria-pressed={sessionFavorite} disabled={navigation.busy} onClick={() => execute('favorite.session')}><Heart fill={sessionFavorite ? 'currentColor' : 'none'} /></button><button className="icon-button" type="button" aria-label="New work session" disabled={navigation.busy} onClick={() => execute('session.new')}><Plus /></button></> : <span>{view === 'canvas' ? 'Open a project to begin.' : 'Local-first · no external account requests'}</span>}
          {status ? <span className="navigation-error" role="alert">{status}<button type="button" onClick={() => execute('session.save')}>Retry save</button></span> : null}
          {recovery?.summary?.recovered ? <span className="recovery-notice" role="status">Workspace recovered · {recovery.summary.runs} task(s) interrupted <button type="button" onClick={() => { setRecovery(null); setEnvironmentActivityId('recovery-summary'); setDialog('environment') }}>View Activity</button><button type="button" aria-label="Dismiss recovery notice" onClick={() => setRecovery(null)}>Dismiss</button></span> : null}
        </div>
        <div className="navigation-content" inert={navigation.busy}>
          {project && navigation.current ? <div className="navigation-canvas" hidden={view !== 'canvas'}><SessionContext.Provider value={context}><CanvasWorkspace visible={view === 'canvas'} key={navigation.current.session.id} project={project} onCommands={setCanvasCommands} revealNode={revealNode} collapsed={collapsed} layouts={layouts} favorites={favorites} onPreferences={persistNavigationPreferences} onFocusChange={setFocusActive} onExecute={openExecuteWith} /></SessionContext.Provider></div> : view === 'canvas' ? <section className="project-empty"><strong>Open a project</strong><span>A local folder becomes your workspace.</span><button type="button" onClick={() => execute('project.open')}>Open project folder</button></section> : null}
          {view === 'library' ? <LibraryView projectId={project?.id ?? null} onUse={blueprint => setBuilder({ blueprint })} onCanvas={() => setView('canvas')} /> : null}
          {view === 'history' ? <HistoryView projects={navigation.snapshot?.projects ?? []} currentProjectId={project?.id ?? null} onCanvas={() => setView('canvas')} /> : null}
          {view === 'usage' ? <UsageView projectId={project?.id ?? null} onCanvas={() => setView('canvas')} /> : null}
          {view === 'github' || view === 'integrations' ? <ConnectionsView onCanvas={() => setView('canvas')} onPermissions={() => setDialog('permissions')} /> : null}
        </div>
      </section>
    </main>
    {dialog === 'history-settings' ? <NavigationDialog title="History capture settings" onClose={close}><CapturePolicyControl /></NavigationDialog> : null}
    {builder && project ? <StartBuilder projectId={project.id} initialBlueprint={builder.blueprint} beforePreview={navigation.flush} onApplied={async () => { window.dispatchEvent(new CustomEvent('nodus:canvas-persisted')); setView('canvas') }} onClose={() => setBuilder(null)} /> : null}
    {dialog === 'appearance' ? <AppearanceSettings settings={appearance.settings} onChange={appearance.update} error={appearance.error} onClose={close} onSearch={() => setDialog('settings-search')} /> : null}
    {dialog === 'commands' || dialog === 'settings-search' ? <CommandDialog registry={registry} settingsOnly={dialog === 'settings-search'} onClose={close} onRun={id => { close(); execute(id) }} /> : null}
    {dialog === 'profile' && navigation.snapshot ? <ProfileDialog profile={navigation.snapshot.preferences.profile} onClose={close} onSave={async profile => { if (await navigation.preferences({ profile })) close() }} /> : null}
    {dialog === 'session' && navigation.current ? <SessionDialog current={navigation.current} onClose={close} onRename={async title => { if (navigation.current && await navigation.transition({ type: 'RENAME', id: navigation.current.session.id, title })) close() }} /> : null}
    {dialog === 'navigation' ? <NavigationDialog title="Sidebar navigation" onClose={close}><p>Global preference. Narrow windows temporarily use the icon rail without changing your saved choice.</p><button type="button" aria-pressed={!navigation.snapshot?.preferences.collapsed} onClick={() => { void navigation.preferences({ collapsed: false }) }}>Expanded</button><button type="button" aria-pressed={navigation.snapshot?.preferences.collapsed ?? false} onClick={() => { void navigation.preferences({ collapsed: true }) }}>Compact icon rail</button></NavigationDialog> : null}
    {dialog === 'remove' && project ? <NavigationDialog title="Remove project from Nodus" onClose={close}><p>Hide {project.name} from navigation? Its repository, files and all history remain intact. Open its folder again to restore access.</p><button type="button" onClick={async () => { if (await navigation.transition({ type: 'HIDE_PROJECT', id: project.id })) { close(); setView('canvas') } }}>Remove from navigation</button><button type="button" onClick={close}>Cancel</button></NavigationDialog> : null}
    {dialog === 'environment' && project ? <EnvironmentPanel projectId={project.id} {...(environmentActivityId ? { initialTab: 'activity' as const } : {})} highlightActivityId={environmentActivityId} onClose={() => { setEnvironmentActivityId(null); close() }} onOpenNode={id => { setRevealNode({ id, request: Date.now() }); setEnvironmentActivityId(null); close(); setView('canvas') }} /> : null}
    {dialog === 'notifications' ? <NotificationCenter snapshot={notifications.center} projects={navigation.snapshot?.projects ?? []} error={notifications.error} onClose={close} onOpen={record => void openNotification(record.id, record.deepLink)} onFocus={record => void openNotification(record.id, record.deepLink, true)} onRead={record => void window.nodus?.notifications.markRead(record.id).then(() => notifications.refresh())} onReadAll={() => void window.nodus?.notifications.markAllRead(null).then(() => notifications.refresh())} onSettings={() => setDialog('notification-settings')} /> : null}
    {dialog === 'notification-settings' && notifications.center ? <NotificationSettings globalSnapshot={notifications.center} projectSnapshot={notifications.project} projectId={project?.id ?? null} projectName={project?.name ?? null} onClose={close} onSaved={() => { void notifications.refresh(); close() }} /> : null}
    {dialog === 'permissions' ? <PermissionCenter projectId={project?.id ?? null} highlightId={permissionHighlight} onClose={() => { setPermissionHighlight(null); close() }} /> : null}
    {dialog === 'transfer' && project ? <ProjectTransferDialog project={project} onClose={close} onImported={async imported => { await navigation.transition({ type: 'SHOW_PROJECT', id: imported.id }); await navigation.selectProject(imported.id); setView('canvas') }} /> : null}
    {dialog === 'execute' && project && executeRequest ? <ExecuteWithDialog projectId={project.id} request={executeRequest} onClose={() => { setExecuteRequest(null); close() }} onStarted={handle => { executeRequest.onStarted?.(); setRunHandle(handle) }} /> : null}
    {project && runHandle ? <RunWorkspace projectId={project.id} handle={runHandle} onClose={() => setRunHandle(null)} onOpenEnvironment={() => setDialog('environment')} onOpenNode={id => { setRevealNode({ id, request: Date.now() }); setView('canvas') }} /> : null}
    <NotificationToasts toasts={notificationDialogOpen ? [] : notifications.toasts} onOpen={toast => void openNotification(toast.notificationId, toast.deepLink)} onDismiss={notifications.dismissToast} />
  </>
}

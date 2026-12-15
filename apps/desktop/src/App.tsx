import { attachDraftSource } from './conversation/attach-draft-source.js'
import { IdentityLabel } from './appearance/IdentityLabel.js'
import { OnboardingDialog } from './onboarding/OnboardingDialog.js'
import { shouldOfferSetup, setupUpdate } from './onboarding/setup-model.js'
import { Button } from './appearance/Button.js'
import { StartupSurface } from './appearance/StartupSurface.js'
import { t, useLocale } from './i18n/i18n.js'
import { LibraryView, StartBuilder } from './library/LibraryView.js'
import { HomeView } from './home/HomeView.js'
import type { Blueprint, NativeProvider } from '@nodus/domain'
import { CapturePolicyControl } from './history/CaptureControls.js'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { addFavorite, friendlySessionTitle, builtInBlueprints, removeFavorite, spatialTargetKey, type NotificationDeepLink, type SpatialTarget } from '@nodus/domain'
import { Bell, Bot, Boxes, Heart, Network, Pin, Plus, Search, ShieldCheck, TerminalSquare } from 'lucide-react'
import { CanvasWorkspace } from './canvas/CanvasWorkspace.js'
import { useAppearance } from './appearance/useAppearance.js'
import { useNavigation } from './navigation/useNavigation.js'
import { Sidebar } from './navigation/Sidebar.js'
import { CommandRegistry, type Command } from './navigation/command-registry.js'
import { CommandDialog, NavigationDialog, ProfileDialog, SessionDialog } from './navigation/NavigationDialogs.js'
import { SessionContext } from './navigation/SessionContext.js'
import { sessionBoundVisual } from './navigation/session-mutations.js'
import { NotificationToasts } from './notifications/NotificationToasts.js'
import { notificationNavigationTarget } from './notifications/notification-model.js'
import { useNotifications } from './notifications/useNotifications.js'
import { primaryHeader } from './navigation/header-model.js'
import { useAgentCompletion } from './execution/useAgentCompletion.js'
import { TerminalWorkspace } from './execution/TerminalWorkspace.js'
import { ExecuteWithDialog, type ExecuteWithSource } from './execution/ExecuteWithDialog.js'
import { RunWorkspace } from './execution/RunWorkspace.js'
import { structuredRunCommand } from './execution/run-presentation.js'
import type { StructuredRunHandle } from '@nodus/orchestration'
import './navigation/navigation.css'
import './notifications/notifications.css'
import './permissions/permissions.css'
import './transfer/transfer.css'
import './execution/execution.css'

const HistoryView=lazy(()=>import('./history/HistoryView.js').then(module=>({default:module.HistoryView})))
const UsageView=lazy(()=>import('./usage/UsageView.js').then(module=>({default:module.UsageView})))
import { ConnectionsView } from './library/ConnectionsView.js'
import { userMessage } from './i18n/user-message.js'
const GitHubView=lazy(()=>import('./library/GitHubView.js').then(module=>({default:module.GitHubView})))
const EnvironmentPanel=lazy(()=>import('./environment/EnvironmentPanel.js').then(module=>({default:module.EnvironmentPanel})))
import { PermissionCenter } from './permissions/PermissionCenter.js'
const ProjectTransferDialog=lazy(()=>import('./transfer/ProjectTransferDialog.js').then(module=>({default:module.ProjectTransferDialog})))
const ProfileBackupDialog=lazy(()=>import('./transfer/ProfileBackupDialog.js').then(module=>({default:module.ProfileBackupDialog})))
const NotificationCenter=lazy(()=>import('./notifications/NotificationCenter.js').then(module=>({default:module.NotificationCenter})))
const NotificationSettings=lazy(()=>import('./notifications/NotificationSettings.js').then(module=>({default:module.NotificationSettings})))
const AccountAccessDialog=lazy(()=>import('./account/AccountAccessDialog.js').then(module=>({default:module.AccountAccessDialog})))
const AppearanceSettings=lazy(()=>import('./appearance/AppearanceSettings.js').then(module=>({default:module.AppearanceSettings})))

export function App() {
  const locale = useLocale()
  const mcpUpdating=useRef(false)

  const navigation = useNavigation()
  const appearance = useAppearance()
  const [setupOpen,setSetupOpen]=useState(false),setupObserved=useRef(false)
  // With no project yet the Home's three paths are the first-run experience; the full setup stays optional (Home link and command).
  useEffect(()=>{if(navigation.snapshot&&!setupObserved.current){setupObserved.current=true;setSetupOpen(navigation.snapshot.projects.length>0&&shouldOfferSetup(navigation.snapshot.preferences,navigation.snapshot.projects.length))}},[navigation.snapshot])
  useEffect(()=>{const open=()=>{void navigation.preferences({setup:setupUpdate('IN_PROGRESS',0)}).then(ok=>{if(ok)setSetupOpen(true)})};window.addEventListener('nodus:open-setup',open);return()=>window.removeEventListener('nodus:open-setup',open)},[navigation])
  const [canvasCommands, setCanvasCommands] = useState<Command[]>([])
  const latestNavigation = useRef(navigation)
  latestNavigation.current = navigation
  useEffect(()=>window.nodus?.mcp?.onMutation(async()=>{
    if(document.documentElement.inert||mcpUpdating.current)throw Error('Editor is busy')
    mcpUpdating.current=true;document.documentElement.inert=true
    try{await latestNavigation.current.flush()}catch(error){mcpUpdating.current=false;document.documentElement.inert=false;throw error}
  },projectId=>{
    if(projectId){if(latestNavigation.current.current?.session.projectId===projectId){window.dispatchEvent(new CustomEvent('nodus:canvas-persisted'));void window.nodus!.canvas.snapshot(projectId).then(snapshot=>{for(const node of snapshot.nodes)if(node.type==='NOTE')window.dispatchEvent(new CustomEvent('nodus:note-saved',{detail:{projectId,nodeId:node.id}}))}).catch(()=>undefined);}window.dispatchEvent(new CustomEvent('nodus:sources-changed',{detail:{projectId}}))}
    else if(mcpUpdating.current){mcpUpdating.current=false;document.documentElement.inert=false}
  }),[])
  const [view, setView] = useState<'home' | 'canvas' | 'terminal' | 'agents' | 'library' | 'history' | 'usage' | 'github' | 'integrations'>('canvas')
  const [builder, setBuilder] = useState<{ blueprint: Blueprint | null } | null>(null)
  const [dialog, setDialog] = useState<'account' | 'history-settings' | 'appearance' | 'profile' | 'session' | 'commands' | 'settings-search' | 'navigation' | 'remove' | 'environment' | 'notifications' | 'notification-settings' | 'permissions' | 'transfer' | 'backup' | 'execute' | null>(null)
  const [settingsOrigin, setSettingsOrigin] = useState(false)
  const [terminalRequest,setTerminalRequest] = useState(0)
  const [terminalSessionId,setTerminalSessionId] = useState<string | null>(null)
  const [executeRequest, setExecuteRequest] = useState<ExecuteWithSource | null>(null)
  const [runHandle, setRunHandle] = useState<StructuredRunHandle | null>(null)
  const [revealNode, setRevealNode] = useState<{ readonly projectId: string; readonly id: string; readonly request: number; readonly focus?: boolean; readonly runId?: string } | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 1080px)').matches)
  const project = navigation.snapshot?.projects.find(item => item.id === navigation.current?.session.projectId) ?? null
  const notifications = useNotifications(project?.id ?? null)
  const completedAgents = useAgentCompletion(project?.id ?? null)
  const notificationDialogOpen = dialog === 'notifications' || dialog === 'notification-settings'
  const [environmentActivityId, setEnvironmentActivityId] = useState<string | null>(null)
  const [focusActive, setFocusActive] = useState(false)
  const [permissionHighlight, setPermissionHighlight] = useState<string | null>(null)
  useEffect(() => {
    const open = (event: Event) => { if ((event as CustomEvent<{ projectId?: string }>).detail?.projectId === project?.id) { setPermissionHighlight(null); setDialog("permissions") } }
    window.addEventListener("nodus:permissions-open", open)
    return () => window.removeEventListener("nodus:permissions-open", open)
  }, [project?.id])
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
  const header = primaryHeader(view, project, currentSession ? friendlySessionTitle(currentSession.title) : null)
  useEffect(() => {
    const open = (event: Event) => { if (project) { const id = (event as CustomEvent<{ blueprintId?: string }>).detail?.blueprintId; setBuilder({ blueprint: builtInBlueprints.find(blueprint => blueprint.id === id) ?? null }) } }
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
  const openedProject = useRef<string | null>(null)
  const openProject = async () => {
    if (!window.nodus || navigation.busy) return
    await navigation.flush()
    const opened = await window.nodus.canvas.openProject()
    if (!opened) return
    await navigation.transition({ type: 'SHOW_PROJECT', id: opened.id })
    await navigation.selectProject(opened.id)
    openedProject.current = opened.id
    setView('canvas')
  }
  const startConversation = async (projectId:string,sourceId?:string,provider?:NativeProvider) => {
    if(!window.nodus)return
    await navigation.flush();if(!await navigation.selectProject(projectId))throw Error('Project unavailable')
    const snapshot=await window.nodus.canvas.snapshot(projectId);let node=snapshot.nodes.find(n=>n.type==='CONVERSATION')
    if(!node){node=await window.nodus.canvas.createNode({projectId,type:'CONVERSATION',position:{x:0,y:Math.max(0,...snapshot.nodes.map(n=>n.position.y+n.size.height))+80},size:{width:720,height:560}});window.dispatchEvent(new CustomEvent('nodus:canvas-persisted',{detail:{projectId}}))}
    if(provider) {
      const existing=await window.nodus.nativeConversation.snapshot(projectId,node.id)
      const thread=existing.conversations.find(item=>item.provider===provider)??await window.nodus.nativeConversation.create({projectId,nodeId:node.id,provider})
      await window.nodus.nativeConversation.select({projectId,nodeId:node.id,conversationId:thread.id})
      const drafts=navigation.visual.current?.conversationDrafts??{},prior=drafts[node.id]
      navigation.changeVisual({conversationDrafts:{...drafts,[node.id]:{providerId:'manual',selection:prior?.selection??'',instruction:prior?.instruction??'',destinationId:prior?.destinationId??''}}})
    }
    if(sourceId) {
      // Source ownership is checked before attaching; no remote message is sent.
      await window.nodus.context.setSourceSelected(projectId,sourceId,true)
      const thread=await attachDraftSource(window.nodus.nativeConversation,{projectId,nodeId:node.id},sourceId)
      const drafts=navigation.visual.current?.conversationDrafts??{},prior=drafts[node.id]
      navigation.changeVisual({conversationDrafts:{...drafts,[node.id]:{providerId:'manual',selection:prior?.selection??'',instruction:prior?.instruction??'',destinationId:prior?.destinationId??''}}})
      window.dispatchEvent(new CustomEvent('nodus:sources-changed',{detail:{projectId}}))
      window.dispatchEvent(new CustomEvent('nodus:native-draft-changed',{detail:{projectId,nodeId:node.id,conversationId:thread.id}}))
    }
    setView('canvas');setRevealNode({projectId,id:node.id,request:Date.now(),focus:true})
  }
  useEffect(()=>{const open=()=>setDialog('permissions');window.addEventListener('nodus:mcp-open-permissions',open);return()=>window.removeEventListener('nodus:mcp-open-permissions',open)},[])
  const openExecuteWith = (request?: ExecuteWithSource) => {
    if (!project) return
    setExecuteRequest(request ?? { source: { kind: 'PROJECT', id: project.id }, instruction: '', label: project.name })
    setDialog('execute')
  }
  useEffect(() => {
    const open = (event: Event) => {
      const request = (event as CustomEvent<ExecuteWithSource & { projectId: string }>).detail
      if (!request || !['HANDOFF', 'PROJECT', 'NOTE'].includes(request.source?.kind) || !latestNavigation.current.snapshot?.projects.some(item => item.id === request.projectId)) return
      void (async () => { try { await latestNavigation.current.flush(); await latestNavigation.current.selectProject(request.projectId); setView('canvas'); setExecuteRequest(request); setDialog('execute') } catch { setActionError(t("ui.handoff_project_could_not_be_opened_nothing_was_executed_13ca9f")) } })()
    }
    window.addEventListener('nodus:execute-request', open)
    return () => window.removeEventListener('nodus:execute-request', open)
  }, [project?.id])
  useEffect(() => {
    const open = (event: Event) => { const value = (event as CustomEvent<{projectId: string; handle: StructuredRunHandle}>).detail; if (value?.projectId === project?.id) setRunHandle(value.handle) }
    window.addEventListener('nodus:run-details', open); return () => window.removeEventListener('nodus:run-details', open)
  }, [project?.id])
  useEffect(() => {
    const open = (event: Event) => {
      const value = (event as CustomEvent<{ projectId: string; sessionId?: string }>).detail
      if (!value || !latestNavigation.current.snapshot?.projects.some(item => item.id === value.projectId)) return
      void (async () => { try {
        if(value.sessionId) await window.nodus!.execution.agentSessionDetail(value.projectId,value.sessionId)
        await latestNavigation.current.flush(); await latestNavigation.current.selectProject(value.projectId)
        setTerminalRequest(0); setTerminalSessionId(value.sessionId ?? null); setDialog(null); setView('agents')
      } catch { setActionError('Agent session could not be opened') } })()
    }
    window.addEventListener('nodus:agent-session-open',open)
    return () => window.removeEventListener('nodus:agent-session-open',open)
  },[])
  const commands: Command[] = [
    { id: 'terminal.open', title: 'Terminal', scope: 'Project', aliases: ['shell','powershell'], enabled: () => Boolean(project), run: async () => { await navigation.flush(); setTerminalRequest(0); setTerminalSessionId(null); setView('terminal') } },
    { id: 'terminal.new', title: locale === 'pt-BR' ? 'Terminal: Nova sessão' : 'Terminal: New session', scope: 'Project', aliases: ['new shell'], enabled: () => Boolean(project), run: () => { setTerminalRequest(value => value+1); setView('terminal') } },
    { id: 'agents.open', title: locale === 'pt-BR' ? 'Agentes · Codex / Claude Code' : 'Agents · Codex / Claude Code', scope: 'Project', aliases: ['codex','claude','agent'], enabled: () => Boolean(project), run: async () => { await navigation.flush(); setTerminalRequest(0); setTerminalSessionId(null); setView('agents') } },
    ...canvasCommands.map(command => ({ ...command, enabled: () => view === 'canvas' && !navigation.busy && (command.enabled?.() ?? true) })),
    { id: 'project.open', title: t("ui.open_project_folder_703864"), scope: 'Global', shortcut: 'mod+o', run: openProject },
    { id: 'commands.open', title: t("ui.commands_b269dc"), scope: 'Global', shortcut: 'mod+k', allowInInput: true, run: () => setDialog('commands') },
    { id: 'settings.search', title: t("ui.search_settings_255b07"), scope: 'Global', description: t("ui.find_local_appearance_profile_and_navigation_settings_7e14b2"), run: () => setDialog('settings-search') },
    { id: 'settings.appearance', title: t("ui.appearance_3907fa"), scope: 'Global', description: t("ui.theme_fonts_density_and_motion_d94d84"), aliases: ['aparência', 'light', 'dark', 'graphite', 'true black'], shortcut: 'mod+,', allowInInput: true, run: () => setDialog('appearance') },
    { id: 'settings.account', title: locale==='pt-BR'?'Conta Nodus':'Nodus account', scope:'Global', description:locale==='pt-BR'?'Entrar, criar conta ou continuar com o perfil local':'Sign in, create an account or continue with a local profile', aliases:['login','conta','google','email','account'], run:()=>setDialog('account') },
    { id: 'settings.profile', title: t("ui.user_profile_8675f9"), scope: 'Global', description: t("ui.local_display_name_avatar_and_initials_4b9e22"), aliases: ['perfil', 'foto'], run: () => setDialog('profile') },
    { id: 'settings.navigation', title: t("ui.sidebar_navigation_8856b2"), scope: 'Global', description: t("ui.expanded_sidebar_or_compact_icon_rail_c2e82c"), aliases: ['collapsed', 'expanded', 'recolher'], run: () => setDialog('navigation') },
    { id: 'settings.notifications', title: t("ui.notification_settings_63568f"), scope: 'Global', description: t("ui.in_app_system_sound_priority_and_project_overrides_6a3842"), aliases: ['alerts', 'dnd', 'mute', 'sound'], run: () => setDialog('notification-settings') },
    { id: 'view.notifications', title: t("ui.notifications_788011"), scope: 'Global', description: t("ui.unread_work_outcomes_and_action_required_events_4f490b"), aliases: ['alerts', 'center'], run: () => setDialog('notifications') },
    { id: 'view.permissions', title: t("ui.permission_center_30c38b"), scope: 'Global', description: t("ui.pending_requests_recent_decisions_and_scoped_policies_06e204"), aliases: ['allow', 'deny', 'security'], run: () => { setPermissionHighlight(null); setDialog('permissions') } },
    { id: 'sidebar.toggle', title: collapsed ? t("labels.product_7") : t("labels.product_8"), scope: 'Global', enabled: () => !narrow, run: () => navigation.preferences({ collapsed: !collapsed }) },
    { id: 'settings.setup', title:t('fc.setupAgain'), scope:'Global', run:async()=>{if(await navigation.preferences({setup:setupUpdate('IN_PROGRESS',0)}))setSetupOpen(true)} },
    { id: 'settings.history', title: t("ui.history_capture_ae638a"), scope: 'Global', description: t("ui.off_ask_or_always_for_explicit_eligible_local_activity_a6ab40"), run: () => setDialog('history-settings') },
    { id: 'view.history', title: t("ui.history_0e7696"), scope: 'Global', description: t("ui.explicit_captured_transcripts_and_new_continuation_context_dd73ab"), run: () => setView('history') },
    { id: 'view.home', title: t('home.nav'), scope: 'Global', description: t('home.subtitle'), run: () => setView('home') },
    { id: 'view.library', title: t("ui.library_dc20b3"), scope: 'Global', description: t("ui.versioned_blueprints_and_recipes_works_offline_d3058e"), run: () => setView('library') },
    { id: 'canvas.builder', title: t("ui.start_builder_0def73"), scope: 'Canvas', enabled: () => Boolean(project), run: () => setBuilder({ blueprint: null }) },
    { id: 'view.usage', title: t("ui.usage_8d5982"), scope: 'Global', run: () => setView('usage') },
    { id: 'project.environment', title: t("ui.project_environment_25d944"), scope: 'Project', description: t("ui.repository_managed_processes_and_durable_activity_90dbac"), enabled: () => Boolean(project), run: () => setDialog('environment') },
    structuredRunCommand(() => Boolean(project), () => openExecuteWith()),
    { id: 'project.transfer', title: t("ui.import_or_export_project_b5cdee"), scope: 'Project', description: t("ui.versioned_nodus_bundle_without_secrets_or_execution_1e4cb8"), enabled: () => Boolean(project), run: () => setDialog('transfer') },
    { id: 'settings.backup', title: t('backup.command'), scope: 'Global', description: t('backup.commandDescription'), aliases: ['backup', 'restore', 'restaurar', 'cópia', 'dados'], run: () => setDialog('backup') },
    { id: 'view.github', title: t("ui.github_f911e4"), scope: 'Global', run: () => setView('github') },
    { id: 'view.integrations', title: t("ui.connections_dc2731"), scope: 'Global', run: () => setView('integrations') },
    { id: 'session.new', title: t("ui.new_work_session_19d9c7"), scope: 'Project', enabled: () => Boolean(project), run: async () => { if (project && await navigation.transition({ type: 'CREATE', projectId: project.id })) setView('canvas') } },
    { id: 'session.edit', title: t("ui.edit_work_session_d035f0"), scope: 'Session', enabled: () => Boolean(navigation.current), run: () => setDialog('session') },
    { id: 'session.pin', title: navigation.current?.session.pinned ? t("labels.product_11") : t("labels.product_12"), scope: 'Session', enabled: () => Boolean(navigation.current), run: async () => { if (navigation.current) await navigation.transition({ type: 'PIN', id: navigation.current.session.id, pinned: !navigation.current.session.pinned }) } },
    { id: 'session.save', title: t("ui.save_session_context_cef7ed"), scope: 'Session', shortcut: 'mod+s', allowInInput: true, enabled: () => Boolean(navigation.current), run: navigation.flush },
    { id: 'favorite.project', title: projectFavorite ? t("ui.remove_current_project_from_favorites_a5485a") : t("ui.add_current_project_to_favorites_67bfc9"), scope: 'Project', enabled: () => Boolean(project), run: () => { if (project) toggleFavorite({ kind: 'PROJECT', projectId: project.id, entityId: project.id }, project.name) } },
    { id: 'favorite.session', title: sessionFavorite ? t("ui.remove_current_session_from_favorites_1b809f") : t("ui.add_current_session_to_favorites_63d27e"), scope: 'Session', enabled: () => Boolean(navigation.current), run: () => { if (navigation.current) toggleFavorite({ kind: 'SESSION', projectId: navigation.current.session.projectId, entityId: navigation.current.session.id }, navigation.current.session.title) } },
    { id: 'project.hide', title: t("ui.remove_project_from_nodus_d272f2"), scope: 'Project', description: t("ui.keep_the_repository_files_and_history_46c7fa"), enabled: () => Boolean(project), run: () => setDialog('remove') },
    ...(navigation.snapshot?.projects ?? []).map(item => ({ id: `project.${item.id}`, title: item.name, description: t("ui.open_project_5e5eba"), scope: 'Project' as const, run: async () => { await navigation.selectProject(item.id); setView('canvas') } })),
    ...(navigation.snapshot?.sessions ?? []).map(item => ({ id: `session.${item.id}`, title: friendlySessionTitle(item.title), description: item.pinned ? t("ui.pinned_work_session_95e139") : t("ui.recent_work_session_fc42d5"), scope: 'Session' as const, run: async () => { if (await navigation.transition({ type: 'RESTORE', id: item.id })) setView('canvas') } })),
    ...favorites.filter(item => item.target.kind === 'PROJECT').map(item => ({ id: `favorite.open.${item.id}`, title: t("ui.favorite_value_5d82df", { value0: item.label }), description: t("ui.open_existing_project_bc3661"), scope: 'Project' as const, enabled: () => Boolean(navigation.snapshot?.projects.some(project => project.id === item.target.projectId)), run: async () => { await navigation.selectProject(item.target.projectId); setView('canvas') } })),
    ...favorites.filter(item => item.target.kind === 'SESSION').map(item => ({ id: `favorite.open.${item.id}`, title: t("ui.favorite_value_5d82df", { value0: item.label }), description: navigation.snapshot?.sessions.some(session => session.id === item.target.entityId) ? t("ui.restore_existing_work_session_ca358f") : t("ui.target_is_no_longer_available_98bad7"), scope: 'Session' as const, enabled: () => Boolean(navigation.snapshot?.sessions.some(session => session.id === item.target.entityId)), run: async () => { if (await navigation.transition({ type: 'RESTORE', id: item.target.entityId })) setView('canvas') } })),
  ]
  const registry = new CommandRegistry(commands)
  const execute = (id: string) => { void registry.execute(id).catch(() => setActionError(t("ui.action_could_not_complete_current_work_was_not_discarded_8a0ab6"))) }
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (document.documentElement.inert || event.defaultPrevented || event.isComposing || document.querySelector('dialog[open]')) return
      const target = event.target
      if (target instanceof HTMLElement && target.closest('.terminal-viewport')) return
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
  const context = useMemo(() => ({ ...sessionBoundVisual(sessionId, () => latestNavigation.current.getSessionId(), () => latestNavigation.current.visual.current, patch => latestNavigation.current.changeVisual(patch)), beginMutation: () => latestNavigation.current.beginMutation(), flush: () => latestNavigation.current.flush(), registerFlush: (flush: () => Promise<void>) => latestNavigation.current.registerFlush(flush) }), [sessionId])
  const close = () => { setSettingsOrigin(false); setDialog(null) }
  const backToSettings = settingsOrigin ? () => { setSettingsOrigin(false); setDialog('settings-search') } : undefined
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
        setRevealNode({ projectId: target.projectId, id: target.nodeId, request: Date.now(), ...(deepLink.runId ? {runId:deepLink.runId} : {}), focus: focus || Boolean(deepLink.runId) }); setView('canvas'); setDialog(null)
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
    } catch (cause) { setActionError(cause instanceof Error ? userMessage(cause) : t("ui.notification_target_could_not_be_opened_safely_867abd")) }
  }
  useEffect(() => window.nodus?.notifications.onDeepLink(value => { void openNotification(value.notificationId, value.deepLink) }), [navigation.snapshot])
  useEffect(() => { if (notificationDialogOpen) notifications.clearToasts() }, [notificationDialogOpen, notifications.clearToasts])
  if (!navigation.snapshot && !navigation.error) return <>
    <div className="window-chrome" aria-label={t("ui.nodus_window_title_9546f6")}>{t("ui.nodus_e9fdd3")}</div>
    <StartupSurface />
  </>
  return <>
    <div className="window-chrome" aria-label={t("ui.nodus_window_title_9546f6")}>{t("ui.nodus_e9fdd3")}</div>
    <main className={`workspace-shell navigation-shell${collapsed ? ' navigation-shell--rail' : ''}${focusActive ? ' navigation-shell--focus' : ''}`}>
      <Sidebar snapshot={navigation.snapshot} collapsed={collapsed} narrow={narrow} selected={view === 'canvas' && project ? `session.${navigation.current?.session.id ?? ''}` : view === 'canvas' ? 'view.home' : `view.${view}`} activeSessionId={view === 'canvas' ? navigation.current?.session.id ?? null : null} onCommand={execute} onCollapse={() => execute('sidebar.toggle')} />
      <section className="project-space">
        <header className="project-header">
          <div className="project-title"><span className="project-path" title={header.eyebrow}>{header.eyebrow}</span><h1 title={header.title}>{header.title}</h1></div>
          <div className="navigation-actions">{project ? <><Button variant="ghost" aria-pressed={view === 'canvas'} onClick={() => { void navigation.flush().then(() => setView('canvas')).catch(() => setActionError(t('ui.action_could_not_complete_current_work_was_not_discarded_8a0ab6'))) }} aria-label="Canvas"><Network aria-hidden="true"/><span className="navigation-top-label">Canvas</span></Button><Button variant="ghost" aria-pressed={view === 'terminal'} onClick={() => execute('terminal.open')} aria-label="Terminal"><TerminalSquare aria-hidden="true"/><span className="navigation-top-label">Terminal</span></Button><Button variant="ghost" aria-label={locale === 'pt-BR' ? 'Agentes · Codex / Claude Code' : 'Agents · Codex / Claude Code'} aria-pressed={view === 'agents'} onClick={() => execute('agents.open')}><Bot aria-hidden="true"/><span className="navigation-top-label">{locale==='pt-BR'?'Agentes':'Agents'}</span>{completedAgents.length ? <span className="agent-completion-mark" aria-label={locale === 'pt-BR' ? 'Novo resultado de agente' : 'New agent outcome'}> · {completedAgents.length}</span> : null}</Button></> : null}{view === 'canvas' && project ? <><Button variant="ghost" className="icon-button" type="button" aria-label={projectFavorite ? t("labels.product_13") : t("labels.product_14")} aria-pressed={projectFavorite} onClick={() => execute('favorite.project')}><Heart fill={projectFavorite ? 'currentColor' : 'none'} /></Button><Button variant="icon" className="icon-button" type="button" aria-label={t("ui.project_environment_25d944")} onClick={() => execute('project.environment')}><Boxes /></Button></> : null}<Button variant="icon" className="icon-button" type="button" aria-label={t("ui.permission_center_30c38b")} onClick={() => execute('view.permissions')}><ShieldCheck /></Button><Button variant="icon" className="icon-button notification-trigger" type="button" aria-label={t("ui.value_unread_notifications_8ba1b6", { value0: notifications.center?.unreadCount ?? 0 })} onClick={() => execute('view.notifications')}><Bell />{notifications.center?.unreadCount ? <span className="notification-badge">{Math.min(99, notifications.center.unreadCount)}</span> : null}</Button><Button variant="icon" className="icon-button" type="button" aria-label={t("ui.commands_b269dc")} onClick={() => execute('commands.open')}><Search /></Button></div>
        </header>
        <div className="session-strip">
          {navigation.current && view === 'canvas' ? <><Button variant="secondary" type="button" className="session-title" title={navigation.current.session.title} onClick={() => execute('session.edit')}>{navigation.current.session.title}</Button><Button variant="ghost" className="icon-button" type="button" aria-label={navigation.current.session.pinned ? t("labels.product_11") : t("labels.product_12")} aria-pressed={navigation.current.session.pinned} disabled={navigation.busy} onClick={() => execute('session.pin')}><Pin /></Button><Button variant="ghost" className="icon-button" type="button" aria-label={sessionFavorite ? t("labels.product_15") : t("labels.product_16")} aria-pressed={sessionFavorite} disabled={navigation.busy} onClick={() => execute('favorite.session')}><Heart fill={sessionFavorite ? 'currentColor' : 'none'} /></Button><Button variant="icon" className="icon-button" type="button" aria-label={t("ui.new_work_session_19d9c7")} disabled={navigation.busy} onClick={() => execute('session.new')}><Plus /></Button></> : <span>{view === 'canvas' ? t("ui.open_a_project_to_begin_339b3c") : view === 'terminal' ? <IdentityLabel identity="shell" label="Terminal · Shell"/> : view==='agents'?<span className="agent-provider-links"><IdentityLabel identity="codex" label="Codex"/> / <IdentityLabel identity="claude" label="Claude Code"/></span> : (view === 'github' || view === 'integrations') ? t('gh.shellRemote') : t("ui.local_first_no_external_account_requests_4d62ce")}</span>}
          {status ? <span className="navigation-error" role="alert">{status}<Button variant="secondary" type="button" onClick={() => execute('session.save')}>{t("ui.retry_save_71fdfa")}</Button></span> : null}
          {recovery?.summary?.recovered ? <span className="recovery-notice" role="status">{t("ui.workspace_recovered_4b1935")}{' '}{recovery.summary.runs} {t("ui.task_s_reconciled_655d3d")}{' '}<Button variant="ghost" actionIcon="preview" type="button" onClick={() => { setRecovery(null); setEnvironmentActivityId('recovery-summary'); setDialog('environment') }}>{t("ui.view_activity_9c28f5")}</Button><Button variant="secondary" type="button" aria-label={t("ui.dismiss_recovery_notice_adf15f")} onClick={() => setRecovery(null)}>{t("ui.dismiss_48845b")}</Button></span> : null}
        </div>
        <div className="navigation-content" inert={navigation.busy}>
          {project && navigation.current ? <div className="navigation-canvas" hidden={view !== 'canvas'}><SessionContext.Provider value={context}><CanvasWorkspace visible={view === 'canvas'} key={navigation.current.session.id} project={project} onCommands={setCanvasCommands} revealNode={revealNode?.projectId === project.id ? revealNode : null} collapsed={collapsed} layouts={layouts} favorites={favorites} onPreferences={persistNavigationPreferences} onFocusChange={setFocusActive} onExecute={openExecuteWith} /></SessionContext.Provider></div> : null}
          {view === 'home' || (view === 'canvas' && !project) ? <HomeView projectName={project?.name ?? null} onOpenProject={() => execute('project.open')} onLibrary={() => setView('library')} onStart={flowId => { void (async () => { const blueprint = builtInBlueprints.find(item => item.id === flowId) ?? null; if (!blueprint) return; if (!project) { openedProject.current = null; await openProject(); if (!openedProject.current) return }; setView('canvas'); setBuilder({ blueprint }) })() }} /> : null}
          {(view === 'terminal' || view === 'agents') && project ? <SessionContext.Provider value={context}><TerminalWorkspace key={project.id+view} project={project} mode={view === 'agents' ? 'AGENT' : 'SHELL'} completedIds={completedAgents} openSessionId={terminalSessionId} newRequest={terminalRequest} beforeSwitch={navigation.flush} /></SessionContext.Provider> : null}
          {view === 'library' ? <LibraryView projectId={project?.id ?? null} onUse={blueprint => setBuilder({ blueprint })} onCanvas={() => setView('canvas')} /> : null}
          {view === 'history' ? <Suspense fallback={<p role="status" className="deferred-view-loading">{locale==='pt-BR'?'Carregando…':'Loading…'}</p>}><HistoryView projects={navigation.snapshot?.projects ?? []} currentProjectId={project?.id ?? null} onCanvas={() => setView('canvas')} onSourceConversation={startConversation} /></Suspense> : null}
          {view === 'usage' ? <Suspense fallback={<p role="status" className="deferred-view-loading">{locale==='pt-BR'?'Carregando…':'Loading…'}</p>}><UsageView projectId={project?.id ?? null} onCanvas={() => setView('canvas')} /></Suspense> : null}
          {view === 'integrations' ? <Suspense fallback={<p role="status" className="deferred-view-loading">{locale==='pt-BR'?'Carregando…':'Loading…'}</p>}><ConnectionsView currentProjectId={project?.id??null} onConversation={project?provider=>startConversation(project.id,undefined,provider):undefined} onOpenProject={openProject}onGitHub={() => setView('github')} onCanvas={() => setView('canvas')} onPermissions={() => setDialog('permissions')} /></Suspense> : null}
          {view === 'github' ? <Suspense fallback={<p role="status" className="deferred-view-loading">{locale==='pt-BR'?'Carregando…':'Loading…'}</p>}><GitHubView project={project} onCanvas={() => setView('canvas')} onConnections={() => setView('integrations')} /></Suspense> : null}
        </div>
      </section>
    </main>
    {setupOpen&&navigation.snapshot ? <OnboardingDialog preferences={navigation.snapshot.preferences} project={project} onSave={navigation.preferences} onOpenProject={openProject} onClose={()=>setSetupOpen(false)} onReady={action=>{if(action==='project')void openProject().catch(()=>setActionError(t('fc.saveFailed')));else if(project){if(action==='conversation')void startConversation(project.id).catch(()=>setActionError(t('fc.saveFailed')));else setBuilder({blueprint:null})}}}/> : null}
    {dialog === 'history-settings' ? <NavigationDialog size="M" family="history" title={t("ui.history_capture_settings_47e2ea")} onClose={close} onBack={backToSettings}><CapturePolicyControl /></NavigationDialog> : null}
    {builder && project ? <StartBuilder projectId={project.id} initialBlueprint={builder.blueprint} beforePreview={navigation.flush} onApplied={async path => { window.dispatchEvent(new CustomEvent('nodus:canvas-persisted', { detail: { projectId: project.id, createdPathId: path.id } })); setView('canvas') }} onClose={() => setBuilder(null)} /> : null}
    {dialog === 'appearance' ? <Suspense fallback={<p role="status" className="deferred-view-loading">{locale==='pt-BR'?'Carregando…':'Loading…'}</p>}><AppearanceSettings settings={appearance.settings} onChange={appearance.update} error={appearance.error} onClose={close} onBack={backToSettings} onSearch={() => { setSettingsOrigin(false); setDialog('settings-search') }} /></Suspense> : null}
    {dialog === 'commands' || dialog === 'settings-search' ? <CommandDialog registry={registry} settingsOnly={dialog === 'settings-search'} onClose={close} onRun={id => { const fromSettings = dialog === 'settings-search'; close(); execute(id); setSettingsOrigin(fromSettings) }} /> : null}
    {dialog === 'account' ? <Suspense fallback={<p role="status" className="deferred-view-loading">{locale==='pt-BR'?'Carregando…':'Loading…'}</p>}><AccountAccessDialog onClose={close} onProfile={()=>setDialog('profile')}/></Suspense> : null}
    {dialog === 'profile' && navigation.snapshot ? <ProfileDialog onAccount={()=>setDialog('account')} profile={navigation.snapshot.preferences.profile} onClose={close} onBack={backToSettings} onSave={async profile => { if (await navigation.preferences({ profile })) close(); else throw new Error("Profile was not saved") }} /> : null}
    {dialog === 'session' && navigation.current ? <SessionDialog current={navigation.current} onClose={close} onRename={async title => { if (navigation.current && await navigation.transition({ type: 'RENAME', id: navigation.current.session.id, title })) close() }} /> : null}
    {dialog === 'navigation' ? <NavigationDialog size="S" family="layout" title={t("ui.sidebar_navigation_8856b2")} onClose={close} onBack={backToSettings}><p>{t("ui.global_preference_narrow_windows_temporarily_use_the_icon_ra_7afcc8")}</p><Button variant="ghost" type="button" aria-pressed={!navigation.snapshot?.preferences.collapsed} onClick={() => { void navigation.preferences({ collapsed: false }) }}>{t("ui.expanded_e72d5d")}</Button><Button variant="ghost" type="button" aria-pressed={navigation.snapshot?.preferences.collapsed ?? false} onClick={() => { void navigation.preferences({ collapsed: true }) }}>{t("ui.compact_icon_rail_9520a8")}</Button></NavigationDialog> : null}
    {dialog === 'remove' && project ? <NavigationDialog critical size="S" family="settings" title={t("ui.remove_project_from_nodus_d272f2")} onClose={close}><p>{t("ui.hide_value_from_navigation_its_repository_files_and_all_hist_f66a84", { value0: project.name })}</p><Button variant="destructive" actionIcon="remove" type="button" onClick={async () => { if (await navigation.transition({ type: 'HIDE_PROJECT', id: project.id })) { close(); setView('canvas') } }}>{t("ui.remove_from_navigation_dcf9ae")}</Button><Button variant="ghost" type="button" onClick={close}>{t("ui.cancel_19766e")}</Button></NavigationDialog> : null}
    {dialog === 'environment' && project ? <Suspense fallback={<p role="status" className="deferred-view-loading">{locale==='pt-BR'?'Carregando…':'Loading…'}</p>}><EnvironmentPanel projectId={project.id} {...(environmentActivityId ? { initialTab: 'activity' as const } : {})} highlightActivityId={environmentActivityId} onClose={() => { setEnvironmentActivityId(null); close() }} onOpenNode={id => { setRevealNode({ projectId: project.id, id, request: Date.now() }); setEnvironmentActivityId(null); close(); setView('canvas') }} /></Suspense> : null}
    {dialog === 'notifications' ? <Suspense fallback={<p role="status" className="deferred-view-loading">{locale==='pt-BR'?'Carregando…':'Loading…'}</p>}><NotificationCenter snapshot={notifications.center} projects={navigation.snapshot?.projects ?? []} error={notifications.error} onClose={close} onOpen={record => void openNotification(record.id, record.deepLink)} onFocus={record => void openNotification(record.id, record.deepLink, true)} onRead={record => void window.nodus?.notifications.markRead(record.id).then(() => notifications.refresh())} onReadAll={() => void window.nodus?.notifications.markAllRead(null).then(() => notifications.refresh())} onSettings={() => setDialog('notification-settings')} /></Suspense> : null}
    {dialog === 'notification-settings' && notifications.center ? <Suspense fallback={<p role="status" className="deferred-view-loading">{locale==='pt-BR'?'Carregando…':'Loading…'}</p>}><NotificationSettings globalSnapshot={notifications.center} projectSnapshot={notifications.project} projectId={project?.id ?? null} projectName={project?.name ?? null} onClose={close} onBack={backToSettings} onSaved={() => { void notifications.refresh(); close() }} /></Suspense> : null}
    {dialog === 'permissions' ? <Suspense fallback={<p role="status" className="deferred-view-loading">{locale==='pt-BR'?'Carregando…':'Loading…'}</p>}><PermissionCenter projectName={project?.name ?? null} projectId={project?.id ?? null} highlightId={permissionHighlight} onClose={() => { setPermissionHighlight(null); close() }} /></Suspense> : null}
    {dialog === 'transfer' && project ? <Suspense fallback={<p role="status" className="deferred-view-loading">{locale==='pt-BR'?'Carregando…':'Loading…'}</p>}><ProjectTransferDialog project={project} onClose={close} onImported={async imported => { await navigation.transition({ type: 'SHOW_PROJECT', id: imported.id }); await navigation.selectProject(imported.id); setView('canvas') }} /></Suspense> : null}
    {dialog === 'backup' ? <Suspense fallback={<p role="status" className="deferred-view-loading">{locale==='pt-BR'?'Carregando…':'Loading…'}</p>}><ProfileBackupDialog onClose={close} onBack={backToSettings} /></Suspense> : null}
    {dialog === 'execute' && project && executeRequest ? <ExecuteWithDialog projectId={project.id} request={executeRequest} onClose={() => { setExecuteRequest(null); close() }} onStarted={handle => { executeRequest.onStarted?.(); setRunHandle(handle) }} /> : null}
    {project && runHandle ? <RunWorkspace key={`${project.id}:${runHandle.runId}`} projectId={project.id} handle={runHandle} onClose={() => setRunHandle(null)} onOpenEnvironment={() => setDialog('environment')} onOpenNode={id => { setRevealNode({ projectId: project.id, id, request: Date.now() }); setView('canvas') }} /> : null}
    <NotificationToasts toasts={notificationDialogOpen ? [] : notifications.toasts} onOpen={toast => void openNotification(toast.notificationId, toast.deepLink)} onDismiss={notifications.dismissToast} />
  </>
}

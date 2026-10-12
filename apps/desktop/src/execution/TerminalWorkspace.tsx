import { useCallback, useEffect, useRef, useState } from 'react'
import type { ExecutionWorkspaceEntry, ExecutionWorkspaceSnapshot, ExecutionProfile, Project } from '@nodus/domain'
import type { StructuredRunPreview } from '@nodus/orchestration'
import { Button } from '../appearance/Button.js'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { useSessionContext } from '../navigation/SessionContext.js'
import { PermissionRequests } from '../permissions/PermissionCenter.js'
import { useLocale, enumLabel } from '../i18n/i18n.js'
import { ProfileEditor } from '../context/ContextInspector.js'
import { AgentNarrative } from './AgentNarrative.js'
import { runPresentation } from './run-presentation.js'
import { ShellSessionView } from './ShellSessionView.js'
import './terminal-workspace.css'

type Bridge = NonNullable<Window['nodus']>['execution']
type AgentDetail = Awaited<ReturnType<Bridge['agentSessionDetail']>>
const message = (cause: unknown) => cause instanceof Error ? cause.message : String(cause)
export function TerminalWorkspace({ project, openSessionId = null, newRequest = 0, beforeSwitch }: { project: Project; openSessionId?: string | null; newRequest?: number; beforeSwitch: () => Promise<void> }) {
  const locale = useLocale(), pt = locale === 'pt-BR', T = (en: string, br: string) => pt ? br : en
  const [snapshot,setSnapshot] = useState<ExecutionWorkspaceSnapshot | null>(null)
  const [profiles,setProfiles] = useState<readonly ExecutionProfile[]>([])
  const [catalog,setCatalog] = useState<Awaited<ReturnType<Bridge['catalog']>>>([])
  const [selected,setSelected] = useState<string | null>(null)
  const [creating,setCreating] = useState(false), [launcher,setLauncher] = useState(false), [history,setHistory] = useState(false)
  const [error,setError] = useState<string | null>(null), [profileId,setProfileId] = useState('')
  const capacity = /Maximum active terminal sessions reached: (\d+)/.exec(error ?? '')?.[1]
  const [renaming,setRenaming] = useState(false), [title,setTitle] = useState('')
  const initial = useRef(true), creatingRef = useRef(false)
  const refresh = useCallback(async () => {
    const value = await window.nodus!.execution.workspace(project.id)
    setSnapshot(value)
    if (initial.current) { initial.current = false; setSelected(openSessionId ?? value.selectedId); setProfileId(value.preferredProfileId ?? '') }
  },[project.id,openSessionId])
  useEffect(() => {
    let active = true
    void refresh().catch(cause => { if (active) setError(message(cause)) })
    void Promise.all([window.nodus!.execution.profiles(project.id),window.nodus!.execution.catalog()]).then(([p,c]) => { if (active) { setProfiles(p); setCatalog(c) } },cause => { if(active) setError(message(cause)) })
    const timer = setInterval(() => { if(active) void refresh().catch(cause => setError(message(cause))) },2000)
    return () => { active = false; clearInterval(timer) }
  },[project.id,refresh])
  useEffect(() => { if (newRequest) setLauncher(true) },[newRequest])
  useEffect(() => { if(openSessionId) { setSelected(openSessionId); void window.nodus!.execution.selectSession(project.id,openSessionId).catch(cause => setError(message(cause))) } },[openSessionId,project.id])
  const entry = snapshot?.entries.find(item => item.id === selected)
  const select = async (id: string | null) => { await beforeSwitch(); await window.nodus!.execution.selectSession(project.id,id); await refresh(); setRenaming(false); setSelected(id) }
  const create = async (kind: 'SHELL' | 'codex' | 'claude') => {
    if (creatingRef.current) return
    creatingRef.current = true; setCreating(true); setError(null)
    try {
      await beforeSwitch()
      const api = window.nodus!.execution
      let id: string
      if (kind === 'SHELL') id = (await api.createShellSession(project.id)).id
      else {
        const chosen = profiles.find(p => p.id === profileId && p.executorId === kind) ?? profiles.find(p => p.executorId === kind)
        const profile = chosen ?? await api.saveProfile({ projectId: project.id, name: kind === 'codex' ? 'Codex' : 'Claude Code', kind: 'CUSTOM', executorId: kind, model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: false })
        id = (await api.createAgentSession(project.id,profile.id)).id
      }
      await refresh(); await select(id); setLauncher(false)
    } catch(cause) { setError(message(cause)) }
    finally { creatingRef.current = false; setCreating(false) }
  }
  const saveTitle = async () => { try { await window.nodus!.execution.updatePresentation({ projectId: project.id, id: entry!.id, title: title.trim() }); setRenaming(false); await refresh() } catch(cause) { setError(message(cause)) } }
  const hide = async () => { await window.nodus!.execution.updatePresentation({ projectId: project.id,id: entry!.id, hidden: true }); await select(null); await refresh() }
  return <section className="terminal-workspace" aria-label={T('Project Terminal','Terminal do projeto')}>
    <nav className="terminal-sessions" aria-label={T('Terminal sessions','Sessões do Terminal')}>
      <div className="terminal-sessions__heading"><strong>Terminal</strong><Button variant="secondary" onClick={() => setLauncher(true)}>{T('New session','Nova sessão')}</Button></div>
      <small>{project.name}</small>
      <div className="terminal-session-list">{snapshot?.entries.filter(item => history || !item.hidden || selected === item.id).map(item => <Button key={item.id} variant="ghost" className="terminal-session-row" aria-pressed={selected === item.id} onClick={() => void select(item.id).catch(cause => setError(message(cause)))}>
        <span className="terminal-session-row__kind">{item.kind === 'SHELL' ? '>_' : item.agentType === 'CODEX' ? 'C' : 'A'}</span><span><strong>{item.name}</strong><small>{enumLabel(item.status)}{item.hidden ? T(' · hidden',' · oculta') : ''} · <time dateTime={item.updatedAt}>{new Date(item.updatedAt).toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit'})}</time></small></span>
      </Button>)}</div>
      {!snapshot?.entries.length ? <p className="terminal-muted">{T('Your Shells and agents live here.','Seus Shells e agentes ficam aqui.')}</p> : null}
      <label><input type="checkbox" checked={history} onChange={e => setHistory(e.target.checked)} /> {T('Show hidden sessions','Mostrar sessões ocultas')}</label>
    </nav>
    <div className="terminal-session-content">
      {entry ? <><header className="terminal-session-header"><div><strong>{entry.name}</strong><small>{entry.kind === 'SHELL' ? 'Shell' : entry.agentType === 'CODEX' ? 'Codex' : 'Claude Code'} · {enumLabel(entry.status)}</small></div><div><Button variant="ghost" onClick={() => { setTitle(entry.name); setRenaming(true) }}>{T('Rename','Renomear')}</Button><Button variant="ghost" title={T('Keeps the process and history','Mantém o processo e o histórico')} onClick={() => void hide().catch(cause => setError(message(cause)))}>{T('Hide','Ocultar')}</Button><Button variant="ghost" onClick={() => void select(null).catch(cause => setError(message(cause)))}>{T('Close view','Fechar visualização')}</Button></div></header>
        {renaming ? <form className="terminal-rename" onSubmit={event => { event.preventDefault(); void saveTitle() }}><input autoFocus aria-label={T('Session name','Nome da sessão')} maxLength={80} value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => { if(e.key === 'Escape') setRenaming(false) }} /><Button type="submit" disabled={!title.trim()}>{T('Save','Salvar')}</Button><Button variant="ghost" onClick={() => setRenaming(false)}>{T('Cancel','Cancelar')}</Button></form> : null}
        {entry.kind === 'SHELL' ? <ShellSessionView key={entry.id} projectId={project.id} sessionId={entry.id} onNew={() => void create('SHELL')} /> : <AgentSessionView key={entry.id} project={project} entry={entry} sources={snapshot!.sources} focusAllowed={!launcher && !renaming} onChanged={refresh} />}
      </> : <div className="terminal-empty"><h2>{T('A Shell or an agent?','Um Shell ou um agente?')}</h2><p>{T('Shell gives you a command prompt. An agent takes a task after you review its scope.','Shell abre um prompt de comandos. O agente recebe uma tarefa depois que você revisa seu escopo.')}</p><Button variant="primary" onClick={() => setLauncher(true)}>{T('New session','Nova sessão')}</Button></div>}
      {error ? <div role="alert" className="terminal-error"><p>{capacity ? T('The app has '+capacity+' active Shells. Terminate one before opening another.','O aplicativo tem '+capacity+' Shells ativos. Encerre um antes de abrir outro.') : T('The action could not finish.','A ação não pôde ser concluída.')}</p><details><summary>{T('Details','Detalhes')}</summary><pre>{error}</pre></details><Button variant="ghost" onClick={() => setError(null)}>{T('Dismiss','Dispensar')}</Button></div> : null}
      <PermissionRequests projectId={project.id} compact />
    </div>
    {launcher ? <NavigationDialog title={T('New session','Nova sessão')} family="execution" size="S" onClose={() => { if(!creating) setLauncher(false) }}>
      <p>{T('Each session belongs to this project.','Cada sessão pertence a este projeto.')} <strong>{project.name}</strong></p>
      <div className="terminal-launcher"><Button variant="secondary" disabled={creating} onClick={() => void create('SHELL')}>Shell <small>{T('Open the available system shell','Abrir o Shell disponível no sistema')}</small></Button>
      {(['codex','claude'] as const).map(kind => { const availability = catalog.find(c => c.capabilities.adapterId === kind)?.availability; const unavailable = !availability?.available; return <Button key={kind} variant="secondary" disabled={creating || unavailable} onClick={() => void create(kind)}>{kind === 'codex' ? 'Codex' : 'Claude Code'}<small>{unavailable ? T('CLI unavailable or detection pending','CLI indisponível ou detecção pendente') : T('Ready for a task · no execution on creation','Pronto para uma tarefa · criar não executa')}</small></Button> })}</div>
      <label>{T('Agent profile','Perfil do agente')} <select value={profileId} onChange={event => setProfileId(event.target.value)}><option value="">{T('Saved default','Padrão salvo')}</option>{profiles.filter(p => p.executorId === 'codex' || p.executorId === 'claude').map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <ProfileEditor projectId={project.id} profile={profiles.find(p => p.id === profileId)} catalog={catalog} onSaved={profile => { setProfiles(current => [...current.filter(p => p.id !== profile.id),profile]); setProfileId(profile.id) }} onDeleted={() => { setProfileId(''); void window.nodus!.execution.profiles(project.id).then(setProfiles).catch(cause => setError(message(cause))) }} onError={setError} />
      <p className="terminal-muted">{T('Profile changes affect new sessions; an incompatible edit requires a new session.','Alterações de perfil valem para novas sessões; edição incompatível exige uma nova sessão.')}</p>
      <p className="terminal-muted">{T('CLI availability does not confirm account authentication.','Disponibilidade da CLI não confirma autenticação da conta.')}</p><PermissionRequests projectId={project.id} compact />
    </NavigationDialog> : null}
  </section>
}

function AgentSessionView({ project,entry,sources,focusAllowed,onChanged }: { project: Project; entry: ExecutionWorkspaceEntry; sources: ExecutionWorkspaceSnapshot['sources']; focusAllowed: boolean; onChanged: () => Promise<void> }) {
  const pt = useLocale() === 'pt-BR', T = (en: string, br: string) => pt ? br : en
  const [detail,setDetail] = useState<AgentDetail | null>(null), [draft,setDraft] = useState(''), [hydrated,setHydrated] = useState(false)
  const [contextIds,setContextIds] = useState<string[]>([]), [previous,setPrevious] = useState(false)
  const [preview,setPreview] = useState<StructuredRunPreview | null>(null), [pending,setPending] = useState(false), [error,setError] = useState<string | null>(null)
  const timeline = useRef<HTMLDivElement>(null), currentTask = useRef<HTMLElement>(null)
  const continuity = useSessionContext()
  const input = useRef<HTMLTextAreaElement>(null), taskLock = useRef(false), active = useRef(true), draftRef = useRef(''), hydratedRef = useRef(false)
  const refresh = useCallback(async () => { const next = await window.nodus!.execution.agentSessionDetail(project.id,entry.id); if(active.current) { setDetail(next); if(!hydratedRef.current) { hydratedRef.current = true; const saved = next.presentation?.draft ?? ''; draftRef.current = saved; setDraft(saved); setHydrated(true) } } },[project.id,entry.id])
  useEffect(() => { active.current = true; void refresh().catch(cause => setError(message(cause))); return () => { active.current = false; if(hydratedRef.current) void window.nodus!.execution.updatePresentation({ projectId: project.id,id: entry.id,draft: draftRef.current }).catch(() => undefined) } },[refresh,project.id,entry.id])
  useEffect(() => continuity?.registerFlush(async () => { if(!hydratedRef.current) await refresh(); await window.nodus!.execution.updatePresentation({ projectId: project.id,id: entry.id,draft: draftRef.current }) }),[continuity,project.id,entry.id,refresh])
  useEffect(() => { if(!hydrated) return; draftRef.current = draft; const timer = setTimeout(() => void window.nodus!.execution.updatePresentation({ projectId: project.id,id: entry.id,draft }).catch(cause => { if(active.current) setError(message(cause)) }),350); return () => clearTimeout(timer) },[draft,hydrated,project.id,entry.id])
  useEffect(() => { if(!focusAllowed || !hydrated) return; const frame = requestAnimationFrame(() => input.current?.focus()); return () => cancelAnimationFrame(frame) },[focusAllowed,hydrated])
  const session = detail?.session, running = Boolean(session?.activeRunId || session?.reservationId)
  useEffect(() => { if(!running) return; const timer = setInterval(() => void refresh().catch(cause => { if(active.current) setError(message(cause)) }),2000); return () => clearInterval(timer) },[running,refresh])
  useEffect(() => { void refresh().catch(cause => { if(active.current) setError(message(cause)) }) },[entry.updatedAt,refresh])
  useEffect(() => { const viewport = timeline.current, task = currentTask.current; if(viewport && task) viewport.scrollTop += task.getBoundingClientRect().top - viewport.getBoundingClientRect().top },[detail?.runs.length])
  useEffect(() => { if(!focusAllowed || preview || pending || running) return; const frame = requestAnimationFrame(() => { const focused = document.activeElement; if(document.hasFocus() && document.getSelection()?.isCollapsed !== false && (focused === document.body || focused === input.current)) input.current?.focus() }); return () => cancelAnimationFrame(frame) },[focusAllowed,preview,pending,running])
  const prepare = async () => {
    if(taskLock.current || running || !draft.trim()) return
    taskLock.current = true; setPending(true); setError(null)
    try { const value = await window.nodus!.execution.prepareAgentTask({ projectId: project.id, sessionId: entry.id, instruction: draft, sourceIds: contextIds, includePreviousResult: previous }); if(active.current) setPreview(value) }
    catch(cause) { if(active.current) setError(message(cause)) }
    finally { taskLock.current = false; if(active.current) setPending(false) }
  }
  const start = async () => {
    if(taskLock.current || !preview) return
    taskLock.current = true; setPending(true); setError(null)
    try { await window.nodus!.execution.startRun(project.id,preview.previewId); if(active.current) { setPreview(null); draftRef.current = ''; setDraft(''); setPrevious(false); setContextIds([]); await refresh(); await onChanged() } }
    catch(cause) { if(active.current) { setPreview(null); setError(message(cause)) } }
    finally { taskLock.current = false; if(active.current) setPending(false) }
  }
  const stop = async () => { if(!session?.activeRunId || pending) return; setPending(true); try { const run = detail?.runs.find(item => item?.run.id === session.activeRunId); if(run) await window.nodus!.environment.stop(project.id,run.run.terminalSessionId); await refresh() } catch(cause) { setError(message(cause)) } finally { setPending(false) } }
  const unsupportedContinue = Boolean(session?.configuration.executorId === 'claude' && session.lastRunId)
  return <div className="agent-session-view">
    <div className="agent-session-identity"><span>{T('Requested model','Modelo solicitado')}: {session?.configuration.model ?? T('CLI default','Padrão da CLI')} · {T('Effort','Esforço')}: {session?.configuration.reasoningMode ?? T('CLI default','Padrão da CLI')}</span><small>{running ? T('Working on your task','Trabalhando na sua tarefa') : T('Ready for your next task','Pronto para sua próxima tarefa')}</small>{running ? <Button variant="destructive" disabled={pending} onClick={() => void stop()}>{T('Stop','Parar')}</Button> : null}</div>
    <div ref={timeline} className="agent-session-timeline" aria-live="polite">{detail?.runs.filter((value): value is NonNullable<typeof value> => value !== null).map((value,index) => { const view = runPresentation(value); return <article ref={index === (detail?.runs.length ?? 0)-1 ? currentTask : undefined} key={value.run.id} className="agent-task"><header><strong>{T('Task','Tarefa')} {index+1} · {enumLabel(value.run.status)}</strong><time dateTime={value.run.startedAt ?? value.run.createdAt}>{new Date(value.run.startedAt ?? value.run.createdAt).toLocaleTimeString()}</time></header><p className="agent-task-objective">{value.executionContract?.contract.task.instruction ?? T('Saved task','Tarefa salva')}</p>
      {value.agentResponse?.text ? <AgentNarrative response={value.agentResponse} primary /> : <p className="terminal-muted">{['RUNNING','STARTING','CREATED','WAITING_FOR_INPUT'].includes(value.run.status) ? T('Waiting for the agent response…','Aguardando a resposta do agente…') : T('The CLI did not report an agent response.','A CLI não informou uma resposta do agente.')}</p>}
      <small>{view.metric}{view.reason ? ' · ' + view.reason.slice(0,300) : ''}</small>
      <details><summary>{T('Details and logs','Detalhes e logs')}</summary><p>{T('Effective model and effort are shown only when reported by the CLI.','Modelo e esforço efetivos só são exibidos quando informados pela CLI.')}</p><pre>{JSON.stringify({ run: value.run, result: value.result, contract: value.executionContract, response: value.agentResponse },null,2)}</pre><Button variant="ghost" onClick={() => window.dispatchEvent(new CustomEvent('nodus:run-details',{ detail: { projectId: project.id,handle: { runId: value.run.id,handoffId: value.run.handoffId ?? '',terminalSessionId: value.run.terminalSessionId } } }))}>{T('Open logs and full result','Abrir logs e resultado completo')}</Button></details>
    </article> })}
    {!detail?.runs.length ? <div className="agent-session-ready"><h2>{T('What should we work on?','Em que vamos trabalhar?')}</h2><p>{T('Describe a task. Review the project, context and permissions before starting.','Descreva uma tarefa. Revise o projeto, o contexto e as permissões antes de começar.')}</p></div> : null}</div>
    <form className="agent-task-composer" onSubmit={event => { event.preventDefault(); void prepare() }}>
      <label htmlFor="agent-task-input">{session?.lastRunId ? T('Next task in this session','Próxima tarefa nesta sessão') : T('Task','Tarefa')}</label><textarea ref={input} id="agent-task-input" aria-label={T('Agent task','Tarefa do agente')} rows={3} maxLength={32768} disabled={!hydrated || running || pending || unsupportedContinue} value={draft} placeholder={T('Describe the task…','Descreva a tarefa…')} onChange={event => { draftRef.current = event.target.value; setDraft(event.target.value) }} onKeyDown={event => { if(event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.nativeEvent.keyCode !== 229) { event.preventDefault(); void prepare() } }} />
      <details className="agent-context-choice"><summary>{T('Context for this task','Contexto para esta tarefa')} · {contextIds.length}</summary><p>{T('Only the checked Sources enter this Handoff.','Somente as Sources marcadas entram neste Handoff.')}</p>{sources.map(source => <label key={source.id}><input type="checkbox" checked={contextIds.includes(source.id)} onChange={e => setContextIds(current => e.target.checked ? [...current,source.id] : current.filter(id => id !== source.id))} /> {source.label}</label>)}{session?.lastRunId ? <label><input type="checkbox" checked={previous} onChange={e => setPrevious(e.target.checked)} />{T('Include previous Result and response excerpt','Incluir Result anterior e trecho da resposta')}</label> : null}</details>
      <div className="agent-task-composer__actions"><small>{session?.vendorSessionId ? T('Continues the same Codex session','Continua a mesma sessão Codex') : T('Enter to review · Shift+Enter for a new line','Enter para revisar · Shift+Enter para nova linha')}</small><Button type="submit" variant="primary" disabled={!draft.trim() || running || pending || unsupportedContinue}>{T('Review task','Revisar tarefa')}</Button></div>
      {unsupportedContinue ? <p>{T('Claude continuation is not supported by this adapter. Create a new session.','Continuação do Claude não é suportada por este adaptador. Crie uma nova sessão.')}</p> : null}
      {error ? <div className="terminal-error" role="alert"><p>{T('Task could not proceed. Review and try again.','A tarefa não pôde prosseguir. Revise e tente novamente.')}</p><details><summary>{T('Details','Detalhes')}</summary><pre>{error}</pre></details></div> : null}
    </form>
    {preview ? <NavigationDialog title={T('Review task','Revisar tarefa')} family="execution" size="M" onClose={() => { if(!pending) setPreview(null) }}><div className="agent-quick-review"><strong>{preview.executorLabel} · {project.name}</strong><p>{preview.instruction}</p><p>{T('Context','Contexto')}: {preview.snapshot.manifest.items.filter(item => item.sourceType !== 'USER_INSTRUCTION').length} {T('selected items + this task','itens selecionados + esta tarefa')} · {preview.context.bytes} bytes</p><p>{T('Workspace','Diretório')}: <code>{preview.scope.workspacePath}</code></p><p>{T('Sandbox','Sandbox')}: {preview.executionContract?.contract.permissions.effectiveSandbox ?? preview.executionConfig.sandboxMode ?? T('CLI default','Padrão da CLI')} · {T('Approval policy','Política de aprovação')}: {preview.executionContract?.contract.permissions.approvalPolicy ?? preview.executionConfig.permissionMode ?? T('CLI default','Padrão da CLI')}</p><p>{preview.continuation ? T('Continue this agent session','Continuar esta sessão de agente') : T('First dispatch in this agent session','Primeiro despacho nesta sessão de agente')}</p><details><summary>{T('Exact context and contract','Contexto e contrato exatos')}</summary><pre>{JSON.stringify({ snapshot: preview.snapshot, executionContract: preview.executionContract, executionConfig: preview.executionConfig, excluded: preview.excluded, continuation: preview.continuation, expiresAt: preview.expiresAt },null,2)}</pre></details><PermissionRequests projectId={project.id} compact /><Button variant="primary" disabled={pending} onClick={() => void start()}>{T('Start task','Iniciar tarefa')}</Button><Button variant="ghost" disabled={pending} onClick={() => setPreview(null)}>{T('Back to task','Voltar à tarefa')}</Button></div></NavigationDialog> : null}
  </div>
}

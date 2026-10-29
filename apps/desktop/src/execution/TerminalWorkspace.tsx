import { AgentTerminalPanel } from './AgentTerminalPanel.js'
import { SquareTerminal, ListTodo } from 'lucide-react'
import { IdentitySelect } from '../appearance/IdentitySelect.js'
import { IdentityLabel } from '../appearance/IdentityLabel.js'
import { useCallback, useId, useEffect, useRef, useState } from 'react'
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
import { ExecutorGlyph } from '../icons.js'
import { nearTimelineBottom, nextTimelineTop, permissionCopy, taskEnter } from './agent-polish-model.js'
import './terminal-workspace.css'

const selectedViews = new Map<string,string | null>()
const readingPositions = new Map<string,{top: number; following: boolean}>()
const rememberPosition = (id: string, value: {top: number; following: boolean}) => { readingPositions.delete(id); readingPositions.set(id,value); if(readingPositions.size > 100) readingPositions.delete(readingPositions.keys().next().value!) }

type Bridge = NonNullable<Window['nodus']>['execution']
type AgentDetail = Awaited<ReturnType<Bridge['agentSessionDetail']>>
const message = (cause: unknown) => cause instanceof Error ? userMessage(cause) : String(cause)
export function TerminalWorkspace({ project, openSessionId = null, newRequest = 0, mode = 'SHELL', completedIds = [], beforeSwitch }: { project: Project; openSessionId?: string | null; newRequest?: number; mode?: 'SHELL' | 'AGENT'; completedIds?: readonly string[]; beforeSwitch: () => Promise<void> }) {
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
    if (initial.current) { initial.current = false; const viewKey = project.id+mode; const remembered = selectedViews.get(viewKey); // After a restart the last selection is usually a session that ended with the app; open a live one instead, or none.
      const live = (v: (typeof value.entries)[number]) => !['ORPHANED', 'STOPPED', 'FAILED'].includes(v.status)
      const preferred = value.entries.find(v => v.id === (openSessionId ?? remembered ?? value.selectedId) && v.kind === mode && !v.hidden && (openSessionId || remembered || live(v))); setSelected(selectedViews.has(viewKey) && remembered === null && !openSessionId ? null : preferred?.id ?? value.entries.find(v => v.kind === mode && !v.hidden && live(v))?.id ?? null); setProfileId(value.preferredProfileId ?? '') }
  },[project.id,openSessionId,mode])
  useEffect(() => {
    let active = true
    void refresh().catch(cause => { if (active) setError(message(cause)) })
    void Promise.all([window.nodus!.execution.profiles(project.id),window.nodus!.execution.catalog()]).then(([p,c]) => { if (active) { setProfiles(p); setCatalog(c) } },cause => { if(active) setError(message(cause)) })
    const timer = setInterval(() => { if(active) void refresh().catch(cause => setError(message(cause))) },2000)
    return () => { active = false; clearInterval(timer) }
  },[project.id,refresh])
  useEffect(() => { if (newRequest) { if(mode === 'SHELL') void create('SHELL'); else setLauncher(true) } },[newRequest])
  useEffect(() => { if(openSessionId) { setSelected(openSessionId); void window.nodus!.execution.selectSession(project.id,openSessionId).catch(cause => setError(message(cause))) } },[openSessionId,project.id])
  const entry = snapshot?.entries.find(item => item.id === selected)
  const select = async (id: string | null) => { await beforeSwitch(); await window.nodus!.execution.selectSession(project.id,id); await refresh(); setRenaming(false); selectedViews.set(project.id+mode,id); if(selectedViews.size>100)selectedViews.delete(selectedViews.keys().next().value!); setSelected(id) }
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
  return <section className="terminal-workspace" aria-label={mode === 'SHELL' ? T('Project Terminal','Terminal do projeto') : T('Project Agents','Agentes do projeto')}>
    <nav className="terminal-sessions" aria-label={mode === 'SHELL' ? T('Shell sessions','Sessões de Shell') : T('Agent sessions','Sessões de agente')}>
      <div className="terminal-sessions__heading"><strong>{mode === 'SHELL' ? 'Terminal' : T('Agents','Agentes')}</strong><Button variant="secondary" disabled={creating} onClick={() => { if(mode === 'SHELL') void create('SHELL'); else setLauncher(true) }}>{mode === 'SHELL' ? T('New Shell','Novo Shell') : T('New agent','Novo agente')}</Button></div>
      <small>{project.name}</small>
      {(() => {
        // Sessions that ended (app closed, stopped, failed) are kept for their output but grouped away from the live ones.
        const visible = snapshot?.entries.filter(item => item.kind === mode && (history || !item.hidden || selected === item.id)) ?? []
        const ended = visible.filter(item => ['ORPHANED', 'STOPPED', 'FAILED'].includes(item.status)), live = visible.filter(item => !ended.includes(item))
        const row = (item: (typeof visible)[number]) => <Button key={item.id} variant="ghost" className="terminal-session-row" aria-pressed={selected === item.id} onClick={() => void select(item.id).catch(cause => setError(message(cause)))}>
        <span className="terminal-session-row__kind"><ExecutorGlyph executor={item.kind==='SHELL'?'shell':item.agentType==='CODEX'?'codex':'claude'}/></span><span><strong>{item.name}</strong><small>{enumLabel(item.status)}{completedIds.includes(item.id) ? <span className="agent-completion-mark">{T(' · new outcome',' · novo resultado')}</span> : null}{item.hidden ? T(' · hidden',' · oculta') : ''} · <time dateTime={item.updatedAt}>{new Date(item.updatedAt).toLocaleTimeString(locale,{hour:'2-digit',minute:'2-digit'})}</time></small></span>
      </Button>
        return <>
          <div className="terminal-session-list">{live.map(row)}</div>
          {ended.length ? <details className="terminal-session-ended" open={ended.some(item => item.id === selected)}><summary>{T('Ended', 'Encerradas')} ({ended.length})</summary><div className="terminal-session-list">{ended.map(row)}</div></details> : null}
        </>
      })()}
      {!snapshot?.entries.some(v => v.kind === mode) ? <p className="terminal-muted">{mode === 'SHELL' ? T('Your command prompts live here.','Seus prompts de comandos ficam aqui.') : T('Your coding agents live here.','Seus agentes de programação ficam aqui.')}</p> : null}
      <label><input type="checkbox" checked={history} onChange={e => setHistory(e.target.checked)} /> {T('Show hidden sessions','Mostrar sessões ocultas')}</label>
    </nav>
    <div className="terminal-session-content">
      {entry ? <><header className="terminal-session-header"><div><strong>{entry.name}</strong><small><IdentityLabel identity={entry.kind==='SHELL'?'shell':entry.agentType==='CODEX'?'codex':'claude'} label={entry.kind==='SHELL'?'Shell':entry.agentType==='CODEX'?'Codex':'Claude Code'}/> · {enumLabel(entry.status)}</small></div><div><Button variant="ghost" onClick={() => { setTitle(entry.name); setRenaming(true) }}>{T('Rename','Renomear')}</Button><Button variant="ghost" title={T('Keeps the process and history','Mantém o processo e o histórico')} onClick={() => void hide().catch(cause => setError(message(cause)))}>{T('Hide','Ocultar')}</Button><Button variant="ghost" onClick={() => void select(null).catch(cause => setError(message(cause)))}>{T('Close view','Fechar visualização')}</Button></div></header>
        {renaming ? <form className="terminal-rename" onSubmit={event => { event.preventDefault(); void saveTitle() }}><input placeholder={T("Session name…","Nome da sessão…")} autoFocus aria-label={T('Session name','Nome da sessão')} maxLength={80} value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => { if(e.key === 'Escape') setRenaming(false) }} /><Button type="submit" disabled={!title.trim()}>{T('Save','Salvar')}</Button><Button variant="ghost" onClick={() => setRenaming(false)}>{T('Cancel','Cancelar')}</Button></form> : null}
        {entry.kind === 'SHELL' ? <ShellSessionView key={entry.id} projectId={project.id} sessionId={entry.id} onNew={() => void create('SHELL')} /> : <AgentSessionView key={entry.id} project={project} entry={entry} sources={snapshot!.sources} focusAllowed={!launcher && !renaming} onChanged={refresh} />}
      </> : <div className="terminal-empty"><h2>{mode === 'SHELL' ? T('Open a Shell','Abra um Shell') : T('Work with a coding agent','Trabalhe com um agente')}</h2><p>{mode === 'SHELL' ? T('A real command prompt in your project folder.','Um prompt de comandos real na pasta do projeto.') : T('Give a coding agent a task, review its access, then continue here.','Dê uma tarefa ao agente, revise seus acessos e continue aqui.')}</p><Button variant="primary" disabled={creating} onClick={() => { if(mode === 'SHELL') void create('SHELL'); else setLauncher(true) }}>{mode === 'SHELL' ? T('New Shell','Novo Shell') : T('New agent','Novo agente')}</Button></div>}
      {error ? <div role="alert" className="terminal-error"><p>{capacity ? T('The app has '+capacity+' active Shells. Terminate one before opening another.','O aplicativo tem '+capacity+' Shells ativos. Encerre um antes de abrir outro.') : T('The action could not finish.','A ação não pôde ser concluída.')}</p><details><summary>{T('Details','Detalhes')}</summary><pre>{error}</pre></details><Button variant="ghost" onClick={() => setError(null)}>{T('Dismiss','Dispensar')}</Button></div> : null}
      <PermissionRequests projectId={project.id} compact />
    </div>
    {launcher ? <NavigationDialog title={mode === 'SHELL' ? T('New Shell','Novo Shell') : T('New agent','Novo agente')} family="execution" size="S" onClose={() => { if(!creating) setLauncher(false) }}>
      <p>{T('Each session belongs to this project.','Cada sessão pertence a este projeto.')} <strong>{project.name}</strong></p>
      <div className="terminal-launcher">{mode === 'SHELL' ? <Button variant="secondary" disabled={creating} onClick={() => void create('SHELL')}>Shell <small>{T('Open the available system shell','Abrir o Shell disponível no sistema')}</small></Button> : (['codex','claude'] as const).map(kind => { const availability = catalog.find(c => c.capabilities.adapterId === kind)?.availability; const unavailable = !availability?.available; return <Button key={kind} variant="secondary" disabled={creating || unavailable} onClick={() => void create(kind)}><IdentityLabel identity={kind} label={kind==='codex'?'Codex':'Claude Code'}/><small>{!availability ? T('Checking availability…','Verificando disponibilidade…') : unavailable ? T('Not installed or unavailable','Não instalado ou indisponível') : T('Ready for a task · no execution on creation','Pronto para uma tarefa · criar não executa')}</small></Button> })}</div>
      {mode === 'AGENT' ? <>
      <label>{T('Agent profile','Perfil do agente')} <IdentitySelect label={T('Agent profile','Perfil do agente')} value={profileId} onChange={setProfileId} options={[{value:'',label:T('Saved default','Padrão salvo')},...profiles.filter(p=>p.executorId==='codex'||p.executorId==='claude').map(p=>({value:p.id,label:p.name,identity:p.executorId}))]}/></label>
      <ProfileEditor projectId={project.id} profile={profiles.find(p => p.id === profileId)} catalog={catalog} onSaved={profile => { setProfiles(current => [...current.filter(p => p.id !== profile.id),profile]); setProfileId(profile.id) }} onDeleted={() => { setProfileId(''); void window.nodus!.execution.profiles(project.id).then(setProfiles).catch(cause => setError(message(cause))) }} onError={setError} />
      <p className="terminal-muted">{T('Profile changes affect new sessions; an incompatible edit requires a new session.','Alterações de perfil valem para novas sessões; edição incompatível exige uma nova sessão.')}</p>
      <p className="terminal-muted">{T('CLI availability does not confirm account authentication.','Disponibilidade da CLI não confirma autenticação da conta.')}</p></> : null}<PermissionRequests projectId={project.id} compact />
    </NavigationDialog> : null}
  </section>
}

function SavedAgentTasks({ project,entry,sources,focusAllowed,onChanged,terminalAppearance=false }: { terminalAppearance?: boolean; project: Pick<Project, 'id'|'name'>; entry: ExecutionWorkspaceEntry; sources: ExecutionWorkspaceSnapshot['sources']; focusAllowed: boolean; onChanged: () => Promise<void> }) {
  const pt = useLocale() === 'pt-BR', T = (en: string, br: string) => pt ? br : en
  const [detail,setDetail] = useState<AgentDetail | null>(null), [draft,setDraft] = useState(''), [hydrated,setHydrated] = useState(false)
  const [contextIds,setContextIds] = useState<string[]>([]), [previous,setPrevious] = useState(false)
  const [preview,setPreview] = useState<StructuredRunPreview | null>(null), [pending,setPending] = useState(false), [error,setError] = useState<string | null>(null)
  const timeline = useRef<HTMLDivElement>(null), following = useRef(readingPositions.get(entry.id)?.following ?? true), restored = useRef(false), [now,setNow] = useState(Date.now())
  const continuity = useSessionContext()
  const input = useRef<HTMLTextAreaElement>(null), taskLock = useRef(false), active = useRef(true), draftRef = useRef(''), hydratedRef = useRef(false)
  const refresh = useCallback(async () => { const next = await window.nodus!.execution.agentSessionDetail(project.id,entry.id); if(active.current) { setDetail(next); if(!hydratedRef.current) { hydratedRef.current = true; const saved = next.presentation?.draft ?? ''; draftRef.current = saved; setDraft(saved); setHydrated(true) } } },[project.id,entry.id])
  useEffect(() => { active.current = true; void refresh().catch(cause => setError(message(cause))); return () => { active.current = false; if(hydratedRef.current) void window.nodus!.execution.updatePresentation({ projectId: project.id,id: entry.id,draft: draftRef.current }).catch(() => undefined) } },[refresh,project.id,entry.id])
  useEffect(() => continuity?.registerFlush(async () => { if(!hydratedRef.current) await refresh(); await window.nodus!.execution.updatePresentation({ projectId: project.id,id: entry.id,draft: draftRef.current }) }),[continuity,project.id,entry.id,refresh])
  useEffect(() => { if(!hydrated) return; draftRef.current = draft; const timer = setTimeout(() => void window.nodus!.execution.updatePresentation({ projectId: project.id,id: entry.id,draft }).catch(cause => { if(active.current) setError(message(cause)) }),350); return () => clearTimeout(timer) },[draft,hydrated,project.id,entry.id])
  useEffect(() => { if(!focusAllowed || !hydrated) return; const frame = requestAnimationFrame(() => input.current?.focus()); return () => cancelAnimationFrame(frame) },[focusAllowed,hydrated])
  const taskInputId=useId()
  const session = detail?.session, running = Boolean(session?.activeRunId || session?.reservationId)
  useEffect(() => { if(!running) return; const timer = setInterval(() => void refresh().catch(cause => { if(active.current) setError(message(cause)) }),2000); return () => clearInterval(timer) },[running,refresh])
  useEffect(() => { void refresh().catch(cause => { if(active.current) setError(message(cause)) }) },[entry.updatedAt,refresh])
  useEffect(() => { if(!detail) return; const viewport = timeline.current; if(!viewport) return; const saved = readingPositions.get(entry.id); viewport.scrollTop = nextTimelineTop(restored.current ? viewport.scrollTop : saved?.top ?? null,following.current,viewport.scrollHeight,viewport.clientHeight); restored.current = true; rememberPosition(entry.id,{top:viewport.scrollTop,following:following.current}) },[detail,entry.id])
  useEffect(() => { if(!running) return; const timer = setInterval(() => setNow(Date.now()),1000); return () => clearInterval(timer) },[running])
  useEffect(() => { if(session && !running) window.dispatchEvent(new CustomEvent('nodus:agent-session-seen',{detail:{projectId:project.id,sessionId:entry.id}})) },[session, running, project.id,entry.id])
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
    finally { taskLock.current = false; if(active.current) { setPending(false); requestAnimationFrame(() => { if(document.hasFocus() && document.activeElement === document.body && !document.querySelector('dialog[open]')) input.current?.focus() }) } }
  }
  const stop = async () => { if(!session?.activeRunId || pending) return; setPending(true); try { const run = detail?.runs.find(item => item?.run.id === session.activeRunId); if(run) await window.nodus!.environment.stop(project.id,run.run.terminalSessionId); await refresh() } catch(cause) { setError(message(cause)) } finally { setPending(false) } }
  const unsupportedContinue = false
  return <div className="agent-session-view">
    <div className="agent-session-identity"><strong><ExecutorGlyph executor={session?.agentType==='CLAUDE_CODE'?'claude':'codex'}/>{entry.agentType === 'CODEX' ? 'Codex' : 'Claude Code'}</strong><small role="status">{running ? ((session?.agentType==='CLAUDE_CODE'?'Claude Code':'Codex')+T(' is working…',' está trabalhando…'))+' · '+Math.max(0,Math.floor((now-Date.parse(detail?.runs.at(-1)?.run.startedAt ?? detail?.runs.at(-1)?.run.createdAt ?? new Date(now).toISOString()))/1000))+' s' : session?.status === 'FAILED' ? T('Task failed · you can retry below','A tarefa falhou · você pode tentar novamente abaixo') : session?.lastRunId ? T('Ready for your follow-up','Pronto para continuar') : T('Ready for your task','Pronto para sua tarefa')}</small>{running ? <Button variant="destructive" title={detail?.canStop ? T('Stop this task','Parar esta tarefa') : T('Waiting for the execution process','Aguardando o processo de execução')} disabled={pending || !detail?.canStop} onClick={() => void stop()}>{T('Stop','Parar')}</Button> : null}<details><summary>{T('Saved task settings','Configurações das tarefas salvas')}</summary><p>{T('Requested model','Modelo solicitado')}: {session?.configuration.model ?? T('CLI default','Padrão da CLI')} · {T('Effort','Esforço')}: {session?.configuration.reasoningMode ?? T('CLI default','Padrão da CLI')}</p><p>{T('The effective model is unknown unless the agent reports it.','O modelo efetivo é desconhecido quando o agente não o informa.')}</p></details></div>
    <div hidden={Boolean(preview)} ref={timeline} className="agent-session-timeline" onScroll={event => { const viewport = event.currentTarget; following.current = nearTimelineBottom(viewport); rememberPosition(entry.id,{top:viewport.scrollTop,following:following.current}) }}>{detail?.runs.filter((value): value is NonNullable<typeof value> => value !== null).map((value,index) => { const view = runPresentation(value,now); return <article key={value.run.id} className="agent-task"><header><strong>{T('Task','Tarefa')} {index+1} · {enumLabel(value.run.status)}</strong><time dateTime={value.run.startedAt ?? value.run.createdAt}>{new Date(value.run.startedAt ?? value.run.createdAt).toLocaleTimeString()}</time></header><p className="agent-task-objective">{value.executionContract?.contract.task.instruction ?? T('Saved task','Tarefa salva')}</p>
      {value.agentResponse?.text ? <AgentNarrative response={value.agentResponse} primary /> : <p className="terminal-muted">{['RUNNING','STARTING','CREATED','WAITING_FOR_INPUT'].includes(value.run.status) ? T('Waiting for the agent response…','Aguardando a resposta do agente…') : T('The CLI did not report an agent response.','A CLI não informou uma resposta do agente.')}</p>}
      <div className="agent-execution-summary"><small>{view.metric} · {value.result?.testResults ? T('Reported test outcome','Resultado de testes informado') : T('Test outcome not reported','Resultado dos testes não informado')}</small>{value.result?.changedFiles.length ? <details><summary>{T('Files changed','Arquivos alterados')}</summary><ul>{value.result.changedFiles.map(file => <li key={file}><code>{file}</code></li>)}</ul></details> : null}{value.run.status === 'FAILED' ? <p role="status">{T('The task could not complete. Check the project folder and agent availability, then review a retry below.','A tarefa não pôde terminar. Confira a pasta do projeto e a disponibilidade do agente e revise uma nova tentativa abaixo.')}</p> : null}</div>
      <details><summary>{T('Details and logs','Detalhes e logs')}</summary><p>{T('Effective model and effort are shown only when reported by the CLI.','Modelo e esforço efetivos só são exibidos quando informados pela CLI.')}</p>{view.reason ? <p>{friendlyText(view.reason)}</p> : null}{value.result?.testResults ? <pre>{JSON.stringify(value.result.testResults,null,2)}</pre> : null}<pre>{JSON.stringify({ run: value.run, result: value.result, contract: value.executionContract, response: value.agentResponse },null,2)}</pre><Button variant="ghost" onClick={() => window.dispatchEvent(new CustomEvent('nodus:run-details',{ detail: { projectId: project.id,handle: { runId: value.run.id,handoffId: value.run.handoffId ?? '',terminalSessionId: value.run.terminalSessionId } } }))}>{T('Open logs and full result','Abrir logs e resultado completo')}</Button></details>
    </article> })}
    {!detail?.runs.length ? <div className="agent-session-ready"><h2>{terminalAppearance?T('Session prepared','Sessão preparada'):T('What should we work on?','Em que vamos trabalhar?')}</h2><p>{T('Describe a task. Review the project, context and permissions before starting.','Descreva uma tarefa. Revise o projeto, o contexto e as permissões antes de começar.')}</p></div> : null}</div>
    <form hidden={Boolean(preview)} className="agent-task-composer" onSubmit={event => { event.preventDefault(); void prepare() }}>
      <label htmlFor={taskInputId}>{session?.lastRunId ? T('Ask a follow-up','Continue a conversa') : T('Task','Tarefa')}</label><textarea ref={input} id={taskInputId} aria-label={T('Agent task','Tarefa do agente')} rows={3} maxLength={32768} disabled={!hydrated || pending || unsupportedContinue} value={draft} placeholder={T('Describe the task…','Descreva a tarefa…')} onChange={event => { draftRef.current = event.target.value; setDraft(event.target.value) }} onKeyDown={event => { if(taskEnter({key:event.key,shiftKey:event.shiftKey,isComposing:event.nativeEvent.isComposing,keyCode:event.nativeEvent.keyCode})) { event.preventDefault(); void prepare() } }} />
      <details className="agent-context-choice"><summary>{T('Context for this task','Contexto para esta tarefa')} · {contextIds.length}</summary><p>{T('Only the selected items are sent with this task.','Somente os itens selecionados são enviados com esta tarefa.')}</p>{sources.map(source => <label key={source.id}><input type="checkbox" checked={contextIds.includes(source.id)} onChange={e => setContextIds(current => e.target.checked ? [...current,source.id] : current.filter(id => id !== source.id))} /> {source.label}</label>)}{session?.lastRunId ? <label><input type="checkbox" checked={previous} onChange={e => setPrevious(e.target.checked)} />{T('Include the previous result and response excerpt','Incluir o resultado anterior e um trecho da resposta')}</label> : null}</details>
      <div className="agent-task-composer__actions"><small>{session?.vendorSessionId&&!unsupportedContinue ? T('Continues the same agent session','Continua a mesma sessão do agente') : T('Enter to review · Shift+Enter for a new line','Enter para revisar · Shift+Enter para nova linha')}</small><Button type="submit" variant="primary" actionIcon="run" disabled={!draft.trim() || running || pending || unsupportedContinue}>{T('Review task','Revisar tarefa')}</Button></div>
      {unsupportedContinue ? <p>{T('Claude continuation is not supported by this adapter. Create a new session.','Continuação do Claude não é suportada por este adaptador. Crie uma nova sessão.')}</p> : null}
      {error ? <div className="terminal-error" role="alert"><p>{T('Task could not proceed. Review and try again.','A tarefa não pôde prosseguir. Revise e tente novamente.')}</p><details><summary>{T('Details','Detalhes')}</summary><pre>{error}</pre></details></div> : null}
    </form>
    {preview ? <section className="agent-session-inline-review" aria-label={T('Review task','Revisar tarefa')}><header><strong>{T('Review task','Revisar tarefa')}</strong></header><div className="agent-quick-review"><strong><IdentityLabel identity={preview.executionConfig.executorId} label={preview.executorLabel}/> · {project.name}</strong><p>{preview.instruction}</p><p>{T('Context','Contexto')}: {preview.snapshot.manifest.items.filter(item => item.sourceType !== 'USER_INSTRUCTION').length} {T('selected items + this task','itens selecionados + esta tarefa')} · {preview.context.bytes} bytes</p><p>{T('Workspace','Diretório')}: <code>{preview.scope.workspacePath}</code></p><section aria-label={T('Permissions','Permissões')}><h3>{T('Permissions','Permissões')}</h3><dl>{preview.executionContract ? permissionCopy(preview.executionContract.contract.permissions,pt).map(([label,text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>) : <p>{T('Review the saved agent settings in Details.','Revise as configurações salvas do agente em Detalhes.')}</p>}</dl></section><p>{preview.continuation ? T('Continue this agent session','Continuar esta sessão de agente') : T('First dispatch in this agent session','Primeiro despacho nesta sessão de agente')}</p><details><summary>{T('Details · exact context and permissions','Detalhes · contexto e permissões exatos')}</summary><pre>{JSON.stringify({ snapshot: preview.snapshot, executionContract: preview.executionContract, executionConfig: preview.executionConfig, excluded: preview.excluded, continuation: preview.continuation, expiresAt: preview.expiresAt },null,2)}</pre></details><PermissionRequests projectId={project.id} compact /><Button autoFocus variant="primary" disabled={pending} onClick={() => void start()}>{T('Run','Executar')}</Button><Button variant="ghost" disabled={pending} onClick={() => setPreview(null)}>{T('Back to task','Voltar à tarefa')}</Button></div></section> : null}
  </div>
}

export function AgentSessionView(props: Parameters<typeof SavedAgentTasks>[0]) {
  const pt=useLocale()==='pt-BR', [view,setView]=useState<'CLI'|'TASKS'>('CLI')
  return <div className="agent-terminal-container nodrag nopan nowheel" onKeyDown={event=>event.stopPropagation()}>
    <div className="agent-terminal-tabs" role="group" aria-label={pt?'Modo do agente':'Agent mode'}><Button variant="ghost" aria-pressed={view==='CLI'} onClick={()=>setView('CLI')}><SquareTerminal size={15}/>{pt?'Terminal CLI':'CLI terminal'}</Button><Button variant="ghost" aria-pressed={view==='TASKS'} onClick={()=>setView('TASKS')}><ListTodo size={15}/>{pt?'Tarefas salvas':'Saved tasks'}</Button></div>
    <div className="agent-terminal-content" hidden={view!=='CLI'}>{view==='CLI'?<AgentTerminalPanel projectId={props.project.id} agentId={props.entry.id} executor={props.entry.agentType==='CLAUDE_CODE'?'claude':'codex'}/>:null}</div>
    <div className="agent-terminal-content" hidden={view!=='TASKS'}><SavedAgentTasks {...props} focusAllowed={props.focusAllowed&&view==='TASKS'}/></div>
  </div>
}

import { userMessage } from '../i18n/user-message.js'
import { friendlyText } from '../i18n/user-message.js'
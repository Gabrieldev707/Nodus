import { useEffect, useRef, useState } from 'react'
import { SquareTerminal, X } from 'lucide-react'
import { Button } from '../appearance/Button.js'
import { ExecutorGlyph } from '../icons.js'
import { useLocale } from '../i18n/i18n.js'
import { PermissionRequests } from '../permissions/PermissionCenter.js'
import { ShellSessionView } from './ShellSessionView.js'
import './agent-terminal.css'
import { userMessage, friendlyText } from '../i18n/user-message.js'

export function AgentTerminalPanel({ projectId, agentId, executor }: { projectId: string; agentId: string; executor: 'codex'|'claude' }) {
  const pt = useLocale() === 'pt-BR', T = (br: string, en: string) => pt ? br : en
  const [sessionId,setSession] = useState<string|null>(null), [opening,setOpening] = useState(false), [error,setError] = useState<string|null>(null)
  const active = useRef(true), pending = useRef(false)
  useEffect(() => { active.current = true; void window.nodus!.execution.agentTerminal(projectId,agentId).then(value => { if(active.current)setSession(value.sessionId) },cause=>{if(active.current)setError(friendlyText(String(cause)))});return()=>{active.current=false;if(pending.current)void window.nodus!.execution.cancelAgentTerminal(projectId,agentId).catch(()=>undefined)} }, [projectId,agentId])
  // A flow step can open this agent's terminal; show that session here instead of the launch screen.
  useEffect(() => {
    const opened = (event: Event) => { const detail = (event as CustomEvent<{ agentId?: string; sessionId?: string }>).detail; if (detail?.agentId === agentId && detail.sessionId && active.current) setSession(detail.sessionId) }
    window.addEventListener('nodus:agent-terminal-opened', opened)
    return () => window.removeEventListener('nodus:agent-terminal-opened', opened)
  }, [agentId])
  const open = async () => {
    if(pending.current)return
    pending.current=true;setOpening(true);setError(null)
    try { const id=await window.nodus!.execution.startAgentTerminal(projectId,agentId);if(active.current)setSession(id) }
    catch(cause){if(active.current)setError(cause instanceof Error ? userMessage(cause) :String(cause))}
    finally{pending.current=false;if(active.current)setOpening(false)}
  }
  return <section className="agent-terminal-panel" aria-label={T('Terminal do agente','Agent terminal')}>
    <header className="agent-terminal-panel__heading"><ExecutorGlyph executor={executor}/><strong>{executor==='codex'?'Codex':'Claude Code'}</strong><small>{T('Terminal interativo','Interactive terminal')}</small></header>
    {sessionId ? <ShellSessionView agent projectId={projectId} sessionId={sessionId} onNew={()=>void open()} /> : <div className="agent-terminal-entry"><SquareTerminal size={28}/><h3>{T('Sua CLI, aqui no Canvas','Your CLI, here on Canvas')}</h3><p>{T('Digite diretamente no terminal. Os comandos, modelos e autorizações da CLI aparecem neste espaço.','Type directly in the terminal. CLI commands, models and approvals appear in this space.')}</p><p>{T('As tarefas salvas continuam na outra aba. Este terminal abre uma conversa própria na CLI.','Saved tasks remain in the other tab. This terminal opens its own CLI conversation.')}</p><Button variant="primary" disabled={opening} onClick={()=>void open()}><SquareTerminal size={16}/>{opening?T('Aguardando autorização…','Awaiting approval…'):T('Abrir '+(executor==='codex'?'Codex':'Claude Code'),'Open '+(executor==='codex'?'Codex':'Claude Code'))}</Button></div>}
    <div className="agent-terminal-permission"><PermissionRequests projectId={projectId} compact quiet resource={'agent-terminal:'+agentId}/>{opening?<Button variant="ghost" onClick={()=>void window.nodus!.execution.cancelAgentTerminal(projectId,agentId).catch(cause=>setError(friendlyText(String(cause))))}><X size={14}/>{T('Cancelar abertura','Cancel opening')}</Button>:null}</div>
    <footer>{T('Digite / para ver os comandos · /model para escolher o modelo','Type / for commands · /model to choose a model')}</footer>
    {error?<p className="terminal-error" role="alert">{error}</p>:null}
  </section>
}

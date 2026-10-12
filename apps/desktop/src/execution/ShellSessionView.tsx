import { useEffect, useRef, useState } from 'react'
import type { Terminal as Xterm } from '@xterm/xterm'
import '@xterm/xterm/css/xterm.css'
import { Button } from '../appearance/Button.js'
import { useLocale,enumLabel } from '../i18n/i18n.js'
import { terminalDimensions } from '../canvas/node-visual-model.js'
type Snapshot = Awaited<ReturnType<NonNullable<Window['nodus']>['execution']['workspaceShell']>>
/** Mounted only for the visible Shell. Attaching a view never launches or stops a PTY. */
export function ShellSessionView({ projectId,sessionId,onNew }: { projectId: string; sessionId: string; onNew: () => void }) {
  const pt = useLocale() === 'pt-BR', T = (en: string,br: string) => pt ? br : en
  const host = useRef<HTMLDivElement>(null), terminal = useRef<Xterm | null>(null), liveState = useRef(false)
  const [log,setLog] = useState<string | null>(null)
  const [snapshot,setSnapshot] = useState<Snapshot | null>(null), [error,setError] = useState<string | null>(null), [pending,setPending] = useState(false)
  const scope = { projectId,nodeId: null,sessionId }
  useEffect(() => {
    let disposed = false, cleanup = () => {}, ready = false
    const subscription = { ...scope, subscriptionId: crypto.randomUUID() }
    let attached = false
    const buffered: { data: string; sequence: number }[] = []
    const api = window.nodus!
    const unsubscribe = api.terminal.onOutput(event => { if(event.sessionId !== sessionId || event.subscriptionId !== subscription.subscriptionId || disposed) return; if(ready) terminal.current?.write(event.data); else buffered.push(event) })
    void (async () => {
      const [{ Terminal },initial] = await Promise.all([import('@xterm/xterm'),api.execution.workspaceShell(projectId,sessionId)])
      if(disposed || !host.current) return
      // Attach before taking the authoritative output cursor; buffered events at or
      // below the cursor are already in scrollback and must not be replayed twice.
      if(initial.live) { await api.terminal.attach(subscription); attached = true }
      const value = await api.execution.workspaceShell(projectId,sessionId)
      if(disposed || !host.current) { if(attached) { await api.terminal.detach(subscription); attached = false } return }
      liveState.current = value.live; setSnapshot(value)
      const style = getComputedStyle(host.current)
      const instance = new Terminal({ disableStdin: !value.live, cursorBlink: value.live, fontFamily: style.getPropertyValue('--font-mono').trim(), fontSize: 13, scrollback: 10000, theme: { background: '#00000000', foreground: style.getPropertyValue('--text').trim() || '#c7c9cf', cursor: style.getPropertyValue('--text').trim() || '#c7c9cf' } })
      terminal.current = instance; instance.open(host.current); instance.write(value.scrollback)
      for(const event of buffered) if(event.sequence > value.sequence) instance.write(event.data)
      buffered.length = 0; ready = true
      const input = instance.onData(data => { if(liveState.current) void api.terminal.write({ ...scope,data }).catch(cause => setError(String(cause))) })
      const resize = () => { if(!host.current) return; const dimensions = terminalDimensions(host.current.clientWidth,host.current.clientHeight); instance.resize(dimensions.columns,dimensions.rows); if(liveState.current) void api.terminal.resize({ ...scope,...dimensions }).catch(cause => setError(String(cause))) }
      const updateTheme = () => { if(!host.current) return; const next = getComputedStyle(host.current); instance.options.theme = { background: '#00000000', foreground: next.getPropertyValue('--text').trim(), cursor: next.getPropertyValue('--text').trim() }; instance.options.fontFamily = next.getPropertyValue('--font-mono').trim(); resize() }
      const appearance = new MutationObserver(updateTheme); appearance.observe(document.documentElement,{attributes:true})
      const observer = new ResizeObserver(resize); observer.observe(host.current); resize(); if(value.live) instance.focus()
      cleanup = () => { ready = false; appearance.disconnect(); observer.disconnect(); input.dispose(); instance.dispose(); terminal.current = null }
    })().catch(cause => { if(attached) { attached = false; void api.terminal.detach(subscription).catch(() => undefined) } if(!disposed) setError(String(cause)) })
    const timer = setInterval(() => { void api.execution.workspaceShell(projectId,sessionId).then(value => { if(!disposed) { liveState.current = value.live; setSnapshot(value); if(terminal.current) { terminal.current.options.disableStdin = !value.live; terminal.current.options.cursorBlink = value.live } } },cause => { if(!disposed) setError(String(cause)) }) },2000)
    return () => { disposed = true; clearInterval(timer); unsubscribe(); cleanup(); if(attached) { attached = false; void api.terminal.detach(subscription).catch(() => undefined) } }
  },[projectId,sessionId])
  const perform = async (action: 'interrupt' | 'stop') => { if(pending) return; setPending(true); try { await window.nodus!.terminal[action](scope); setError(null) } catch(cause) { setError(String(cause)) } finally { setPending(false) } }
  return <div className="shell-session-view"><div className="shell-session-bar"><span>{snapshot ? enumLabel(snapshot.session.status) : T('Opening prompt…','Abrindo prompt…')}</span><div>{snapshot?.live ? <><Button variant="ghost" disabled={pending} onClick={() => void perform('interrupt')}>{T('Interrupt','Interromper')} · Ctrl+C</Button><Button variant="ghost" disabled={pending} onClick={() => void perform('stop')}>{T('Terminate Shell','Encerrar Shell')}</Button></> : snapshot ? <Button variant="secondary" onClick={onNew}>{T('Start new Shell','Iniciar novo Shell')}</Button> : null}</div></div><div className="shell-session-viewport" aria-label={T('Interactive Shell','Shell interativo')} ref={host} /><details className="shell-session-details"><summary>{T('Shell details','Detalhes do Shell')}</summary><p>{T('Started in','Iniciado em')}: <code>{snapshot?.session.cwd}</code></p><p>{T('The prompt shows the current directory after cd.','O prompt mostra o diretório atual após cd.')}</p><p>{T('Process','Processo')}: {snapshot?.live ? snapshot.session.processId : T('Ended · historical output','Encerrado · saída histórica')}</p><p>{T('Scrollback keeps up to 10,000 lines and 1,048,576 UTF-16 units. Full output stays in the local log.','Scrollback mantém até 10.000 linhas e 1.048.576 unidades UTF-16. A saída completa fica no log local.')}</p><code>{sessionId}</code><Button variant="ghost" onClick={() => void window.nodus!.environment.log(projectId,sessionId).then(value => setLog(value.content),cause => setError(String(cause)))}>{T('Read saved output tail','Ler trecho final da saída salva')}</Button>{log !== null ? <pre>{log}</pre> : null}</details>{error ? <p role="alert">{error}</p> : null}</div>
}

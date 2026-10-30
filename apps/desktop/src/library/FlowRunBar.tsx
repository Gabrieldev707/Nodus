import { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle, Check, ChevronDown, ChevronUp, CircleDashed, CirclePause, Loader2, Play, RotateCcw, SkipForward, UserRound } from 'lucide-react'
import { Button } from '../appearance/Button.js'
import { getLocale, productLabel, t, useLocale } from '../i18n/i18n.js'
import { userMessage } from '../i18n/user-message.js'
import { useEditor } from '../canvas/EditorContext.js'
import { getCanvasFlow } from '../canvas/canvas-flow.js'
import { libraryText } from '@nodus/domain'

type Library = NonNullable<Window['nodus']>['library']
type FlowState = Awaited<ReturnType<Library['flowState']>>
type Step = FlowState['steps'][number]

const icons = { PENDING: CircleDashed, NEEDS_INPUT: UserRound, WAITING_APPROVAL: CirclePause, RUNNING: Loader2, DONE: Check, SKIPPED: SkipForward } as const
// Bracketed paste keeps a multi-line task in one prompt instead of submitting it line by line.
const paste = (text: string) => `\u001b[200~${text}\u001b[201~`
// Terminal escape sequences (CSI and OSC) are stripped before looking for the CLI prompt.
const csi = new RegExp(String.raw`\u001b\[[0-9;?]*[ -/]*[@-~]`, 'gu'), osc = new RegExp(String.raw`\u001b\][^\u0007]*\u0007`, 'gu')
// Built-in step titles have their pt-BR text in the domain Library dictionary; anything else goes through the UI labels.
const stepTitle = (title: string) => productLabel(libraryText(title, getLocale() === 'pt-BR' ? 'pt-BR' : 'en'))
const plain = (text: string) => text.replace(csi, '').replace(osc, '')

/**
 * Waits until the CLI shows its prompt. Input typed while it boots is lost. A folder-trust question
 * is left for the user to answer; dismissible banners are closed with Esc.
 */
async function agentPrompt(projectId: string, sessionId: string, onTrust: () => void): Promise<'READY' | 'LOGIN' | 'TIMEOUT'> {
  const api = window.nodus!, subscription = { projectId, nodeId: null, sessionId, subscriptionId: crypto.randomUUID() }
  let seen = '', dismissed = false, asked = false
  return new Promise(resolve => {
    const finish = (value: 'READY' | 'LOGIN' | 'TIMEOUT') => { clearTimeout(timer); unsubscribe(); void api.terminal.detach(subscription).catch(() => undefined); resolve(value) }
    const unsubscribe = api.terminal.onOutput((event: { sessionId?: string; subscriptionId?: string; data?: string }) => {
      if (event.sessionId !== sessionId || event.subscriptionId !== subscription.subscriptionId) return
      seen = (seen + plain(event.data ?? '')).slice(-4000)
      // The user answers the folder-trust question; the task is sent once the prompt appears after it.
      if (!asked && /Trust this folder|Do you trust/iu.test(seen)) { asked = true; seen = ''; clearTimeout(timer); timer = setTimeout(() => finish('TIMEOUT'), 300_000); onTrust(); return }
      if (/Select login method|Sign in with|Not logged in|Please run \/login/iu.test(seen)) return finish('LOGIN')
      if (!dismissed && /esc to dismiss/iu.test(seen)) { dismissed = true; void api.terminal.write({ projectId, nodeId: null, sessionId, data: '\u001b' }) }
      if (/Ask Codex|\? for shortcuts|context left|bypass permissions|auto mode/iu.test(seen)) setTimeout(() => finish('READY'), 400)
    })
    let timer = setTimeout(() => finish('TIMEOUT'), 30_000)
    void api.terminal.attach(subscription).catch(() => finish('TIMEOUT'))
  })
}

/** The text currently on a CLI's screen: ConPTY only redraws changed cells, so the raw stream cannot be searched. */
async function visibleScreen(history: string): Promise<string> {
  const { Terminal } = await import('@xterm/xterm')
  const sizes = [...history.matchAll(new RegExp(String.raw`\u001b\[8;(\d{1,3});(\d{1,3})t`, 'gu'))]
  const size = (match: RegExpMatchArray | undefined) => match ? [Math.max(20, Math.min(240, Number(match[2]))), Math.max(4, Math.min(80, Number(match[1])))] as const : [120, 30] as const
  const term = new Terminal({ cols: size(sizes[0])[0], rows: size(sizes[0])[1], allowProposedApi: false })
  try {
    let offset = 0
    for (const match of sizes) { await new Promise<void>(resolve => term.write(history.slice(offset, match.index), resolve)); term.resize(...size(match)); offset = match.index + match[0].length }
    await new Promise<void>(resolve => term.write(history.slice(offset), resolve))
    const buffer = term.buffer.active, rows: string[] = []
    for (let line = buffer.baseY; line < buffer.baseY + term.rows; line++) rows.push(buffer.getLine(line)?.translateToString(true) ?? '')
    return rows.join('\n')
  } finally { term.dispose() }
}

/** For a CLI that is already open: only what is on its screen now decides whether it is at its prompt. */
async function currentPrompt(projectId: string, sessionId: string): Promise<'READY' | 'TRUST' | 'LOGIN' | 'ASKING' | 'TIMEOUT'> {
  const shell = await window.nodus!.execution.workspaceShell(projectId, sessionId).catch(() => null)
  const screen = await visibleScreen(shell?.scrollback ?? '')
  if (/Trust this folder|Do you trust/iu.test(screen)) return 'TRUST'
  if (/Select login method|Sign in with|Not logged in|Please run \/login/iu.test(screen)) return 'LOGIN'
  // A question on screen (permission, confirmation) waits for the person; typing the task there would answer it.
  if (/Do you want to proceed|Esc to cancel|\(y\/n\)/iu.test(screen)) return 'ASKING'
  // A CLI still working ("esc to interrupt") is not at its prompt, even when its status line looks ready.
  if (/esc to interrupt/iu.test(screen)) return 'TIMEOUT'
  return /Ask Codex|\? for shortcuts|context left|bypass permissions|auto mode/iu.test(screen) ? 'READY' : 'TIMEOUT'
}

/** Fit padding that keeps a framed step out from under the Canvas toolbars above and this bar and the dock below. */
function clearOfOverlays() {
  const canvas = document.querySelector('.navigation-canvas')?.getBoundingClientRect()
  if (!canvas) return 0.4
  const rect = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)].filter(element => element.offsetParent).map(element => element.getBoundingClientRect())
  const top = Math.max(canvas.top, ...rect('.canvas-mode-tools, .canvas-connection-tools, .path-controls, .canvas-spatial-tools').map(box => box.bottom)) - canvas.top + 16
  const bottom = canvas.bottom - Math.min(canvas.bottom, ...rect('.flow-run, .canvas-toolbar').map(box => box.top)) + 16
  return { top: `${Math.round(top)}px`, bottom: `${Math.round(bottom)}px`, left: '48px', right: '48px' } as const
}

/** n8n-style run bar for a Library flow: run, see each step, approve the agent, record what it delivered. */
export function FlowRunBar({ projectId, pathId }: { projectId: string; pathId: string }) {
  useLocale()
  const editor = useEditor()
  const [state, setState] = useState<FlowState | null>(null)
  const [pending, setPending] = useState(false), [error, setError] = useState<string | null>(null), [notice, setNotice] = useState<string | null>(null)
  const [result, setResult] = useState(''), [collapsed, setCollapsed] = useState(false)
  const [left, setLeft] = useState<number | null>(null), [host, setHost] = useState<Element | null>(null)
  // Docked over the Canvas' lower-left corner, clear of the node dock, the Inspector and the top controls.
  useEffect(() => {
    const place = () => { const canvas = document.querySelector('.navigation-canvas'); setHost(canvas); setLeft(canvas ? canvas.getBoundingClientRect().left + 56 : null) }
    place(); window.addEventListener('resize', place)
    const observer = new ResizeObserver(place); for (const element of [document.querySelector('.navigation-sidebar'), document.querySelector('.navigation-canvas')]) if (element) observer.observe(element)
    return () => { window.removeEventListener('resize', place); observer.disconnect() }
  }, [])
  const library = window.nodus!.library
  useEffect(() => { let active = true; void library.flowState(projectId, pathId).then(value => { if (active) setState(value) }, () => undefined); return () => { active = false } }, [projectId, pathId, library])
  // Steps also change outside this bar (a note edited, a file selected, a result completed elsewhere): keep the bar current.
  useEffect(() => {
    const refresh = () => { if (!document.hidden) void library.flowState(projectId, pathId).then(value => setState(current => JSON.stringify(current) === JSON.stringify(value) ? current : value), () => undefined) }
    const timer = setInterval(refresh, 3000); window.addEventListener('focus', refresh)
    return () => { clearInterval(timer); window.removeEventListener('focus', refresh) }
  }, [projectId, pathId, library])
  // Colour the flow's connections on the Canvas by progress: delivered, in progress, or not reached yet.
  useEffect(() => {
    if (!state) return
    const status = new Map(state.steps.map(step => [step.nodeId, step]))
    const paint = () => { for (const edge of state.edges) { const element = document.querySelector<HTMLElement>(`.react-flow__edge[data-id="${edge.id}"]`); if (!element) continue; const source = status.get(edge.source), target = status.get(edge.target); element.dataset.flow = source?.stale || target?.stale ? 'stale' : target?.status === 'RUNNING' ? 'active' : source?.status === 'DONE' || source?.status === 'SKIPPED' ? 'done' : 'pending' } }
    paint(); const timer = setInterval(paint, 1500)
    return () => { clearInterval(timer); for (const edge of state.edges) delete document.querySelector<HTMLElement>(`.react-flow__edge[data-id="${edge.id}"]`)?.dataset.flow }
  }, [state])
  const act = async (action: () => Promise<FlowState | void>) => {
    if (pending) return; setPending(true); setError(null); setNotice(null)
    try { const value = await action(); if (value) setState(value) } catch (cause) { setError(cause instanceof Error ? userMessage(cause) : t('errors.generic')) } finally { setPending(false) }
  }
  const frame = useCallback((nodeId: string) => { void getCanvasFlow(editor)?.fitView({ nodes: [{ id: nodeId }], padding: clearOfOverlays(), maxZoom: .7, duration: 200 }) }, [editor])
  if (!state || left === null || !host) return null
  const stale = state.steps.find(step => step.stale)
  const steps = state.steps, done = steps.filter(step => step.status === 'DONE' || step.status === 'SKIPPED').length
  const next = steps.find(step => step.status === 'RUNNING' || step.status === 'WAITING_APPROVAL' || step.status === 'NEEDS_INPUT')
  const configured = (step: Step) => {
    const data = editor.store.getState().nodes.find(node => node.id === step.nodeId)?.data
    return Boolean(data && 'configuration' in data && typeof data.configuration['agentSessionId'] === 'string')
  }

  // Runs the agent without a terminal (same engine as a Handoff) and completes the step with what it delivered.
  const approveAndRun = (step: Step) => act(async () => {
    const api = window.nodus!.execution
    const approved = await library.flowApprove(projectId, pathId, step.nodeId, getLocale() === 'pt-BR' ? 'pt-BR' : 'en')
    const profile = (await api.profiles(projectId)).find(item => item.executorId === approved.executorId)
    if (!profile) throw new Error(t('flow.noProfile'))
    const preview = await api.previewRun({ projectId, profileId: profile.id, source: { kind: 'PROJECT', id: projectId }, instruction: approved.task.slice(0, 32_000), ...(approved.agentSessionId ? { agentSessionId: approved.agentSessionId } : {}) })
    let settled = false
    const starting = api.startRun(projectId, preview.previewId).finally(() => { settled = true })
    // Approving the step is the consent to dispatch this exact run: grant that one request, once, no lasting rule.
    for (let attempt = 0; attempt < 40 && !settled; attempt++) {
      const request = (await window.nodus!.permissions.snapshot(projectId)).pending.find(item => item.resource === `executor:${approved.executorId}`)
      if (request) { await window.nodus!.permissions.resolve({ requestId: request.id, decision: 'ALLOW', persistScope: null }); break }
      await new Promise(resolve => setTimeout(resolve, 150))
    }
    const handle = await starting
    setNotice(t('flow.agentRunning'))
    let detail = await api.runDetail(projectId, handle.runId)
    for (let waited = 0; waited < 900 && (!detail?.result || ['CREATED', 'STARTING', 'RUNNING'].includes(detail.run.status)); waited += 2) {
      await new Promise(resolve => setTimeout(resolve, 2000)); detail = await api.runDetail(projectId, handle.runId)
    }
    if (!detail?.result) { setNotice(t('flow.agentStillRunning')); return library.flowState(projectId, pathId) }
    const denials = detail.run.metadata['permissionDenials'] as { tools?: string[] } | undefined
    const output = [
      detail.agentResponse?.text ?? '',
      detail.result.changedFiles.length ? `${t('flow.changedFiles')}\n${detail.result.changedFiles.map(file => `- ${file}`).join('\n')}` : '',
      denials?.tools?.length ? t('flow.deniedActions', { tools: denials.tools.join(', ') }) : '',
    ].filter(Boolean).join('\n\n')
    if (detail.run.status !== 'COMPLETED' || !output.trim()) { setNotice(t('flow.agentFailed')); setResult(output); return library.flowState(projectId, pathId) }
    setNotice(t('flow.agentDone'))
    return library.flowComplete(projectId, pathId, step.nodeId, output)
  })

  const approve = (step: Step) => act(async () => {
    const approved = await library.flowApprove(projectId, pathId, step.nodeId, getLocale() === 'pt-BR' ? 'pt-BR' : 'en')
    if (approved.agentSessionId) {
      const agentId = approved.agentSessionId
      // An already-open CLI sits idle at its prompt and prints nothing new, so there is nothing to wait for.
      const alreadyOpen = Boolean((await window.nodus!.execution.agentTerminal(projectId, agentId).catch(() => null))?.sessionId)
      let settled = false
      const opening = window.nodus!.execution.startAgentTerminal(projectId, agentId).finally(() => { settled = true })
      // "Approve and send" is the user's explicit consent to open this exact agent: grant that one request, once, no lasting rule.
      for (let attempt = 0; attempt < 40 && !settled; attempt++) {
        const request = (await window.nodus!.permissions.snapshot(projectId)).pending.find(item => item.resource === `agent-terminal:${agentId}`)
        if (request) { await window.nodus!.permissions.resolve({ requestId: request.id, decision: 'ALLOW', persistScope: null }); break }
        await new Promise(resolve => setTimeout(resolve, 150))
      }
      const sessionId = await opening
      window.dispatchEvent(new CustomEvent('nodus:agent-terminal-opened', { detail: { agentId, sessionId } }))
      const prompt = alreadyOpen ? await currentPrompt(projectId, sessionId) : await agentPrompt(projectId, sessionId, () => setNotice(t('flow.trust')))
      if (prompt !== 'READY') {
        // Never type into a CLI that is not at its prompt: a login menu or a trust question would receive the task.
        await navigator.clipboard.writeText(approved.task).catch(() => undefined)
        setNotice(t(prompt === 'LOGIN' ? 'flow.login' : prompt === 'TRUST' ? 'flow.trust' : prompt === 'ASKING' ? 'flow.agentAsking' : 'flow.notReady'))
      } else {
        await window.nodus!.terminal.write({ projectId, nodeId: null, sessionId, data: paste(approved.task) })
        await new Promise(resolve => setTimeout(resolve, 300))
        await window.nodus!.terminal.write({ projectId, nodeId: null, sessionId, data: '\r' })
        setNotice(t('flow.sent'))
      }
    } else {
      await navigator.clipboard.writeText(approved.task).catch(() => undefined)
      setNotice(t('flow.copied'))
    }
    frame(step.nodeId)
    return library.flowState(projectId, pathId)
  })

  return createPortal(<section className="flow-run flow-run--docked" style={{ left }} data-collapsed={collapsed} aria-label={t('flow.title')}>
    <header>
      <strong>{t('flow.progress', { done, total: steps.length })}</strong>
      <Button variant="primary" type="button" disabled={pending} onClick={() => void act(() => library.flowRun(projectId, pathId))}><Play size={14} aria-hidden="true" />{state.startedAt ? t('flow.runAgain') : t('flow.run')}</Button>
      {state.startedAt && !collapsed ? <Button variant="ghost" type="button" disabled={pending} onClick={() => void act(() => library.flowReset(projectId, pathId))}><RotateCcw size={14} aria-hidden="true" />{t('flow.reset')}</Button> : null}
      <Button variant="icon" type="button" aria-expanded={!collapsed} aria-label={collapsed ? t('flow.expand') : t('flow.collapse')} onClick={() => setCollapsed(value => !value)}>{collapsed ? <ChevronUp size={15} /> : <ChevronDown size={15} />}</Button>
    </header>
    {collapsed ? null : <>
    <ol className="flow-run__steps">
      {steps.map((step, index) => { const Icon = step.stale ? AlertTriangle : icons[step.status]; return <li key={step.nodeId} data-status={step.stale ? 'STALE' : step.status}>
        <button type="button" onClick={() => frame(step.nodeId)} title={`${index + 1}. ${stepTitle(step.title)} · ${step.stale ? t('flow.stale') : t(`flow.status.${step.status}`)}`}>
          <Icon size={13} aria-hidden="true" /><span>{index + 1}. {stepTitle(step.title)}</span>
        </button>
      </li> })}
    </ol>
    {stale ? <div className="flow-run__stale" role="status"><p><AlertTriangle size={13} aria-hidden="true" /> {t('flow.staleHint', { step: stepTitle(stale.title) })}</p><Button variant="secondary" type="button" disabled={pending} onClick={() => void act(() => library.flowReopen(projectId, pathId, stale.nodeId))}>{t('flow.redo')}</Button></div> : null}
    {next ? <div className="flow-run__next" role="status">
      <p><strong>{stepTitle(next.title)}</strong> · {t(`flow.status.${next.status}`)}</p>
      {next.status === 'NEEDS_INPUT' ? <p>{next.template ? t('flow.template') : next.mode === 'MANUAL' ? t('flow.needsManual') : t('flow.needsInput')}</p> : null}
      {next.status === 'WAITING_APPROVAL' ? <p>{configured(next) ? t('flow.approveHint', { count: next.inputs.length }) : t('flow.configureAgent')}</p> : null}
      {next.status === 'RUNNING' || (next.status === 'NEEDS_INPUT' && next.mode === 'MANUAL') ? <>
        <p>{t('flow.resultHint')}</p>
        <textarea aria-label={t('flow.result')} value={result} onChange={event => setResult(event.target.value)} placeholder={t('flow.resultPlaceholder')} />
      </> : null}
      <div className="flow-run__actions">
        {next.status === 'WAITING_APPROVAL' && configured(next) ? <><Button variant="primary" type="button" disabled={pending} onClick={() => void approveAndRun(next)}>{t('flow.approveRun')}</Button><Button variant="secondary" type="button" disabled={pending} onClick={() => void approve(next)}>{t('flow.approveTerminal')}</Button></> : null}
        {next.status === 'RUNNING' || (next.status === 'NEEDS_INPUT' && next.mode === 'MANUAL') ? <Button variant="primary" type="button" disabled={pending || !result.trim()} onClick={() => void act(async () => { const value = await library.flowComplete(projectId, pathId, next.nodeId, result); setResult(''); return value })}>{t('flow.complete')}</Button> : null}
        {next.status === 'NEEDS_INPUT' && next.template ? <Button variant="primary" type="button" disabled={pending} onClick={() => void act(() => library.flowComplete(projectId, pathId, next.nodeId, ''))}>{t('flow.keepTemplate')}</Button> : null}
        <Button variant="secondary" type="button" onClick={() => frame(next.nodeId)}>{t('flow.goTo')}</Button>
        <Button variant="ghost" type="button" disabled={pending} onClick={() => void act(() => library.flowSkip(projectId, pathId, next.nodeId))}>{t('flow.skip')}</Button>
      </div>
    </div> : state.startedAt && done === steps.length ? <p className="flow-run__done" role="status">{t('flow.finished')}</p> : null}
    </>}
    {notice ? <p role="status" className="flow-run__notice">{notice}</p> : null}
    {error ? <p role="alert">{error}</p> : null}
  </section>, host)
}

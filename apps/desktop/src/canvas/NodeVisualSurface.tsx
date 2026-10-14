import { IdentityGlyph } from '../appearance/IdentityLabel.js'
import { NodeTypeIcon } from '../icons.js'
import { CanvasAgentSetup } from './CanvasAgentSetup.js'
import { CanvasAgentSurface } from './CanvasAgentSurface.js'
import { CanvasNoteSurface } from './CanvasNoteSurface.js'
import {HybridConversation} from '../conversation/HybridConversation.js'
import { useContext } from 'react'
import { CanvasVisibility } from './CanvasVisibility.js'
import { conversationEvents } from './conversation-events.js'
import { conversationProviderAdapters } from '../../electron/shared/conversation-provider.js'
import { TechnicalError } from '../appearance/TechnicalError.js'
import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import { enumLabel, productLabel } from '../i18n/i18n.js'
import { ConversationArchiveCapture } from '../history/CaptureControls.js'
import type { Terminal as XtermTerminalInstance } from '@xterm/xterm'
import '@xterm/xterm/css/xterm.css'
import type { BrowserObservation, BrowserSession, Diagram, Handoff, TerminalSession, WorkspaceEntry } from '@nodus/domain'
import { File, Folder, Globe2, MessageSquareText, Network, NotebookPen, Plus, SlidersHorizontal, SquareTerminal } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { tabKeyIndex } from '../accessibility/keyboard.js'

import type { NodusNodeData, OperationalStatus } from './canvas-model.js'
import { configurationText, nodeTabs, previewDiagram, previewFiles, terminalDimensions } from './node-visual-model.js'
import { ProviderSurfaceControls } from './ProviderSurfaceControls.js'
import { ProviderFocusControls } from './ProviderFocusControls.js'
import { useDiagramFocus } from '../diagram/DiagramFocusContext.js'
import { useSessionContext } from '../navigation/SessionContext.js'
import { useSpatialNavigation } from '../spatial/SpatialNavigation.js'
import { SourcePanel } from '../context/SourcePanel.js'
import { ContextHandoff } from '../context/ContextHandoff.js'
import { handoffExecutionEntry } from '../execution/execution-entry.js'
import { ConversationResultMessage } from './ConversationResultMessage.js'
import { ExecuteWithDialog, type ExecuteWithSource } from '../execution/ExecuteWithDialog.js'
import { ConversationRunMessage } from './ConversationRunMessage.js'
import { SendToAgent } from './SendToAgent.js'

interface NodeDestination { readonly id: string; readonly type: NodusNodeData['nodeType']; readonly title: string }
interface Props { readonly id: string; readonly data: NodusNodeData; readonly destinations: readonly NodeDestination[]; readonly selected: boolean; readonly status: OperationalStatus; readonly nodeSize?: {width:number;height:number}; readonly variant?: 'node' | 'focus'; readonly conversationNavigation?: ReactNode; readonly conversationControls?: ReactNode }

function Tabs({ type, active, onChange, prefix }: { type: NodusNodeData['nodeType']; active: string; onChange: (value: string) => void; prefix: string }) {
  useLocale()
  const values = nodeTabs(type)
  return <div className="node-tabs nodrag nopan" role="tablist" aria-label={t("ui.value_views_ec0f2e", { value0: type.toLowerCase() })}>
    {values.map((value, index) => <Button variant="ghost" id={`${prefix}-tab-${index}`} aria-controls={`${prefix}-panel`} aria-selected={value === active} className="nodrag nopan" key={value} onClick={(event) => { event.stopPropagation(); onChange(value) }} onKeyDown={event => {
      const next = tabKeyIndex(event.key, index, values.length)
      if (next === null) return; event.preventDefault(); event.stopPropagation(); onChange(values[next]!); (event.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus()
    }} role="tab" tabIndex={value === active ? 0 : -1} type="button"><NodeTypeIcon type={type}/><span>{productLabel(value)}</span></Button>)}
  </div>
}

function TerminalSurface({ id, projectId, active, focus }: { id: string; projectId: string; active: string; focus: boolean }) {
  useLocale()

  const spatial = useSpatialNavigation()
  const overlayActive = spatial?.overlayActive ?? false
  const [shell, setShell] = useState('')
  useEffect(() => {
    if (!focus || !window.nodus) return
    let current = true
    void window.nodus.environment.snapshot(projectId).then(value => { if (current) setShell(value.shell) }, () => { if (current) setShell('') })
    return () => { current = false }
  }, [focus, projectId])
  const visible = useContext(CanvasVisibility)
  const ownsViewport = visible && (focus || !overlayActive)
  const host = useRef<HTMLDivElement>(null)
  const terminal = useRef<XtermTerminalInstance | null>(null)
  const [snapshot, setSnapshot] = useState<{ session: TerminalSession | null; scrollback: string }>({ session: null, scrollback: '' })
  const [actionError, setError] = useState<string | null>(null)
  const [snapshotError, setSnapshotError] = useState<string | null>(null)
  const error = actionError ?? snapshotError
  const [pending, setPending] = useState(false)
  const capacityLimit = /TerminalCapacityError: Maximum active terminal sessions reached: (\d+)$/.exec(error ?? '')?.[1]
  const session = snapshot.session
  const live = session && ['CREATED', 'STARTING', 'ACTIVE', 'IDLE', 'SUSPENDED', 'STOPPING'].includes(session.status)
  const scope = session ? { projectId, nodeId: id, sessionId: session.id } : null
  const refresh = async () => {
    if (!window.nodus?.terminal) return
    try { setSnapshot(await window.nodus.terminal.snapshot(projectId, id)); setSnapshotError(null) }
    catch (cause) { setSnapshotError(cause instanceof Error ? cause.message : t("ui.terminal_state_unavailable_31f228")) }
  }
  useEffect(() => { void refresh() }, [id, projectId])
  useEffect(() => {
    if (!session) return
    const timer = window.setInterval(() => { void refresh() }, 750)
    return () => window.clearInterval(timer)
  }, [id, projectId, session?.id, session?.status])
  useEffect(() => {
    if (!ownsViewport || !host.current || !scope || active !== 'Terminal' || !window.nodus?.terminal) return
    let disposed = false
    let disposeTerminal: (() => void) | undefined
    void import('@xterm/xterm').then(({ Terminal }) => {
      if (disposed || !host.current || !window.nodus?.terminal) return
      const appearance=()=>{const style=getComputedStyle(host.current!);return {background:'#00000000',foreground:style.getPropertyValue('--text').trim(),cursor:style.getPropertyValue('--text').trim(),selectionBackground:style.getPropertyValue('--selected').trim()}}
      const instance = new Terminal({ disableStdin: !live, convertEol: true, cursorBlink: true, fontFamily: getComputedStyle(host.current).getPropertyValue('--font-mono').trim() || '"JetBrains Mono Variable", Consolas, monospace', fontSize: focus ? 13 : 12, scrollback: 10_000, theme: appearance() })
      terminal.current = instance; instance.open(host.current); instance.write(snapshot.scrollback)
      const themeObserver=new MutationObserver(()=>{if(host.current){instance.options.theme=appearance();instance.options.fontFamily=getComputedStyle(host.current).getPropertyValue('--font-mono').trim()}});themeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['style','data-theme','data-mono-font']})
      const input = instance.onData(data => { if (!live) return; void window.nodus!.terminal.write({ ...scope, data }).catch(cause => setError(cause instanceof Error ? cause.message : t("ui.terminal_input_failed_894ae1"))) })
      const detachOutput = live ? window.nodus.terminal.onOutput(event => { if (event.sessionId === scope.sessionId) instance.write(event.data) }) : () => undefined
      const resize = () => {
        const viewport = host.current; if (!viewport || viewport.closest('[inert]')) return
        // Canvas transforms affect presentation; PTY cells use local CSS dimensions.
        const dimensions = terminalDimensions(viewport.clientWidth, viewport.clientHeight); instance.resize(dimensions.columns, dimensions.rows)
        if (live) void window.nodus!.terminal.resize({ ...scope, ...dimensions }).catch(() => undefined)
      }
      const observer = new ResizeObserver(resize); observer.observe(host.current); resize()
      if (live) void window.nodus.terminal.attach(scope).catch(cause => setError(cause instanceof Error ? cause.message : t("ui.terminal_output_unavailable_42fcdc")))
      disposeTerminal = () => {
        themeObserver.disconnect(); observer.disconnect(); input.dispose(); detachOutput(); instance.dispose(); terminal.current = null
        if (live) void window.nodus?.terminal.detach(scope).catch(() => undefined)
      }
    }, cause => setError(cause instanceof Error ? cause.message : t("ui.terminal_renderer_unavailable_acf2b8")))
    return () => {
      disposed = true
      disposeTerminal?.()
    }
  }, [active, focus, id, live, ownsViewport, projectId, scope?.sessionId])
  const perform = async (operation: () => Promise<unknown>) => {
    if (pending) return; setPending(true); setError(null)
    try { await operation(); await refresh() } catch (cause) { setError(cause instanceof Error ? cause.message : t("ui.terminal_action_failed_39ba00")) }
    finally { setPending(false) }
  }
  if (active !== 'Terminal') return <TruthPanel title={active} text={active === 'Changes' ? t("ui.no_repository_change_is_inferred_from_terminal_output_73bf68") : active === 'Context' ? t("ui.context_is_attached_only_through_an_explicit_handoff_f2d24d") : t("ui.no_execution_profile_is_implied_by_this_shell_session_9ebd01")} />
  return <div className="node-terminal nodrag nopan nowheel" onClick={event => event.stopPropagation()}>
    <div className="node-terminal__bar"><span className="node-terminal__identity">{focus ? <strong>{spatial?.projectName}</strong> : null}<span role="status">{session ? enumLabel(session.status) : t('ct.noSession')}</span>{focus ? <small title={shell}>{shell ? shell.split(/[\\/]/).at(-1) : t('ct.shellUnknown')}{live && session?.processId ? ' · pid ' + session.processId : ''}</small> : null}</span><div>
      {!live ? <Button variant="secondary" disabled={pending} onClick={() => { const viewport = host.current; const dimensions = terminalDimensions(viewport?.clientWidth ?? 620, viewport?.clientHeight ?? 260); void perform(() => window.nodus!.terminal.start({ projectId, nodeId: id, ...dimensions })) }} type="button">{t("ui.start_e4bb9f")}</Button> : null}
      {scope && live ? <><Button variant="secondary" disabled={pending} onClick={() => void perform(() => window.nodus!.terminal.interrupt(scope))} type="button">{t("ui.interrupt_b62523")}</Button><Button variant="destructive" actionIcon="stop" title={t("ct.closeHint")} disabled={pending} onClick={() => void perform(() => window.nodus!.terminal.stop(scope))} type="button">{focus ? t("ct.close") : t("ui.stop_cae7d5")}</Button></> : null}
    </div></div>
    <div aria-label={t("ui.interactive_terminal_88fe72")} className="node-terminal__viewport" ref={host} />
    <code className="node-terminal__cwd">{session?.cwd ?? t("uc.projectCwd")}</code>
    {error ? <TechnicalError message={capacityLimit ? t("audit.terminalCapacity", { limit: capacityLimit }) : t("ui.terminal_action_failed_39ba00")} detail={error} /> : null}
  </div>
}

function TruthPanel({ title, text }: { title: string; text: string }) {
  return <section className="node-truth-panel"><strong>{title}</strong><p>{text}</p></section>
}

function ConversationSurface({ id, data, active, destinations, focus }: { id: string; data: NodusNodeData; active: string; destinations: readonly NodeDestination[]; focus: boolean }) {
  useLocale()

  const continuity = useSessionContext()
  const spatial = useSpatialNavigation()
  const overlayActive = spatial?.overlayActive ?? false
  const configuredProvider = configurationText(data.configuration, 'providerId', '')
  const [initialDraft] = useState(() => continuity?.getVisual()?.conversationDrafts[id])
  const [provider, setProvider] = useState(initialDraft?.providerId || configuredProvider || 'manual')
  const [sourceReceipt, setSourceReceipt] = useState<string | null>(null)
  const [selection, setSelection] = useState(initialDraft?.selection ?? '')
  const [instruction, setInstruction] = useState(initialDraft?.instruction ?? t('hp.conversationInstruction'))
  const [destinationId, setDestinationId] = useState(initialDraft?.destinationId ?? destinations[0]?.id ?? '')
  const [receipt, setReceipt] = useState<string | null>(null)
  const [capturedHandoff, setCapturedHandoff] = useState<Handoff | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [contextOpen, setContextOpen] = useState(false)
  const [sendAgent, setSendAgent] = useState(false)
  const [review, setReview] = useState<ExecuteWithSource | null>(null)
  const [contextIds, setContextIds] = useState<string[]>([])
  const [timeline, setTimeline] = useState<Awaited<ReturnType<NonNullable<Window['nodus']>['conversation']['timeline']>>>({sources: [], runs: [], objectives: {}, availableSourceCount: 0})
  const revealedRun = useRef<number | null>(null)
  const history = useRef<HTMLDivElement>(null), composer = useRef<HTMLTextAreaElement>(null), followsBottom = useRef(true), sending = useRef(false)
  const [scrollTail,setScrollTail] = useState(false)
  const refreshTimeline = async () => { try { const value = await window.nodus!.conversation.timeline(data.projectId,id); setTimeline(value);setAvailableSourceCount(value.availableSourceCount) } catch (cause) {setError(String(cause))} }
  useEffect(() => { if (!focus) return; let current = true, polling = false; const refresh = async () => { if(polling)return;polling=true; try { const value = await window.nodus!.conversation.timeline(data.projectId,id); if(current){setTimeline(value);setAvailableSourceCount(value.availableSourceCount)} }catch(cause){if(current)setError(String(cause))}finally{polling=false} }; void refresh(); const timer=window.setInterval(()=>void refresh(),1500);return()=>{current=false;window.clearInterval(timer)} },[data.projectId,id,focus])
  const [localResults, setLocalResults] = useState<Awaited<ReturnType<NonNullable<Window['nodus']>['context']['listSources']>>>([])
  const timelineRevision = localResults.map(source=>source.id).join(',')+timeline.sources.map(source=>source.id).join(',')+timeline.runs.map(detail=>detail.run.id+detail.run.status+String(Boolean(detail.result))).join(',')
  useEffect(()=>{const element=history.current;if(element && followsBottom.current)element.scrollTop=element.scrollHeight},[timelineRevision,review])
  const [availableSourceCount, setAvailableSourceCount] = useState(0)

  useEffect(() => {
    if (!focus || !window.nodus) return
    let live = true
    const refresh = () => { void window.nodus!.context.listSources(data.projectId).then(sources => { if (live) { setAvailableSourceCount(sources.length); setLocalResults(sources.filter(source => source.type === 'RUN_RESULT' && source.metadata['conversationNodeId'] === id)) } }).catch(() => { if (live) setError(t("ui.local_executor_results_could_not_be_loaded_926725")) }) }
    refresh(); window.addEventListener('nodus:conversation-result', refresh)
    return () => { live = false; window.removeEventListener('nodus:conversation-result', refresh) }
  }, [focus, id, data.projectId, sourceReceipt])
  useEffect(()=>{
    const target=spatial?.conversationRunTarget
    if(!focus || !target || revealedRun.current===target.request || !timeline.runs.some(detail=>detail.run.id===target.runId))return
    const element=history.current?.querySelector<HTMLElement>('[data-run-id="'+target.runId+'"]')
    if(element){revealedRun.current=target.request;followsBottom.current=false;element.scrollIntoView({block:'center',behavior:'instant'});element.focus({preventScroll:true})}
  },[focus,spatial?.conversationRunTarget,timelineRevision])
  const [localActivity, setLocalActivity] = useState({ sources: 0, handoffs: 0, capturedAt: '' })
  useEffect(() => {
    if (focus || overlayActive) return
    const draft = continuity?.getVisual()?.conversationDrafts[id]
    if (draft) { setProvider(draft.providerId); setSelection(draft.selection); setInstruction(draft.instruction); setDestinationId(draft.destinationId) }
  }, [continuity, focus, id, overlayActive])
  useEffect(() => {
    if (!window.nodus || focus || overlayActive) return
    let current = true
    void Promise.all([window.nodus.context.listSources(data.projectId), window.nodus.context.listHandoffs(data.projectId), window.nodus.canvas.snapshot(data.projectId)]).then(([sources, handoffs, canvas]) => {
      const localSources = sources.filter(source => source.type === 'CONVERSATION_SELECTION' && source.locator.reference?.startsWith(`${id}:`))
      const linked = new Set(canvas.connections.filter(connection => connection.sourceNodeId === id || connection.targetNodeId === id).map(connection => connection.lastHandoffId))
      const localHandoffs = handoffs.filter(handoff => linked.has(handoff.id) && handoff.source.kind === 'CONVERSATION')
      const capturedAt = [...localSources, ...localHandoffs].map(item => item.createdAt).sort().at(-1) ?? ''
      if (current) setLocalActivity({ sources: localSources.length, handoffs: localHandoffs.length, capturedAt })
    }, () => { if (current) setError(t("ui.local_capture_indicators_unavailable_your_draft_is_preserved_f98814")) })
    return () => { current = false }
  }, [data.projectId, focus, id, overlayActive, receipt, sourceReceipt])
  useEffect(() => { if (!destinations.some(item => item.id === destinationId)) setDestinationId(destinations[0]?.id ?? '') }, [destinationId, destinations])
  useEffect(() => {
    const activeContinuity = continuity; const visual = activeContinuity?.getVisual(); if (!visual || !activeContinuity) return
    const next = { providerId: provider, selection, instruction, destinationId }
    if (JSON.stringify(visual.conversationDrafts[id]) !== JSON.stringify(next)) activeContinuity.change({ conversationDrafts: { ...visual.conversationDrafts, [id]: next } })
  }, [continuity, destinationId, id, instruction, provider, selection])
  if (active === 'Sources') return focus ? <div className="conversation-focus__secondary"><SourcePanel projectId={data.projectId} /></div> : <TruthPanel title={t("ui.sources_caf85b")} text={t("ui.only_explicit_user_selections_become_conversation_sources_699f02")} />
  if (active === 'Handoffs') return focus ? null : <TruthPanel title={t("ui.handoffs_29f217")} text={receipt ? t("ui.ready_handoff_value_captured_without_dispatch_104400", { value0: receipt.slice(0, 8) }) : t("ui.no_explicit_capture_in_this_node_view_deff7a")} />
  const capture = async () => {
    const destination = destinations.find(item => item.id === destinationId)
    if (!window.nodus?.conversation || !destination || !provider.trim() || !selection.trim() || !instruction.trim()) return
    setPending(true); setError(null)
    try {
      const handoff = await window.nodus.conversation.capture({ projectId: data.projectId, nodeId: id, providerId: provider.trim(), conversationSessionId: null, destination: { kind: destination.type, id: destination.id }, instruction: instruction.trim(), selectedText: selection })
      setReceipt(handoff.id); setCapturedHandoff(handoff)
    } catch (cause) { setError(cause instanceof Error ? cause.message : t("ui.conversation_capture_failed_b53f8f")) }
    finally { setPending(false) }
  }
  if (focus) {
    const addSource = async () => {
      if (!window.nodus || !selection.trim()) return
      setPending(true); setError(null)
      try {
        const source = await window.nodus.context.createSource({ projectId: data.projectId, type: 'CONVERSATION_SELECTION', origin: 'conversation', locator: { reference: `${id}:${crypto.randomUUID()}` }, metadata: { provider, conversationNodeId: id, selectionRange: null, captureMethod: 'EXPLICIT_USER_PASTE', capturedAt: new Date().toISOString(), sourceVersion: 1, remoteSessionId: null }, content: selection, selected: true })
        setSourceReceipt(source.id)
      } catch { setError(t("ui.selection_could_not_be_added_as_a_source_nothing_was_sent_f4be09")) }
      finally { setPending(false) }
    }
    const sendMessage = async () => {
      if (!selection.trim() || sending.current) return
      sending.current = true; setPending(true); setError(null)
      const text = selection
      try {
        await window.nodus!.context.createSource({projectId:data.projectId,type:'CONVERSATION_SELECTION',origin:'conversation',locator:{reference:id+':'+crypto.randomUUID()},metadata:{conversationNodeId:id,provider:'manual',associatedProvider:provider,captureMethod:'LOCAL_USER_MESSAGE',remoteSessionId:null},content:text,selected:false})
        setSelection(current=>current===text ? '' : current);await refreshTimeline();composer.current?.focus({preventScroll:true})
      }catch(cause){setError(String(cause))}finally{sending.current=false;setPending(false)}
    }
    const useResult = (source: (typeof localResults)[number]) => {setContextIds(current=>current.includes(source.id)?current:[...current,source.id]);composer.current?.focus({preventScroll:true})}
    const prepared = (handoff: Handoff) => {followsBottom.current=true;setReview({source:{kind:'HANDOFF',id:handoff.id},instruction:handoff.instruction,label:handoff.id.slice(0,8)})}
    const events = conversationEvents(timeline.sources,timeline.runs,localResults)
    return <section className="conversation-focus nodrag nopan nowheel" onClick={event => event.stopPropagation()}>
      <header className="conversation-focus__provider">
        <label className="conversation-provider-choice"><IdentityGlyph identity={provider}/><span className="sr-only">{t('ct.provider')}</span><select aria-label={t('ui.provider_association_298061')} value={provider} onChange={event => setProvider(event.target.value)}><option value="manual">{t('ct.local')}</option>{conversationProviderAdapters.map(adapter => <option key={adapter.providerId} value={adapter.providerId}>{adapter.displayName}</option>)}{configuredProvider && !['manual','chatgpt','claude','gemini'].includes(configuredProvider) ? <option value={configuredProvider}>{configuredProvider}</option> : null}</select></label>
        <small>{provider === 'manual' ? t('loop.localStatus') : t('ct.managed')}</small>
        <Button variant="ghost" type="button" aria-expanded={contextOpen} aria-controls={`conversation-context-${id}`} title={t('ct.detailsHint')} onClick={() => setContextOpen(value => !value)}><SlidersHorizontal size={15} />{t('ct.details')}</Button>
      </header>
      {provider !== 'manual' ? <ProviderFocusControls compact projectId={data.projectId} nodeId={id} provider={provider} onProvider={setProvider} /> : null}
      <div className="conversation-focus__body">
      <div ref={history} className="conversation-focus__history" onScroll={()=>{const element=history.current;if(element){followsBottom.current=element.scrollHeight-element.scrollTop-element.clientHeight<72;setScrollTail(!followsBottom.current)}}} role="log" aria-live="off" aria-label={t('ui.local_conversation_excerpt_05bd94')}>
        {!events.length && !localResults.length ? <div className="conversation-focus__empty"><MessageSquareText /><strong>{t('ct.empty')}</strong><p>{t('loop.localHint')}</p></div> : null}
        {events.map(event=>event.message ? <article key={event.key} className="conversation-focus__message conversation-focus__message--draft"><small>{t('loop.localMessage')} · <time dateTime={event.at}>{new Date(event.at).toLocaleString()}</time></small><div className="conversation-focus__text">{event.message.payload}</div><Button variant="ghost" type="button" onClick={()=>{setSelection(event.message!.payload ?? '');setInstruction(event.message!.payload ?? '');composer.current?.focus({preventScroll:true})}}>{t('ct.prepare')}</Button></article> : event.run ? <ConversationRunMessage key={event.key} detail={event.run} objective={timeline.objectives[event.run.run.id]} source={timeline.sources.find(source=>source.locator.runId===event.run!.run.id)} onUse={useResult} onCorrection={()=>composer.current?.focus({preventScroll:true})} onRefresh={()=>void refreshTimeline()} /> : event.result ? <ConversationResultMessage key={event.key} source={event.result} onUse={()=>useResult(event.result!)} /> : null)}
        {receipt ? <p className="conversation-focus__receipt" role="status">{t('ct.saved')} {capturedHandoff && handoffExecutionEntry(capturedHandoff) ? <Button variant="secondary" type="button" onClick={() => window.dispatchEvent(new CustomEvent('nodus:execute-request', { detail: { projectId: data.projectId, ...handoffExecutionEntry(capturedHandoff)! } }))}>{t('uc.reviewExecute')}</Button> : null}</p> : null}
        {sourceReceipt ? <p role="status">{t('ct.sourceSaved')}</p> : null}

        {review ? <ExecuteWithDialog inline projectId={data.projectId} request={review} onClose={()=>setReview(null)} onStarted={()=>{void refreshTimeline();setContextIds([]);composer.current?.focus({preventScroll:true})}} /> : null}
      </div>
      <aside hidden={!contextOpen} className="conversation-focus__context" id={`conversation-context-${id}`} aria-label={t('ct.context')} onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); setContextOpen(false); document.querySelector<HTMLButtonElement>('.conversation-focus__provider button')?.focus() } }}>
        <header><strong>{t('ct.context')}</strong><Button variant="ghost" type="button" onClick={() => setContextOpen(false)}>{t('ui.cancel_19766e')}</Button></header>
        <label><span>{t('ui.instruction_112f3c')}</span><input placeholder={t('placeholder.NodeVisualSurface_253_0')} aria-label={t('ui.conversation_capture_instruction_2331d6')} onChange={event => setInstruction(event.target.value)} value={instruction} /></label>
        <label><span>{t('ct.destination')}</span><select aria-label={t('ui.conversation_capture_destination_22a417')} onChange={event => setDestinationId(event.target.value)} value={destinationId}><option value="">{t('ui.no_eligible_destination_4c14df')}</option>{destinations.map(destination => <option key={destination.id} value={destination.id}>{destination.title}</option>)}</select></label>
        <div className="conversation-focus__actions">{destinationId ? <Button variant="secondary" disabled={pending || !selection.trim() || !instruction.trim()} onClick={() => void capture()} type="button">{t("ui.add_to_handoff_aab613")}</Button> : null}<Button variant="ghost" actionIcon="copy" type="button" disabled={pending || !selection.trim()} onClick={() => { void navigator.clipboard.writeText(selection).catch(() => setError(t('ui.copy_failed_your_excerpt_remains_local_select_it_to_copy_man_27f754'))) }}>{t('ui.copy_excerpt_b05f07')}</Button><Button variant="secondary" type="button" disabled={pending || !selection.trim()} onClick={() => void addSource()}>{t('ui.use_as_source_e05a55')}</Button></div>
        <ProviderSurfaceControls provider={provider} compact />
        <details><summary>{t('ct.history')}</summary><ConversationArchiveCapture projectId={data.projectId} nodeId={id} provider={provider} content={selection} eligibleEvent={`${sourceReceipt ?? ''}:${receipt ?? ''}`} /></details>
      </aside>
      </div>
      <footer className="conversation-focus__composer">
        {scrollTail ? <Button variant="ghost" type="button" onClick={()=>{followsBottom.current=true;if(history.current)history.current.scrollTop=history.current.scrollHeight;setScrollTail(false)}}>{t('loop.latest')}</Button> : null}
        <small className="conversation-project-scope">{t('loop.project', {name:spatial?.projectName ?? data.projectId.slice(0,8)})}</small>
        <textarea ref={composer} maxLength={100000} onKeyDown={event=>{if(event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();void sendMessage()}}} aria-label={t('ui.explicit_conversation_selection_4a0a16')} onChange={event => setSelection(event.target.value)} placeholder={t('placeholder.conversationExcerpt')} rows={3} value={selection} />
        <div className="conversation-focus__composer-actions"><Button variant="ghost" type="button" className="conversation-focus__context-button" aria-expanded={contextOpen} onClick={() => setContextOpen(value => !value)}><Plus size={16} /><span>{t('ui.context_a6e600')}</span></Button><small>{t('ct.contextCount', { value0: availableSourceCount })} · {t('loop.localStatus')}</small>{contextIds.length ? <Button variant="ghost" type="button" onClick={()=>setContextIds([])}>{t('loop.selectedResult',{count:contextIds.length})} ×</Button> : null}<Button variant="secondary" type="button" disabled={pending || !selection.trim() || Boolean(review)} onClick={() => {setInstruction(selection);setSendAgent(true)}}>{t('ct.prepare')}</Button><Button variant="primary" actionIcon="send" type="button" disabled={pending || !selection.trim()} onClick={()=>void sendMessage()}>{pending ? t('loop.sending') : t('loop.send')}</Button></div>
      </footer>
      {error ? <small className="node-visual-error conversation-focus__error" role="alert">{error}</small> : null}
      {sendAgent ? <SendToAgent projectId={data.projectId} nodeId={id} providerId={provider} selectedText={selection} instruction={instruction} sourceIds={contextIds} onPrepared={prepared} onClose={() => setSendAgent(false)} /> : null}
    </section>
  }
  return <div className="node-conversation nodrag nopan nowheel" onClick={event => event.stopPropagation()}><div className="node-provider"><MessageSquareText size={18} /><span><strong>{provider === 'manual' ? t("ui.local_conversation_acd3f7") : conversationProviderAdapters.find(adapter => adapter.providerId === provider)?.displayName ?? provider}</strong><small>{provider === 'manual' ? t("ui.local_only_3db5a5") : t("ui.external_provider_f849c2")} · {localActivity.capturedAt ? t("ui.local_capture_9a1411") : t("ui.local_draft_ccab6e")}</small></span></div>
    <small className="node-conversation__activity">{t("ui.sources_value_handoff_links_value_7dfed1", { value0: localActivity.sources, value1: localActivity.handoffs })}</small>
    {localActivity.capturedAt ? <small title={localActivity.capturedAt}>{t("ui.local_capture_value_c79395", { value0: new Date(localActivity.capturedAt).toLocaleString() })}</small> : null}
    {error ? <small className="node-visual-error">{error}</small> : null}
  </div>
}


function FilesSurface({ id, projectId, active }: { id: string; projectId: string; active: string }) {
  useLocale()

  const [entries, setEntries] = useState<readonly WorkspaceEntry[]>([]); const [error, setError] = useState(false)
  useEffect(() => { let disposed = false; void window.nodus?.context.filesSnapshot(projectId, id).then(value => { if (!disposed) setEntries(value) }, () => { if (!disposed) setError(true) }); return () => { disposed = true } }, [id, projectId])
  const items = useMemo(() => previewFiles(entries), [entries])
  if (active === 'Changes') { const changed = items.filter(item => !['CLEAN', 'IGNORED'].includes(item.gitStatus)); return <TruthPanel title={t("ui.changes_bbd4b6")} text={changed.length ? t("ui.value_visible_changed_entries_7c3e7f", { value0: changed.length }) : t("ui.no_visible_changed_entries_c0a744")} /> }
  if (active === 'Git') return <TruthPanel title={t("ui.git_b949c9")} text={items.some(item => item.gitStatus === 'UNAVAILABLE') ? t("ui.git_status_unavailable_b0f887") : t("ui.workspace_git_state_loaded_b59cd9")} />
  return <ul className="node-files">{items.map((item, index) => <li key={`${index}-${item.depth}-${item.label}`} style={{ paddingLeft: `${item.depth * 12}px` }}>{item.kind === 'DIRECTORY' ? <Folder size={13} /> : <File size={13} />}<span>{item.label}</span>{item.selected ? <small>{t("ui.source_41cf67")}</small> : item.gitStatus !== 'CLEAN' ? <small>{enumLabel(item.gitStatus).toLowerCase()}</small> : null}</li>)}{!items.length ? <li className="node-muted">{error ? t("ui.workspace_tree_unavailable_1142a6") : t("ui.no_visible_files_ec5601")}</li> : null}</ul>
}

function DiagramSurface({ id, projectId, active, title }: { id: string; projectId: string; active: string; title: string }) {
  useLocale()

  const focus = useDiagramFocus()
  const [diagram, setDiagram] = useState<Diagram | null>(null); const [error, setError] = useState(false)
  useEffect(() => { let disposed = false; void window.nodus?.context.getDiagram(projectId, id).then(value => { if (!disposed) setDiagram(value) }, () => { if (!disposed) setError(true) }); return () => { disposed = true } }, [id, projectId])
  if (active === 'Structure') return <TruthPanel title={t("ui.structure_7203c2")} text={t("ui.value_elements_value_relationships_bfad1a", { value0: diagram?.elements.length ?? 0, value1: diagram?.edges.length ?? 0 })} />
  if (active === 'Sources') return <TruthPanel title={t("ui.sources_caf85b")} text={diagram ? t("ui.deterministic_export_vvalue_available_f09e7a", { value0: diagram.version }) : t("ui.no_saved_diagram_source_611b78")} />
  const elements = previewDiagram(diagram)
  return <div className="node-diagram"><Network size={22} /><div>{elements.map((item, index) => <span className={`node-diagram__shape node-diagram__shape--${item.kind.toLowerCase()}`} key={item.id} style={{ left: `${12 + (index % 3) * 30}%`, top: `${18 + Math.floor(index / 3) * 42}%` }}>{item.label}</span>)}</div>{!elements.length ? <small>{error ? t("ui.diagram_unavailable_a9e237") : t("ui.empty_structured_diagram_fad273")}</small> : null}<Button variant="ghost" className="node-diagram__expand nodrag nopan" onClick={event => { event.stopPropagation(); focus?.open(id, title) }} type="button">{t("ui.open_whiteboard_3cf987")}</Button></div>
}

function BrowserSurface({ id, projectId, active }: { id: string; projectId: string; active: string }) {
  useLocale()

  const [state, setState] = useState<{ session: BrowserSession | null; observations: readonly BrowserObservation[] } | null>(null); const [error, setError] = useState(false)
  useEffect(() => { let disposed = false; void window.nodus?.browser.snapshot(projectId, id).then(value => { if (!disposed) setState(value) }, () => { if (!disposed) setError(true) }); return () => { disposed = true } }, [id, projectId])
  const observation = state?.observations.at(-1)
  if (active === 'Sources') return <TruthPanel title={t("ui.sources_caf85b")} text={observation ? t("ui.captured_locally_from_value_4e0fef", { value0: new URL(observation.url).origin }) : t("ui.no_page_observation_captured_c62b52")} />
  if (active === 'Activity') return <TruthPanel title={t("ui.activity_38da15")} text={t("ui.value_explicit_page_observations_c69000", { value0: state?.observations.length ?? 0 })} />
  return <div className="node-browser"><div className="node-browser__chrome"><span /><span /><span /><Globe2 size={12} /><code>{state?.session?.currentUrl ?? t('uc.noIsolatedPage')}</code></div><div className="node-browser__page">{observation ? <><strong>{observation.title || t('uc.untitledPage')}</strong><p>{observation.text.slice(0, 260)}</p><small>{t("ui.untrusted_page_observation_eacab0")}</small></> : <p className="node-muted">{error ? t("ui.browser_state_unavailable_2283d1") : t("ui.open_and_read_a_page_from_the_inspector_92ce95")}</p>}</div></div>
}

export function NodeVisualSurface({ id, data, destinations, selected, status, nodeSize, variant = 'node', conversationNavigation, conversationControls }: Props) {
  useLocale()

  const tabId = useId()
  const [active, setActive] = useState(() => nodeTabs(data.nodeType)[0]!)
  useEffect(() => { setActive(nodeTabs(data.nodeType)[0]!) }, [data.nodeType])
  const silhouette = data.nodeType === 'TERMINAL' ? <><SquareTerminal size={18} /><code>$ project shell</code></>
    : data.nodeType === 'CONVERSATION' ? <><MessageSquareText size={18} /><span>{t("ui.explicit_capture_e239b6")}</span></>
      : data.nodeType === 'NOTE' ? <><NotebookPen size={18} /><span>{t("ui.markdown_paper_cac591")}</span></>
        : data.nodeType === 'FILES' ? <><Folder size={18} /><span>{t("ui.workspace_explorer_6941e1")}</span></>
          : data.nodeType === 'DIAGRAM' ? <><Network size={18} /><span>{t("ui.structured_canvas_d69909")}</span></>
            : <><Globe2 size={18} /><span>{t("ui.isolated_browser_dea33c")}</span></>
  if(data.nodeType==='TERMINAL'&&data.configuration['canvasAgentSetup']===true&&!data.configuration['agentSessionId'])return <section className="node-visual node-visual--agent"><CanvasAgentSetup projectId={data.projectId} nodeId={id}/></section>
  if (data.nodeType==='TERMINAL' && data.configuration['canvasAgentKind']==='CLI' && typeof data.configuration['agentSessionId']==='string') return <section className="node-visual node-visual--agent"><CanvasAgentSurface projectId={data.projectId} sessionId={data.configuration['agentSessionId']} executor={data.configuration['executorId']==='claude'?'claude':'codex'} focus={variant==='focus'}/></section>
  if (!selected && data.nodeType !== 'CONVERSATION' && data.nodeType !== 'NOTE' && data.nodeType !== 'TERMINAL') return <div className={`node-silhouette node-silhouette--${data.nodeType.toLowerCase()}`}>{silhouette}<small>{enumLabel(status).toLowerCase()}</small></div>
  return <section className={`node-visual node-visual--${data.nodeType.toLowerCase()}${variant === 'focus' ? ' node-visual--focus' : ''}`} data-node-visual={data.nodeType}>
    {data.nodeType !== 'CONVERSATION' ? <Tabs type={data.nodeType} active={active} onChange={setActive} prefix={tabId} /> : active !== 'Conversation' ? <div className="conversation-secondary-header">{conversationControls}<Tabs type={data.nodeType} active={active} onChange={setActive} prefix={tabId} /></div> : null}
    <div className="node-visual__content" id={`${tabId}-panel`} role={data.nodeType === 'CONVERSATION' && active === 'Conversation' ? 'region' : 'tabpanel'} aria-label={data.nodeType === 'CONVERSATION' && active === 'Conversation' ? productLabel('Conversation') : undefined} aria-labelledby={data.nodeType === 'CONVERSATION' && active === 'Conversation' ? undefined : `${tabId}-tab-${nodeTabs(data.nodeType).indexOf(active)}`} >
      {data.nodeType === 'TERMINAL' ? <TerminalSurface active={active} focus={variant === 'focus'} id={id} projectId={data.projectId} /> : null}
      {data.nodeType === 'CONVERSATION' ? active === 'Conversation' ? <HybridConversation navigation={conversationNavigation} focusControls={conversationControls} tools={<><Button variant="ghost" onClick={() => setActive('Sources')}>{productLabel('Sources')}</Button><Button variant="ghost" onClick={() => setActive('Handoffs')}>{productLabel('Handoffs')}</Button></>} projectId={data.projectId} nodeId={id} focus={variant === 'focus'} full={variant === 'focus' || Boolean(nodeSize && nodeSize.width >= 720 && nodeSize.height >= 560)} legacy={<ConversationSurface active={active} data={data} destinations={destinations} focus id={id} />} /> : <ConversationSurface active={active} data={data} destinations={destinations} focus={variant === 'focus'} id={id} /> : null}
      {data.nodeType === 'CONVERSATION' && variant === 'focus' ? <div className="conversation-focus__secondary conversation-focus__handoffs" hidden={active !== 'Handoffs'}><ContextHandoff availableDestinations={destinations} projectId={data.projectId} nodeId={id} /></div> : null}
      {data.nodeType === 'NOTE' ? <CanvasNoteSurface nodeId={id} projectId={data.projectId} /> : null}
      {data.nodeType === 'FILES' ? <FilesSurface active={active} id={id} projectId={data.projectId} /> : null}
      {data.nodeType === 'DIAGRAM' ? <DiagramSurface active={active} id={id} projectId={data.projectId} title={data.title} /> : null}
      {data.nodeType === 'BROWSER' ? <BrowserSurface active={active} id={id} projectId={data.projectId} /> : null}
    </div>
  </section>
}

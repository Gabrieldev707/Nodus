import { ConversationArchiveCapture } from '../history/CaptureControls.js'
import type { Terminal as XtermTerminalInstance } from '@xterm/xterm'
import '@xterm/xterm/css/xterm.css'
import type { BrowserObservation, BrowserSession, Diagram, Note, TerminalSession, WorkspaceEntry } from '@nodus/domain'
import { ArrowUp, File, Folder, Globe2, MessageSquareText, Network, NotebookPen, Plus, SlidersHorizontal, SquareTerminal } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { tabKeyIndex } from '../accessibility/keyboard.js'

import type { NodusNodeData, OperationalStatus } from './canvas-model.js'
import { configurationText, nodeTabs, previewDiagram, previewFiles, previewNote, terminalDimensions } from './node-visual-model.js'
import { ProviderSurfaceControls } from './ProviderSurfaceControls.js'
import { ProviderFocusControls } from './ProviderFocusControls.js'
import { useDiagramFocus } from '../diagram/DiagramFocusContext.js'
import { useSessionContext } from '../navigation/SessionContext.js'
import { useSpatialNavigation } from '../spatial/SpatialNavigation.js'
import { SourcePanel } from '../context/SourcePanel.js'
import { ContextHandoff } from '../context/ContextHandoff.js'
import { SendToAgent } from './SendToAgent.js'

interface NodeDestination { readonly id: string; readonly type: NodusNodeData['nodeType']; readonly title: string }
interface Props { readonly id: string; readonly data: NodusNodeData; readonly destinations: readonly NodeDestination[]; readonly selected: boolean; readonly status: OperationalStatus; readonly variant?: 'node' | 'focus' }

function Tabs({ type, active, onChange, prefix }: { type: NodusNodeData['nodeType']; active: string; onChange: (value: string) => void; prefix: string }) {
  const values = nodeTabs(type)
  return <div className="node-tabs nodrag nopan" role="tablist" aria-label={`${type.toLowerCase()} views`}>
    {values.map((value, index) => <button id={`${prefix}-tab-${index}`} aria-controls={`${prefix}-panel`} aria-selected={value === active} className="nodrag nopan" key={value} onClick={(event) => { event.stopPropagation(); onChange(value) }} onKeyDown={event => {
      const next = tabKeyIndex(event.key, index, values.length)
      if (next === null) return; event.preventDefault(); event.stopPropagation(); onChange(values[next]!); (event.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus()
    }} role="tab" tabIndex={value === active ? 0 : -1} type="button">{value}</button>)}
  </div>
}

function TerminalSurface({ id, projectId, active }: { id: string; projectId: string; active: string }) {
  const host = useRef<HTMLDivElement>(null)
  const terminal = useRef<XtermTerminalInstance | null>(null)
  const [snapshot, setSnapshot] = useState<{ session: TerminalSession | null; scrollback: string }>({ session: null, scrollback: '' })
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const session = snapshot.session
  const live = session && ['CREATED', 'STARTING', 'ACTIVE', 'IDLE', 'SUSPENDED', 'STOPPING'].includes(session.status)
  const scope = session ? { projectId, nodeId: id, sessionId: session.id } : null
  const refresh = async () => {
    if (!window.nodus?.terminal) return
    try { setSnapshot(await window.nodus.terminal.snapshot(projectId, id)); setError(null) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Terminal state unavailable') }
  }
  useEffect(() => { void refresh() }, [id, projectId])
  useEffect(() => {
    if (!session) return
    const timer = window.setInterval(() => { void refresh() }, 750)
    return () => window.clearInterval(timer)
  }, [id, projectId, session?.id, session?.status])
  useEffect(() => {
    if (!host.current || !scope || !live || active !== 'Terminal' || !window.nodus?.terminal) return
    let disposed = false
    let disposeTerminal: (() => void) | undefined
    void import('@xterm/xterm').then(({ Terminal }) => {
      if (disposed || !host.current || !window.nodus?.terminal) return
      const instance = new Terminal({ convertEol: true, cursorBlink: true, fontFamily: '"JetBrains Mono Variable", monospace', fontSize: 12, scrollback: 10_000, theme: { background: '#00000000', foreground: '#c7c9cf', cursor: '#c7c9cf', selectionBackground: '#61708a66' } })
      terminal.current = instance; instance.open(host.current); instance.write(snapshot.scrollback)
      const input = instance.onData(data => { void window.nodus!.terminal.write({ ...scope, data }).catch(cause => setError(cause instanceof Error ? cause.message : 'Terminal input failed')) })
      const detachOutput = window.nodus.terminal.onOutput(event => { if (event.sessionId === scope.sessionId) instance.write(event.data) })
      const resize = () => {
        const box = host.current?.getBoundingClientRect(); if (!box) return
        const dimensions = terminalDimensions(box.width, box.height); instance.resize(dimensions.columns, dimensions.rows)
        void window.nodus!.terminal.resize({ ...scope, ...dimensions }).catch(() => undefined)
      }
      const observer = new ResizeObserver(resize); observer.observe(host.current); resize()
      void window.nodus.terminal.attach(scope).catch(cause => setError(cause instanceof Error ? cause.message : 'Terminal output unavailable'))
      disposeTerminal = () => {
        observer.disconnect(); input.dispose(); detachOutput(); instance.dispose(); terminal.current = null
        void window.nodus?.terminal.detach(scope).catch(() => undefined)
      }
    }, cause => setError(cause instanceof Error ? cause.message : 'Terminal renderer unavailable'))
    return () => {
      disposed = true
      disposeTerminal?.()
    }
  }, [active, id, live, projectId, scope?.sessionId])
  const perform = async (operation: () => Promise<unknown>) => {
    if (pending) return; setPending(true)
    try { await operation(); await refresh() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Terminal action failed') }
    finally { setPending(false) }
  }
  if (active !== 'Terminal') return <TruthPanel title={active} text={active === 'Changes' ? 'No repository change is inferred from terminal output.' : active === 'Context' ? 'Context is attached only through an explicit Handoff.' : 'No execution profile is implied by this shell session.'} />
  return <div className="node-terminal nodrag nopan nowheel" onClick={event => event.stopPropagation()}>
    <div className="node-terminal__bar"><span>{session ? `${session.status.toLowerCase()} · pid ${session.processId ?? '—'}` : 'No shell session'}</span><div>
      {!live ? <button disabled={pending} onClick={() => { const box = host.current?.getBoundingClientRect(); const dimensions = terminalDimensions(box?.width ?? 620, box?.height ?? 260); void perform(() => window.nodus!.terminal.start({ projectId, nodeId: id, ...dimensions })) }} type="button">Start</button> : null}
      {scope && live ? <><button disabled={pending} onClick={() => void perform(() => window.nodus!.terminal.interrupt(scope))} type="button">Interrupt</button><button disabled={pending} onClick={() => void perform(() => window.nodus!.terminal.stop(scope))} type="button">Stop</button></> : null}
    </div></div>
    <div aria-label="Interactive terminal" className="node-terminal__viewport" ref={host} />
    <code className="node-terminal__cwd">{session?.cwd ?? 'Project cwd will be used when started'}</code>
    {error ? <span className="node-visual-error" role="status">{error}</span> : null}
  </div>
}

function TruthPanel({ title, text }: { title: string; text: string }) {
  return <section className="node-truth-panel"><strong>{title}</strong><p>{text}</p></section>
}

function ConversationSurface({ id, data, active, destinations, focus }: { id: string; data: NodusNodeData; active: string; destinations: readonly NodeDestination[]; focus: boolean }) {
  const continuity = useSessionContext()
  const overlayActive = useSpatialNavigation()?.overlayActive ?? false
  const configuredProvider = configurationText(data.configuration, 'providerId', '')
  const [initialDraft] = useState(() => continuity?.getVisual()?.conversationDrafts[id])
  const [provider, setProvider] = useState(initialDraft?.providerId || configuredProvider || 'manual')
  const [sourceReceipt, setSourceReceipt] = useState<string | null>(null)
  const [selection, setSelection] = useState(initialDraft?.selection ?? '')
  const [instruction, setInstruction] = useState(initialDraft?.instruction ?? 'Use this explicit conversation selection as context.')
  const [destinationId, setDestinationId] = useState(initialDraft?.destinationId ?? destinations[0]?.id ?? '')
  const [receipt, setReceipt] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [contextOpen, setContextOpen] = useState(false)
  const [sendAgent, setSendAgent] = useState(false)
  const [localResults, setLocalResults] = useState<Awaited<ReturnType<NonNullable<Window['nodus']>['context']['listSources']>>>([])
  useEffect(() => {
    if (!focus || !window.nodus) return
    let live = true
    const refresh = () => { void window.nodus!.context.listSources(data.projectId).then(sources => { if (live) setLocalResults(sources.filter(source => source.type === 'RUN_RESULT' && source.metadata['conversationNodeId'] === id)) }).catch(() => { if (live) setError('Local executor results could not be loaded') }) }
    refresh(); window.addEventListener('nodus:conversation-result', refresh)
    return () => { live = false; window.removeEventListener('nodus:conversation-result', refresh) }
  }, [focus, id, data.projectId])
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
    }, () => { if (current) setError('Local capture indicators unavailable. Your draft is preserved.') })
    return () => { current = false }
  }, [data.projectId, focus, id, overlayActive, receipt, sourceReceipt])
  useEffect(() => { if (!destinations.some(item => item.id === destinationId)) setDestinationId(destinations[0]?.id ?? '') }, [destinationId, destinations])
  useEffect(() => {
    const activeContinuity = continuity; const visual = activeContinuity?.getVisual(); if (!visual || !activeContinuity) return
    const next = { providerId: provider, selection, instruction, destinationId }
    if (JSON.stringify(visual.conversationDrafts[id]) !== JSON.stringify(next)) activeContinuity.change({ conversationDrafts: { ...visual.conversationDrafts, [id]: next } })
  }, [continuity, destinationId, id, instruction, provider, selection])
  if (active === 'Sources') return focus ? <div className="conversation-focus__secondary"><SourcePanel projectId={data.projectId} /></div> : <TruthPanel title="Sources" text="Only explicit user selections become conversation sources." />
  if (active === 'Handoffs') return focus ? null : <TruthPanel title="Handoffs" text={receipt ? `Ready Handoff ${receipt.slice(0, 8)} captured without dispatch.` : 'No explicit capture in this node view.'} />
  const capture = async () => {
    const destination = destinations.find(item => item.id === destinationId)
    if (!window.nodus?.conversation || !destination || !provider.trim() || !selection.trim() || !instruction.trim()) return
    setPending(true); setError(null)
    try {
      const handoff = await window.nodus.conversation.capture({ projectId: data.projectId, nodeId: id, providerId: provider.trim(), conversationSessionId: null, destination: { kind: destination.type, id: destination.id }, instruction: instruction.trim(), selectedText: selection })
      setReceipt(handoff.id)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Conversation capture failed') }
    finally { setPending(false) }
  }
  if (focus) {
    const addSource = async () => {
      if (!window.nodus || !selection.trim()) return
      setPending(true); setError(null)
      try {
        const source = await window.nodus.context.createSource({ projectId: data.projectId, type: 'CONVERSATION_SELECTION', origin: 'conversation', locator: { reference: `${id}:${crypto.randomUUID()}` }, metadata: { provider, conversationNodeId: id, selectionRange: null, captureMethod: 'EXPLICIT_USER_PASTE', capturedAt: new Date().toISOString(), sourceVersion: 1, remoteSessionId: null }, content: selection, selected: true })
        setSourceReceipt(source.id)
      } catch { setError('Selection could not be added as a Source. Nothing was sent.') }
      finally { setPending(false) }
    }
    return <section className="conversation-focus nodrag nopan nowheel" onClick={event => event.stopPropagation()}>
      <header className="conversation-focus__provider">
        <span className="conversation-focus__provider-identity"><MessageSquareText size={18} /><span><strong>{provider === 'manual' ? 'Conversation' : provider}</strong><small>Local context · provider sessions remain separate</small></span></span>
        <button type="button" aria-expanded={contextOpen} aria-controls={`conversation-context-${id}`} onClick={() => setContextOpen(value => !value)}><SlidersHorizontal size={15} />Capture settings</button>
      </header>
      <label className="conversation-provider-choice">Provider<select aria-label="Provider association" value={provider} onChange={event => setProvider(event.target.value)}><option value="manual">Local capture only</option><option value="chatgpt">ChatGPT · isolated page / browser</option><option value="claude">Claude · isolated page / browser</option><option value="gemini">Gemini · isolated page / browser</option>{configuredProvider && !['manual', 'chatgpt', 'claude', 'gemini'].includes(configuredProvider) ? <option value={configuredProvider}>{configuredProvider} · local label only</option> : null}</select></label>
      <ProviderFocusControls projectId={data.projectId} nodeId={id} provider={provider} onProvider={setProvider} />
      <div className="conversation-provider-history"><ProviderSurfaceControls provider={provider} />
      <ConversationArchiveCapture projectId={data.projectId} nodeId={id} provider={provider} content={selection} eligibleEvent={`${sourceReceipt ?? ''}:${receipt ?? ''}`} /></div>
      {contextOpen ? <aside className="conversation-focus__context" id={`conversation-context-${id}`} aria-label="Conversation capture settings">
        <label><span>Instruction</span><input aria-label="Conversation capture instruction" onChange={event => setInstruction(event.target.value)} value={instruction} /></label>
        <label><span>Destination</span><select aria-label="Conversation capture destination" onChange={event => setDestinationId(event.target.value)} value={destinationId}><option value="">No eligible destination</option>{destinations.map(destination => <option key={destination.id} value={destination.id}>{destination.title} · {destination.type.toLowerCase()}</option>)}</select></label>
      </aside> : null}
      <div className="conversation-focus__history" role="log" aria-label="Local conversation excerpt" aria-live="polite">
        {selection ? <><p className="conversation-focus__provenance">LOCAL CAPTURED CONTENT · Markdown source preserved</p><pre tabIndex={0} className="conversation-excerpt">{selection}</pre></> : <div className="conversation-focus__empty"><MessageSquareText /><strong>No local excerpt yet</strong><p>Paste only the conversation text you selected. Nodus will keep it local and will not infer remote history or a provider response.</p></div>}
        {receipt ? <p className="conversation-focus__receipt" role="status">Explicit capture {receipt.slice(0, 8)} is ready for Handoff. Nothing was dispatched.</p> : null}
        {sourceReceipt ? <p role="status">Explicit Source {sourceReceipt.slice(0, 8)} saved locally. Nothing was dispatched.</p> : null}
        {localResults.map(source => <details key={source.id} className="conversation-result"><summary>{String(source.metadata['executorId'])} Result · Run {source.locator.runId?.slice(0, 8)} · local context</summary><p>Executor output · added explicitly · excluded from future Handoffs until selected</p><pre tabIndex={0}>{source.payload ?? 'Open Sources to inspect the persisted Result artifact.'}</pre><button type="button" onClick={() => setSelection(source.payload ?? '')}>Use Result for next Handoff</button></details>)}
      </div>
      <footer className="conversation-focus__composer">
        <button type="button" className="conversation-focus__context-button" aria-label="Open capture settings" aria-expanded={contextOpen} onClick={() => setContextOpen(value => !value)}><Plus size={16} /><span>Context</span></button>
        <textarea aria-label="Explicit conversation selection" onChange={event => setSelection(event.target.value)} placeholder="Paste a selected conversation excerpt…" rows={2} value={selection} />
        <button type="button" disabled={pending || !selection.trim()} onClick={() => { void navigator.clipboard.writeText(selection).catch(() => setError('Copy failed. Your excerpt remains local; select it to copy manually.')) }}>Copy excerpt</button>
        <button type="button" disabled={pending || !selection.trim()} onClick={() => void addSource()}>Use as Source</button>
        <button type="button" disabled={pending || !selection.trim()} onClick={() => setSendAgent(true)}>Send to Agent</button>
        <button className="conversation-focus__capture" disabled={pending || !provider.trim() || !selection.trim() || !instruction.trim() || !destinationId} onClick={() => void capture()} type="button" aria-label="Add to Handoff" title="Add to Handoff"><ArrowUp size={16} /><span>Add to Handoff</span></button>
      </footer>
      {error ? <small className="node-visual-error conversation-focus__error" role="alert">{error}</small> : null}
      {sendAgent ? <SendToAgent projectId={data.projectId} nodeId={id} providerId={provider} selectedText={selection} instruction={instruction} onClose={() => setSendAgent(false)} /> : null}
    </section>
  }
  return <div className="node-conversation nodrag nopan nowheel" onClick={event => event.stopPropagation()}><div className="node-provider"><MessageSquareText size={18} /><span><strong>{provider === 'manual' ? 'Local conversation' : provider}</strong><small>{provider === 'manual' ? 'LOCAL_ONLY' : 'EXTERNAL_PROVIDER'} · {localActivity.capturedAt ? 'local capture' : 'local draft'}</small></span></div>
    <small className="node-conversation__activity">Sources {localActivity.sources} · Handoff links {localActivity.handoffs}</small>
    {localActivity.capturedAt ? <small title={localActivity.capturedAt}>Local capture {new Date(localActivity.capturedAt).toLocaleString()}</small> : null}
    {error ? <small className="node-visual-error">{error}</small> : null}
  </div>
}

function NoteSurface({ id, projectId }: { id: string; projectId: string }) {
  const [note, setNote] = useState<Note | null>(null); const [error, setError] = useState(false)
  useEffect(() => { let disposed = false; void window.nodus?.context.getNote(projectId, id).then(value => { if (!disposed) setNote(value) }, () => { if (!disposed) setError(true) }); return () => { disposed = true } }, [id, projectId])
  const lines = previewNote(note?.markdown ?? '')
  return <div className="node-note"><div className="node-paper-rule" />{lines.length ? lines.map((line, index) => <p key={`${index}-${line}`}>{line}</p>) : <p className="node-muted">{error ? 'Note unavailable' : 'Empty Markdown note'}</p>}<small>v{note?.version ?? 0}</small></div>
}

function FilesSurface({ id, projectId, active }: { id: string; projectId: string; active: string }) {
  const [entries, setEntries] = useState<readonly WorkspaceEntry[]>([]); const [error, setError] = useState(false)
  useEffect(() => { let disposed = false; void window.nodus?.context.filesSnapshot(projectId, id).then(value => { if (!disposed) setEntries(value) }, () => { if (!disposed) setError(true) }); return () => { disposed = true } }, [id, projectId])
  const items = useMemo(() => previewFiles(entries), [entries])
  if (active === 'Changes') { const changed = items.filter(item => !['CLEAN', 'IGNORED'].includes(item.gitStatus)); return <TruthPanel title="Changes" text={changed.length ? `${changed.length} visible changed entries` : 'No visible changed entries'} /> }
  if (active === 'Git') return <TruthPanel title="Git" text={items.some(item => item.gitStatus === 'UNAVAILABLE') ? 'Git status unavailable' : 'Workspace Git state loaded'} />
  return <ul className="node-files">{items.map((item, index) => <li key={`${index}-${item.depth}-${item.label}`} style={{ paddingLeft: `${item.depth * 12}px` }}>{item.kind === 'DIRECTORY' ? <Folder size={13} /> : <File size={13} />}<span>{item.label}</span>{item.selected ? <small>source</small> : item.gitStatus !== 'CLEAN' ? <small>{item.gitStatus.toLowerCase()}</small> : null}</li>)}{!items.length ? <li className="node-muted">{error ? 'Workspace tree unavailable' : 'No visible files'}</li> : null}</ul>
}

function DiagramSurface({ id, projectId, active, title }: { id: string; projectId: string; active: string; title: string }) {
  const focus = useDiagramFocus()
  const [diagram, setDiagram] = useState<Diagram | null>(null); const [error, setError] = useState(false)
  useEffect(() => { let disposed = false; void window.nodus?.context.getDiagram(projectId, id).then(value => { if (!disposed) setDiagram(value) }, () => { if (!disposed) setError(true) }); return () => { disposed = true } }, [id, projectId])
  if (active === 'Structure') return <TruthPanel title="Structure" text={`${diagram?.elements.length ?? 0} elements · ${diagram?.edges.length ?? 0} relationships`} />
  if (active === 'Sources') return <TruthPanel title="Sources" text={diagram ? `Deterministic export v${diagram.version} available` : 'No saved diagram source'} />
  const elements = previewDiagram(diagram)
  return <div className="node-diagram"><Network size={22} /><div>{elements.map((item, index) => <span className={`node-diagram__shape node-diagram__shape--${item.kind.toLowerCase()}`} key={item.id} style={{ left: `${12 + (index % 3) * 30}%`, top: `${18 + Math.floor(index / 3) * 42}%` }}>{item.label}</span>)}</div>{!elements.length ? <small>{error ? 'Diagram unavailable' : 'Empty structured diagram'}</small> : null}<button className="node-diagram__expand nodrag nopan" onClick={event => { event.stopPropagation(); focus?.open(id, title) }} type="button">Open whiteboard</button></div>
}

function BrowserSurface({ id, projectId, active }: { id: string; projectId: string; active: string }) {
  const [state, setState] = useState<{ session: BrowserSession | null; observations: readonly BrowserObservation[] } | null>(null); const [error, setError] = useState(false)
  useEffect(() => { let disposed = false; void window.nodus?.browser.snapshot(projectId, id).then(value => { if (!disposed) setState(value) }, () => { if (!disposed) setError(true) }); return () => { disposed = true } }, [id, projectId])
  const observation = state?.observations.at(-1)
  if (active === 'Sources') return <TruthPanel title="Sources" text={observation ? `Captured locally from ${new URL(observation.url).origin}` : 'No page observation captured'} />
  if (active === 'Activity') return <TruthPanel title="Activity" text={`${state?.observations.length ?? 0} explicit page observations`} />
  return <div className="node-browser"><div className="node-browser__chrome"><span /><span /><span /><Globe2 size={12} /><code>{state?.session?.currentUrl ?? 'No isolated page open'}</code></div><div className="node-browser__page">{observation ? <><strong>{observation.title || 'Untitled page'}</strong><p>{observation.text.slice(0, 260)}</p><small>Untrusted page observation</small></> : <p className="node-muted">{error ? 'Browser state unavailable' : 'Open and read a page from the Inspector'}</p>}</div></div>
}

export function NodeVisualSurface({ id, data, destinations, selected, status, variant = 'node' }: Props) {
  const tabId = useId()
  const [active, setActive] = useState(() => nodeTabs(data.nodeType)[0]!)
  useEffect(() => { setActive(nodeTabs(data.nodeType)[0]!) }, [data.nodeType])
  const silhouette = data.nodeType === 'TERMINAL' ? <><SquareTerminal size={18} /><code>$ project shell</code></>
    : data.nodeType === 'CONVERSATION' ? <><MessageSquareText size={18} /><span>explicit capture</span></>
      : data.nodeType === 'NOTE' ? <><NotebookPen size={18} /><span>Markdown paper</span></>
        : data.nodeType === 'FILES' ? <><Folder size={18} /><span>workspace explorer</span></>
          : data.nodeType === 'DIAGRAM' ? <><Network size={18} /><span>structured canvas</span></>
            : <><Globe2 size={18} /><span>isolated browser</span></>
  if (!selected && data.nodeType !== 'CONVERSATION') return <div className={`node-silhouette node-silhouette--${data.nodeType.toLowerCase()}`}>{silhouette}<small>{status.toLowerCase()}</small></div>
  return <section className={`node-visual node-visual--${data.nodeType.toLowerCase()}${variant === 'focus' ? ' node-visual--focus' : ''}`} data-node-visual={data.nodeType}>
    <Tabs type={data.nodeType} active={active} onChange={setActive} prefix={tabId} />
    <div className="node-visual__content" id={`${tabId}-panel`} role="tabpanel" aria-labelledby={`${tabId}-tab-${nodeTabs(data.nodeType).indexOf(active)}`}>
      {data.nodeType === 'TERMINAL' ? <TerminalSurface active={active} id={id} projectId={data.projectId} /> : null}
      {data.nodeType === 'CONVERSATION' ? <ConversationSurface active={active} data={data} destinations={destinations} focus={variant === 'focus'} id={id} /> : null}
      {data.nodeType === 'CONVERSATION' && variant === 'focus' ? <div className="conversation-focus__secondary conversation-focus__handoffs" hidden={active !== 'Handoffs'}><ContextHandoff availableDestinations={destinations} projectId={data.projectId} nodeId={id} /></div> : null}
      {data.nodeType === 'NOTE' ? <NoteSurface id={id} projectId={data.projectId} /> : null}
      {data.nodeType === 'FILES' ? <FilesSurface active={active} id={id} projectId={data.projectId} /> : null}
      {data.nodeType === 'DIAGRAM' ? <DiagramSurface active={active} id={id} projectId={data.projectId} title={data.title} /> : null}
      {data.nodeType === 'BROWSER' ? <BrowserSurface active={active} id={id} projectId={data.projectId} /> : null}
    </div>
  </section>
}

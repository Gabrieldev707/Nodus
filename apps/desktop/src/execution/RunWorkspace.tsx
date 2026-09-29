import type { StructuredRunDetail, StructuredRunHandle } from '@nodus/orchestration'
import { CircleAlert, CircleCheck, ExternalLink, FileCode2, Files, LoaderCircle, MessageSquareText, ScrollText, Square, X } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { runPresentation } from './run-presentation.js'

export function RunWorkspace({ projectId, handle, onClose, onOpenEnvironment, onOpenNode }: {
  readonly projectId: string
  readonly handle: StructuredRunHandle
  readonly onClose: () => void
  readonly onOpenEnvironment: () => void
  readonly onOpenNode: (nodeId: string) => void
}) {
  const [detail, setDetail] = useState<StructuredRunDetail | null>(null)
  const [diff, setDiff] = useState<string | null>(null)
  const [conversationText, setConversationText] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(Date.now())
  const panel = useRef<HTMLElement>(null)
  useEffect(() => {
    const origin = document.activeElement
    const frame = requestAnimationFrame(() => panel.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true }))
    return () => {
      cancelAnimationFrame(frame)
      if (origin instanceof HTMLElement && origin.isConnected && origin.tabIndex >= 0 && origin.getClientRects().length > 0 && !origin.closest('[inert]')) origin.focus({ preventScroll: true })
      else document.querySelector<HTMLButtonElement>('.project-header button[aria-label="Commands"]')?.focus({ preventScroll: true })
    }
  }, [handle.runId])
  const refresh = useCallback(async () => {
    if (!window.nodus) return
    try { setDetail(await window.nodus.execution.runDetail(projectId, handle.runId)); setError(null) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Run state could not be loaded') }
  }, [handle.runId, projectId])
  useEffect(() => { void refresh(); const id = window.setInterval(() => { setTick(Date.now()); void refresh() }, 1000); return () => window.clearInterval(id) }, [refresh])
  const presentation = useMemo(() => detail ? runPresentation(detail, tick) : null, [detail, tick])
  const openNodeType = async (type: 'FILES' | 'CONVERSATION') => {
    const snapshot = await window.nodus!.canvas.snapshot(projectId)
    const node = snapshot.nodes.find(item => item.type === type)
    if (!node) throw new Error(`${type.toLowerCase()} node is no longer available`)
    onOpenNode(node.id)
  }
  const prepareConversation = async () => {
    try { setConversationText(await window.nodus!.execution.formatRunResult(projectId, handle.runId)); await openNodeType('CONVERSATION') }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Conversation result could not be prepared') }
  }
  const openDiff = () => void window.nodus!.execution.runDiff(projectId, handle.runId).then(setDiff).catch(cause => setError(cause instanceof Error ? cause.message : 'Diff unavailable'))
  const failed = presentation?.status === 'FAILED' || presentation?.status === 'INTERRUPTED'

  return <aside ref={panel} className="run-workspace" aria-label="Run workspace" onKeyDown={event => {
    if (event.key === 'Escape' && !event.defaultPrevented) { event.preventDefault(); event.stopPropagation(); onClose() }
  }}>
    <header><div><span>Run</span><strong>{presentation?.executor ?? 'Loading...'}</strong></div><button type="button" aria-label="Close Run workspace" onClick={onClose}><X /></button></header>
    {presentation && detail ? <>
      <section className="run-workspace__primary" data-state={presentation.status}>
        <div className="run-workspace__status-icon" aria-hidden="true">{presentation.status === 'COMPLETED' ? <CircleCheck /> : failed ? <CircleAlert /> : <LoaderCircle />}</div>
        <div><h2><span role="status" aria-atomic="true">{presentation.headline}</span></h2><p className="run-workspace__metric">{presentation.metric}</p>{presentation.reason ? <p className="run-workspace__reason">{presentation.reason}</p> : presentation.active ? <p>Execution is in progress.</p> : null}</div>
      </section>
      <div className="run-workspace__actions run-workspace__actions--primary">
        {presentation.actions.includes('VIEW_DIFF') ? <button type="button" onClick={openDiff}><FileCode2 />View Changes</button> : null}
        {presentation.actions.includes('CONTINUE_IN_CONVERSATION') ? <button type="button" onClick={() => void prepareConversation()}><MessageSquareText />Continue</button> : null}
        {failed && presentation.actions.includes('VIEW_LOG') ? <button type="button" onClick={onOpenEnvironment}><ScrollText />View Error</button> : null}
        {presentation.actions.includes('OPEN_TERMINAL') ? <button type="button" onClick={onOpenEnvironment}><ExternalLink />Open Terminal</button> : null}
        {presentation.actions.includes('STOP') ? <button className="run-workspace__stop" type="button" onClick={() => void window.nodus!.environment.stop(projectId, handle.terminalSessionId).then(refresh).catch(cause => setError(cause instanceof Error ? cause.message : 'Run could not be stopped'))}><Square />Stop</button> : null}
      </div>
      <details className="run-workspace__details"><summary>Details</summary>
        <dl className="run-workspace__facts"><div><dt>Profile</dt><dd>{presentation.profile}</dd></div><div><dt>Model</dt><dd>{presentation.model}</dd></div><div><dt>Duration</dt><dd>{presentation.duration}</dd></div><div><dt>Context</dt><dd>{detail.context ? `${detail.context.itemCount} items · ${detail.context.bytes.toLocaleString()} bytes` : 'Persisted with Handoff'}</dd></div><div><dt>Run</dt><dd><code>{detail.run.id}</code></dd></div><div><dt>Exit code</dt><dd>{detail.result?.exitCode ?? 'Unavailable'}</dd></div></dl>
        {detail.result ? <section className="run-workspace__result"><h3>Observed changes</h3><p>{detail.result.changedFiles.length ? `${detail.result.changedFiles.length} changed file(s)` : 'No changed files observed.'}</p>{detail.result.changedFiles.length ? <ul>{detail.result.changedFiles.map(file => <li key={file}><code>{file}</code></li>)}</ul> : null}</section> : null}
        <div className="run-workspace__actions run-workspace__actions--secondary">
          {presentation.actions.includes('OPEN_FILES') ? <button type="button" onClick={() => void openNodeType('FILES').catch(cause => setError(cause instanceof Error ? cause.message : 'Files unavailable'))}><Files />Open Files</button> : null}
          {!failed && presentation.actions.includes('VIEW_LOG') ? <button type="button" onClick={onOpenEnvironment}><ScrollText />View Log</button> : null}
        </div>
      </details>
      {diff !== null ? <section className="run-workspace__artifact"><header><h3>Deterministic Diff</h3><button type="button" onClick={() => setDiff(null)}>Close</button></header><pre>{diff || 'Diff artifact is empty.'}</pre></section> : null}
      {conversationText !== null ? <section className="run-workspace__artifact"><header><h3>Deterministic Conversation Result</h3><button type="button" onClick={() => setConversationText(null)}>Close</button></header><pre>{conversationText}</pre><button type="button" onClick={() => void navigator.clipboard.writeText(conversationText)}>Copy result</button></section> : null}
    </> : <p role="status">Loading Run...</p>}
    {error ? <p className="inspector-error" role="alert">{error}</p> : null}
  </aside>
}

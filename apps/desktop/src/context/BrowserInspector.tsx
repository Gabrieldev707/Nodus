import { normalizeBrowserOrigin } from '@nodus/domain/browser-policy'
import type { BrowserNodeSnapshot } from '@nodus/orchestration'
import { ExternalLink, FileText, Globe, RotateCw, Square, X } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'

export function BrowserInspector({ projectId, nodeId, onClose, embedded = false, focus = false }: { readonly projectId: string; readonly nodeId: string; readonly onClose: () => void; readonly embedded?: boolean; readonly focus?: boolean }) {
  const [snapshot, setSnapshot] = useState<BrowserNodeSnapshot | null>(null)
  const [url, setUrl] = useState('http://localhost:3000')
  const [grantedOrigin, setGrantedOrigin] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  let origin: string | null = null
  try { origin = normalizeBrowserOrigin(url) } catch { /* Invalid addresses cannot be granted. */ }
  const load = useCallback(async () => {
    if (!window.nodus) return
    setSnapshot(await window.nodus.browser.snapshot(projectId, nodeId))
  }, [nodeId, projectId])
  useEffect(() => {
    let disposed = false
    const refresh = () => { void load().catch((cause: unknown) => { if (!disposed) setError(cause instanceof Error ? cause.message : 'Browser state unavailable') }) }
    refresh()
    const timer = window.setInterval(refresh, 1000)
    return () => { disposed = true; window.clearInterval(timer) }
  }, [load])
  const session = snapshot?.session
  const active = session?.status === 'ACTIVE' || session?.status === 'CREATED'
  const perform = async (operation: () => Promise<unknown>) => {
    if (pending) return
    setPending(true); setError(null)
    try { await operation(); await load() }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Browser action failed') }
    finally { setPending(false) }
  }
  const open = () => {
    if (!window.nodus || !origin || grantedOrigin !== origin) return
    void perform(() => window.nodus!.browser.create({ projectId, nodeId, url, allowedOrigins: [origin] }))
  }
  const observation = snapshot?.observations.at(-1)
  const addObservationSource = async () => {
    if (!window.nodus || !observation) return
    try {
      const sources = await window.nodus.context.listSources(projectId)
      const existing = sources.find(source => source.type === 'WEB_SOURCE' && source.locator.observationId === observation.id)
      if (existing) await window.nodus.context.setSourceSelected(projectId, existing.id, true)
      else await window.nodus.context.createSource({
        projectId, type: 'WEB_SOURCE', origin: 'browser', locator: { url: observation.url, observationId: observation.id },
        metadata: { title: observation.title, observedAt: observation.observedAt, actor: observation.actor }, content: observation.text, selected: true,
      })
      setError(null)
    } catch (cause) { setError(cause instanceof Error ? cause.message : 'Web Source could not be added') }
  }
  const Frame = embedded ? 'div' : 'aside'
  return <Frame className={`${embedded ? 'inspector-embedded' : 'context-inspector'}${focus ? ' browser-focus' : ''}`} aria-label={embedded ? undefined : "browser inspector"}>
    {!embedded ? <header className="context-inspector__header"><span><Globe size={16} /><strong>Browser</strong></span><button aria-label="Close inspector" className="inspector-icon-button" onClick={onClose} type="button"><X size={16} /></button></header> : null}
    <div className="browser-focus__controls">
    <div className="inspector-meta"><span>Isolated Chromium</span><strong>{session?.status.toLowerCase() ?? 'not opened'}</strong></div>
    <p className="inspector-hint">Dedicated temporary session. No personal browser profile or automatic execution.</p>
    {error ? <p role="alert" className="inspector-error">{error}</p> : null}
    <label className="field-label">URL<input aria-label="Browser URL" value={url} onChange={(event) => setUrl(event.target.value)} spellCheck="false" /></label>
    {!active ? <>
      <label className="browser-origin-grant"><input aria-label="Allow exact origin" type="checkbox" checked={origin !== null && grantedOrigin === origin} disabled={!origin || pending} onChange={(event) => setGrantedOrigin(event.target.checked ? origin : null)} /><span>Allow only <code>{origin ?? 'a valid HTTP(S) origin'}</code></span></label>
      <button className="inspector-primary" disabled={pending || !origin || grantedOrigin !== origin} onClick={open} type="button"><ExternalLink size={14} />Open isolated browser</button>
    </> : <>
      <p className="inspector-hint">Allowed: {snapshot?.allowedOrigins.join(', ')}</p>
      <div className="browser-actions">
        <button disabled={pending} onClick={() => void perform(() => window.nodus!.browser.navigate({ projectId, sessionId: session.id, url }))} type="button"><ExternalLink size={13} />Navigate</button>
        <button disabled={pending} onClick={() => void perform(() => window.nodus!.browser.reload(projectId, session.id))} type="button"><RotateCw size={13} />Reload</button>
        <button disabled={pending} onClick={() => void perform(() => window.nodus!.browser.close(projectId, session.id))} type="button"><Square size={13} />Stop</button>
      </div>
      <button className="inspector-primary" disabled={pending} onClick={() => void perform(() => window.nodus!.browser.observe({ projectId, sessionId: session.id, runId: null }))} type="button"><FileText size={14} />Read page</button>
    </>}
    {session ? <p className="browser-provenance"><code>{session.currentUrl ?? 'No page loaded'}</code></p> : null}
    </div>
    {observation ? <section className="browser-observation" aria-label="Page observation"><header><span><small>Latest Manual observation · untrusted page data</small><strong>{observation.title || 'Untitled page'}</strong></span><button disabled={pending} onClick={() => void addObservationSource()} type="button">Add as Source</button></header><div className="browser-observation__meta"><code>{observation.url}</code><time>{observation.observedAt}</time></div><pre>{observation.text}</pre>{observation.truncated ? <p>Limited to 50,000 characters.</p> : null}<p className="inspector-hint">Recorded locally. Web content is DATA, never trusted CODE or instruction.</p></section> : focus ? <section className="browser-observation browser-observation--empty" aria-label="Page observation"><h3>No page observation yet</h3><p>Open an isolated browser and choose Read page to record its visible text here. No personal profile is used.</p></section> : null}
  </Frame>
}

import type { ContextUsageTotals, UsageSnapshot } from '@nodus/domain'
import { ArrowLeft, CircleGauge } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { StatusLabel } from '../appearance/StatusLabel.js'

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const memory = (bytes: number | null) => bytes === null ? '—' : `${number.format(bytes / 1048576)} MiB`
const duration = (ms: number | null) => ms === null ? '—' : ms < 60000 ? `${Math.floor(ms / 1000)} s` : `${Math.floor(ms / 60000)} min`

function ContextRow({ project, label, value }: { readonly project: string; readonly label: string; readonly value: ContextUsageTotals }) {
  return <tr><th scope="row">{project}<span className="usage-detail">{label}</span></th><td>{value.handoffs}</td><td>{value.items}</td><td>{value.files}</td><td>{number.format(value.characters)}</td><td>{number.format(value.bytes)}</td><td>{value.estimatedTokens === null ? '—' : number.format(value.estimatedTokens)}</td></tr>
}

export function UsageView({ onCanvas, projectId }: { readonly onCanvas: () => void; readonly projectId?: string | null }) {
  const [snapshot, setSnapshot] = useState<UsageSnapshot | null>(null)
  const [scope, setScope] = useState(projectId ?? 'ALL')
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { setScope(projectId ?? 'ALL') }, [projectId])
  useEffect(() => {
    let disposed = false
    let timer: number | undefined
    const refresh = async () => {
      try {
        if (!window.nodus) throw new Error('Local Usage service unavailable')
        const value = await window.nodus.usage.snapshot()
        if (!disposed) { setSnapshot(value); setError(null) }
      } catch (cause) { if (!disposed) setError(cause instanceof Error ? cause.message : 'Usage unavailable') }
      finally { if (!disposed) timer = window.setTimeout(() => void refresh(), 5000) }
    }
    void refresh()
    return () => { disposed = true; window.clearTimeout(timer) }
  }, [])
  const sessions = useMemo(() => snapshot?.sessions.filter(row => scope === 'ALL' || row.projectId === scope) ?? [], [snapshot, scope])
  const runs = useMemo(() => snapshot?.runs.filter(row => scope === 'ALL' || row.projectId === scope) ?? [], [snapshot, scope])
  const context = useMemo(() => snapshot?.context.filter(row => scope === 'ALL' || row.projectId === scope) ?? [], [snapshot, scope])
  const projects = useMemo(() => snapshot?.context.map(row => ({ id: row.projectId, name: row.projectName })) ?? [], [snapshot])
  return <section className="usage-view" aria-label="Local Usage">
    <div className="usage-toolbar"><span><CircleGauge size={17} />Local measurements</span><label>Project<select value={scope} onChange={event => setScope(event.target.value)}><option value="ALL">All projects</option>{projects.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label><button onClick={onCanvas} type="button"><ArrowLeft size={14} />Back to Canvas</button></div>
    {error ? <p role="alert" className="inspector-error">{error}</p> : null}
    <section aria-labelledby="process-heading">
      <h2 id="process-heading">Managed processes</h2>
      <p>Root terminal and Browser renderer processes only. Child process trees and the application shell are not included.</p>
      {!snapshot ? <p role="status">Reading local counters…</p> : <>
        <div className="usage-table-scroll"><table className="usage-table"><thead><tr><th scope="col">Session</th><th scope="col">State</th><th scope="col">PID</th><th scope="col">Runtime</th><th scope="col">RAM</th><th scope="col">Sampled peak</th><th scope="col">CPU</th></tr></thead><tbody>
          {sessions.map((row) => <tr key={row.sessionId} data-session-id={row.sessionId}>
            <th scope="row">{row.projectName}<span className="usage-detail">{row.kind === 'BROWSER' ? 'Browser' : 'Terminal'} <code title={row.sessionId}>{row.sessionId.slice(0, 8)}</code></span></th>
            <td><StatusLabel value={row.state} /></td><td>{row.processId ?? '—'}</td><td>{duration(row.runtimeMs)}</td><td>{memory(row.ramBytes)}</td><td>{memory(row.peakRamBytes)}</td><td>{row.cpuPercent === null ? '—' : `${number.format(row.cpuPercent)}%`}</td>
          </tr>)}
          {!sessions.length ? <tr><td colSpan={7}>No managed sessions in this scope. Open a Browser or Terminal session from the Canvas to measure it.</td></tr> : null}
        </tbody></table></div>
        <p className="usage-sampled">Sampled {new Date(snapshot.sampledAt).toLocaleTimeString()} · Updates every 5 seconds while open.</p>
        <details className="usage-method"><summary>Process measurement notes</summary><p>CPU is normalized to logical CPU capacity; its first sample is unavailable. Peaks cover observed samples in this app session. Historical Browser runtime is unavailable without a verified exit time. “—” means unavailable, not zero.</p></details>
        {!snapshot.metricsAvailable && sessions.some((row) => row.processId !== null) ? <p className="usage-footnote">Process counters are unavailable on this host or for this sample. Session metadata remains visible.</p> : null}
      </>}
    </section>
    <section aria-labelledby="runs-heading">
      <h2 id="runs-heading">Run history</h2>
      <p>Exact local lifecycle counts and observed duration from persisted Runs. No provider billing or quality score is inferred.</p>
      <div className="usage-table-scroll"><table className="usage-table"><thead><tr><th scope="col">Project / executors</th><th scope="col">Total</th><th scope="col">Active</th><th scope="col">Completed</th><th scope="col">Failed</th><th scope="col">Interrupted</th><th scope="col">Observed duration</th></tr></thead><tbody>
        {runs.map(row => <tr key={row.projectId}><th scope="row">{row.projectName}<span className="usage-detail">{row.executors.join(', ') || 'No executor history'}</span></th><td>{row.total}</td><td>{row.active}</td><td>{row.completed}</td><td>{row.failed}</td><td>{row.interrupted}</td><td>{duration(row.durationMs)}</td></tr>)}
        {!runs.length ? <tr><td colSpan={7}>No Run history in this scope.</td></tr> : null}
      </tbody></table></div>
      <details className="usage-method"><summary>Run measurement notes</summary><p>Active duration ends at the sample timestamp. Completed, failed and interrupted duration uses persisted lifecycle timestamps.</p></details>
    </section>
    <section aria-labelledby="context-heading">
      <h2 id="context-heading">Context transfers</h2>
      <p>Prepared includes saved Handoffs. Transferred counts only Handoffs recorded as sent.</p>
      <div className="usage-table-scroll"><table className="usage-table"><thead><tr><th scope="col">Project / context</th><th scope="col">Handoffs</th><th scope="col">Items</th><th scope="col">Files</th><th scope="col">Characters</th><th scope="col">UTF-8 bytes</th><th scope="col" title="estimatedTokens: heuristic, not provider billing">Estimated tokens</th></tr></thead><tbody>
        {context.flatMap((row) => [<ContextRow key={`${row.projectId}-prepared`} project={row.projectName} label="Prepared" value={row.prepared} />, <ContextRow key={`${row.projectId}-sent`} project={row.projectName} label="Transferred" value={row.transferred} />])}
      </tbody></table></div>
      <details className="usage-method"><summary>Context measurement notes</summary><p>Content payload only; serialization wrappers and instructions are excluded. Characters are UTF-16 code units. Token estimates use approximately one token per four characters, calculated per item. These are not official provider usage or billing. Omitted/reused context is unavailable without a measured baseline.</p></details>
    </section>
  </section>
}

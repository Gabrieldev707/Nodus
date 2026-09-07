import type { ContextUsageTotals, UsageSnapshot } from '@nodus/domain'
import { ArrowLeft, CircleGauge } from 'lucide-react'
import { useEffect, useState } from 'react'

const number = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 })
const memory = (bytes: number | null) => bytes === null ? '—' : `${number.format(bytes / 1048576)} MiB`
const duration = (ms: number | null) => ms === null ? '—' : ms < 60000 ? `${Math.floor(ms / 1000)} s` : `${Math.floor(ms / 60000)} min`

function ContextRow({ project, label, value }: { readonly project: string; readonly label: string; readonly value: ContextUsageTotals }) {
  return <tr><th scope="row">{project}<span className="usage-detail">{label}</span></th><td>{value.handoffs}</td><td>{value.items}</td><td>{value.files}</td><td>{number.format(value.characters)}</td><td>{number.format(value.bytes)}</td><td>{value.estimatedTokens === null ? '—' : number.format(value.estimatedTokens)}</td></tr>
}

export function UsageView({ onCanvas }: { readonly onCanvas: () => void }) {
  const [snapshot, setSnapshot] = useState<UsageSnapshot | null>(null)
  const [error, setError] = useState<string | null>(null)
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
  return <section className="usage-view" aria-label="Local Usage">
    <div className="usage-toolbar"><span><CircleGauge size={17} />Local measurements</span><button onClick={onCanvas} type="button"><ArrowLeft size={14} />Back to Canvas</button></div>
    {error ? <p role="alert" className="inspector-error">{error}</p> : null}
    <section aria-labelledby="process-heading">
      <h2 id="process-heading">Managed processes</h2>
      <p>Root terminal and Browser renderer processes only. Child process trees and the application shell are not included.</p>
      {!snapshot ? <p role="status">Reading local counters…</p> : <>
        <div className="usage-table-scroll"><table className="usage-table"><thead><tr><th scope="col">Session</th><th scope="col">State</th><th scope="col">PID</th><th scope="col">Runtime</th><th scope="col">RAM</th><th scope="col">Sampled peak</th><th scope="col">CPU</th></tr></thead><tbody>
          {snapshot.sessions.map((row) => <tr key={row.sessionId} data-session-id={row.sessionId}>
            <th scope="row">{row.projectName}<span className="usage-detail">{row.kind === 'BROWSER' ? 'Browser' : 'Terminal'} <code title={row.sessionId}>{row.sessionId.slice(0, 8)}</code></span></th>
            <td>{row.state.toLowerCase()}</td><td>{row.processId ?? '—'}</td><td>{duration(row.runtimeMs)}</td><td>{memory(row.ramBytes)}</td><td>{memory(row.peakRamBytes)}</td><td>{row.cpuPercent === null ? '—' : `${number.format(row.cpuPercent)}%`}</td>
          </tr>)}
          {!snapshot.sessions.length ? <tr><td colSpan={7}>No managed sessions. Open a Browser session from the Canvas to measure it.</td></tr> : null}
        </tbody></table></div>
        <p className="usage-footnote">Sampled {new Date(snapshot.sampledAt).toLocaleTimeString()}. Updates every 5 seconds while open. CPU is normalized to logical CPU capacity; its first sample is unavailable. Peaks cover observed samples in this app session. Historical Browser runtime is unavailable without a verified exit time. “—” means unavailable, not zero.</p>
        {!snapshot.metricsAvailable && snapshot.sessions.some((row) => row.processId !== null) ? <p className="usage-footnote">Process counters are unavailable on this host or for this sample. Session metadata remains visible.</p> : null}
      </>}
    </section>
    <section aria-labelledby="context-heading">
      <h2 id="context-heading">Context transfers</h2>
      <p>Prepared includes saved Handoffs. Transferred counts only Handoffs recorded as sent.</p>
      <div className="usage-table-scroll"><table className="usage-table"><thead><tr><th scope="col">Project / context</th><th scope="col">Handoffs</th><th scope="col">Items</th><th scope="col">Files</th><th scope="col">Characters</th><th scope="col">UTF-8 bytes</th><th scope="col" title="estimatedTokens: heuristic, not provider billing">Estimated tokens</th></tr></thead><tbody>
        {snapshot?.context.flatMap((row) => [<ContextRow key={`${row.projectId}-prepared`} project={row.projectName} label="Prepared" value={row.prepared} />, <ContextRow key={`${row.projectId}-sent`} project={row.projectName} label="Transferred" value={row.transferred} />])}
      </tbody></table></div>
      <p className="usage-footnote">Content payload only; serialization wrappers and instructions are excluded. Characters are UTF-16 code units. Token estimates use approximately one token per four characters, calculated per item. These are not official provider usage or billing. Omitted/reused context is unavailable without a measured baseline.</p>
    </section>
  </section>
}

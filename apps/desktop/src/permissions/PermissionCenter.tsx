import { useCallback, useEffect, useState } from 'react'
import { permissionCapabilities, permissionCapabilityLabels, type PermissionCapability, type PermissionDecision, type PermissionRequest, type PermissionRule, type PermissionScope } from '@nodus/domain'
import { ShieldCheck, Trash2 } from 'lucide-react'

import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { subscribePermissionRefresh } from './permission-refresh.js'

type Snapshot = { readonly pending: PermissionRequest[]; readonly recent: PermissionRequest[]; readonly rules: PermissionRule[] }

function contextRows(request: PermissionRequest) {
  return [['Project', request.projectId], ['Session', request.workSessionId], ['Node', request.nodeId], ['Run', request.runId]] as const
}

export function PermissionRequests({ projectId, compact = false, highlightId = null, onChanged }: { projectId: string | null; compact?: boolean; highlightId?: string | null | undefined; onChanged?: () => void }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null); const [error, setError] = useState<string | null>(null); const [busy, setBusy] = useState<string | null>(null)
  const refresh = useCallback(async () => { if (!window.nodus) return; try { setSnapshot(await window.nodus.permissions.snapshot(projectId)); setError(null) } catch (cause) { setError(cause instanceof Error ? cause.message : 'Permissions unavailable') } }, [projectId])
  useEffect(() => window.nodus ? subscribePermissionRefresh(() => { void refresh() }, window.nodus.notifications.onChanged) : undefined, [refresh])
  const resolve = async (request: PermissionRequest, decision: 'ALLOW' | 'DENY', scope: PermissionScope | null) => {
    setBusy(request.id); try { await window.nodus?.permissions.resolve({ requestId: request.id, decision, persistScope: scope }); await refresh(); onChanged?.() } catch (cause) { setError(cause instanceof Error ? cause.message : 'Decision failed') } finally { setBusy(null) }
  }
  return <section className={'permission-requests' + (compact ? ' permission-requests--compact' : '')} aria-label="Pending permission requests">
    {error ? <p role="alert" className="permission-error">{error}</p> : null}
    {!snapshot?.pending.length ? <p className="permission-empty">No pending requests.</p> : null}
    {snapshot?.pending.map(request => <article key={request.id} className="permission-card" data-highlighted={request.id === highlightId}>
      <header><ShieldCheck /><span><small>{request.capability}</small><strong>{request.action}</strong></span><em>ASK</em></header>
      <code>{request.resource}</code><p>{request.reason}</p>
      <details className="permission-context"><summary>Request context</summary><dl>{contextRows(request).filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd><code>{value}</code></dd></div>)}</dl></details>
      <div className="permission-primary-actions"><button disabled={busy === request.id} type="button" onClick={() => void resolve(request, 'DENY', null)}>Deny once</button><button className="permission-allow" disabled={busy === request.id} type="button" onClick={() => void resolve(request, 'ALLOW', null)}>Allow once</button></div>
      <details><summary>Remember decision</summary><div className="permission-scope-actions">
        {([['RUN', request.runId], ['NODE', request.nodeId], ['SESSION', request.workSessionId], ['PROJECT', request.projectId]] as const).filter(([, id]) => id).map(([scope]) => <div key={scope}><span>{scope.toLowerCase()}</span><button disabled={busy === request.id} type="button" onClick={() => void resolve(request, 'DENY', scope)}>Deny</button><button disabled={busy === request.id} type="button" onClick={() => void resolve(request, 'ALLOW', scope)}>Allow</button></div>)}
      </div></details>
    </article>)}
  </section>
}

export function PermissionCenter({ projectId, highlightId, onClose }: { projectId: string | null; highlightId?: string | null; onClose: () => void }) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null); const [capability, setCapability] = useState<PermissionCapability>('NETWORK_ACCESS'); const [decision, setDecision] = useState<PermissionDecision>('ASK'); const [error, setError] = useState<string | null>(null)
  const refresh = useCallback(async () => { if (!window.nodus) return; try { setSnapshot(await window.nodus.permissions.snapshot(projectId)); setError(null) } catch (cause) { setError(cause instanceof Error ? cause.message : 'Permissions unavailable') } }, [projectId])
  useEffect(() => { void refresh() }, [refresh])
  return <NavigationDialog title="Permission Center" onClose={onClose}>
    <p>Core-owned decisions. More-specific rules override broader rules; existing path, origin, and process ownership checks still apply.</p>
    <PermissionRequests projectId={projectId} highlightId={highlightId} onChanged={() => void refresh()} />
    <details className="permission-section" open><summary>Policy configuration</summary><div className="permission-policy-form"><label>Capability<select value={capability} onChange={event => setCapability(event.target.value as PermissionCapability)}>{permissionCapabilities.map(value => <option key={value} value={value}>{permissionCapabilityLabels[value]}</option>)}</select></label><label>Global decision<select value={decision} onChange={event => setDecision(event.target.value as PermissionDecision)}><option>ALLOW</option><option>ASK</option><option>DENY</option></select></label><button type="button" onClick={() => void window.nodus?.permissions.saveRule({ capability, decision, scope: 'GLOBAL', scopeId: null }).then(refresh).catch(cause => setError(cause instanceof Error ? cause.message : 'Rule could not be saved'))}>Save global rule</button></div>
      <ul className="permission-rule-list">{snapshot?.rules.map(rule => <li key={rule.id}><span><strong>{rule.capability}</strong><small>{rule.scope}{rule.scopeId ? ' · ' + rule.scopeId : ''}</small></span><em data-decision={rule.decision}>{rule.decision}</em><button type="button" aria-label={'Remove ' + rule.capability + ' rule'} onClick={() => void window.nodus?.permissions.removeRule(rule.id).then(refresh)}><Trash2 /></button></li>)}</ul>{!snapshot?.rules.length ? <p>No explicit rules. Documented safe defaults apply.</p> : null}
    </details>
    <details className="permission-section"><summary>Recent decisions</summary><ul className="permission-history">{snapshot?.recent.filter(request => request.status !== 'PENDING').map(request => <li key={request.id}><span><strong>{request.action}</strong><code>{request.capability}</code></span><em>{request.status}</em><small>{request.decisionScope ?? 'ONCE'} · {new Date(request.resolvedAt ?? request.createdAt).toLocaleString()}</small></li>)}</ul>{!snapshot?.recent.some(request => request.status !== 'PENDING') ? <p>No decisions recorded yet.</p> : null}</details>
    {error ? <p role="alert" className="permission-error">{error}</p> : null}
  </NavigationDialog>
}

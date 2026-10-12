import { useCallback, useEffect, useState } from 'react'
import type { AgentSession, ExecutionProfile } from '@nodus/domain'
import { Button } from '../appearance/Button.js'
import { t } from '../i18n/i18n.js'

type Detail = Awaited<ReturnType<NonNullable<Window['nodus']>['execution']['agentSessionDetail']>>
/** Pure local metadata surface. No xterm import, PTY attachment, or executor dispatch. */
export function AgentSessionsPanel({ projectId, cwd, onOpenNode, onPrepare }: {
  readonly projectId: string; readonly cwd: string; readonly onOpenNode: (nodeId: string) => void
  readonly onPrepare: (session: AgentSession) => void
}) {
  const [sessions, setSessions] = useState<readonly AgentSession[]>([])
  const [profiles, setProfiles] = useState<readonly ExecutionProfile[]>([])
  const [type, setType] = useState<'shell' | 'codex' | 'claude'>('codex')
  const [profileId, setProfileId] = useState('')
  const [detail, setDetail] = useState<Detail | null>(null)
  const [pending, setPending] = useState(false), [error, setError] = useState<string | null>(null)
  const refresh = useCallback(async () => {
    if (!window.nodus) return
    const [items, saved] = await Promise.all([window.nodus.execution.listAgentSessions(projectId), window.nodus.execution.profiles(projectId)])
    setSessions(items); setProfiles(saved)
  }, [projectId])
  useEffect(() => { void refresh().catch(cause => setError(String(cause))) }, [refresh])
  const inspect = async (id: string) => { try { setDetail(await window.nodus!.execution.agentSessionDetail(projectId, id)); setError(null) } catch (cause) { setError(String(cause)) } }
  useEffect(() => {
    if (!detail?.session.activeRunId) return
    const timer = setInterval(() => { void inspect(detail.session.id); void refresh().catch(cause => setError(String(cause))) }, 2000)
    return () => clearInterval(timer)
  }, [detail?.session.id, detail?.session.activeRunId, refresh])
  const create = async () => {
    if (!window.nodus || pending) return
    setPending(true); setError(null)
    try {
      if (type === 'shell') {
        const canvas = await window.nodus.canvas.snapshot(projectId)
        const node = await window.nodus.canvas.createNode({ projectId, type: 'TERMINAL', position: { x: 0, y: Math.max(0, ...canvas.nodes.map(item => item.position.y + item.size.height)) + 80 }, size: { width: 600, height: 400 } })
        onOpenNode(node.id) // Explicit Start in the existing Terminal remains the PTY boundary.
      } else {
        const selected = profiles.find(item => item.id === profileId && item.executorId === type) ?? profiles.find(item => item.executorId === type)
        const profile = selected ?? await window.nodus.execution.saveProfile({ projectId, name: type === 'codex' ? 'Codex Session' : 'Claude Code Session', kind: 'CUSTOM', executorId: type,
          model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: false })
        const session = await window.nodus.execution.createAgentSession(projectId, profile.id)
        await refresh(); await inspect(session.id)
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)) }
    finally { setPending(false) }
  }
  const options = profiles.filter(item => item.executorId === type)
  return <section aria-label={t('as.title')}>
    <h3>{t('as.title')}</h3><p>{t('as.idle')}</p>
    <label>{t('as.new')} <select value={type} disabled={pending} onChange={event => { setType(event.target.value as typeof type); setProfileId('') }}><option value="shell">Shell</option><option value="codex">Codex</option><option value="claude">Claude Code</option></select></label>
    {type !== 'shell' ? <label>{t('as.profile')} <select value={profileId || options[0]?.id || ''} disabled={pending} onChange={event => setProfileId(event.target.value)}>{options.length ? options.map(item => <option key={item.id} value={item.id}>{item.name}</option>) : <option value="">{t('as.defaults')}</option>}</select></label> : null}
    <Button type="button" variant="secondary" disabled={pending} onClick={() => void create()}>{t('as.create')}</Button>
    <Button type="button" variant="ghost" disabled={pending} onClick={() => void refresh().catch(cause => setError(String(cause)))}>{t('as.refresh')}</Button>
    <ul>{sessions.map(session => <li key={session.id}><Button variant="ghost" type="button" onClick={() => void inspect(session.id)}>{session.agentType === 'CODEX' ? 'Codex' : 'Claude Code'} · {session.id.slice(0, 8)} · {session.status}</Button></li>)}</ul>
    {detail ? <div>
      <h4>{detail.session.agentType === 'CODEX' ? 'Codex' : 'Claude Code'} · {detail.session.status}</h4>
      <p>{t('as.scope')} <code>{cwd}</code></p><p>{t('as.model')} {detail.session.configuration.model ?? t('as.cliDefault')} · {detail.session.configuration.reasoningMode ?? t('as.cliDefault')}</p>
      <p>{detail.session.vendorSessionId ? t('as.continuation') : t('as.batch')}</p>
      <Button type="button" variant="primary" disabled={Boolean(detail.session.activeRunId || detail.session.reservationId || detail.session.configuration.executorId === 'claude' && detail.session.lastRunId)} onClick={() => onPrepare(detail.session)}>{t('as.prepare')}</Button>
      <ol>{detail.runs.map(run => run ? <li key={run.run.id}>{run.run.status} · <code>{run.run.id.slice(0, 8)}</code> <Button type="button" variant="ghost" onClick={() => window.dispatchEvent(new CustomEvent('nodus:run-details', { detail: { projectId, handle: { runId: run.run.id, handoffId: run.run.handoffId ?? '', terminalSessionId: run.run.terminalSessionId } } }))}>{t('as.result')}</Button></li> : null)}</ol>
      <Button variant="ghost" type="button" onClick={() => setDetail(null)}>{t('as.close')}</Button>
    </div> : null}
    {error ? <p role="alert">{error}</p> : null}
  </section>
}

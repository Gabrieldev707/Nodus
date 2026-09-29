import type { ActivityCategory, EnvironmentSnapshot, ManagedProcessInfo, ManagedProcessLog } from '@nodus/domain'
import { Activity, Boxes, FolderGit2 } from 'lucide-react'
import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { tabKeyIndex } from '../accessibility/keyboard.js'

type Tab = 'overview' | 'processes' | 'activity'
const ACTIVITY_PAGE_SIZE = 100
const categories: readonly ('ALL' | ActivityCategory)[] = ['ALL', 'PROJECT', 'CANVAS', 'PROCESS', 'EXECUTION', 'CONTEXT', 'BROWSER', 'RESOURCE']
const duration = (ms: number | null) => ms === null ? 'Unavailable' : ms < 60_000 ? `${Math.floor(ms / 1000)} s` : `${Math.floor(ms / 60_000)} min`
const memory = (bytes: number | null) => bytes === null ? 'Unavailable' : `${(bytes / 1048576).toFixed(1)} MiB`
const short = (value: string | null) => value ? value.slice(0, 10) : 'Unavailable'

function ProcessActions({ projectId, process, pending, onAction, onOpenNode, onLog }: {
  readonly projectId: string; readonly process: ManagedProcessInfo; readonly pending: boolean
  readonly onAction: (action: 'interrupt' | 'stop', process: ManagedProcessInfo) => void
  readonly onOpenNode: (nodeId: string) => void; readonly onLog: (process: ManagedProcessInfo) => void
}) {
  return <div className="environment-actions" data-project-id={projectId}>
    {process.canOpenTerminal && process.nodeId ? <button type="button" disabled={pending} onClick={() => onOpenNode(process.nodeId!)}>Open Terminal</button> : null}
    <button type="button" disabled={!process.canInterrupt || pending} title={process.kind === 'BROWSER' ? 'Browser sessions do not support interruption.' : process.canInterrupt ? 'Send Ctrl+C to this managed Terminal.' : 'This Terminal is not live.'} onClick={() => onAction('interrupt', process)}>Interrupt</button>
    <button type="button" disabled={!process.canStop || pending} onClick={() => onAction('stop', process)}>Stop</button>
    <button type="button" disabled={!process.logAvailable || pending} title={process.logAvailable ? 'Read the bounded local Terminal log tail.' : 'No Terminal log is available for this session.'} onClick={() => onLog(process)}>View Log</button>
  </div>
}

export function EnvironmentPanel({ projectId, initialTab, highlightActivityId, onClose, onOpenNode }: { readonly projectId: string; readonly initialTab?: Tab; readonly highlightActivityId?: string | null; readonly onClose: () => void; readonly onOpenNode: (nodeId: string) => void }) {
  const [tab, setTab] = useState<Tab>(initialTab ?? 'overview'); const [snapshot, setSnapshot] = useState<EnvironmentSnapshot | null>(null)
  const tabId = useId()
  const tabs: readonly Tab[] = ['overview', 'processes', 'activity']
  const [initialActivity, setInitialActivity] = useState<EnvironmentSnapshot['activity'] | null>(null)
  const [category, setCategory] = useState<'ALL' | ActivityCategory>('ALL'); const [error, setError] = useState<string | null>(null)
  const [activityLimit, setActivityLimit] = useState(ACTIVITY_PAGE_SIZE)
  const [processScope, setProcessScope] = useState<'ALL' | 'LIVE' | 'TERMINAL' | 'BROWSER'>('ALL')
  const [pending, setPending] = useState<string | null>(null); const [log, setLog] = useState<ManagedProcessLog | null>(null)
  const refresh = useCallback(async () => {
    try { if (!window.nodus) throw new Error('Local Environment service unavailable'); setSnapshot(await window.nodus.environment.snapshot(projectId)); setError(null) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Environment unavailable') }
  }, [projectId])
  useEffect(() => { void refresh() }, [refresh])
  useEffect(() => {
    if (initialTab !== 'activity' || !window.nodus) return
    let active = true
    void window.nodus.environment.activity(projectId).then(items => { if (active) setInitialActivity(items) }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Activity unavailable') })
    return () => { active = false }
  }, [initialTab, projectId])
  const action = async (name: 'interrupt' | 'stop', process: ManagedProcessInfo) => {
    setPending(process.sessionId); setError(null)
    try { await window.nodus!.environment[name](projectId, process.sessionId); await refresh() }
    catch (cause) { setError(cause instanceof Error ? cause.message : `Could not ${name} the managed process`) }
    finally { setPending(null) }
  }
  const readLog = async (process: ManagedProcessInfo) => {
    setPending(process.sessionId); setError(null)
    try { setLog(await window.nodus!.environment.log(projectId, process.sessionId)) }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Log unavailable') }
    finally { setPending(null) }
  }
  const activitySource = snapshot?.activity ?? initialActivity
  const activity = useMemo(() => activitySource?.filter(item => category === 'ALL' || item.category === category) ?? [], [activitySource, category])
  const visibleActivity = useMemo(() => activity.slice(0, activityLimit), [activity, activityLimit])
  const processes = useMemo(() => snapshot?.processes.filter(item => processScope === 'ALL' || processScope === 'LIVE' && item.canStop || item.kind === processScope) ?? [], [snapshot, processScope])
  return <NavigationDialog title="Project environment" onClose={onClose}>
    <div className="environment-tabs" role="tablist" aria-label="Project environment sections" onKeyDown={event => {
      const next = tabKeyIndex(event.key, tabs.indexOf(tab), tabs.length)
      if (next === null) return
      event.preventDefault(); event.stopPropagation(); setTab(tabs[next]!); (event.currentTarget.children[next] as HTMLElement).focus()
    }}>
      {tabs.map(value => <button type="button" key={value} id={`${tabId}-${value}`} role="tab" aria-controls={`${tabId}-panel`} tabIndex={tab === value ? 0 : -1} aria-selected={tab === value} onClick={() => setTab(value)}>{value === 'overview' ? <FolderGit2 aria-hidden="true" /> : value === 'processes' ? <Boxes aria-hidden="true" /> : <Activity aria-hidden="true" />}{value === 'overview' ? 'Overview' : value === 'processes' ? 'Processes' : 'Activity'}{value === 'processes' ? <span>{snapshot?.processes.filter(item => item.canStop).length ?? 0}</span> : null}</button>)}
    </div>
    <div role="tabpanel" id={`${tabId}-panel`} aria-labelledby={`${tabId}-${tab}`} tabIndex={0}>
    {error ? <p role="alert" className="inspector-error">{error}</p> : null}
    {!snapshot && !initialActivity ? <p role="status">Reading project environment…</p> : null}
    {snapshot && tab === 'overview' ? <div className="environment-overview">
      <section><h3>Workspace</h3><dl><div><dt>Path</dt><dd><code>{snapshot.project.workspacePath}</code></dd></div><div><dt>Platform</dt><dd>{snapshot.platform}</dd></div><div><dt>Shell</dt><dd><code>{snapshot.shell}</code></dd></div></dl></section>
      <section><h3>Repository</h3>{snapshot.git.available ? <dl><div><dt>Root</dt><dd><code>{snapshot.git.root}</code></dd></div><div><dt>Branch</dt><dd>{snapshot.git.branch ?? 'Detached HEAD'}</dd></div><div><dt>Revision</dt><dd><code>{short(snapshot.git.revision)}</code></dd></div><div><dt>Changes</dt><dd>{snapshot.git.changedFiles}</dd></div></dl> : <p>Git repository information is unavailable for this workspace.</p>}</section>
      <section><h3>Execution</h3><ul className="environment-adapters">{snapshot.adapters.map(adapter => <li key={adapter.id}><span><strong>{adapter.label}</strong><small>{adapter.version}</small></span><span data-state={adapter.state}>{adapter.state.toLowerCase().replaceAll('_', ' ')}</span>{adapter.reason ? <small>{adapter.reason}</small> : null}</li>)}</ul><p>{snapshot.profiles.length} saved project profile{snapshot.profiles.length === 1 ? '' : 's'}.</p>
        <h4>Recent Runs</h4><ol className="environment-runs">{snapshot.runs.slice(0, 8).map(run => <li key={run.id}><span><strong>{run.executorId}</strong><small><code>{run.id.slice(0, 8)}</code>{run.executionConfig ? ` · Profile ${run.executionConfig.profileId.slice(0, 8)} v${run.executionConfig.profileVersion}` : ' · No Profile snapshot'}</small></span><span data-state={run.status}>{run.status.toLowerCase().replaceAll('_', ' ')}</span><small>{duration(run.durationMs)} · process {run.liveProcess ? 'live' : run.processState?.toLowerCase() ?? 'unavailable'} · result {run.resultStatus?.toLowerCase() ?? 'pending'}</small>{run.targetNodeId ? <button type="button" onClick={() => onOpenNode(run.targetNodeId!)}>Open source Note</button> : null}</li>)}</ol>{!snapshot.runs.length ? <p>No Run history for this project.</p> : null}
      </section>
    </div> : null}
    {snapshot && tab === 'processes' ? <section className="environment-processes" aria-label="Background Processes">
      <header><div><h3>Background Processes</h3><p>Only processes owned by Nodus are listed. Resource counters can be unavailable without meaning zero.</p></div><div className="environment-process-controls"><label>Show<select aria-label="Process filter" value={processScope} onChange={event => setProcessScope(event.target.value as typeof processScope)}><option>ALL</option><option>LIVE</option><option>TERMINAL</option><option>BROWSER</option></select></label><button type="button" onClick={() => void refresh()}>Refresh</button></div></header>
      {log ? <section className="environment-log" aria-label="Terminal log"><header><h3>Terminal log <code>{log.sessionId.slice(0, 8)}</code></h3><button type="button" onClick={() => setLog(null)}>Close log</button></header><pre>{log.content || 'Log is empty.'}</pre><p>{log.truncated ? `Showing the bounded tail of ${log.bytes.toLocaleString()} bytes.` : `${log.bytes.toLocaleString()} bytes.`}</p></section> : <>
        <div className="environment-process-list">{processes.map(process => <article key={process.sessionId}>
          <header><span><strong>{process.kind === 'TERMINAL' ? 'Terminal' : 'Browser'}</strong><code>{process.sessionId.slice(0, 8)}</code></span><span data-state={process.state}>{process.state.toLowerCase()}</span></header>
          <dl><div><dt>PID</dt><dd>{process.processId ?? 'Unavailable'}</dd></div><div><dt>Duration</dt><dd>{duration(process.runtimeMs)}</dd></div><div><dt>RAM</dt><dd>{memory(process.ramBytes)}</dd></div><div><dt>Peak</dt><dd>{memory(process.peakRamBytes)}</dd></div><div><dt>CPU</dt><dd>{process.cpuPercent === null ? 'Unavailable' : `${process.cpuPercent.toFixed(1)}%`}</dd></div><div><dt>Runs</dt><dd>{process.runIds.length}</dd></div></dl>
          <ProcessActions projectId={projectId} process={process} pending={pending === process.sessionId} onAction={(name, item) => void action(name, item)} onOpenNode={onOpenNode} onLog={item => void readLog(item)} />
        </article>)}</div>{!processes.length ? <p>No managed process history matches this filter.</p> : null}
      </>}
    </section> : null}
    {activitySource && tab === 'activity' ? <section className="environment-activity" aria-label="Project Activity">
      <header><div><h3>Activity</h3><p>Durable project history. Terminal output is kept in logs, not repeated here.</p></div><label>Category<select value={category} onChange={event => { setCategory(event.target.value as typeof category); setActivityLimit(ACTIVITY_PAGE_SIZE) }}>{categories.map(item => <option key={item}>{item}</option>)}</select></label></header>
      <ol>{visibleActivity.map(item => <li key={item.id} data-notification-target={item.id === highlightActivityId}><time dateTime={item.occurredAt}>{new Date(item.occurredAt).toLocaleString()}</time><span><strong>{item.summary}</strong><small>{item.category.toLowerCase()} · {item.entityType}{item.entityId ? ` · ${item.entityId.slice(0, 8)}` : ''}</small></span>{item.targetNodeId ? <button type="button" onClick={() => onOpenNode(item.targetNodeId!)}>Open in Canvas</button> : <small>Historical record</small>}</li>)}</ol>
      {!activity.length ? <p>No activity matches this category.</p> : null}
      {activity.length ? <footer className="environment-activity-footer"><span role="status">Showing {visibleActivity.length} of {activity.length} events.</span>{visibleActivity.length < activity.length ? <button type="button" onClick={() => setActivityLimit(limit => Math.min(limit + ACTIVITY_PAGE_SIZE, activity.length))}>Show {Math.min(ACTIVITY_PAGE_SIZE, activity.length - visibleActivity.length)} more</button> : null}</footer> : null}
    </section> : null}
    </div>
  </NavigationDialog>
}

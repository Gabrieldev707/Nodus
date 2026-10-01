import type { StructuredRunHandle, StructuredRunSource } from '@nodus/orchestration'
import { useEffect, useMemo, useState } from 'react'

import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { ExecutorGlyph } from '../icons.js'
import { availableAiProfiles, executorChoices, type ExecutionCatalog, type PrimaryExecutorId } from './run-presentation.js'

export interface ExecuteWithSource {
  /** UI-only completion ownership; never part of the execution source sent to IPC. */
  readonly onStarted?: () => void
  readonly source: StructuredRunSource
  readonly instruction: string
  readonly label: string
}

export function ExecuteWithDialog({ projectId, request, onClose, onStarted }: {
  readonly projectId: string
  readonly request: ExecuteWithSource
  readonly onClose: () => void
  readonly onStarted: (handle: StructuredRunHandle) => void
}) {
  const [profiles, setProfiles] = useState<Awaited<ReturnType<NonNullable<Window['nodus']>['execution']['profiles']>>>([])
  const [catalog, setCatalog] = useState<ExecutionCatalog>([])
  const [executorId, setExecutorId] = useState<PrimaryExecutorId>('codex')
  const [profileId, setProfileId] = useState('')
  const [instruction, setInstruction] = useState(request.instruction)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const options = useMemo(() => availableAiProfiles(profiles, catalog), [profiles, catalog])
  const choices = useMemo(() => executorChoices(profiles, catalog), [profiles, catalog])
  const compatibleProfiles = options.filter(item => item.profile.executorId === executorId)
  const selected = options.find(item => item.profile.id === profileId)

  useEffect(() => {
    let active = true
    if (!window.nodus) return
    void Promise.all([window.nodus.execution.profiles(projectId), window.nodus.execution.catalog()]).then(([nextProfiles, nextCatalog]) => {
      if (!active) return
      setProfiles(nextProfiles); setCatalog(nextCatalog)
      const preferred = executorChoices(nextProfiles, nextCatalog).find(item => item.state === 'AVAILABLE')
      setExecutorId(preferred?.id ?? 'codex')
      setProfileId(preferred?.profileId ?? '')
    }).catch(cause => { if (active) setError(cause instanceof Error ? cause.message : 'Execution choices could not be loaded') })
    return () => { active = false }
  }, [projectId])

  const chooseExecutor = (value: PrimaryExecutorId) => {
    const choice = choices.find(item => item.id === value)
    setExecutorId(value); setProfileId(choice?.profileId ?? ''); setError(choice?.unavailableReason ?? null)
  }
  const start = async () => {
    if (!window.nodus || !profileId || !instruction.trim()) return
    setPending(true); setError(null)
    try {
      const preview = await window.nodus.execution.previewRun({ projectId, profileId, source: request.source, instruction })
      onStarted(await window.nodus.execution.startRun(projectId, preview.previewId)); onClose()
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Run could not be started') }
    finally { setPending(false) }
  }

  return <NavigationDialog title="Execute with..." onClose={() => { if (!pending) onClose() }}>
    <p className="run-launcher__source">Context source: <strong>{request.label}</strong></p>
    <div className="executor-card-grid" aria-label="Choose an executor">{choices.map(choice => <button aria-pressed={executorId === choice.id} className="executor-card" data-state={choice.state} disabled={pending} key={choice.id} onClick={() => chooseExecutor(choice.id)} type="button"><ExecutorGlyph executor={choice.id} size={24} /><strong>{choice.label}</strong><span>{choice.provider}</span>{choice.state === 'UNAVAILABLE' ? <small>Unavailable</small> : null}</button>)}</div>
    <label className="run-launcher__instruction">Instruction<textarea aria-label="Run instruction" disabled={pending || request.source.kind === 'HANDOFF'} value={instruction} onChange={event => setInstruction(event.target.value)} /></label>
    {selected ? <details className="run-launcher__advanced"><summary>Advanced</summary><label>Execution Profile<select aria-label="Run profile" disabled={pending} value={profileId} onChange={event => setProfileId(event.target.value)}>{compatibleProfiles.map(item => <option key={item.profile.id} value={item.profile.id}>{item.profile.name}</option>)}</select></label><dl className="run-launcher__summary"><div><dt>Model</dt><dd>{selected.profile.model ?? 'CLI default'}</dd></div><div><dt>Scope</dt><dd>Current project workspace</dd></div><div><dt>Permissions</dt><dd>{selected.profile.permissionMode ?? 'Profile default'}</dd></div></dl></details> : null}
    <button className="inspector-primary" disabled={pending || !profileId || !instruction.trim()} onClick={() => void start()} type="button">{pending ? 'Starting...' : `Run with ${choices.find(choice => choice.id === executorId)?.label ?? 'executor'}`}</button>
    {error ? <p className="inspector-error" role="alert">{error}</p> : null}
  </NavigationDialog>
}

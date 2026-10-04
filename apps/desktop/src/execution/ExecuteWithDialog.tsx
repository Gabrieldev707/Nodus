import type { StructuredRunHandle, StructuredRunSource, StructuredRunPreview } from '@nodus/orchestration'
import { useEffect, useMemo, useRef, useState } from 'react'

import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { PermissionRequests } from '../permissions/PermissionCenter.js'
import { ExecutorGlyph } from '../icons.js'
import { availableRunProfiles, executorChoices, type ExecutionCatalog, type PrimaryExecutorId } from './run-presentation.js'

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
  const [resumeRunId, setResumeRunId] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [preview, setPreview] = useState<StructuredRunPreview | null>(null)
  const starting = useRef(false)
  const options = useMemo(() => availableRunProfiles(profiles, catalog), [profiles, catalog])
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
    setPreview(null); setResumeRunId(''); setExecutorId(value); setProfileId(choice?.profileId ?? ''); setError(choice?.unavailableReason ?? null)
  }
  const prepare = async () => {
    if (!window.nodus || !profileId || !instruction.trim()) return
    setPending(true); setError(null)
    try {
      setPreview(await window.nodus.execution.previewRun({ projectId, profileId, source: request.source, instruction, ...(resumeRunId.trim() ? { resumeRunId: resumeRunId.trim() } : {}) }))
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Run could not be started') }
    finally { setPending(false) }
  }
  const start = async () => {
    if (!window.nodus || !preview || starting.current) return
    starting.current = true; setPending(true); setError(null)
    try { onStarted(await window.nodus.execution.startRun(projectId, preview.previewId)); onClose() }
    catch (cause) { setPreview(null); setError(cause instanceof Error ? cause.message : 'Run could not start; prepare a new preview') }
    finally { starting.current = false; setPending(false) }
  }

  return <NavigationDialog title="Execute with..." onClose={() => { if (!pending) onClose() }}>
    <p className="run-launcher__source">Context source: <strong>{request.label}</strong></p>
    <div className="executor-card-grid" aria-label="Choose an executor">{choices.map(choice => <button aria-pressed={executorId === choice.id} className="executor-card" data-state={choice.state} disabled={pending} key={choice.id} onClick={() => chooseExecutor(choice.id)} type="button"><ExecutorGlyph executor={choice.id} size={24} /><strong>{choice.label}</strong><span>{choice.provider}</span>{choice.state === 'UNAVAILABLE' ? <small>Unavailable</small> : null}</button>)}</div>
    <label className="run-launcher__instruction">Instruction<textarea aria-label="Run instruction" disabled={pending || request.source.kind === 'HANDOFF'} value={instruction} onChange={event => { setPreview(null); setInstruction(event.target.value) }} /></label>
    {executorId === 'codex' ? <details><summary>Official Codex continuation</summary><p>Leave empty for a NEW SESSION FROM COMPILED CONTEXT. To resume, enter the previous Nodus Run ID from Details. Nodus resolves its verified official thread UUID; the original project and Execution Profile must match.</p><label>Previous Nodus Run<input aria-label="Previous Nodus Run for official resume" disabled={pending} value={resumeRunId} onChange={event => { setPreview(null); setResumeRunId(event.target.value) }} /></label></details> : <p>Continuation uses a NEW SESSION FROM COMPILED CONTEXT. No official resume is invoked for this target.</p>}
    {preview ? <p role="status">{preview.continuation ? `Official Codex resume: ${preview.continuation.vendorSessionId}. Prior history retained by the vendor will also be available; the exact payload below is the newly compiled context only.` : executorId === 'codex' ? 'New official Codex session. The CLI persists its history for an explicit future resume.' : 'New session from compiled context.'} Execution deadline: 10 minutes.</p> : null}
    {selected ? <details className="run-launcher__advanced"><summary>Advanced</summary><label>Execution Profile<select aria-label="Run profile" disabled={pending} value={profileId} onChange={event => { setPreview(null); setProfileId(event.target.value) }}>{compatibleProfiles.map(item => <option key={item.profile.id} value={item.profile.id}>{item.profile.name}</option>)}</select></label><dl className="run-launcher__summary"><div><dt>Model</dt><dd>{selected.profile.model ?? 'CLI default'}</dd></div><div><dt>Scope</dt><dd>Current project workspace</dd></div><div><dt>Permissions</dt><dd>{selected.profile.permissionMode ?? 'Profile default'}</dd></div></dl></details> : null}
    {preview ? <section className="execution-preview" aria-label="Handoff Preview"><h3>Review before Run</h3><p>Target: {preview.executorLabel} · {preview.profileName}</p><p>Working directory: <code>{preview.scope.workspacePath}</code></p><p>Included: {preview.context.itemCount} items · {preview.context.bytes} bytes · {preview.context.estimatedTokens} estimated tokens</p><ul>{preview.snapshot.manifest.items.map(item => <li key={item.contextItemId}>{item.sourceType} · {item.pathOrUrl ?? item.sourceId} · {item.inclusionReason}</li>)}</ul><details><summary>Excluded context</summary><p>All other project files, conversations, provider history and private integration content are outside this snapshot. The executor still has the workspace access defined by the selected Profile.</p><ul>{preview.excluded.map((item, index) => <li key={index}>{item.label} · {item.reason}</li>)}</ul></details><details open><summary>Exact compiled payload</summary><pre tabIndex={0}>{preview.snapshot.serialization}</pre></details><details><summary>Manifest and integrity hash</summary><pre>{JSON.stringify(preview.snapshot.manifest, null, 2)}</pre></details><p>Instruction: {preview.instruction}</p><p>{executorId === 'shell' ? 'Terminal runs the instruction as a shell command. Context is provided through NODUS_HANDOFF_CONTEXT.' : 'The official executor receives this instruction and compiled context.'}</p><button type="button" disabled={pending} onClick={() => void start()}>{pending ? 'Starting...' : `Run with ${preview.executorLabel}`}</button><button type="button" disabled={pending} onClick={() => setPreview(null)}>Back</button></section> : <button className="inspector-primary" disabled={pending || !profileId || !instruction.trim()} onClick={() => void prepare()} type="button">{pending ? 'Preparing...' : 'Preview Handoff'}</button>}
    <button type="button" disabled={pending} onClick={onClose}>Cancel</button>
    {pending && preview ? <PermissionRequests projectId={projectId} compact /> : null}
    {error ? <p className="inspector-error" role="alert">{error}</p> : null}
  </NavigationDialog>
}

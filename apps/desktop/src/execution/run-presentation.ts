import type { ExecutionProfile } from '@nodus/domain'
import type { StructuredRunDetail } from '@nodus/orchestration'
import type { AdapterCapabilities, AvailabilityResult } from '@nodus/terminal-runtime'
import type { Command } from '../navigation/command-registry.js'

export type ExecutionCatalog = readonly Readonly<{ capabilities: AdapterCapabilities; availability: AvailabilityResult | null }>[]
export type RunAction = 'VIEW_DIFF' | 'OPEN_FILES' | 'OPEN_TERMINAL' | 'VIEW_LOG' | 'CONTINUE_IN_CONVERSATION' | 'STOP'
export type PrimaryExecutorId = 'codex' | 'claude' | 'shell' | 'api'
export interface ExecutorChoice {
  readonly id: PrimaryExecutorId
  readonly label: string
  readonly provider: string
  readonly state: 'AVAILABLE' | 'UNAVAILABLE' | 'CONFIGURE'
  readonly profileId: string | null
  readonly unavailableReason: string | null
}

const aiExecutors = new Set(['codex', 'claude', 'gemini'])

export function choosePrimaryProfile(profiles: readonly ExecutionProfile[], executorId: string): ExecutionProfile | null {
  const compatible = profiles.filter(profile => profile.executorId === executorId)
  return compatible.find(profile => profile.isDefault) ?? compatible[0] ?? null
}

export function executorChoices(profiles: readonly ExecutionProfile[], catalog: ExecutionCatalog): readonly ExecutorChoice[] {
  const adapters = new Map(catalog.map(item => [item.capabilities.adapterId, item]))
  const cliChoice = (id: 'codex' | 'claude' | 'shell', label: string, provider: string): ExecutorChoice => {
    const descriptor = adapters.get(id)
    const profile = choosePrimaryProfile(profiles, id)
    const available = Boolean(profile && descriptor && descriptor.availability?.available !== false)
    return {
      id, label, provider,
      state: available ? 'AVAILABLE' : 'UNAVAILABLE',
      profileId: available ? profile!.id : null,
      unavailableReason: available ? null : descriptor?.availability?.available === false ? descriptor.availability.reason ?? `${label} is unavailable` : profile ? `${label} adapter is unavailable` : `Configure a ${label} Execution Profile`,
    }
  }
  return [
    cliChoice('codex', 'Codex', 'OpenAI'),
    cliChoice('claude', 'Claude Code', 'Anthropic'),
    ...(profiles.some(profile => profile.executorId === 'shell') ? [cliChoice('shell', 'Terminal', 'Local shell')] : []),
    { id: 'api', label: 'API', provider: 'Configure provider', state: 'CONFIGURE', profileId: null, unavailableReason: 'Direct API execution is not configured. No provider request will be sent.' },
  ]
}

export function structuredRunCommand(enabled: () => boolean, run: () => void): Command {
  return { id: 'execution.run', title: 'Execute with...', scope: 'Project', description: 'Start a structured Codex, Claude Code, or Gemini CLI Run', aliases: ['run', 'codex', 'claude', 'gemini', 'ai cli'], enabled, run }
}

export function availableAiProfiles(profiles: readonly ExecutionProfile[], catalog: ExecutionCatalog) {
  const adapters = new Map(catalog.map(item => [item.capabilities.adapterId, item]))
  return profiles.flatMap(profile => {
    if (!aiExecutors.has(profile.executorId)) return []
    const descriptor = adapters.get(profile.executorId)
    if (!descriptor || descriptor.availability?.available === false) return []
    return [{ profile, label: descriptor.capabilities.label, capabilities: descriptor.capabilities }]
  })
}

export function availableRunProfiles(profiles: readonly ExecutionProfile[], catalog: ExecutionCatalog) {
  return [...availableAiProfiles(profiles, catalog), ...profiles.flatMap(profile => {
    const descriptor = catalog.find(item => item.capabilities.adapterId === 'shell')
    return profile.executorId === 'shell' && descriptor?.availability?.available ? [{ profile, label: 'Terminal', capabilities: descriptor.capabilities }] : []
  })]
}

const labels = {
  CREATED: 'Created', STARTING: 'Starting', RUNNING: 'Running', WAITING_FOR_INPUT: 'Waiting for input',
  COMPLETED: 'Completed', FAILED: 'Failed', INTERRUPTED: 'Interrupted',
} as const

function duration(ms: number): string {
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)} s`
  return `${Math.floor(ms / 60_000)} min ${Math.floor(ms % 60_000 / 1000)} s`
}

export function runPresentation(detail: StructuredRunDetail, currentTime = Date.now()) {
  const active = ['CREATED', 'STARTING', 'RUNNING', 'WAITING_FOR_INPUT'].includes(detail.run.status)
  const durationMs = detail.result?.durationMs ?? Math.max(0, currentTime - Date.parse(detail.run.startedAt ?? detail.run.createdAt))
  const durationLabel = duration(durationMs)
  const actions: RunAction[] = []
  if (detail.run.status === 'COMPLETED' && detail.actions.viewDiff) actions.push('VIEW_DIFF')
  if (detail.run.status === 'COMPLETED' && detail.actions.openFiles) actions.push('OPEN_FILES')
  if (detail.actions.openTerminal) actions.push('OPEN_TERMINAL')
  if (detail.actions.viewLog) actions.push('VIEW_LOG')
  if (detail.run.status === 'COMPLETED' && detail.actions.continueInConversation) actions.push('CONTINUE_IN_CONVERSATION')
  if (active) actions.push('STOP')
  const changedFiles = detail.result?.changedFiles.length ?? 0
  const fileMetric = `${changedFiles} ${changedFiles === 1 ? 'file' : 'files'} changed`
  const deterministicReason = ['failureReason', 'errorMessage'].map(key => detail.run.metadata[key]).find(value => typeof value === 'string' && value.trim())
  let headline = `${detail.executorLabel} ${labels[detail.run.status].toLowerCase()}`
  let reason: string | null = null
  let failureKind: 'EXIT_CODE' | 'DETERMINISTIC' | 'UNKNOWN' | 'INTERRUPTED' | null = null
  let metric = `${labels[detail.run.status]} · ${durationLabel}`
  if (detail.run.status === 'COMPLETED') {
    headline = `${detail.executorLabel} finished`
    metric = `${durationLabel} · ${fileMetric}`
  } else if (detail.run.status === 'FAILED') {
    headline = `${detail.executorLabel} failed`
    metric = `${durationLabel} · ${fileMetric}`
    if (typeof deterministicReason === 'string') { reason = deterministicReason; failureKind = 'DETERMINISTIC' }
    else if (detail.result?.exitCode !== null && detail.result?.exitCode !== undefined) { reason = `Process exited with code ${detail.result.exitCode}`; failureKind = 'EXIT_CODE' }
    else if (detail.run.exitCode !== null) { reason = `Process exited with code ${detail.run.exitCode}`; failureKind = 'EXIT_CODE' }
    else { reason = 'Execution failed'; failureKind = 'UNKNOWN' }
  } else if (detail.run.status === 'INTERRUPTED') {
    headline = `${detail.executorLabel} interrupted`
    metric = `${durationLabel} · ${fileMetric}`
    reason = 'Execution interrupted'; failureKind = 'INTERRUPTED'
  } else if (detail.run.status === 'RUNNING') {
    headline = `${detail.executorLabel} running`
  }
  return {
    status: detail.run.status,
    statusLabel: labels[detail.run.status],
    active,
    executor: detail.executorLabel,
    profile: detail.profileName ?? 'Profile unavailable',
    model: detail.run.executionConfig?.model ?? 'Provider default',
    duration: durationLabel,
    headline,
    reason,
    metric,
    failureKind,
    actions,
  } as const
}

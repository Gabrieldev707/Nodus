import { t, productLabel, plural, enumLabel } from '../i18n/i18n.js'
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
      unavailableReason: available ? null : descriptor?.availability?.available === false ? descriptor.availability.reason ?? `${label} is unavailable` : profile ? t("ui.value_adapter_is_unavailable_bbd863", { value0: label }) : t("ui.configure_a_value_execution_profile_25ade8", { value0: label }),
    }
  }
  return [
    cliChoice('codex', 'Codex', 'OpenAI'),
    cliChoice('claude', 'Claude Code', 'Anthropic'),
    ...(profiles.some(profile => profile.executorId === 'shell') ? [cliChoice('shell', 'Terminal', productLabel('Local shell'))] : []),
    { id: 'api', label: t("ui.api_c8e599"), provider: productLabel('Configure provider'), state: 'CONFIGURE', profileId: null, unavailableReason: t("labels.product_40") },
  ]
}

export function structuredRunCommand(enabled: () => boolean, run: () => void): Command {
  return { id: 'execution.run', title: t("ui.execute_with_661d5b"), scope: 'Project', description: t("ui.start_a_structured_codex_claude_code_or_gemini_cli_run_2dfde0"), aliases: ['run', 'codex', 'claude', 'gemini', 'ai cli'], enabled, run }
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
    return profile.executorId === 'shell' && descriptor?.availability?.available ? [{ profile, label: t("enum.TERMINAL"), capabilities: descriptor.capabilities }] : []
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
  const deadlineTimeout = detail.run.status === "FAILED" && (detail.run.metadata["terminationReason"] === "TIMEOUT" || detail.run.metadata["failureReason"] === "Execution timed out; adapter was stopped")
  const actions: RunAction[] = []
  if (!active && detail.actions.viewDiff) actions.push('VIEW_DIFF')
  if (!active && detail.actions.openFiles) actions.push('OPEN_FILES')
  if (detail.actions.openTerminal) actions.push('OPEN_TERMINAL')
  if (detail.actions.viewLog) actions.push('VIEW_LOG')
  if (!active && detail.actions.continueInConversation) actions.push('CONTINUE_IN_CONVERSATION')
  if (active) actions.push('STOP')
  const changedFiles = detail.result?.changedFiles.length ?? 0
  const fileMetric = changedFiles > 0 || detail.run.metadata['gitObservationAvailable'] === true ? plural('counts.filesChanged', changedFiles) : t('uc.changesUnreported')
  const deterministicReason = ['failureReason', 'errorMessage'].map(key => detail.run.metadata[key]).find(value => typeof value === 'string' && value.trim())
  let headline = `${detail.executorLabel} ${productLabel(labels[detail.run.status]).toLowerCase()}`
  let reason: string | null = null
  let failureKind: 'EXIT_CODE' | 'DETERMINISTIC' | 'UNKNOWN' | 'INTERRUPTED' | 'TIMEOUT' | null = null
  let metric = `${productLabel(labels[detail.run.status])} · ${durationLabel}`
  let blocked = false
  if (detail.run.status === 'COMPLETED') {
    headline = t('presentation.message_1', { executor: detail.executorLabel })
    metric = `${durationLabel} · ${fileMetric}`
    // The CLI exited cleanly but refused actions it could not ask about: that is a blocked Run, not a finished one.
    const denials = detail.run.metadata['permissionDenials'] as { count?: unknown; tools?: unknown } | undefined
    if (denials && typeof denials.count === 'number' && denials.count > 0) {
      blocked = true
      headline = t('presentation.blocked', { executor: detail.executorLabel })
      reason = t('presentation.blockedReason', { count: denials.count, tools: Array.isArray(denials.tools) ? denials.tools.join(', ') : '' })
    }
  } else if (detail.run.status === 'FAILED') {
    headline = t('presentation.message_2', { executor: detail.executorLabel })
    metric = `${durationLabel} · ${fileMetric}`
    if (typeof deterministicReason === 'string') { reason = deterministicReason; failureKind = 'DETERMINISTIC' }
    else if (detail.result?.exitCode !== null && detail.result?.exitCode !== undefined) { reason = t('presentation.message_5', { code: detail.result.exitCode }); failureKind = 'EXIT_CODE' }
    else if (detail.run.exitCode !== null) { reason = t('presentation.message_5', { code: detail.run.exitCode }); failureKind = 'EXIT_CODE' }
    else { reason = t('labels.product_35'); failureKind = 'UNKNOWN' }
  } else if (detail.run.status === 'INTERRUPTED') {
    headline = t('presentation.message_3', { executor: detail.executorLabel })
    metric = `${durationLabel} · ${fileMetric}`
    reason = t('labels.product_36'); failureKind = 'INTERRUPTED'
  } else if (detail.run.status === 'RUNNING') {
    headline = t('presentation.message_4', { executor: detail.executorLabel })
  }
  return {
    status: deadlineTimeout ? "TIMEOUT" : blocked ? 'BLOCKED' : detail.run.status,
    statusLabel: deadlineTimeout ? t("uc.timeout") : productLabel(labels[detail.run.status]),
    active,
    executor: detail.executorLabel,
    profile: detail.profileName ?? t('labels.product_37'),
    model: detail.run.adapterId === 'shell' ? t('uc.notApplicable') : detail.run.executionConfig?.model ?? t('uc.cliUnreported'),
    reasoning: detail.run.adapterId === 'shell' ? t('uc.notApplicable') : detail.run.executionConfig?.reasoningMode ? enumLabel(detail.run.executionConfig.reasoningMode) : t('uc.effortUnreported'),
    duration: durationLabel,
    headline: deadlineTimeout ? t("uc.executorTimeout", { executor: detail.executorLabel }) : headline,
    reason,
    metric,
    failureKind: deadlineTimeout ? "TIMEOUT" : failureKind,
    actions,
  } as const
}

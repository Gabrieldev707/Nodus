import type { ExecutionProfile } from '@nodus/domain'
import type { StructuredRunDetail } from '@nodus/orchestration'
import type { AdapterCapabilities, AvailabilityResult } from '@nodus/terminal-runtime'
import { describe, expect, it } from 'vitest'

import { availableAiProfiles, choosePrimaryProfile, executorChoices, runPresentation, type ExecutionCatalog } from './run-presentation.js'

const now = '2026-09-28T12:00:00.000Z'
const profile = (id: string, executorId: string): ExecutionProfile => ({ id, projectId: 'project', name: executorId, kind: 'CUSTOM', executorId, model: executorId === 'claude' ? 'sonnet' : null, reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: executorId === 'shell', version: 1, createdAt: now, updatedAt: now })
const capabilities = (adapterId: string, label: string): AdapterCapabilities => ({ adapterId, label, adapterVersion: '1', models: [], reasoningOptions: [], sandboxModes: [], permissionModes: [], supportsResume: false, supportsInteractiveInput: false, supportsModelSelection: true })

describe('structured Run presentation', () => {
  it('presents exactly Codex, Claude Code, and explicit API in the approved order', () => {
    const profiles = [
      profile('claude-custom', 'claude'),
      { ...profile('codex-custom', 'codex'), name: 'Custom Codex' },
      { ...profile('codex-default', 'codex'), name: 'Default Codex', isDefault: true },
      profile('gemini-profile', 'gemini'),
    ]
    const catalog = [
      { capabilities: capabilities('codex', 'Codex'), availability: { available: true } },
      { capabilities: capabilities('claude', 'Claude Code'), availability: { available: false, reason: 'Not installed' } },
      { capabilities: capabilities('gemini', 'Gemini CLI'), availability: { available: true } },
    ] satisfies ExecutionCatalog

    expect(executorChoices(profiles, catalog)).toEqual([
      expect.objectContaining({ id: 'codex', label: 'Codex', provider: 'OpenAI', state: 'AVAILABLE', profileId: 'codex-default', unavailableReason: null }),
      expect.objectContaining({ id: 'claude', label: 'Claude Code', provider: 'Anthropic', state: 'UNAVAILABLE', profileId: null }),
      expect.objectContaining({ id: 'api', label: 'API', provider: 'Configure provider', state: 'CONFIGURE', profileId: null }),
    ])
  })

  it('chooses the executor default profile then the first compatible profile deterministically', () => {
    const profiles = [
      { ...profile('codex-first', 'codex'), name: 'First' },
      { ...profile('codex-default', 'codex'), name: 'Default', isDefault: true },
      { ...profile('claude-first', 'claude'), name: 'Claude first' },
    ]

    expect(choosePrimaryProfile(profiles, 'codex')?.id).toBe('codex-default')
    expect(choosePrimaryProfile(profiles, 'claude')?.id).toBe('claude-first')
    expect(choosePrimaryProfile(profiles, 'api')).toBeNull()
  })

  it('offers only available implemented AI CLI profiles and never Terminal shell', () => {
    const profiles = [profile('shell-profile', 'shell'), profile('codex-profile', 'codex'), profile('claude-profile', 'claude'), profile('gemini-profile', 'gemini')]
    const catalog: readonly { capabilities: AdapterCapabilities; availability: AvailabilityResult | null }[] = [
      { capabilities: capabilities('shell', 'Shell'), availability: { available: true } },
      { capabilities: capabilities('codex', 'Codex'), availability: { available: true } },
      { capabilities: capabilities('claude', 'Claude Code'), availability: { available: false, reason: 'Not installed' } },
      { capabilities: capabilities('gemini', 'Gemini CLI'), availability: null },
    ]

    expect(availableAiProfiles(profiles, catalog).map(item => [item.profile.id, item.label])).toEqual([
      ['codex-profile', 'Codex'], ['gemini-profile', 'Gemini CLI'],
    ])
  })

  it('keeps canonical state and exposes only deterministic available actions', () => {
    const detail = {
      run: { id: 'run', projectId: 'project', terminalSessionId: 'terminal', handoffId: 'handoff', adapterId: 'claude', status: 'COMPLETED', startedAt: now, completedAt: now, exitCode: 0, logPath: 'terminal.log', metadata: {}, executionConfig: { profileId: 'profile', profileVersion: 2, executorId: 'claude', model: 'sonnet', reasoningMode: null, sandboxMode: null, permissionMode: null, adapterVersion: '1', capabilities: {}, capturedAt: now }, createdAt: now, updatedAt: now },
      result: { id: 'result', runId: 'run', status: 'COMPLETED', changedFiles: ['src/app.ts'], diffArtifact: 'diff.patch', testResults: null, durationMs: 1250, exitCode: 0, sourcesConsulted: [], artifacts: [], createdAt: now },
      profileName: 'Deep Work', executorLabel: 'Claude Code', context: { itemCount: 2, characters: 90, bytes: 90, estimatedTokens: 24, sourceTypes: ['FILE', 'USER_INSTRUCTION'] },
      actions: { viewDiff: true, viewLog: true, openTerminal: false, openFiles: true, continueInConversation: false },
    } satisfies StructuredRunDetail

    expect(runPresentation(detail, Date.parse(now) + 10_000)).toEqual(expect.objectContaining({
      status: 'COMPLETED', statusLabel: 'Completed', active: false, executor: 'Claude Code', profile: 'Deep Work', model: 'sonnet', duration: '1.3 s',
      actions: ['VIEW_DIFF', 'OPEN_FILES', 'VIEW_LOG'],
    }))
  })

  it('keeps observed files and result continuation available after failure', () => {
    const detail = {
      run: { id: 'run', projectId: 'project', terminalSessionId: 'terminal', handoffId: 'handoff', adapterId: 'codex', status: 'FAILED', startedAt: now, completedAt: now, exitCode: 1, logPath: 'terminal.log', metadata: {}, executionConfig: null, createdAt: now, updatedAt: now },
      result: { id: 'result', runId: 'run', status: 'FAILED', changedFiles: ['src/app.ts'], diffArtifact: 'diff.patch', testResults: null, durationMs: 1250, exitCode: 1, sourcesConsulted: [], artifacts: [], createdAt: now },
      profileName: 'Default', executorLabel: 'Codex', context: null,
      actions: { viewDiff: true, viewLog: true, openTerminal: true, openFiles: true, continueInConversation: true },
    } satisfies StructuredRunDetail

    expect(runPresentation(detail).actions).toEqual(['VIEW_DIFF', 'OPEN_FILES', 'OPEN_TERMINAL', 'VIEW_LOG', 'CONTINUE_IN_CONVERSATION'])
  })

  it.each([
    { status: 'RUNNING', exitCode: null, result: null, metadata: {}, headline: 'Codex running', reason: null, metric: 'Running · 10.0 s', failureKind: null },
    { status: 'COMPLETED', exitCode: 0, result: { status: 'COMPLETED', exitCode: 0, changedFiles: ['src/app.ts'], durationMs: 1250 }, metadata: {}, headline: 'Codex finished', reason: null, metric: '1.3 s · 1 file changed', failureKind: null },
    { status: 'FAILED', exitCode: 7, result: { status: 'FAILED', exitCode: 7, changedFiles: [], durationMs: 2500 }, metadata: {}, headline: 'Codex failed', reason: 'Process exited with code 7', metric: '2.5 s · File changes not observed; inspect the project files', failureKind: 'EXIT_CODE' },
    { status: 'FAILED', exitCode: null, result: { status: 'FAILED', exitCode: null, changedFiles: [], durationMs: 2500 }, metadata: {}, headline: 'Codex failed', reason: 'Execution failed', metric: '2.5 s · File changes not observed; inspect the project files', failureKind: 'UNKNOWN' },
    { status: 'FAILED', exitCode: null, result: { status: 'FAILED', exitCode: null, changedFiles: [], durationMs: 2500 }, metadata: { failureReason: 'Adapter timed out after 60 seconds' }, headline: 'Codex failed', reason: 'Adapter timed out after 60 seconds', metric: '2.5 s · File changes not observed; inspect the project files', failureKind: 'DETERMINISTIC' },
    { status: 'INTERRUPTED', exitCode: null, result: { status: 'INTERRUPTED', exitCode: null, changedFiles: [], durationMs: 500 }, metadata: {}, headline: 'Codex interrupted', reason: 'Execution interrupted', metric: '0.5 s · File changes not observed; inspect the project files', failureKind: 'INTERRUPTED' },
  ] as const)('derives primary hierarchy for $status without fabricating a reason', fixture => {
    const base = {
      run: { id: 'run', projectId: 'project', terminalSessionId: 'terminal', handoffId: 'handoff', adapterId: 'codex', status: fixture.status, startedAt: now, completedAt: fixture.status === 'RUNNING' ? null : now, exitCode: fixture.exitCode, logPath: 'terminal.log', metadata: fixture.metadata, executionConfig: null, createdAt: now, updatedAt: now },
      result: fixture.result ? { id: 'result', runId: 'run', diffArtifact: null, testResults: null, sourcesConsulted: [], artifacts: [], createdAt: now, ...fixture.result } : null,
      profileName: 'Default', executorLabel: 'Codex', context: null,
      actions: { viewDiff: false, viewLog: true, openTerminal: true, openFiles: false, continueInConversation: false },
    } satisfies StructuredRunDetail

    expect(runPresentation(base, Date.parse(now) + 10_000)).toEqual(expect.objectContaining({
      headline: fixture.headline, reason: fixture.reason, metric: fixture.metric, failureKind: fixture.failureKind,
    }))
  })

  it.each([
    [{ terminationReason: 'TIMEOUT', failureReason: 'Execution timed out; adapter was stopped' }, 'TIMEOUT'],
    [{ failureReason: 'Execution timed out; adapter was stopped' }, 'TIMEOUT'],
    [{ failureReason: 'Upstream connection timed out' }, 'FAILED'],
  ] as const)('distinguishes execution deadlines from provider failures without changing stored status', (metadata, displayStatus) => {
    const detail = {
      run: { id: 'r', projectId: 'p', terminalSessionId: 't', handoffId: null, adapterId: 'codex', status: 'FAILED', startedAt: now, completedAt: now, exitCode: null, logPath: 'run.log', metadata, executionConfig: null, createdAt: now, updatedAt: now },
      result: { id: 'result', runId: 'r', status: 'FAILED', changedFiles: ['existing.txt'], diffArtifact: null, testResults: null, durationMs: 600000, exitCode: null, sourcesConsulted: [], artifacts: [], createdAt: now },
      profileName: null, executorLabel: 'Codex', context: null, actions: { viewDiff: false, viewLog: true, openTerminal: false, openFiles: true, continueInConversation: true },
    } satisfies StructuredRunDetail
    expect(runPresentation(detail).status).toBe(displayStatus)
    expect(runPresentation(detail).reason).toBe(metadata.failureReason)
    expect(runPresentation(detail).actions).toEqual(['OPEN_FILES', 'VIEW_LOG', 'CONTINUE_IN_CONVERSATION'])
    expect(detail.run.status).toBe('FAILED')
  })
})

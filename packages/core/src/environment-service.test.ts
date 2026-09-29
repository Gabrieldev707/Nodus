import type { ActivityEvent, BrowserSession, ExecutableChecklistItem, ExecutionProfile, Note, Project, Run, RunResult, TerminalSession, UsageSnapshot } from '@nodus/domain'
import { describe, expect, it, vi } from 'vitest'

import { EnvironmentService } from './environment-service.js'

const projectId = '10000000-0000-4000-8000-000000000001'
const otherProjectId = '10000000-0000-4000-8000-000000000002'
const terminalId = '10000000-0000-4000-8000-000000000003'
const browserId = '10000000-0000-4000-8000-000000000004'
const nodeId = '10000000-0000-4000-8000-000000000005'
const now = '2026-09-10T12:00:00.000Z'
const project: Project = { id: projectId, name: 'Nodus', workspacePath: 'C:/work/nodus', repository: null, createdAt: now, updatedAt: now }
const terminal: TerminalSession = { id: terminalId, projectId, nodeId, status: 'ACTIVE', cwd: project.workspacePath, processId: 42, logPath: 'owned.log', createdAt: now, updatedAt: now }
const browser: BrowserSession = { id: browserId, projectId, nodeId, status: 'STOPPED', partition: 'owned', currentUrl: 'https://example.com', createdAt: now, updatedAt: now }
const activity: ActivityEvent[] = [{ id: '10000000-0000-4000-8000-000000000006', projectId, type: 'TERMINAL_SESSION_STATUS_CHANGED', summary: 'Terminal session active', entityType: 'TerminalSession', entityId: terminalId, metadata: {}, occurredAt: now }]
const usage: UsageSnapshot = { sampledAt: now, metricsAvailable: true, sessions: [
  { projectId, projectName: 'Nodus', sessionId: terminalId, kind: 'TERMINAL', state: 'ACTIVE', processId: 42, runtimeMs: 60_000, ramBytes: 1024, peakRamBytes: 2048, cpuPercent: 5 },
  { projectId: otherProjectId, projectName: 'Other', sessionId: '10000000-0000-4000-8000-000000000007', kind: 'TERMINAL', state: 'ACTIVE', processId: 99, runtimeMs: 1, ramBytes: 1, peakRamBytes: 1, cpuPercent: 1 },
], context: [], runs: [] }
const profileId = '10000000-0000-4000-8000-000000000008'
const noteId = '10000000-0000-4000-8000-000000000009'
const runId = '10000000-0000-4000-8000-000000000010'
const handoffId = '10000000-0000-4000-8000-000000000011'
const run: Run = { id: runId, projectId, terminalSessionId: terminalId, handoffId, adapterId: 'shell', status: 'COMPLETED', startedAt: now, completedAt: now, exitCode: 0, logPath: 'run.log', metadata: {}, executionConfig: { profileId, profileVersion: 1, executorId: 'shell', model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, adapterVersion: '1', capabilities: { supportsInteractiveInput: true }, capturedAt: now }, createdAt: now, updatedAt: now }
const result: RunResult = { id: '10000000-0000-4000-8000-000000000012', runId, status: 'COMPLETED', changedFiles: [], diffArtifact: null, testResults: null, durationMs: 1250, exitCode: 0, sourcesConsulted: [], artifacts: [], createdAt: now }
const note: Note = { id: noteId, projectId, nodeId, markdown: '- [x] Work', version: 1, createdAt: now, updatedAt: now }
const item: ExecutableChecklistItem = { id: '10000000-0000-4000-8000-000000000013', projectId, noteId, identityKey: 'Work\u00000', ordinal: 0, text: 'Work', status: 'DONE', active: true, runId, handoffId, lastReason: null, createdAt: now, updatedAt: now }

function service() {
  const interrupt = vi.fn(); const terminate = vi.fn(); const closeBrowser = vi.fn()
  const catalog = vi.fn(async () => [{ capabilities: { adapterId: 'shell', label: 'Shell', adapterVersion: '1', supportsInteractiveInput: true, supportsResume: false, supportsModelSelection: false, models: [], reasoningOptions: [], sandboxModes: [], permissionModes: [] }, availability: { available: true, status: 'AVAILABLE' as const, version: '1' } }])
  return { interrupt, terminate, closeBrowser, catalog, value: new EnvironmentService({
    platform: 'win32', shell: 'cmd.exe', getProject: id => id === projectId ? project : null,
    git: { projectInfo: vi.fn(async () => ({ available: true, root: 'C:/work/nodus', branch: 'main', revision: 'abc123', changedFiles: 3 })) },
    catalog,
    listProfiles: () => [{ id: profileId, projectId, name: 'Quick', kind: 'QUICK', isDefault: true, version: 1, executorId: 'shell', model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, createdAt: now, updatedAt: now } satisfies ExecutionProfile],
    listTerminals: id => id === projectId ? [terminal] : [], listBrowsers: id => id === projectId ? [browser] : [],
    listRuns: id => id === projectId ? [run] : [], listRunResults: id => id === projectId ? [result] : [],
    listChecklistItems: id => id === projectId ? [item] : [], getNote: id => id === noteId ? note : null,
    listRecentActivity: id => id === projectId ? activity : [], snapshotUsage: async () => usage,
    interruptTerminal: interrupt, stopTerminal: terminate, stopBrowser: closeBrowser,
    readTerminalLog: vi.fn(async () => ({ content: 'last lines', truncated: true, bytes: 70_000 })),
    activityTargetNodes: events => new Map(events.map(event => [event.id, nodeId])),
  }) }
}

describe('EV9 EnvironmentService', () => {
  it('returns complete scoped Activity without waiting for unrelated adapter discovery', () => {
    const { value, catalog } = service()
    expect(value.activity(projectId)).toEqual([expect.objectContaining({ id: activity[0]!.id, category: 'PROCESS', targetNodeId: nodeId })])
    expect(catalog).not.toHaveBeenCalled()
    expect(() => value.activity(otherProjectId)).toThrow('Project not found')
  })
  it('composes scoped truthful environment, process, activity and Usage data', async () => {
    const { value } = service(); const snapshot = await value.snapshot(projectId)
    expect(snapshot.project).toEqual({ id: projectId, name: 'Nodus', workspacePath: 'C:/work/nodus' })
    expect(snapshot.git).toMatchObject({ available: true, branch: 'main', changedFiles: 3 })
    expect(snapshot.processes).toEqual([
      expect.objectContaining({ sessionId: terminalId, kind: 'TERMINAL', nodeId, canOpenTerminal: true, canInterrupt: true, canStop: true, ramBytes: 1024, runIds: [runId] }),
      expect.objectContaining({ sessionId: browserId, kind: 'BROWSER', nodeId, canOpenTerminal: false, canInterrupt: false, canStop: false, ramBytes: null, runIds: [] }),
    ])
    expect(snapshot.runs).toEqual([expect.objectContaining({ id: runId, checklistItemId: item.id, noteId, targetNodeId: nodeId, executorId: 'shell', resultStatus: 'COMPLETED', durationMs: 1250, processState: 'ACTIVE', liveProcess: false })])
    expect(snapshot.activity).toEqual([expect.objectContaining({ category: 'PROCESS', targetNodeId: nodeId })])
    expect(snapshot.adapters[0]).toMatchObject({ id: 'shell', state: 'AVAILABLE' })
    expect(snapshot.profiles).toHaveLength(1)
  })

  it('revalidates project ownership and legal action state instead of accepting PIDs', async () => {
    const { value, interrupt, terminate, closeBrowser } = service()
    await value.interrupt(projectId, terminalId); await value.stop(projectId, terminalId)
    expect(interrupt).toHaveBeenCalledWith(terminalId); expect(terminate).toHaveBeenCalledWith(terminalId); expect(closeBrowser).not.toHaveBeenCalled()
    await expect(value.interrupt(projectId, browserId)).rejects.toThrow('does not support interruption')
    await expect(value.stop(otherProjectId, terminalId)).rejects.toThrow('Project not found')
    await expect(value.stop(projectId, '42')).rejects.toThrow('Managed process not found')
  })

  it('returns a bounded log only after terminal ownership validation', async () => {
    const { value } = service()
    await expect(value.log(projectId, terminalId)).resolves.toEqual({ sessionId: terminalId, content: 'last lines', truncated: true, bytes: 70_000 })
    await expect(value.log(projectId, browserId)).rejects.toThrow('Terminal session not found')
  })

  it('removes terminal control sequences from display text without changing byte evidence', async () => {
    const configured = service()
    const value = new EnvironmentService({
      platform: 'win32', shell: 'cmd.exe', getProject: id => id === projectId ? project : null,
      git: { projectInfo: async () => ({ available: false, root: null, branch: null, revision: null, changedFiles: 0 }) },
      catalog: async () => [], listProfiles: () => [], listTerminals: () => [terminal], listBrowsers: () => [],
      listRuns: () => [], listRunResults: () => [], listChecklistItems: () => [], getNote: () => null,
      listRecentActivity: () => [], snapshotUsage: async () => usage,
      interruptTerminal: configured.interrupt, stopTerminal: configured.terminate, stopBrowser: configured.closeBrowser,
      readTerminalLog: async () => ({ content: '\u001b[32mready\u001b[0m\r\nplain', truncated: false, bytes: 29 }),
    })

    await expect(value.log(projectId, terminalId)).resolves.toEqual({
      sessionId: terminalId, content: 'ready\r\nplain', truncated: false, bytes: 29,
    })
  })
})

import { open, realpath } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { stripVTControlCharacters } from 'node:util'

import type {
  ActivityCategory, ActivityEvent, BrowserSession, EnvironmentSnapshot, ExecutableChecklistItem, ExecutionProfile, ManagedProcessLog,
  Note, Project, ProjectGitInfo, Run, RunResult, TerminalSession, UsageSnapshot,
} from '@nodus/domain'

interface CatalogEntry {
  readonly capabilities: Readonly<{ adapterId: string; label: string; adapterVersion: string }>
  readonly availability: Readonly<{ available: boolean; status?: 'AVAILABLE' | 'UNAVAILABLE' | 'DEGRADED' | 'UNSUPPORTED_CAPABILITY'; version?: string; reason?: string }> | null
}

const LIVE_TERMINAL = new Set(['STARTING', 'ACTIVE', 'IDLE'])
const LIVE_BROWSER = new Set(['CREATED', 'ACTIVE', 'IDLE'])
const MAX_ACTIVITY = 1_000
const MAX_LOG_BYTES = 64 * 1024

function category(type: string): ActivityCategory {
  if (type.startsWith('BROWSER_')) return 'BROWSER'
  if (type.startsWith('RUN_') || type.startsWith('VALIDATION_') || type.startsWith('CHECKLIST_')) return 'EXECUTION'
  if (type.startsWith('HANDOFF_') || type.startsWith('SOURCE_') || type.startsWith('FILE_') || type.startsWith('NOTE_') || type.startsWith('DIAGRAM_')) return 'CONTEXT'
  if (type.startsWith('SESSION_') || type.startsWith('TERMINAL_')) return 'PROCESS'
  if (type.startsWith('RESOURCE_')) return 'RESOURCE'
  if (type.startsWith('NODE_') || type.startsWith('CONNECTION_')) return 'CANVAS'
  return 'PROJECT'
}

export async function readBoundedLog(path: string, root?: string): Promise<{ content: string; truncated: boolean; bytes: number }> {
  let safePath = resolve(path)
  if (root) {
    const [realRoot, realFile] = await Promise.all([realpath(root), realpath(safePath)])
    const location = relative(realRoot, realFile)
    if (location.startsWith('..') || resolve(realRoot, location) !== realFile) throw new Error('Terminal log is outside the managed log directory')
    safePath = realFile
  }
  const handle = await open(safePath, 'r')
  try {
    const stat = await handle.stat(); const start = Math.max(0, stat.size - MAX_LOG_BYTES); const length = stat.size - start
    const buffer = Buffer.alloc(length); await handle.read(buffer, 0, length, start)
    let content = buffer.toString('utf8')
    if (start > 0) { const boundary = content.indexOf('\n'); if (boundary >= 0) content = content.slice(boundary + 1) }
    return { content, truncated: start > 0, bytes: stat.size }
  } finally { await handle.close() }
}

export class EnvironmentService {
  constructor(private readonly dependencies: {
    readonly platform: NodeJS.Platform
    readonly shell: string
    readonly getProject: (id: string) => Project | null
    readonly git: { projectInfo(cwd: string): Promise<ProjectGitInfo> }
    readonly catalog: () => Promise<readonly CatalogEntry[]>
    readonly listProfiles: (projectId: string) => readonly ExecutionProfile[] | Promise<readonly ExecutionProfile[]>
    readonly listTerminals: (projectId: string) => readonly TerminalSession[]
    readonly listBrowsers: (projectId: string) => readonly BrowserSession[]
    readonly listRuns: (projectId: string) => readonly Run[]
    readonly listRunResults: (projectId: string) => readonly RunResult[]
    readonly listChecklistItems: (projectId: string) => readonly ExecutableChecklistItem[]
    readonly getNote: (noteId: string) => Note | null
    readonly listRecentActivity: (projectId: string, limit: number) => readonly ActivityEvent[]
    readonly snapshotUsage: () => Promise<UsageSnapshot>
    readonly interruptTerminal: (sessionId: string) => void | Promise<void>
    readonly stopTerminal: (sessionId: string) => void | Promise<void>
    readonly stopBrowser: (projectId: string, sessionId: string) => unknown | Promise<unknown>
    readonly readTerminalLog?: (path: string) => Promise<{ content: string; truncated: boolean; bytes: number }>
    readonly logRoot?: string
    readonly runLogRoot?: string
    readonly activityTargetNodes?: (events: readonly ActivityEvent[]) => ReadonlyMap<string, string>
  }) {}

  async snapshot(projectId: string): Promise<EnvironmentSnapshot> {
    const project = this.requireProject(projectId)
    const [git, catalog, profiles, usage] = await Promise.all([
      this.dependencies.git.projectInfo(project.workspacePath), this.dependencies.catalog(), this.dependencies.listProfiles(projectId), this.dependencies.snapshotUsage(),
    ])
    const metrics = new Map(usage.sessions.filter(item => item.projectId === projectId).map(item => [item.sessionId, item]))
    const terminals = this.dependencies.listTerminals(projectId)
    const browsers = this.dependencies.listBrowsers(projectId)
    const storedRuns = this.dependencies.listRuns(projectId)
    const resultsByRun = new Map(this.dependencies.listRunResults(projectId).map(result => [result.runId, result]))
    const checklistItems = this.dependencies.listChecklistItems(projectId)
    const checklistByRun = new Map(checklistItems.flatMap(item => item.runId ? [[item.runId, item] as const] : []))
    const checklistByHandoff = new Map(checklistItems.flatMap(item => item.handoffId ? [[item.handoffId, item] as const] : []))
    const runsBySession = new Map<string, Run[]>()
    for (const run of storedRuns) {
      const values = runsBySession.get(run.terminalSessionId) ?? []
      values.push(run); runsBySession.set(run.terminalSessionId, values)
    }
    const processes = [
      ...terminals.map(session => {
        const sample = metrics.get(session.id); const live = LIVE_TERMINAL.has(session.status)
        const runIds = (runsBySession.get(session.id) ?? []).sort((left, right) => left.createdAt.localeCompare(right.createdAt)).map(run => run.id)
        return { projectId, sessionId: session.id, nodeId: session.nodeId, kind: 'TERMINAL' as const, state: session.status,
          processId: sample?.processId ?? session.processId, runtimeMs: sample?.runtimeMs ?? null, ramBytes: sample?.ramBytes ?? null,
          peakRamBytes: sample?.peakRamBytes ?? null, cpuPercent: sample?.cpuPercent ?? null, createdAt: session.createdAt, updatedAt: session.updatedAt,
          canOpenTerminal: session.nodeId !== null, canInterrupt: live, canStop: live, logAvailable: session.logPath !== null || this.latestRunLog(projectId, session.id, storedRuns) !== null, runIds }
      }),
      ...browsers.map(session => {
        const sample = metrics.get(session.id); const live = LIVE_BROWSER.has(session.status)
        return { projectId, sessionId: session.id, nodeId: session.nodeId, kind: 'BROWSER' as const, state: session.status,
          processId: sample?.processId ?? null, runtimeMs: sample?.runtimeMs ?? null, ramBytes: sample?.ramBytes ?? null,
          peakRamBytes: sample?.peakRamBytes ?? null, cpuPercent: sample?.cpuPercent ?? null, createdAt: session.createdAt, updatedAt: session.updatedAt,
          canOpenTerminal: false, canInterrupt: false, canStop: live, logAvailable: false, runIds: [] }
      }),
    ].sort((left, right) => right.createdAt.localeCompare(left.createdAt) || left.sessionId.localeCompare(right.sessionId))
    const terminalsById = new Map(terminals.map(session => [session.id, session]))
    const runs = [...storedRuns].sort((left, right) => right.createdAt.localeCompare(left.createdAt) || left.id.localeCompare(right.id)).slice(0, 100).map(run => {
      const item = checklistByRun.get(run.id) ?? (run.handoffId ? checklistByHandoff.get(run.handoffId) : undefined)
      const note = item ? this.dependencies.getNote(item.noteId) : null
      const terminal = terminalsById.get(run.terminalSessionId)
      const result = resultsByRun.get(run.id)
      const activeRun = ['CREATED', 'STARTING', 'RUNNING', 'WAITING_FOR_INPUT'].includes(run.status)
      const computedDuration = run.startedAt && run.completedAt ? Math.max(0, Date.parse(run.completedAt) - Date.parse(run.startedAt)) : null
      return {
        id: run.id, handoffId: run.handoffId, terminalSessionId: run.terminalSessionId,
        checklistItemId: item?.id ?? null, noteId: item?.noteId ?? null, targetNodeId: note?.nodeId ?? null,
        status: run.status, executorId: run.executionConfig?.executorId ?? run.adapterId,
        executionConfig: run.executionConfig ?? null, processState: terminal?.status ?? null,
        liveProcess: activeRun && Boolean(terminal && LIVE_TERMINAL.has(terminal.status)),
        startedAt: run.startedAt, completedAt: run.completedAt, durationMs: result?.durationMs ?? computedDuration,
        exitCode: run.exitCode, resultStatus: result?.status ?? null,
      }
    })
    const activity = this.activity(projectId)
    return {
      sampledAt: usage.sampledAt,
      project: { id: project.id, name: project.name, workspacePath: project.workspacePath },
      platform: this.dependencies.platform, shell: this.dependencies.shell, git,
      adapters: catalog.map(({ capabilities, availability }) => ({ id: capabilities.adapterId, label: capabilities.label,
        version: availability?.version ?? capabilities.adapterVersion,
        state: availability?.status ?? (availability?.available ? 'AVAILABLE' : 'UNAVAILABLE'), reason: availability?.reason ?? null })),
      profiles, processes, runs, activity, metricsAvailable: usage.metricsAvailable,
    }
  }

  activity(projectId: string): EnvironmentSnapshot['activity'] {
    this.requireProject(projectId)
    const recentActivity = this.dependencies.listRecentActivity(projectId, MAX_ACTIVITY)
    const activityTargets = this.dependencies.activityTargetNodes?.(recentActivity) ?? new Map<string, string>()
    return recentActivity.map(event => ({ ...event, category: category(event.type), targetNodeId: activityTargets.get(event.id) ?? null }))
  }

  async interrupt(projectId: string, sessionId: string): Promise<void> {
    this.requireProject(projectId); const terminal = this.dependencies.listTerminals(projectId).find(item => item.id === sessionId)
    if (!terminal) {
      if (this.dependencies.listBrowsers(projectId).some(item => item.id === sessionId)) throw new Error('Browser process does not support interruption')
      throw new Error('Managed process not found in project')
    }
    if (!LIVE_TERMINAL.has(terminal.status)) throw new Error('Terminal process is not interruptible')
    await this.dependencies.interruptTerminal(sessionId)
  }

  async stop(projectId: string, sessionId: string): Promise<void> {
    this.requireProject(projectId); const terminal = this.dependencies.listTerminals(projectId).find(item => item.id === sessionId)
    if (terminal) {
      if (!LIVE_TERMINAL.has(terminal.status)) throw new Error('Terminal process is not stoppable')
      await this.dependencies.stopTerminal(sessionId); return
    }
    const browser = this.dependencies.listBrowsers(projectId).find(item => item.id === sessionId)
    if (!browser) throw new Error('Managed process not found in project')
    if (!LIVE_BROWSER.has(browser.status)) throw new Error('Browser process is not stoppable')
    await this.dependencies.stopBrowser(projectId, sessionId)
  }

  async log(projectId: string, sessionId: string): Promise<ManagedProcessLog> {
    this.requireProject(projectId); const terminal = this.dependencies.listTerminals(projectId).find(item => item.id === sessionId)
    if (!terminal) throw new Error('Terminal session not found in project')
    const path = terminal.logPath ?? this.latestRunLog(projectId, sessionId, this.dependencies.listRuns(projectId))
    if (!path) throw new Error('Terminal session log is unavailable')
    const root = terminal.logPath ? this.dependencies.logRoot : this.dependencies.runLogRoot ? join(this.dependencies.runLogRoot, projectId, 'runs') : undefined
    const result = this.dependencies.readTerminalLog ? await this.dependencies.readTerminalLog(path) : await readBoundedLog(path, root)
    return { sessionId, ...result, content: stripVTControlCharacters(result.content) }
  }

  private latestRunLog(projectId: string, sessionId: string, runs: readonly Run[]): string | null {
    return runs.filter(run => run.projectId === projectId && run.terminalSessionId === sessionId && run.logPath)
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt) || right.id.localeCompare(left.id))[0]?.logPath ?? null
  }

  private requireProject(projectId: string): Project {
    const project = this.dependencies.getProject(projectId); if (!project) throw new Error('Project not found')
    return project
  }
}

import { execFile, spawn } from 'node:child_process'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'

import type { AvailabilityResult, RunExecutionAdapter, RunExecutionEvent, RunExecutionInput } from './execution-adapter.js'
import type { Disposable } from './process-manager.js'

const executeFile = promisify(execFile)

export interface CodexAvailabilityResult extends AvailabilityResult { readonly version?: string }

export interface CodexLaunch {
  readonly file: string
  readonly argsPrefix: readonly string[]
}

export interface CliProcess {
  readonly pid: number
  onOutput(listener: (data: string) => void): Disposable
  onExit(listener: (event: { exitCode: number | null; signal: string | null }) => void): Disposable
  interrupt(): void
  terminate(): void
}

export interface CliProcessFactory {
  spawn(file: string, args: readonly string[], options: { cwd: string; env: Record<string, string> }): CliProcess
}

export interface CodexAdapterOptions {
  readonly detect?: () => Promise<{ version: string }>
  readonly resolveLaunch?: () => Promise<CodexLaunch>
  readonly processFactory?: CliProcessFactory
  readonly clock?: () => string
  readonly sandbox?: 'read-only' | 'workspace-write'
}

function environment(): Record<string, string> {
  return Object.fromEntries(Object.entries(process.env).filter((entry): entry is [string, string] => entry[1] !== undefined))
}

export async function resolveCodexLaunch(): Promise<CodexLaunch> {
  if (process.platform !== 'win32') return { file: 'codex', argsPrefix: [] }
  try {
    const native = await executeFile('where.exe', ['codex.exe'], { encoding: 'utf8', windowsHide: true, timeout: 5_000 })
    const file = native.stdout.split(/\r?\n/u).find(Boolean)
    if (file) return { file, argsPrefix: [] }
  } catch { /* Official npm distribution remains a supported fallback. */ }
  const located = await executeFile('where.exe', ['codex.cmd'], { encoding: 'utf8', windowsHide: true, timeout: 5_000 })
  const shim = located.stdout.split(/\r?\n/u).find(Boolean)
  if (!shim) throw new Error('Codex CLI shim was not found on PATH')
  return {
    file: 'node',
    argsPrefix: [join(dirname(shim), 'node_modules', '@openai', 'codex', 'bin', 'codex.js')],
  }
}

const nodeProcessFactory: CliProcessFactory = {
  spawn(file, args, options) {
    const child = spawn(file, [...args], {
      cwd: options.cwd,
      env: options.env,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    return {
      pid: child.pid ?? -1,
      onOutput(listener) {
        const stdout = (chunk: Buffer) => listener(chunk.toString('utf8'))
        const stderr = (chunk: Buffer) => listener(chunk.toString('utf8'))
        child.stdout.on('data', stdout)
        child.stderr.on('data', stderr)
        return { dispose() { child.stdout.off('data', stdout); child.stderr.off('data', stderr) } }
      },
      onExit(listener) {
        const handler = (exitCode: number | null, signal: NodeJS.Signals | null) => listener({ exitCode, signal })
        child.once('exit', handler)
        return { dispose() { child.off('exit', handler) } }
      },
      interrupt() { child.kill('SIGINT') },
      terminate() { child.kill() },
    }
  },
}

class CliEventQueue {
  private readonly values: Array<{ type: 'OUTPUT'; data: string } | { type: 'EXIT'; exitCode: number | null }> = []
  private readonly waiters: Array<() => void> = []
  push(value: { type: 'OUTPUT'; data: string } | { type: 'EXIT'; exitCode: number | null }): void {
    this.values.push(value)
    this.waiters.shift()?.()
  }
  async next() {
    while (this.values.length === 0) await new Promise<void>((resolve) => this.waiters.push(resolve))
    return this.values.shift()!
  }
}

export class CodexAdapter implements RunExecutionAdapter {
  readonly id = 'codex'
  private readonly clock: () => string
  private readonly sandbox: 'read-only' | 'workspace-write'
  private readonly processFactory: CliProcessFactory
  private readonly launchResolver: () => Promise<CodexLaunch>
  private readonly detectOverride: (() => Promise<{ version: string }>) | undefined
  private readonly runs = new Map<string, { sessionId: string; process: CliProcess }>()

  constructor(options: CodexAdapterOptions = {}) {
    this.clock = options.clock ?? (() => new Date().toISOString())
    this.sandbox = options.sandbox ?? 'workspace-write'
    this.processFactory = options.processFactory ?? nodeProcessFactory
    this.launchResolver = options.resolveLaunch ?? resolveCodexLaunch
    this.detectOverride = options.detect
  }

  getCapabilities() {
    return {
      adapterId: this.id, label: 'Codex', adapterVersion: '1', models: [], reasoningOptions: [],
      sandboxModes: ['read-only', 'workspace-write'], permissionModes: ['deny', 'ask'],
      supportsResume: false, supportsInteractiveInput: false, supportsModelSelection: true,
    } as const
  }

  async detectAvailability(): Promise<CodexAvailabilityResult> {
    try {
      const detected = this.detectOverride
        ? await this.detectOverride()
        : await this.detectInstalledVersion()
      return { available: true, status: 'AVAILABLE', version: detected.version, metadata: { officialAuthentication: 'preserved' } }
    } catch (error) {
      const timedOut = typeof error === 'object' && error !== null && 'killed' in error && error.killed === true
      return { available: false, status: timedOut ? 'DEGRADED' : 'UNAVAILABLE', reason: error instanceof Error ? error.message : 'Codex CLI detection failed' }
    }
  }

  async *execute(input: RunExecutionInput): AsyncIterable<RunExecutionEvent> {
    const launch = await this.launchResolver()
    const prompt = `${input.instruction}\n\nNodus immutable context snapshot: ${input.contextPath}\nUse that file as explicit supporting context.`
    const selection = input.config
    const sandbox = selection?.sandboxMode ?? this.sandbox
    if (selection && selection.executorId !== this.id) throw new Error(`Execution config does not target ${this.id}`)
    if (selection?.reasoningMode) throw new Error('Codex adapter does not expose reasoning selection in this contract')
    if (selection?.sandboxMode && !this.getCapabilities().sandboxModes.includes(selection.sandboxMode as 'read-only' | 'workspace-write')) throw new Error(`Unsupported Codex sandbox: ${selection.sandboxMode}`)
    if (selection?.permissionMode && !this.getCapabilities().permissionModes.includes(selection.permissionMode as 'deny' | 'ask')) throw new Error(`Unsupported Codex permission mode: ${selection.permissionMode}`)
    const args = [
      ...launch.argsPrefix,
      ...(selection?.permissionMode ? ['--ask-for-approval', selection.permissionMode === 'deny' ? 'never' : 'on-request'] : []),
      'exec', '--ephemeral', '--json', '--color', 'never',
      ...(selection?.model ? ['--model', selection.model] : []),
      '--sandbox', sandbox,
      '-C', input.cwd, prompt,
    ]
    const cli = this.processFactory.spawn(launch.file, args, { cwd: input.cwd, env: environment() })
    const sessionId = `codex-${cli.pid}`
    const queue = new CliEventQueue()
    const disposables = [
      cli.onOutput((data) => queue.push({ type: 'OUTPUT', data })),
      cli.onExit(({ exitCode }) => queue.push({ type: 'EXIT', exitCode })),
    ]
    this.runs.set(input.runId, { sessionId, process: cli })
    yield { type: 'DISPATCHED', sessionId, processId: cli.pid, occurredAt: this.clock() }
    try {
      while (true) {
        const event = await queue.next()
        if (event.type === 'OUTPUT') {
          yield { type: 'OUTPUT', sessionId, data: event.data, occurredAt: this.clock() }
        } else {
          yield { type: 'COMPLETED', sessionId, exitCode: event.exitCode, occurredAt: this.clock() }
          return
        }
      }
    } finally {
      for (const disposable of disposables) disposable.dispose()
      this.runs.delete(input.runId)
    }
  }

  async interruptRun(runId: string): Promise<void> { this.requireRun(runId).process.interrupt() }
  async stopRun(runId: string): Promise<void> { this.requireRun(runId).process.terminate() }
  getRunSession(runId: string): string | null { return this.runs.get(runId)?.sessionId ?? null }
  shutdown(): void { for (const run of this.runs.values()) run.process.terminate() }

  private requireRun(runId: string) {
    const run = this.runs.get(runId)
    if (!run) throw new Error(`Active Codex Run not found: ${runId}`)
    return run
  }

  private async detectInstalledVersion(): Promise<{ version: string }> {
    const launch = await this.launchResolver()
    const result = await executeFile(launch.file, [...launch.argsPrefix, '--version'], { encoding: 'utf8', windowsHide: true, timeout: 5_000 })
    return { version: result.stdout.trim() }
  }
}

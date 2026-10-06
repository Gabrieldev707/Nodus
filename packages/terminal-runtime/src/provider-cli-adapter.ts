import { execFile, spawn } from 'node:child_process'
import { access } from 'node:fs/promises'
import { extname } from 'node:path'
import { promisify } from 'node:util'

import type { AdapterCapabilities, AvailabilityResult, RunExecutionAdapter, RunExecutionEvent, RunExecutionInput } from './execution-adapter.js'
import type { CliProcess, CliProcessFactory, CodexLaunch } from './codex-adapter.js'

const executeFile = promisify(execFile)

const defaultFactory: CliProcessFactory = {
  spawn(file, args, options) {
    const child = spawn(file, [...args], { cwd: options.cwd, env: options.env, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] })
    return {
      pid: child.pid ?? -1,
      onOutput(listener) { const out = (value: Buffer) => listener(value.toString('utf8')); child.stdout.on('data', out); child.stderr.on('data', out); return { dispose: () => { child.stdout.off('data', out); child.stderr.off('data', out) } } },
      onExit(listener) { const done = (exitCode: number | null, signal: NodeJS.Signals | null) => listener({ exitCode, signal }); const failed = () => listener({ exitCode: null, signal: null }); child.once('error', failed); child.once('close', done); return { dispose: () => { child.off('close', done); child.off('error', failed) } } },
      interrupt() { child.kill('SIGINT') }, terminate() { child.kill() },
    }
  },
}

function environment(): Record<string, string> {
  return Object.fromEntries(Object.entries(process.env).filter((entry): entry is [string, string] => entry[1] !== undefined))
}

export async function locateProviderShim(command: string): Promise<string> {
  const located = await executeFile('where.exe', [`${command}.cmd`], { encoding: 'utf8', windowsHide: true, timeout: 5_000 }).catch((cause: unknown) => {
    // where.exe emits localized console bytes on absence; exit code 1 is the reliable fact.
    if (cause && typeof cause === 'object' && 'code' in cause && cause.code === 1) throw new Error(`${command} CLI shim was not found on PATH`, { cause })
    throw cause
  })
  const shim = located.stdout.split(/\r?\n/u).find(Boolean)
  if (!shim) throw new Error(`${command} CLI shim was not found on PATH`)
  return shim
}

export async function resolveProviderLaunch(command: string): Promise<CodexLaunch> {
  if (process.platform !== 'win32') return { file: command, argsPrefix: [] }
  const shim = await locateProviderShim(command)
  const powershellShim = `${shim.slice(0, -extname(shim).length)}.ps1`
  await access(powershellShim)
  return { file: 'powershell.exe', argsPrefix: ['-NoProfile', '-File', powershellShim] }
}

interface Options {
  readonly detect?: () => Promise<{ version: string }>
  readonly resolveLaunch?: () => Promise<CodexLaunch>
  readonly processFactory?: CliProcessFactory
  readonly clock?: () => string
}

class Queue {
  private readonly values: Array<{ type: 'OUTPUT'; data: string } | { type: 'EXIT'; exitCode: number | null }> = []
  private readonly waiters: Array<() => void> = []
  push(value: { type: 'OUTPUT'; data: string } | { type: 'EXIT'; exitCode: number | null }) { this.values.push(value); this.waiters.shift()?.() }
  async next() { while (!this.values.length) await new Promise<void>(resolve => this.waiters.push(resolve)); return this.values.shift()! }
}

export abstract class ProviderCliAdapter implements RunExecutionAdapter {
  private readonly processes = new Map<string, CliProcess>()
  protected readonly options: Options
  protected constructor(readonly id: string, options: Options) { this.options = options }
  abstract getCapabilities(): AdapterCapabilities
  protected abstract args(input: RunExecutionInput, prompt: string): readonly string[]

  async detectAvailability(): Promise<AvailabilityResult> {
    try {
      const detected = this.options.detect ? await this.options.detect() : await this.detectVersion()
      return { available: true, status: 'AVAILABLE', version: detected.version }
    } catch (error) {
      const timedOut = typeof error === 'object' && error !== null && 'killed' in error && error.killed === true
      return { available: false, status: timedOut ? 'DEGRADED' : 'UNAVAILABLE', reason: error instanceof Error ? error.message : `${this.id} detection failed` }
    }
  }

  async *execute(input: RunExecutionInput): AsyncIterable<RunExecutionEvent> {
    if (input.resumeSessionId) throw new Error(`${this.id} official resume is unqualified; start a new session from compiled context`)
    if (input.config && input.config.executorId !== this.id) throw new Error(`Execution config does not target ${this.id}`)
    const launch = await (this.options.resolveLaunch ?? (() => resolveProviderLaunch(this.id)))()
    const prompt = `${input.instruction}\n\nNodus immutable context snapshot: ${input.contextPath}\nUse that file as explicit supporting context.`
    const process = (this.options.processFactory ?? defaultFactory).spawn(launch.file, [...launch.argsPrefix, ...this.args(input, prompt)], { cwd: input.cwd, env: environment() })
    this.processes.set(input.runId, process)
    const queue = new Queue(); const disposables = [process.onOutput(data => queue.push({ type: 'OUTPUT', data })), process.onExit(({ exitCode }) => queue.push({ type: 'EXIT', exitCode }))]
    const clock = this.options.clock ?? (() => new Date().toISOString())
    yield { type: 'DISPATCHED', sessionId: `${this.id}-${process.pid}`, processId: process.pid, occurredAt: clock() }
    try {
      while (true) { const event = await queue.next(); if (event.type === 'OUTPUT') yield { type: 'OUTPUT', sessionId: `${this.id}-${process.pid}`, data: event.data, occurredAt: clock() }; else { yield { type: 'COMPLETED', sessionId: `${this.id}-${process.pid}`, exitCode: event.exitCode, occurredAt: clock() }; return } }
    } finally { disposables.forEach(item => item.dispose()); this.processes.delete(input.runId) }
  }
  async interruptRun(runId: string) { this.require(runId).interrupt() }
  async stopRun(runId: string) { this.require(runId).terminate() }
  shutdown() { for (const process of this.processes.values()) process.terminate() }
  private require(runId: string) { const process = this.processes.get(runId); if (!process) throw new Error(`Active ${this.id} Run not found: ${runId}`); return process }
  private async detectVersion() { const launch = await (this.options.resolveLaunch ?? (() => resolveProviderLaunch(this.id)))(); const result = await executeFile(launch.file, [...launch.argsPrefix, '--version'], { encoding: 'utf8', windowsHide: true, timeout: 15_000 }); return { version: result.stdout.trim() } }
}

export type ProviderCliAdapterOptions = Options

import { randomUUID } from 'node:crypto'
import { mkdirSync, statSync } from 'node:fs'
import { appendFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

import type { ResourceSample, TerminalSession, TerminalSessionStatus } from '@nodus/domain'
import { transitionTerminalSession } from '@nodus/domain'
import { spawn as spawnPty } from 'node-pty'

import type { AdapterEvent } from './execution-adapter.js'

export interface Disposable { dispose(): void }

export interface PtyProcess {
  readonly pid: number
  readonly process: string
  write(data: string): void
  resize(columns: number, rows: number): void
  kill(signal?: string): void
  pause(): void
  resume(): void
  onData(listener: (data: string) => void): Disposable
  onExit(listener: (event: { exitCode: number; signal?: number }) => void): Disposable
}

export interface PtySpawnOptions {
  readonly cwd: string
  readonly cols: number
  readonly rows: number
  readonly env: Record<string, string>
  readonly name: string
}

export interface PtyFactory {
  spawn(file: string, args: readonly string[], options: PtySpawnOptions): PtyProcess
}

export interface SpawnSessionInput {
  readonly projectId: string
  readonly cwd: string
  readonly nodeId?: string | null | undefined
  readonly columns?: number
  readonly rows?: number
}

export interface ProcessCommand {
  readonly file: string
  readonly args?: readonly string[]
}

export interface TerminalOutputEvent {
  readonly sessionId: string
  readonly sequence: number
  readonly data: string
  readonly occurredAt: string
}

export interface ProcessManagerOptions {
  readonly logRoot: string
  readonly maxScrollbackLines?: number
  readonly maxActiveSessions?: number
  readonly ptyFactory?: PtyFactory
  readonly createId?: () => string
  readonly clock?: () => string
  readonly shell?: string
  readonly shellArgs?: readonly string[]
  readonly onSessionChanged?: (session: TerminalSession) => void
  readonly onOutput?: (event: TerminalOutputEvent) => void
}

interface ManagedSession {
  session: TerminalSession
  readonly pty: PtyProcess
  readonly startedAtMs: number
  sequence: number
  scrollback: string
  pendingLogWrite: Promise<void>
  readonly outputListeners: Set<(event: TerminalOutputEvent) => void>
  readonly adapterListeners: Set<(event: AdapterEvent) => void>
  readonly disposables: Disposable[]
  readonly exitPromise: Promise<void>
  readonly resolveExit: () => void
}

class TerminalOutputStream implements AsyncIterable<TerminalOutputEvent>, AsyncIterator<TerminalOutputEvent> {
  private readonly queue: TerminalOutputEvent[] = []
  private readonly waiters: Array<(result: IteratorResult<TerminalOutputEvent>) => void> = []
  private closed = false

  private detach: () => void = () => {}

  setDetach(detach: () => void): void { this.detach = detach }

  push(event: TerminalOutputEvent): void {
    if (this.closed) return
    const waiter = this.waiters.shift()
    if (waiter) waiter({ done: false, value: event })
    else this.queue.push(event)
  }

  next(): Promise<IteratorResult<TerminalOutputEvent>> {
    const event = this.queue.shift()
    if (event) return Promise.resolve({ done: false, value: event })
    if (this.closed) return Promise.resolve({ done: true, value: undefined })
    return new Promise((resolve) => this.waiters.push(resolve))
  }

  finish(): void {
    this.closed = true
    const detach = this.detach; this.detach = () => {}; detach()
    for (const waiter of this.waiters.splice(0)) waiter({ done: true, value: undefined })
  }
  return(): Promise<IteratorResult<TerminalOutputEvent>> {
    this.queue.length = 0
    this.finish()
    return Promise.resolve({ done: true, value: undefined })
  }

  [Symbol.asyncIterator](): AsyncIterator<TerminalOutputEvent> { return this }
}

export class TerminalSessionNotFoundError extends Error {
  constructor(readonly sessionId: string) {
    super(`Terminal session not found: ${sessionId}`)
    this.name = 'TerminalSessionNotFoundError'
  }
}

export class TerminalCapacityError extends Error {
  constructor(readonly limit: number) {
    super(`Maximum active terminal sessions reached: ${limit}`)
    this.name = 'TerminalCapacityError'
  }
}

function environment(): Record<string, string> {
  return Object.fromEntries(Object.entries(process.env).filter((entry): entry is [string, string] => entry[1] !== undefined))
}

export function resolvePlatformShell(): { shell: string; args: readonly string[] } {
  if (process.platform === 'win32') {
    return { shell: process.env['ComSpec'] ?? 'cmd.exe', args: [] }
  }
  return { shell: process.env['SHELL'] ?? '/bin/sh', args: [] }
}

const nodePtyFactory: PtyFactory = {
  spawn(file, args, options) {
    return spawnPty(file, [...args], options)
  },
}

function boundedScrollback(current: string, addition: string, limit: number): string {
  let combined = (current + addition).slice(-1_048_576)
  if (combined.charCodeAt(0) >= 0xdc00 && combined.charCodeAt(0) <= 0xdfff) combined = combined.slice(1)
  const trailingNewline = combined.endsWith('\n')
  const segments = combined.split('\n')
  if (trailingNewline) segments.pop()
  const kept = segments.slice(-limit).join('\n')
  return trailingNewline ? `${kept}\n` : kept
}

export class ProcessManager {
  private readonly sessions = new Map<string, ManagedSession>()
  private readonly history = new Map<string, TerminalSession>()
  private readonly ptyFactory: PtyFactory
  private readonly createId: () => string
  private readonly clock: () => string
  private readonly maxScrollbackLines: number
  private readonly maxActiveSessions: number
  private readonly shell: string
  private readonly shellArgs: readonly string[]

  constructor(private readonly options: ProcessManagerOptions) {
    const platformShell = resolvePlatformShell()
    this.ptyFactory = options.ptyFactory ?? nodePtyFactory
    this.createId = options.createId ?? randomUUID
    this.clock = options.clock ?? (() => new Date().toISOString())
    this.maxScrollbackLines = options.maxScrollbackLines ?? 10_000
    this.maxActiveSessions = options.maxActiveSessions ?? 5
    this.shell = options.shell ?? platformShell.shell
    this.shellArgs = options.shellArgs ?? platformShell.args
  }

  getCapabilities(): Readonly<{ shell: string; platform: NodeJS.Platform; interactive: true; processSuspension: false }> {
    return { shell: this.shell, platform: process.platform, interactive: true, processSuspension: false }
  }

  spawn(input: SpawnSessionInput, command?: ProcessCommand): TerminalSession {
    if (this.sessions.size >= this.maxActiveSessions) throw new TerminalCapacityError(this.maxActiveSessions)
    const cwd = resolve(input.cwd)
    let directory: boolean
    try { directory = statSync(cwd).isDirectory() } catch { directory = false }
    if (!directory) throw new Error(`Project directory does not exist: ${cwd}`)

    const id = this.createId()
    const now = this.clock()
    mkdirSync(this.options.logRoot, { recursive: true })
    const logPath = join(this.options.logRoot, `${id}.terminal.log`)
    const pty = this.ptyFactory.spawn(command?.file ?? this.shell, command?.args ?? this.shellArgs, {
      cwd,
      cols: input.columns ?? 80,
      rows: input.rows ?? 24,
      env: environment(),
      name: 'xterm-256color',
    })
    const session: TerminalSession = {
      id,
      projectId: input.projectId,
      nodeId: input.nodeId ?? null,
      status: 'CREATED',
      cwd,
      processId: pty.pid,
      logPath,
      createdAt: now,
      updatedAt: now,
    }
    let resolveExit!: () => void
    const exitPromise = new Promise<void>((resolvePromise) => { resolveExit = resolvePromise })
    const managed: ManagedSession = {
      session,
      pty,
      startedAtMs: Date.now(),
      sequence: 0,
      scrollback: '',
      pendingLogWrite: Promise.resolve(),
      outputListeners: new Set(),
      adapterListeners: new Set(),
      disposables: [],
      exitPromise,
      resolveExit,
    }
    managed.disposables.push(pty.onData((data) => this.handleOutput(managed, data)))
    managed.disposables.push(pty.onExit((event) => this.handleExit(managed, event)))
    this.sessions.set(id, managed)
    this.history.set(id, session)
    this.options.onSessionChanged?.(session)
    this.setStatus(managed, 'STARTING')
    this.setStatus(managed, 'ACTIVE')
    return managed.session
  }

  write(sessionId: string, data: string): void { this.requireLive(sessionId).pty.write(data) }
  resize(sessionId: string, columns: number, rows: number): void {
    const managed = this.requireLive(sessionId)
    managed.pty.resize(columns, rows)
    // ConPTY repaints with absolute positions for this size; record it (as the xterm window-size report, which
    // terminals ignore) so a later replay of the scrollback or log can be laid out at the size it was drawn for.
    const marker = `[8;${rows};${columns}t`
    managed.scrollback = boundedScrollback(managed.scrollback, marker, this.maxScrollbackLines)
    if (managed.session.logPath) managed.pendingLogWrite = managed.pendingLogWrite.then(() => appendFile(managed.session.logPath!, marker))
  }
  interrupt(sessionId: string): void { this.requireLive(sessionId).pty.write('\u0003') }

  suspend(sessionId: string): void {
    this.requireLive(sessionId)
    throw new Error('Process suspension is unavailable; PTY output pause does not suspend the process')
  }

  resume(sessionId: string): void {
    this.requireLive(sessionId)
    throw new Error('Process suspension is unavailable; there is no suspended process to resume')
  }

  terminate(sessionId: string): void {
    const managed = this.requireLive(sessionId)
    this.setStatus(managed, 'STOPPING')
    managed.pty.kill()
  }

  observe(sessionId: string, listener: (event: TerminalOutputEvent) => void): () => void {
    const listeners = this.requireLive(sessionId).outputListeners
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  observeAdapter(sessionId: string, listener: (event: AdapterEvent) => void): () => void {
    const listeners = this.requireLive(sessionId).adapterListeners
    listeners.add(listener)
    return () => listeners.delete(listener)
  }

  outputStream(sessionId: string): AsyncIterable<TerminalOutputEvent> {
    const stream = new TerminalOutputStream()
    const detachOutput = this.observe(sessionId, (event) => stream.push(event))
    const detachExit = this.observeAdapter(sessionId, event => { if(event.type === 'EXIT') stream.finish() })
    stream.setDetach(() => { detachOutput(); detachExit() })
    return stream
  }

  getOutputSequence(sessionId: string): number { return this.requireKnown(sessionId).sequence }
  getScrollback(sessionId: string): string { return this.requireKnown(sessionId).scrollback }
  getStatus(sessionId: string): TerminalSessionStatus { return this.requireHistory(sessionId).status }
  getSession(sessionId: string): TerminalSession { return this.requireHistory(sessionId) }
  listLive(): TerminalSession[] { return [...this.sessions.values()].map(({ session }) => session) }

  async flush(sessionId: string): Promise<void> { await this.requireKnown(sessionId).pendingLogWrite }

  sampleResources(sessionId: string): ResourceSample {
    const managed = this.requireKnown(sessionId)
    return {
      id: this.createId(),
      projectId: managed.session.projectId,
      sessionId,
      processId: managed.session.processId,
      runtimeMs: Math.max(0, Date.now() - managed.startedAtMs),
      ramBytes: null,
      cpuPercent: null,
      sampledAt: this.clock(),
    }
  }

  async shutdown(): Promise<void> {
    const live = [...this.sessions.values()]
    for (const managed of live) {
      if (!this.sessions.has(managed.session.id)) continue
      if (managed.session.status !== 'STOPPING') {
        this.setStatus(managed, 'STOPPING')
        managed.pty.kill()
      }
      const exited = await Promise.race([
        managed.exitPromise.then(() => true),
        new Promise<false>((resolveTimeout) => setTimeout(() => resolveTimeout(false), 2_000)),
      ])
      await managed.pendingLogWrite
      if (!exited) {
        for (const disposable of managed.disposables) disposable.dispose()
        if (managed.session.status === 'STOPPING') this.setStatus(managed, 'ORPHANED')
      }
      this.sessions.delete(managed.session.id)
    }
  }

  private handleOutput(managed: ManagedSession, data: string): void {
    managed.sequence += 1
    managed.scrollback = boundedScrollback(managed.scrollback, data, this.maxScrollbackLines)
    managed.pendingLogWrite = managed.pendingLogWrite.then(() => appendFile(managed.session.logPath!, data))
    const event: TerminalOutputEvent = {
      sessionId: managed.session.id,
      sequence: managed.sequence,
      data,
      occurredAt: this.clock(),
    }
    for (const listener of managed.outputListeners) listener(event)
    for (const listener of managed.adapterListeners) listener({ type: 'OUTPUT', ...event })
    this.options.onOutput?.(event)
  }

  private handleExit(managed: ManagedSession, event: { exitCode: number; signal?: number }): void {
    const next: TerminalSessionStatus = managed.session.status === 'STOPPING' || event.exitCode === 0
      ? 'STOPPED'
      : 'FAILED'
    if (managed.session.status !== 'STOPPING' && next === 'STOPPED') this.setStatus(managed, 'STOPPING')
    this.setStatus(managed, next)
    const adapterEvent: AdapterEvent = {
      type: 'EXIT', sessionId: managed.session.id, exitCode: event.exitCode,
      ...(event.signal === undefined ? {} : { signal: event.signal }), occurredAt: this.clock(),
    }
    for (const listener of managed.adapterListeners) listener(adapterEvent)
    for (const disposable of managed.disposables) disposable.dispose()
    this.sessions.delete(managed.session.id)
    managed.resolveExit()
  }

  private setStatus(managed: ManagedSession, status: TerminalSessionStatus): void {
    const next = transitionTerminalSession(managed.session.status, status)
    managed.session = { ...managed.session, status: next, updatedAt: this.clock() }
    this.history.set(managed.session.id, managed.session)
    this.options.onSessionChanged?.(managed.session)
  }

  private requireLive(sessionId: string): ManagedSession {
    const managed = this.sessions.get(sessionId)
    if (!managed) throw new TerminalSessionNotFoundError(sessionId)
    return managed
  }

  private requireKnown(sessionId: string): ManagedSession {
    return this.requireLive(sessionId)
  }

  private requireHistory(sessionId: string): TerminalSession {
    const session = this.history.get(sessionId)
    if (!session) throw new TerminalSessionNotFoundError(sessionId)
    return session
  }
}

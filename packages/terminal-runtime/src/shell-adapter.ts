import type {
  AdapterEvent,
  AdapterInput,
  AvailabilityResult,
  ExecutionAdapter,
  RunExecutionAdapter,
  RunExecutionEvent,
  RunExecutionInput,
  SessionHandle,
  StartSessionInput,
} from './execution-adapter.js'
import type { ProcessManager } from './process-manager.js'

class AdapterEventStream implements AsyncIterable<AdapterEvent>, AsyncIterator<AdapterEvent> {
  private readonly queue: AdapterEvent[] = []
  private readonly waiters: Array<(result: IteratorResult<AdapterEvent>) => void> = []
  private closed = false

  private detach: () => void = () => {}

  setDetach(detach: () => void): void { this.detach = detach }

  push(event: AdapterEvent): void {
    const waiter = this.waiters.shift()
    if (waiter) waiter({ done: false, value: event })
    else this.queue.push(event)
    if (event.type === 'EXIT') this.close()
  }

  next(): Promise<IteratorResult<AdapterEvent>> {
    const event = this.queue.shift()
    if (event) return Promise.resolve({ done: false, value: event })
    if (this.closed) return Promise.resolve({ done: true, value: undefined })
    return new Promise((resolve) => this.waiters.push(resolve))
  }

  return(): Promise<IteratorResult<AdapterEvent>> { this.close(); return Promise.resolve({ done: true, value: undefined }) }
  [Symbol.asyncIterator](): AsyncIterator<AdapterEvent> { return this }

  private close(): void {
    if (this.closed) return
    this.closed = true
    this.detach()
    for (const waiter of this.waiters.splice(0)) waiter({ done: true, value: undefined })
  }
}

export function formatShellRunDispatch(
  instruction: string,
  contextPath: string,
  runId: string,
  platform: NodeJS.Platform = process.platform,
): string {
  const marker = `__NODUS_RUN_${runId}__`
  if (platform === 'win32') {
    return `set "NODUS_HANDOFF_CONTEXT=${contextPath}"\r\n${instruction}\r\necho ${marker}:%errorlevel%\r\n`
  }
  const escapedPath = contextPath.replaceAll("'", "'\\''")
  return `export NODUS_HANDOFF_CONTEXT='${escapedPath}'\n${instruction}\nprintf '${marker}:%s\\n' "$?"\n`
}

export class ShellAdapter implements ExecutionAdapter, RunExecutionAdapter {
  readonly id = 'shell'
  private readonly runSessions = new Map<string, string>()
  constructor(
    private readonly manager: ProcessManager,
    private readonly clock: () => string = () => new Date().toISOString(),
  ) {}

  getCapabilities() {
    return {
      adapterId: this.id, label: 'Shell', adapterVersion: '1', models: [], reasoningOptions: [], sandboxModes: [], permissionModes: [],
      supportsResume: false, supportsInteractiveInput: true, supportsModelSelection: false,
    } as const
  }

  async detectAvailability(): Promise<AvailabilityResult> {
    const capabilities = this.manager.getCapabilities()
    return { available: capabilities.shell.length > 0, status: capabilities.shell.length > 0 ? 'AVAILABLE' as const : 'UNAVAILABLE' as const, metadata: capabilities }
  }

  async startSession(input: StartSessionInput): Promise<SessionHandle> {
    const session = this.manager.spawn(input)
    return { sessionId: session.id }
  }

  async send(session: SessionHandle, input: AdapterInput): Promise<void> { this.manager.write(session.sessionId, input.text) }
  async interrupt(session: SessionHandle): Promise<void> { this.manager.interrupt(session.sessionId) }
  async stop(session: SessionHandle): Promise<void> { this.manager.terminate(session.sessionId) }

  observe(session: SessionHandle): AsyncIterable<AdapterEvent> {
    const stream = new AdapterEventStream()
    stream.setDetach(this.manager.observeAdapter(session.sessionId, (event) => stream.push(event)))
    return stream
  }

  async *execute(input: RunExecutionInput): AsyncIterable<RunExecutionEvent> {
    if (!input.terminalSessionId) throw new Error('Shell Run requires an existing terminal session')
    const sessionId = input.terminalSessionId
    const stream = this.observe({ sessionId })[Symbol.asyncIterator]()
    this.runSessions.set(input.runId, sessionId)
    await this.send({ sessionId }, {
      text: formatShellRunDispatch(input.instruction, input.contextPath, input.runId),
    })
    yield { type: 'DISPATCHED', sessionId, occurredAt: this.clock() }
    const escapedRunId = input.runId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const marker = new RegExp(`__NODUS_RUN_${escapedRunId}__:(-?\\d+)`)
    let markerBuffer = ''
    try {
      while (true) {
        const next = await stream.next()
        if (next.done) throw new Error(`Shell observation ended before completion: ${input.runId}`)
        const event = next.value
        if (event.type === 'EXIT') {
          yield { type: 'COMPLETED', sessionId, exitCode: event.exitCode, occurredAt: event.occurredAt }
          return
        }
        yield { type: 'OUTPUT', sessionId, data: event.data, occurredAt: event.occurredAt }
        markerBuffer = `${markerBuffer}${event.data}`.slice(-512)
        const match = marker.exec(markerBuffer)
        if (match?.[1] !== undefined) {
          yield { type: 'COMPLETED', sessionId, exitCode: Number(match[1]), occurredAt: event.occurredAt }
          return
        }
      }
    } finally {
      await stream.return?.()
      this.runSessions.delete(input.runId)
    }
  }

  async interruptRun(runId: string): Promise<void> {
    const sessionId = this.runSessions.get(runId)
    if (!sessionId) throw new Error(`Active Shell Run not found: ${runId}`)
    this.manager.interrupt(sessionId)
  }

  async stopRun(runId: string): Promise<void> {
    const sessionId = this.runSessions.get(runId)
    if (!sessionId) throw new Error(`Active Shell Run not found: ${runId}`)
    this.manager.terminate(sessionId)
  }
}

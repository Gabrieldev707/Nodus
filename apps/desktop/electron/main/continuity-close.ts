import { randomUUID } from 'node:crypto'

/** Closing is conditional on durable renderer drafts, never on a timer alone. */
export class ContinuityCloseGate {
  private pending: { id: string; promise: Promise<boolean>; resolve: (ok: boolean) => void; timer: ReturnType<typeof setTimeout> } | null = null
  constructor(private readonly send: (id: string) => void) {}
  request(): Promise<boolean> {
    if (this.pending) return this.pending.promise
    const id = randomUUID()
    let resolve!: (ok: boolean) => void
    const promise = new Promise<boolean>(done => { resolve = done })
    const timer = setTimeout(() => this.acknowledge(id, false), 10000)
    this.pending = { id, promise, resolve, timer }
    try { this.send(id) } catch { this.acknowledge(id, false) }
    return promise
  }
  acknowledge(id: string, ok: boolean): void {
    if (this.pending?.id !== id) return
    const pending = this.pending; this.pending = null
    clearTimeout(pending.timer); pending.resolve(ok)
  }
}

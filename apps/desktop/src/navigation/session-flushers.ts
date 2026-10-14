export class SessionFlushers {
  private readonly flushers = new Set<() => Promise<void>>()
  register(flush: () => Promise<void>) { this.flushers.add(flush); return () => { this.flushers.delete(flush) } }
  async drain() {
    // A render may replace registrations while an async write is in flight.
    // Capture this boundary and skip owners that unmounted; never revisit newly
    // registered callbacks indefinitely in the same live Set iterator.
    for (const flush of [...this.flushers]) if (this.flushers.has(flush)) await flush()
  }
}

export class SessionFlushers {
  private readonly flushers = new Set<() => Promise<void>>()
  register(flush: () => Promise<void>) { this.flushers.add(flush); return () => { this.flushers.delete(flush) } }
  async drain() { for (const flush of this.flushers) await flush() }
}

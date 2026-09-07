export class SessionMutations {
  private readonly pending = new Set<Promise<void>>()
  begin(): () => void {
    let resolve!: () => void
    const promise = new Promise<void>(done => { resolve = done })
    this.pending.add(promise)
    return () => { this.pending.delete(promise); resolve() }
  }
  async drain(): Promise<void> { while (this.pending.size) await Promise.all(this.pending) }
}
export function sessionBoundVisual<T>(id: string | null, current: () => string | null, read: () => T | null, write: (patch: Partial<T>) => void) {
  return { getVisual: () => id === current() ? read() : null, change: (patch: Partial<T>) => { if (id === current()) write(patch) } }
}

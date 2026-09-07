/** One serialized durability boundary, also registered with Session switch/close. */
export class CanvasAutosave {
  private revision = 0
  private persisted = 0
  private timer: ReturnType<typeof setTimeout> | null = null
  private pending: Promise<void> | null = null
  constructor(private readonly persist: (revision: number) => Promise<void>, private readonly delay = 350, private readonly onError: (error: unknown) => void = () => undefined) {}
  get dirty() { return this.revision !== this.persisted }
  changed() {
    this.revision++
    if (this.timer) clearTimeout(this.timer)
    this.timer = setTimeout(() => { void this.flush().catch(this.onError) }, this.delay)
  }
  flush(): Promise<void> {
    if (this.timer) { clearTimeout(this.timer); this.timer = null }
    if (this.pending) return this.pending
    this.pending = (async () => { while (this.dirty) { const revision = this.revision; await this.persist(revision); this.persisted = revision } })().finally(() => { this.pending = null })
    return this.pending
  }
  dispose() { if (this.timer) clearTimeout(this.timer) }
}

import { randomUUID } from 'node:crypto'
import { parseExecutableChecklist, transitionChecklistItem } from '@nodus/domain'
import type { ChecklistAdvancePolicy, ChecklistItemStatus, ExecutableChecklistItem, ExecutableNoteConfig } from '@nodus/domain'
import type { EventBus } from '@nodus/events'

export interface ExecutableNoteStore {
  getConfig(noteId: string): ExecutableNoteConfig | null
  saveConfig(config: ExecutableNoteConfig): ExecutableNoteConfig
  listItems(noteId: string, includeInactive?: boolean): ExecutableChecklistItem[]
  listRunning(projectId: string): ExecutableChecklistItem[]
  insertItem(item: ExecutableChecklistItem): void
  updateItem(item: ExecutableChecklistItem): ExecutableChecklistItem
}

export interface ExecuteChecklistResult {
  readonly runId: string
  readonly handoffId: string
  readonly success: boolean
  readonly reason?: string
}

export class ExecutableNoteService {
  private readonly createId: () => string
  private readonly clock: () => string
  constructor(private readonly dependencies: { readonly store: ExecutableNoteStore; readonly events?: EventBus; readonly createId?: () => string; readonly clock?: () => string }) {
    this.createId = dependencies.createId ?? randomUUID
    this.clock = dependencies.clock ?? (() => new Date().toISOString())
  }

  configure(projectId: string, noteId: string, enabled: boolean, profileId: string | null, advancePolicy: ChecklistAdvancePolicy): ExecutableNoteConfig {
    return this.dependencies.store.saveConfig({ projectId, noteId, enabled, profileId, advancePolicy, updatedAt: this.clock() })
  }

  reconcile(projectId: string, noteId: string, markdown: string): ExecutableChecklistItem[] {
    const now = this.clock()
    const existing = this.dependencies.store.listItems(noteId, true)
    const byIdentity = new Map(existing.map(item => [item.identityKey, item]))
    const active = new Set<string>()
    for (const [ordinal, parsed] of parseExecutableChecklist(markdown).entries()) {
      active.add(parsed.identityKey)
      const current = byIdentity.get(parsed.identityKey)
      if (current) {
        this.dependencies.store.updateItem({ ...current, ordinal, text: parsed.text, active: true, updatedAt: now })
      } else {
        this.dependencies.store.insertItem({ id: this.createId(), projectId, noteId, identityKey: parsed.identityKey,
          ordinal, text: parsed.text, status: parsed.checked ? 'DONE' : 'TODO', active: true,
          runId: null, handoffId: null, lastReason: null, createdAt: now, updatedAt: now })
      }
    }
    for (const item of existing) if (!active.has(item.identityKey) && item.active) this.dependencies.store.updateItem({ ...item, active: false, updatedAt: now })
    return this.dependencies.store.listItems(noteId)
  }

  transition(itemId: string, noteId: string, next: ChecklistItemStatus, reason: string | null = null): ExecutableChecklistItem {
    const item = this.requireItem(itemId, noteId)
    transitionChecklistItem(item.status, next)
    const updated = this.dependencies.store.updateItem({ ...item, status: next, lastReason: reason, updatedAt: this.clock() })
    if (next === 'SKIPPED') void this.dependencies.events?.publish({ type: 'CHECKLIST_ITEM_SKIPPED', occurredAt: updated.updatedAt, payload: { projectId: updated.projectId, noteId, itemId } })
    return updated
  }

  async execute(itemId: string, noteId: string, run: (item: ExecutableChecklistItem, profileId: string) => Promise<ExecuteChecklistResult>, expectedProfileId?: string): Promise<ExecutableChecklistItem[]> {
    const config = this.dependencies.store.getConfig(noteId)
    if (!config?.enabled || !config.profileId) throw new Error('Executable Note requires an explicit Execution Profile')
    if (expectedProfileId && config.profileId !== expectedProfileId) throw new Error('Execution configuration changed; preview again')
    let item = this.requireItem(itemId, noteId)
    if (item.status === 'BLOCKED' || item.status === 'SKIPPED') item = this.transition(item.id, noteId, 'TODO')
    item = this.transition(item.id, noteId, 'RUNNING')
    await this.dependencies.events?.publish({ type: 'CHECKLIST_ITEM_STARTED', occurredAt: item.updatedAt, payload: { projectId: item.projectId, noteId, itemId: item.id } })
    let result: ExecuteChecklistResult
    try { result = await run(item, config.profileId) }
    catch (error) { result = { runId: item.runId ?? '', handoffId: item.handoffId ?? '', success: false, reason: error instanceof Error ? error.message : String(error) } }
    item = this.dependencies.store.updateItem({ ...item, runId: result.runId, handoffId: result.handoffId,
      status: result.success ? 'DONE' : 'BLOCKED', lastReason: result.success ? null : result.reason ?? 'RUN_FAILED', updatedAt: this.clock() })
    const executed = [item]
    if (result.success) await this.dependencies.events?.publish({ type: 'CHECKLIST_ITEM_COMPLETED', occurredAt: item.updatedAt, payload: { projectId: item.projectId, noteId, itemId: item.id, runId: result.runId } })
    else await this.dependencies.events?.publish({ type: 'CHECKLIST_ITEM_BLOCKED', occurredAt: item.updatedAt, payload: { projectId: item.projectId, noteId, itemId: item.id, reason: item.lastReason ?? 'RUN_FAILED' } })
    if (result.success && config.advancePolicy === 'ON_SUCCESS') {
      const next = this.dependencies.store.listItems(noteId).find(candidate => candidate.ordinal > item.ordinal && candidate.status === 'TODO')
      if (next) executed.push(...await this.execute(next.id, noteId, run, expectedProfileId))
    }
    return executed
  }

  reconcileRestart(projectId: string): number {
    const running = this.dependencies.store.listRunning(projectId)
    for (const item of running) {
      const updatedAt = this.clock()
      this.dependencies.store.updateItem({ ...item, status: 'BLOCKED', lastReason: 'APP_RESTARTED_DURING_EXECUTION', updatedAt })
      void this.dependencies.events?.publish({ type: 'CHECKLIST_ITEM_BLOCKED', occurredAt: updatedAt, payload: { projectId, noteId: item.noteId, itemId: item.id, reason: 'APP_RESTARTED_DURING_EXECUTION' } })
    }
    return running.length
  }

  private requireItem(itemId: string, noteId: string) {
    const item = this.dependencies.store.listItems(noteId, true).find(candidate => candidate.id === itemId)
    if (!item) throw new Error(`Executable checklist item not found: ${itemId}`)
    return item
  }
}

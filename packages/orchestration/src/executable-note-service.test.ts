import { describe, expect, it } from 'vitest'
import { ExecutableNoteService } from './executable-note-service.js'
import type { ExecutableChecklistItem, ExecutableNoteConfig } from '@nodus/domain'

class Store {
  config: ExecutableNoteConfig | null = null
  items: ExecutableChecklistItem[] = []
  getConfig() { return this.config }
  saveConfig(value: ExecutableNoteConfig) { this.config = value; return value }
  listItems(_noteId: string, includeInactive = false) { return this.items.filter(item => includeInactive || item.active).sort((left, right) => left.ordinal - right.ordinal || left.id.localeCompare(right.id)) }
  listRunning(projectId: string) { return this.items.filter(item => item.projectId === projectId && item.status === 'RUNNING') }
  insertItem(item: ExecutableChecklistItem) { this.items.push(item) }
  updateItem(item: ExecutableChecklistItem) { this.items = this.items.map(value => value.id === item.id ? item : value); return item }
}

describe('EV8 ExecutableNoteService', () => {
  it('keeps stable identities across reorder and preserves removed items as inactive history', () => {
    const store = new Store()
    const service = new ExecutableNoteService({ store, createId: (() => { let id = 0; return () => `id-${++id}` })(), clock: () => '2026-09-10T12:00:00.000Z' })
    const first = service.reconcile('project', 'note', '- [ ] First\n- [ ] Second')
    const secondId = first[1]!.id
    const reordered = service.reconcile('project', 'note', '- [ ] Second\n- [ ] First')
    expect(reordered[0]!.id).toBe(secondId)
    service.reconcile('project', 'note', '- [ ] Second')
    expect(store.listItems('note', true).find(item => item.text === 'First')).toMatchObject({ active: false })
  })

  it('preserves edit and undo history without deriving an illegal transition from Markdown', () => {
    const store = new Store()
    const service = new ExecutableNoteService({ store, createId: (() => { let id = 0; return () => `id-${++id}` })(), clock: () => '2026-09-10T12:00:00.000Z' })
    const original = service.reconcile('project', 'note', '- [ ] Original')[0]!
    service.reconcile('project', 'note', '- [ ] Edited')
    expect(store.items.find(item => item.id === original.id)?.active).toBe(false)
    expect(service.reconcile('project', 'note', '- [ ] Original')[0]?.id).toBe(original.id)
    expect(store.items.find(item => item.text === 'Edited')?.active).toBe(false)
    expect(service.reconcile('project', 'note', '- [x] Original')[0]).toMatchObject({ id: original.id, status: 'TODO' })
  })

  it('blocks interrupted work on restart and never resumes it automatically', () => {
    const store = new Store()
    store.items.push({ id: 'run', noteId: 'note', projectId: 'project', identityKey: 'Work\u00001', ordinal: 0, text: 'Work', status: 'RUNNING', active: true, runId: 'old-run', handoffId: 'handoff', lastReason: null, createdAt: '2026-09-10T12:00:00.000Z', updatedAt: '2026-09-10T12:00:00.000Z' })
    const service = new ExecutableNoteService({ store, clock: () => '2026-09-10T12:01:00.000Z' })
    expect(service.reconcileRestart('project')).toBe(1)
    expect(store.items[0]).toMatchObject({ status: 'BLOCKED', lastReason: 'APP_RESTARTED_DURING_EXECUTION' })
  })

  it('advances only on deterministic success and stops with a first-class BLOCKED item', async () => {
    const store = new Store()
    const service = new ExecutableNoteService({ store, createId: (() => { let id = 0; return () => `item-${++id}` })(), clock: () => '2026-09-10T12:00:00.000Z' })
    const items = service.reconcile('project', 'note', '- [ ] One\n- [ ] Two\n- [ ] Three')
    service.configure('project', 'note', true, 'profile', 'ON_SUCCESS')
    let calls = 0
    const executed = await service.execute(items[0]!.id, 'note', async item => ({ runId: `run-${++calls}`, handoffId: `handoff-${calls}`, success: item.text !== 'Two', ...(item.text === 'Two' ? { reason: 'VALIDATION_FAILED' } : {}) }))
    expect(executed.map(item => item.status)).toEqual(['DONE', 'BLOCKED'])
    expect(store.items.find(item => item.text === 'Three')?.status).toBe('TODO')
  })

  it('keeps manual advance manual after success and supports explicit skip and restore', async () => {
    const store = new Store()
    const service = new ExecutableNoteService({ store, createId: (() => { let id = 0; return () => `item-${++id}` })(), clock: () => '2026-09-10T12:00:00.000Z' })
    const items = service.reconcile('project', 'note', '- [ ] One\n- [ ] Two')
    service.configure('project', 'note', true, 'profile', 'MANUAL')
    expect((await service.execute(items[0]!.id, 'note', async () => ({ runId: 'run', handoffId: 'handoff', success: true }))).length).toBe(1)
    expect(store.items.find(item => item.text === 'Two')?.status).toBe('TODO')
    expect(service.transition(items[1]!.id, 'note', 'SKIPPED').status).toBe('SKIPPED')
    expect(service.transition(items[1]!.id, 'note', 'TODO').status).toBe('TODO')
  })

  it('rejects a changed Profile after preview before entering RUNNING', async () => {
    const store = new Store()
    const service = new ExecutableNoteService({ store, createId: () => 'item', clock: () => '2026-09-10T12:00:00.000Z' })
    const item = service.reconcile('project', 'note', '- [ ] Confirmed work')[0]!
    service.configure('project', 'note', true, 'profile-after-preview', 'MANUAL')
    let called = false
    await expect(service.execute(item.id, 'note', async () => { called = true; return { runId: 'run', handoffId: 'handoff', success: true } }, 'profile-at-preview')).rejects.toThrow('Execution configuration changed; preview again')
    expect(called).toBe(false)
    expect(store.items[0]).toMatchObject({ status: 'TODO', runId: null, handoffId: null })
  })

  it('blocks on Handoff creation failure and does not invent work after the last item', async () => {
    const store = new Store()
    const service = new ExecutableNoteService({ store, createId: (() => { let id = 0; return () => `item-${++id}` })(), clock: () => '2026-09-10T12:00:00.000Z' })
    const [only] = service.reconcile('project', 'note', '- [ ] Only')
    service.configure('project', 'note', true, 'profile', 'ON_SUCCESS')
    const failed = await service.execute(only!.id, 'note', async () => { throw new Error('HANDOFF_FAILED') })
    expect(failed).toEqual([expect.objectContaining({ status: 'BLOCKED', lastReason: 'HANDOFF_FAILED' })])
    service.transition(only!.id, 'note', 'TODO')
    let calls = 0
    const completed = await service.execute(only!.id, 'note', async () => ({ runId: `run-${++calls}`, handoffId: 'handoff', success: true }))
    expect(completed).toEqual([expect.objectContaining({ status: 'DONE' })])
    expect(calls).toBe(1)
  })
})

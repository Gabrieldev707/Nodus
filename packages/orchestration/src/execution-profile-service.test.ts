import { describe, expect, it } from 'vitest'
import type { AdapterCapabilities, RunExecutionAdapter } from '@nodus/terminal-runtime'
import type { ExecutionProfile } from '@nodus/domain'
import { ExecutionProfileService } from './execution-profile-service.js'

const caps = (adapterId: string, patch: Partial<AdapterCapabilities> = {}): AdapterCapabilities => ({
  adapterId, label: adapterId, adapterVersion: 'test-1', models: [], reasoningOptions: [], sandboxModes: [], permissionModes: [],
  supportsResume: false, supportsInteractiveInput: false, supportsModelSelection: false, ...patch,
})
const adapter = (capabilities: AdapterCapabilities): RunExecutionAdapter => ({
  id: capabilities.adapterId, getCapabilities: () => capabilities,
  async *execute() {}, async interruptRun() {}, async stopRun() {}, shutdown() {},
})

class MemoryProfiles {
  rows: ExecutionProfile[] = []
  insert(row: ExecutionProfile) { this.rows.push(row) }
  insertDefault(row: ExecutionProfile) { this.clearDefault(row.projectId); this.insert(row) }
  update(row: ExecutionProfile, expectedVersion: number) { const index = this.rows.findIndex(item => item.id === row.id && item.version === expectedVersion); if (index < 0) throw new Error('version conflict'); this.rows[index] = row; return row }
  updateDefault(row: ExecutionProfile, expectedVersion: number) { const current = this.rows.find(item => item.id === row.id); if (!current || current.version !== expectedVersion) throw new Error('version conflict'); this.clearDefault(row.projectId); return this.update(row, expectedVersion) }
  list(projectId: string) { return this.rows.filter(item => item.projectId === projectId) }
  get(id: string) { return this.rows.find(item => item.id === id) ?? null }
  clearDefault(projectId: string) { this.rows = this.rows.map(item => item.projectId === projectId ? { ...item, isDefault: false } : item) }
  delete(id: string, projectId: string) { const before = this.rows.length; this.rows = this.rows.filter(item => item.id !== id || item.projectId !== projectId); return this.rows.length < before }
}

describe('EV8 ExecutionProfileService', () => {
  it('seeds Quick, Deep Work and Review and snapshots an exact adapter contract', async () => {
    const repository = new MemoryProfiles()
    const service = new ExecutionProfileService({ repository, adapters: [
      adapter(caps('shell', { supportsInteractiveInput: true })),
      adapter(caps('codex', { supportsModelSelection: true, sandboxModes: ['read-only'], permissionModes: ['deny', 'ask'] })),
    ], createId: (() => { let id = 0; return () => `00000000-0000-4000-8000-${String(++id).padStart(12, '0')}` })(), clock: () => '2026-09-10T12:00:00.000Z' })
    const profiles = await service.list('10000000-0000-4000-8000-000000000001')
    expect(profiles.map(item => item.name)).toEqual(['Quick', 'Deep Work', 'Review'])
    const snapshot = await service.snapshot(profiles[0]!.id)
    expect(snapshot).toMatchObject({ profileId: profiles[0]!.id, profileVersion: 1, executorId: 'shell', adapterVersion: 'test-1' })
  })

  it('rejects unsupported choices instead of silently selecting or weakening policy', async () => {
    const repository = new MemoryProfiles()
    const service = new ExecutionProfileService({ repository, adapters: [adapter(caps('shell'))] })
    await expect(service.save({ projectId: '10000000-0000-4000-8000-000000000001', name: 'Unsafe', kind: 'CUSTOM', executorId: 'shell', model: 'invented', reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: false, id: null, expectedVersion: null })).rejects.toThrow(/model/i)
  })

  it('caches capability detection for one epoch and detects again only after explicit invalidation', async () => {
    let detections = 0
    const shell = adapter(caps('shell')) as RunExecutionAdapter & { detectAvailability(): Promise<{ available: true; status: 'AVAILABLE'; version: string }> }
    shell.detectAvailability = async () => { detections += 1; return { available: true, status: 'AVAILABLE', version: `test-${detections}` } }
    const service = new ExecutionProfileService({ repository: new MemoryProfiles(), adapters: [shell] })
    expect((await service.catalog())[0]?.availability?.version).toBe('test-1')
    expect((await service.catalog())[0]?.availability?.version).toBe('test-1')
    expect(detections).toBe(1)
    service.invalidateCapabilities()
    expect((await service.catalog())[0]?.availability?.version).toBe('test-2')
    expect(detections).toBe(2)
  })

  it('does not clear the current default when an optimistic profile edit is stale', async () => {
    const repository = new MemoryProfiles()
    const service = new ExecutionProfileService({ repository, adapters: [adapter(caps('shell'))], createId: () => '00000000-0000-4000-8000-000000000001' })
    const current = await service.save({ projectId: '10000000-0000-4000-8000-000000000001', name: 'Current', kind: 'CUSTOM', executorId: 'shell', model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: true, id: null, expectedVersion: null })
    await expect(service.save({ ...current, name: 'Stale', expectedVersion: 0 })).rejects.toThrow(/version conflict/i)
    expect(repository.get(current.id)?.isDefault).toBe(true)
  })

  it('adds built-in presets even when a Custom profile was created before first list', async () => {
    const repository = new MemoryProfiles()
    const service = new ExecutionProfileService({ repository, adapters: [adapter(caps('shell'))], createId: (() => { let id = 0; return () => `00000000-0000-4000-8000-${String(++id).padStart(12, '0')}` })() })
    await service.save({ projectId: '10000000-0000-4000-8000-000000000001', name: 'First', kind: 'CUSTOM', executorId: 'shell', model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: true, id: null, expectedVersion: null })
    expect((await service.list('10000000-0000-4000-8000-000000000001')).map(profile => profile.kind).sort()).toEqual(['CUSTOM', 'DEEP_WORK', 'QUICK', 'REVIEW'])
  })

  it('edits and deletes Custom profiles while preserving snapshots and the Nodus policy ceiling', async () => {
    const repository = new MemoryProfiles()
    const service = new ExecutionProfileService({ repository, adapters: [adapter(caps('codex', { supportsModelSelection: true, sandboxModes: ['read-only', 'workspace-write'], permissionModes: ['deny', 'ask'] }))],
      permissionPolicy: () => ({ sandboxModes: ['read-only'], permissionModes: ['deny'] }),
      createId: () => '00000000-0000-4000-8000-000000000099', clock: () => '2026-09-10T12:00:00.000Z' })
    const created = await service.save({ projectId: '10000000-0000-4000-8000-000000000001', name: 'Custom', kind: 'CUSTOM', executorId: 'codex', model: 'm1', reasoningMode: null, sandboxMode: 'read-only', permissionMode: 'deny', isDefault: false, id: null, expectedVersion: null })
    const before = await service.snapshot(created.id)
    const edited = await service.save({ ...created, model: 'm2', expectedVersion: 1 })
    expect(before.model).toBe('m1')
    expect(edited).toMatchObject({ model: 'm2', version: 2 })
    await expect(service.save({ ...edited, sandboxMode: 'workspace-write', expectedVersion: 2 }).then(() => service.snapshot(created.id))).rejects.toThrow(/permission policy/i)
    service.delete(created.projectId, created.id)
    expect(repository.get(created.id)).toBeNull()
  })

  it('requires an atomic replacement before a default Profile can be demoted or deleted', async () => {
    const repository = new MemoryProfiles()
    const service = new ExecutionProfileService({ repository, adapters: [adapter(caps('shell'))], createId: (() => { let id = 0; return () => `00000000-0000-4000-8000-${String(++id).padStart(12, '0')}` })() })
    const current = await service.save({ projectId: '10000000-0000-4000-8000-000000000001', name: 'Default', kind: 'CUSTOM', executorId: 'shell', model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: true, id: null, expectedVersion: null })
    await expect(service.save({ ...current, isDefault: false, expectedVersion: current.version })).rejects.toThrow(/another default/i)
    expect(() => service.delete(current.projectId, current.id)).toThrow(/another default/i)
    expect(repository.get(current.id)?.isDefault).toBe(true)
  })
})

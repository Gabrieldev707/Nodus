import { randomUUID } from 'node:crypto'
import type { ExecutionProfile, RunExecutionConfigSnapshot, SaveExecutionProfileInput } from '@nodus/domain'
import type { AdapterCapabilities, AvailabilityResult, RunExecutionAdapter } from '@nodus/terminal-runtime'

export interface ExecutionProfileStore {
  insert(profile: ExecutionProfile): void
  insertDefault(profile: ExecutionProfile): void
  update(profile: ExecutionProfile, expectedVersion: number): ExecutionProfile
  updateDefault(profile: ExecutionProfile, expectedVersion: number): ExecutionProfile
  get(id: string): ExecutionProfile | null
  list(projectId: string): ExecutionProfile[]
  delete(id: string, projectId: string): boolean
}

export interface AdapterDescriptor {
  readonly adapter: RunExecutionAdapter
  readonly capabilities: AdapterCapabilities
  readonly availability: AvailabilityResult | null
}

export class ExecutionProfileService {
  private readonly adapters: ReadonlyMap<string, RunExecutionAdapter>
  private readonly createId: () => string
  private readonly clock: () => string
  private catalogCache: Promise<AdapterDescriptor[]> | null = null
  constructor(private readonly dependencies: {
    readonly repository: ExecutionProfileStore
    readonly adapters: readonly RunExecutionAdapter[]
    readonly createId?: () => string
    readonly clock?: () => string
    readonly permissionPolicy?: (projectId: string, executorId: string) => Readonly<{ sandboxModes?: readonly string[]; permissionModes?: readonly string[] }>
  }) {
    this.adapters = new Map(dependencies.adapters.map(adapter => [adapter.id, adapter]))
    this.createId = dependencies.createId ?? randomUUID
    this.clock = dependencies.clock ?? (() => new Date().toISOString())
  }

  async catalog(): Promise<AdapterDescriptor[]> {
    this.catalogCache ??= Promise.all([...this.adapters.values()].map(async adapter => ({
      adapter, capabilities: adapter.getCapabilities(),
      availability: 'detectAvailability' in adapter && typeof adapter.detectAvailability === 'function'
        ? await adapter.detectAvailability() : null,
    })))
    return this.catalogCache
  }
  invalidateCapabilities(): void { this.catalogCache = null }

  async list(projectId: string): Promise<ExecutionProfile[]> {
    this.seed(projectId)
    return this.dependencies.repository.list(projectId)
  }

  async save(input: SaveExecutionProfileInput): Promise<ExecutionProfile> {
    this.validate(input)
    const now = this.clock()
    if (!input.id) {
      const profile: ExecutionProfile = { ...input, id: this.createId(), version: 1, createdAt: now, updatedAt: now }
      if (input.isDefault) this.dependencies.repository.insertDefault(profile)
      else this.dependencies.repository.insert(profile)
      return profile
    }
    const current = this.dependencies.repository.get(input.id)
    if (!current || current.projectId !== input.projectId) throw new Error('Execution profile not found in project')
    if (input.expectedVersion !== current.version) throw new Error(`Execution profile version conflict: ${input.id}`)
    if (current.isDefault && !input.isDefault) throw new Error('Choose another default Execution Profile before removing the current default')
    const updated = { ...current, ...input, id: current.id, version: current.version + 1, updatedAt: now }
    return input.isDefault
      ? this.dependencies.repository.updateDefault(updated, current.version)
      : this.dependencies.repository.update(updated, current.version)
  }

  async snapshot(profileId: string): Promise<RunExecutionConfigSnapshot> {
    const profile = this.dependencies.repository.get(profileId)
    if (!profile) throw new Error(`Execution profile not found: ${profileId}`)
    this.validate(profile)
    const capabilities = this.requireAdapter(profile.executorId).getCapabilities()
    const policy = this.dependencies.permissionPolicy?.(profile.projectId, profile.executorId)
    if (profile.sandboxMode && policy?.sandboxModes && !policy.sandboxModes.includes(profile.sandboxMode)) throw new Error(`Sandbox mode denied by Nodus permission policy: ${profile.sandboxMode}`)
    if (profile.permissionMode && policy?.permissionModes && !policy.permissionModes.includes(profile.permissionMode)) throw new Error(`Permission mode denied by Nodus permission policy: ${profile.permissionMode}`)
    return { profileId: profile.id, profileVersion: profile.version, executorId: profile.executorId,
      model: profile.model, reasoningMode: profile.reasoningMode, sandboxMode: profile.sandboxMode,
      permissionMode: profile.permissionMode, adapterVersion: capabilities.adapterVersion,
      capabilities: { ...capabilities }, capturedAt: this.clock() }
  }

  delete(projectId: string, profileId: string): void {
    const profile = this.dependencies.repository.get(profileId)
    if (!profile || profile.projectId !== projectId) throw new Error('Execution profile not found in project')
    if (profile.kind !== 'CUSTOM') throw new Error('Built-in Execution Profiles cannot be deleted')
    if (profile.isDefault) throw new Error('Choose another default Execution Profile before deleting the current default')
    if (!this.dependencies.repository.delete(profileId, projectId)) throw new Error('Execution profile could not be deleted')
  }

  getAdapter(adapterId: string): RunExecutionAdapter { return this.requireAdapter(adapterId) }

  private validate(input: Pick<ExecutionProfile, 'executorId' | 'model' | 'reasoningMode' | 'sandboxMode' | 'permissionMode'>) {
    const caps = this.requireAdapter(input.executorId).getCapabilities()
    if (input.model && !caps.supportsModelSelection) throw new Error(`${caps.label} does not support model selection`)
    if (input.reasoningMode && !caps.reasoningOptions.includes(input.reasoningMode)) throw new Error(`Unsupported reasoning mode for ${caps.label}`)
    if (input.sandboxMode && !caps.sandboxModes.includes(input.sandboxMode)) throw new Error(`Unsupported sandbox mode for ${caps.label}`)
    if (input.permissionMode && !caps.permissionModes.includes(input.permissionMode)) throw new Error(`Unsupported permission mode for ${caps.label}`)
  }

  private requireAdapter(id: string): RunExecutionAdapter {
    const adapter = this.adapters.get(id)
    if (!adapter) throw new Error(`Execution adapter is not registered: ${id}`)
    return adapter
  }

  private seed(projectId: string) {
    const now = this.clock()
    const existing = this.dependencies.repository.list(projectId)
    const existingKinds = new Set(existing.map(profile => profile.kind))
    const hasDefault = existing.some(profile => profile.isDefault)
    const registered = [...this.adapters.values()]
    const quick = registered.find(adapter => adapter.getCapabilities().supportsInteractiveInput) ?? registered[0]
    const deep = registered.find(adapter => !adapter.getCapabilities().supportsInteractiveInput) ?? quick
    if (!quick || !deep) throw new Error('At least one Execution adapter must be registered')
    const reviewCapabilities = deep.getCapabilities()
    const definitions = [
      { name: 'Quick', kind: 'QUICK' as const, executorId: quick.id, sandboxMode: null, permissionMode: null, isDefault: !hasDefault },
      { name: 'Deep Work', kind: 'DEEP_WORK' as const, executorId: deep.id, sandboxMode: null, permissionMode: null, isDefault: false },
      { name: 'Review', kind: 'REVIEW' as const, executorId: deep.id, sandboxMode: reviewCapabilities.sandboxModes.includes('read-only') ? 'read-only' : null, permissionMode: reviewCapabilities.permissionModes.includes('deny') ? 'deny' : null, isDefault: false },
    ]
    for (const definition of definitions) if (!existingKinds.has(definition.kind)) this.dependencies.repository.insert({
      ...definition, id: this.createId(), projectId, model: null, reasoningMode: null,
      version: 1, createdAt: now, updatedAt: now,
    })
  }
}

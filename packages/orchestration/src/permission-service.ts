import { randomUUID } from 'node:crypto'

import {
  permissionIntentKey,
  permissionIntentSchema,
  resolvePermissionInputSchema,
  savePermissionRuleInputSchema,
  type PermissionDecision,
  type PermissionIntent,
  type PermissionRequest,
  type PermissionRule,
  type PermissionScope,
  type ResolvePermissionInput,
  type SavePermissionRuleInput,
} from '@nodus/domain'
import type { EventBus } from '@nodus/events'
import type { PermissionRequestRepository, PermissionRuleRepository } from '@nodus/persistence'

export class PermissionDeniedError extends Error {
  constructor(readonly capability: string, readonly resource: string) {
    super(`Permission denied for ${capability}: ${resource}`)
    this.name = 'PermissionDeniedError'
  }
}

export interface PermissionEvaluation {
  readonly decision: PermissionDecision
  readonly source: 'RULE' | 'DEFAULT'
  readonly rule: PermissionRule | null
}

interface Waiter { readonly resolve: () => void; readonly reject: (error: Error) => void }

const askByDefault = new Set([
  'BROWSER_DOWNLOAD', 'BROWSER_UPLOAD', 'GIT_WRITE', 'GIT_PUSH', 'OUTSIDE_WORKSPACE_ACCESS', 'EXTERNAL_INTEGRATION_ACTION',
])

function localNetworkResource(resource: string): boolean {
  try {
    const url = new URL(resource)
    return ['localhost', '127.0.0.1', '::1'].includes(url.hostname)
  } catch { return false }
}

export class PermissionService {
  private readonly waiters = new Map<string, Waiter[]>()
  private readonly clock: () => string
  private readonly createId: () => string

  constructor(private readonly d: {
    readonly requests: PermissionRequestRepository
    readonly rules: PermissionRuleRepository
    readonly events: EventBus
    readonly clock?: () => string
    readonly createId?: () => string
  }) {
    this.clock = d.clock ?? (() => new Date().toISOString())
    this.createId = d.createId ?? randomUUID
  }

  snapshot(projectId?: string): { readonly pending: PermissionRequest[]; readonly recent: PermissionRequest[]; readonly rules: PermissionRule[] } {
    return { pending: this.d.requests.pending(projectId), recent: this.d.requests.recent(projectId), rules: this.d.rules.list() }
  }

  evaluate(input: PermissionIntent): PermissionEvaluation {
    const intent = permissionIntentSchema.parse(input)
    const scopes: Array<readonly [PermissionScope, string | null]> = [
      ['RUN', intent.runId], ['NODE', intent.nodeId], ['SESSION', intent.workSessionId], ['PROJECT', intent.projectId], ['GLOBAL', null],
    ]
    const rules = this.d.rules.list().filter(rule => rule.capability === intent.capability)
    for (const [scope, id] of scopes) {
      if (scope !== 'GLOBAL' && !id) continue
      const rule = rules.find(candidate => candidate.scope === scope && candidate.scopeId === id)
      if (rule) return { decision: rule.decision, source: 'RULE', rule }
    }
    if (intent.capability === 'GIT_DESTRUCTIVE') return { decision: 'DENY', source: 'DEFAULT', rule: null }
    if (intent.capability === 'NETWORK_ACCESS') return { decision: localNetworkResource(intent.resource) ? 'ALLOW' : 'ASK', source: 'DEFAULT', rule: null }
    return { decision: askByDefault.has(intent.capability) ? 'ASK' : 'ALLOW', source: 'DEFAULT', rule: null }
  }

  saveRule(input: SavePermissionRuleInput): PermissionRule {
    const value = savePermissionRuleInputSchema.parse(input)
    const existing = this.d.rules.list().find(rule => rule.capability === value.capability && rule.scope === value.scope && rule.scopeId === value.scopeId)
    const at = this.clock()
    return this.d.rules.upsert({ ...value, id: this.createId(), createdAt: existing?.createdAt ?? at, updatedAt: at })
  }

  removeRule(id: string): boolean { return this.d.rules.remove(id) }

  async authorize(input: PermissionIntent): Promise<void> {
    const intent = permissionIntentSchema.parse(input)
    const evaluation = this.evaluate(intent)
    if (evaluation.decision === 'ALLOW') return
    if (evaluation.decision === 'DENY') throw new PermissionDeniedError(intent.capability, intent.resource)
    const intentKey = permissionIntentKey(intent)
    let request = this.d.requests.findPending(intentKey)
    let created = false
    if (!request) {
      request = this.d.requests.insert({
        id: this.createId(), projectId: intent.projectId, runId: intent.runId, sessionId: intent.terminalSessionId,
        workSessionId: intent.workSessionId, nodeId: intent.nodeId, capability: intent.capability,
        resource: intent.resource, action: intent.action, reason: intent.reason, intentKey,
        status: 'PENDING', decisionScope: null, resolvedByRuleId: null, createdAt: this.clock(), resolvedAt: null,
      })
      created = true
    }
    const waiting = new Promise<void>((resolve, reject) => {
      this.waiters.set(request!.id, [...(this.waiters.get(request!.id) ?? []), { resolve, reject }])
    })
    // Register the waiter before publishing the request. A UI can resolve a
    // freshly persisted prompt while event subscribers are still running.
    if (created) await this.d.events.publish({ type: 'PERMISSION_REQUESTED', occurredAt: request.createdAt, payload: { projectId: request.projectId, permissionRequestId: request.id } })
    return waiting
  }

  async resolve(input: ResolvePermissionInput): Promise<PermissionRequest> {
    const value = resolvePermissionInputSchema.parse(input)
    const request = this.d.requests.get(value.requestId)
    if (!request) throw new Error('Permission request not found')
    if (request.status !== 'PENDING') throw new Error('Permission request is no longer pending')
    let rule: PermissionRule | null = null
    if (value.persistScope) {
      const scopeId = this.scopeId(request, value.persistScope)
      rule = this.saveRule({ capability: request.capability, decision: value.decision, scope: value.persistScope, scopeId })
    }
    const at = this.clock()
    const resolved = this.d.requests.resolve(request.id, value.decision === 'ALLOW' ? 'GRANTED' : 'DENIED', value.persistScope, rule?.id ?? null, at)
    await this.d.events.publish({
      type: value.decision === 'ALLOW' ? 'PERMISSION_GRANTED' : 'PERMISSION_DENIED', occurredAt: at,
      payload: { projectId: request.projectId, permissionRequestId: request.id },
    })
    const waiters = this.waiters.get(request.id) ?? []
    this.waiters.delete(request.id)
    if (value.decision === 'ALLOW') for (const waiter of waiters) waiter.resolve()
    else for (const waiter of waiters) waiter.reject(new PermissionDeniedError(request.capability, request.resource))
    return resolved
  }

  expirePending(at = this.clock()): number {
    const count = this.d.requests.expirePending(at)
    for (const waiters of this.waiters.values()) for (const waiter of waiters) waiter.reject(new Error('Permission request expired during recovery'))
    this.waiters.clear()
    return count
  }

  private scopeId(request: PermissionRequest, scope: PermissionScope): string | null {
    if (scope === 'GLOBAL') return null
    const id = scope === 'PROJECT' ? request.projectId : scope === 'SESSION' ? request.workSessionId : scope === 'NODE' ? request.nodeId : request.runId
    if (!id) throw new Error(`Permission request has no ${scope.toLowerCase()} context to persist`)
    return id
  }
}

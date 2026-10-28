import type { PermissionRequest, PermissionRule, PermissionScope, PermissionStatus, RecoverySnapshot, RecoverySummary } from '@nodus/domain'
import { permissionRuleSchema, recoverySummarySchema } from '@nodus/domain'
import { and, asc, desc, eq } from 'drizzle-orm'

import type { NodusOrm } from './database.js'
import { permissionRequests, permissionRules, recoveryState } from './schema.js'

const scopeKey = (rule: Pick<PermissionRule, 'scope' | 'scopeId'>) => rule.scope === 'GLOBAL' ? 'GLOBAL' : `${rule.scope}:${rule.scopeId}`

export class PermissionRuleRepository {
  constructor(private readonly db: NodusOrm) {}

  upsert(input: PermissionRule): PermissionRule {
    const rule = permissionRuleSchema.parse(input)
    this.db.insert(permissionRules).values({ ...rule, scopeKey: scopeKey(rule) }).onConflictDoUpdate({
      target: [permissionRules.capability, permissionRules.scopeKey],
      set: { id: rule.id, decision: rule.decision, scope: rule.scope, scopeId: rule.scopeId, createdAt: rule.createdAt, updatedAt: rule.updatedAt },
    }).run()
    return rule
  }

  list(): PermissionRule[] {
    return this.db.select().from(permissionRules).orderBy(asc(permissionRules.capability), asc(permissionRules.scopeKey)).all().map(row => permissionRuleSchema.parse({ id: row.id, capability: row.capability, decision: row.decision, scope: row.scope, scopeId: row.scopeId, createdAt: row.createdAt, updatedAt: row.updatedAt }))
  }

  get(id: string): PermissionRule | null {
    const row = this.db.select().from(permissionRules).where(eq(permissionRules.id, id)).get()
    if (!row) return null
    return permissionRuleSchema.parse({ id: row.id, capability: row.capability, decision: row.decision, scope: row.scope, scopeId: row.scopeId, createdAt: row.createdAt, updatedAt: row.updatedAt })
  }

  remove(id: string): boolean { return this.db.delete(permissionRules).where(eq(permissionRules.id, id)).run().changes > 0 }
  expireSessionRules(): number { return Number(this.db.delete(permissionRules).where(eq(permissionRules.scope, 'SESSION')).run().changes) }
}

type StoredRequest = typeof permissionRequests.$inferSelect
function restoreRequest(row: StoredRequest): PermissionRequest {
  return {
    id: row.id, projectId: row.projectId, runId: row.runId, sessionId: row.sessionId,
    workSessionId: row.workSessionId, nodeId: row.nodeId, capability: row.capability,
    resource: row.resource, action: row.action, reason: row.reason, intentKey: row.intentKey ?? `legacy:${row.id}`,
    status: row.status, decisionScope: row.decisionScope, resolvedByRuleId: row.resolvedByRuleId,
    createdAt: row.createdAt, resolvedAt: row.resolvedAt,
  }
}

export class PermissionRequestRepository {
  constructor(private readonly db: NodusOrm) {}

  insert(request: PermissionRequest): PermissionRequest {
    this.db.insert(permissionRequests).values(request).run()
    return request
  }

  get(id: string): PermissionRequest | null {
    const row = this.db.select().from(permissionRequests).where(eq(permissionRequests.id, id)).get()
    return row ? restoreRequest(row) : null
  }

  findPending(intentKey: string): PermissionRequest | null {
    const row = this.db.select().from(permissionRequests).where(and(eq(permissionRequests.intentKey, intentKey), eq(permissionRequests.status, 'PENDING'))).get()
    return row ? restoreRequest(row) : null
  }

  pending(projectId?: string, limit = 100): PermissionRequest[] {
    const query = projectId ? this.db.select().from(permissionRequests).where(and(eq(permissionRequests.projectId, projectId), eq(permissionRequests.status, 'PENDING'))) : this.db.select().from(permissionRequests).where(eq(permissionRequests.status, 'PENDING'))
    return query.orderBy(asc(permissionRequests.createdAt), asc(permissionRequests.id)).limit(limit).all().map(restoreRequest)
  }

  recent(projectId?: string, limit = 100): PermissionRequest[] {
    const query = projectId ? this.db.select().from(permissionRequests).where(eq(permissionRequests.projectId, projectId)) : this.db.select().from(permissionRequests)
    return query.orderBy(desc(permissionRequests.createdAt), desc(permissionRequests.id)).limit(limit).all().map(restoreRequest)
  }

  resolve(id: string, status: Extract<PermissionStatus, 'GRANTED' | 'DENIED'>, decisionScope: PermissionScope | null, ruleId: string | null, resolvedAt: string): PermissionRequest {
    const request = this.get(id)
    if (!request) throw new Error('Permission request not found')
    if (request.status !== 'PENDING') throw new Error('Permission request is no longer pending')
    this.db.update(permissionRequests).set({ status, decisionScope, resolvedByRuleId: ruleId, resolvedAt }).where(eq(permissionRequests.id, id)).run()
    return { ...request, status, decisionScope, resolvedByRuleId: ruleId, resolvedAt }
  }

  expirePending(resolvedAt: string): number {
    return Number(this.db.update(permissionRequests).set({ status: 'EXPIRED', resolvedAt }).where(eq(permissionRequests.status, 'PENDING')).run().changes)
  }
}

export class RecoveryRepository {
  constructor(private readonly db: NodusOrm) {}

  beginStartup(startedAt: string): { readonly unclean: boolean; readonly epoch: number } {
    return this.db.transaction(transaction => {
      const previous = transaction.select().from(recoveryState).where(eq(recoveryState.id, 1)).get()
      const epoch = (previous?.epoch ?? 0) + 1
      transaction.insert(recoveryState).values({ id: 1, epoch, state: 'RUNNING', startedAt, cleanAt: null, summary: null }).onConflictDoUpdate({
        target: recoveryState.id, set: { epoch, state: 'RUNNING', startedAt, cleanAt: null, summary: null },
      }).run()
      return { unclean: previous?.state === 'RUNNING', epoch }
    })
  }

  markClean(epoch: number, cleanAt: string): void {
    const result = this.db.update(recoveryState).set({ state: 'CLEAN', cleanAt }).where(and(eq(recoveryState.id, 1), eq(recoveryState.epoch, epoch))).run()
    if (result.changes !== 1) throw new Error('Recovery epoch changed before clean shutdown')
  }

  recordSummary(epoch: number, summary: RecoverySummary): void {
    const parsed = recoverySummarySchema.parse(summary)
    const result = this.db.update(recoveryState).set({ summary: parsed }).where(and(eq(recoveryState.id, 1), eq(recoveryState.epoch, epoch))).run()
    if (result.changes !== 1) throw new Error('Recovery epoch changed before summary was recorded')
  }

  snapshot(): RecoverySnapshot | null {
    const row = this.db.select().from(recoveryState).where(eq(recoveryState.id, 1)).get()
    if (!row) return null
    return { epoch: row.epoch, state: row.state, startedAt: row.startedAt, cleanAt: row.cleanAt, summary: row.summary ? recoverySummarySchema.parse(row.summary) : null }
  }
}

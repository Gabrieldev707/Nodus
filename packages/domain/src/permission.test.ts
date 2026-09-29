import { describe, expect, it } from 'vitest'

import { permissionIntentKey, permissionIntentSchema, permissionRuleSchema } from './permission.js'

const projectId = '10000000-0000-4000-8000-000000000001'
const nodeId = '10000000-0000-4000-8000-000000000002'

describe('EV12 permission domain', () => {
  it('accepts a strict scoped intent and derives a stable deduplication key', () => {
    const intent = permissionIntentSchema.parse({
      projectId, workSessionId: null, nodeId, runId: null, terminalSessionId: null,
      capability: 'FILESYSTEM_WRITE', resource: 'workspace:README.md', action: 'Save README', reason: 'Explicit user edit',
    })
    expect(permissionIntentKey(intent)).toBe(permissionIntentKey({ ...intent }))
    expect(permissionIntentKey({ ...intent, action: 'Delete README' })).not.toBe(permissionIntentKey(intent))
  })

  it('rejects unknown capabilities and unexpected intent fields', () => {
    expect(() => permissionIntentSchema.parse({ projectId, workSessionId: null, nodeId: null, runId: null, terminalSessionId: null, capability: 'SUPERUSER', resource: 'machine', action: 'Escalate', reason: 'No', extra: true })).toThrow()
  })

  it.each([
    ['GLOBAL', null],
    ['PROJECT', projectId],
    ['SESSION', projectId],
    ['NODE', nodeId],
    ['RUN', projectId],
  ] as const)('validates %s rules with deterministic scope identity', (scope, scopeId) => {
    expect(permissionRuleSchema.parse({
      id: projectId, capability: 'PROCESS_START', decision: 'ALLOW', scope, scopeId,
      createdAt: '2026-09-13T12:00:00.000Z', updatedAt: '2026-09-13T12:00:00.000Z',
    }).scope).toBe(scope)
  })

  it('requires null identity only for GLOBAL and a UUID for every specific scope', () => {
    expect(() => permissionRuleSchema.parse({ id: projectId, capability: 'PROCESS_START', decision: 'ALLOW', scope: 'GLOBAL', scopeId: projectId, createdAt: '2026-09-13T12:00:00.000Z', updatedAt: '2026-09-13T12:00:00.000Z' })).toThrow()
    expect(() => permissionRuleSchema.parse({ id: projectId, capability: 'PROCESS_START', decision: 'ALLOW', scope: 'PROJECT', scopeId: null, createdAt: '2026-09-13T12:00:00.000Z', updatedAt: '2026-09-13T12:00:00.000Z' })).toThrow()
  })
})

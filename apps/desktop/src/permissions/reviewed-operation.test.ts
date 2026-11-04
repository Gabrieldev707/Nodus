import { describe, expect, it, vi } from 'vitest'
import type { PermissionRequest } from '@nodus/domain'
import { interactiveApproval, structuredRunApproval, withReviewedApproval } from './reviewed-operation.js'

describe('reviewed operation approval', () => {
  it('grants only the reviewed preview, leaving old, concurrent and foreign requests untouched', async () => {
    const expected = structuredRunApproval('project', 'claude', 'preview-new')
    const pending = [
      { ...structuredRunApproval('project', 'claude', 'preview-old'), id: 'old' },
      { ...expected, capability: 'NETWORK_ACCESS', id: 'capability' },
      { ...expected, resource: 'conversation-api:CHATGPT:thread', id: 'chat' },
      { ...expected, projectId: 'foreign', id: 'foreign' },
      { ...expected, id: 'reviewed' },
    ].map(request => ({ ...request, status: 'PENDING' as const })) as PermissionRequest[]
    let release!: (value: string) => void
    const operation = new Promise<string>(resolve => { release = resolve })
    const resolve = vi.fn(async (input: { requestId: string }) => { if (input.requestId === 'reviewed') release('run-created') })
    const result = await withReviewedApproval({ snapshot: async () => ({ pending }), resolve }, [expected], () => operation, async () => undefined)
    expect(result).toBe('run-created')
    expect(resolve).toHaveBeenCalledExactlyOnceWith({ requestId: 'reviewed', decision: 'ALLOW', persistScope: null })
  })
  it('handles both interactive gates once and never regrants a repeated stale snapshot', async () => {
    const expected = interactiveApproval('project', 'agent', 'unique-launch')
    const pending = expected.map((request, index) => ({ ...request, id: `gate-${index}`, status: 'PENDING' })) as PermissionRequest[]
    let release!: (value: string) => void, polls = 0, approvals = 0
    const operation = new Promise<string>(resolve => { release = resolve })
    const resolve = vi.fn(async (input: { requestId: string }) => { expect(input.requestId).toMatch(/^gate-/u); if (++approvals === 2) release('terminal') })
    const result = await withReviewedApproval({ snapshot: async () => ({ pending: ++polls < 3 ? [pending[0]!] : pending }), resolve }, expected, () => operation, async () => undefined)
    expect(result).toBe('terminal')
    expect(resolve).toHaveBeenCalledTimes(2)
    expect(new Set(resolve.mock.calls.map(args => args[0].requestId)).size).toBe(2)
  })
  it('propagates operation failure without an unhandled rejection during polling', async () => {
    const resolve = vi.fn()
    await expect(withReviewedApproval({ snapshot: async () => ({ pending: [] }), resolve }, [structuredRunApproval('project', 'claude', 'preview')], () => Promise.reject(new Error('unavailable')), async () => undefined)).rejects.toThrow('unavailable')
    expect(resolve).not.toHaveBeenCalled()
  })
})

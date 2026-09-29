import { describe, expect, it, vi } from 'vitest'
import { EventBus } from '@nodus/events'

import { RecoveryService } from './recovery-service.js'

const at = '2026-09-13T12:00:00.000Z'

describe('EV12 RecoveryService', () => {
  it('starts a clean epoch without alarming the user or reconciling state', async () => {
    const events = new EventBus(); const recovered = vi.fn(); events.subscribe('WORKSPACE_RECOVERED', recovered)
    const store = { beginStartup: vi.fn(() => ({ unclean: false, epoch: 7 })), recordSummary: vi.fn(), markClean: vi.fn(), snapshot: vi.fn() }
    const reconcile = vi.fn()
    const service = new RecoveryService({ store, events, reconcile, clock: () => at })
    expect(await service.start()).toEqual({ recovered: false, terminalSessions: 0, browserSessions: 0, runs: 0, permissionRequests: 0, checklistItems: 0, occurredAt: at })
    expect(reconcile).not.toHaveBeenCalled(); expect(recovered).not.toHaveBeenCalled()
    service.markClean(); expect(store.markClean).toHaveBeenCalledWith(7, at)
  })

  it('reconciles an unclean epoch once and publishes one bounded recovery event only when state changed', async () => {
    const events = new EventBus(); const recovered = vi.fn(); events.subscribe('WORKSPACE_RECOVERED', recovered)
    const store = { beginStartup: vi.fn(() => ({ unclean: true, epoch: 8 })), recordSummary: vi.fn(), markClean: vi.fn(), snapshot: vi.fn() }
    const reconcile = vi.fn(() => ({ projectId: '10000000-0000-4000-8000-000000000001', terminalSessions: 2, browserSessions: 1, runs: 3, permissionRequests: 1, checklistItems: 2 }))
    const service = new RecoveryService({ store, events, reconcile, clock: () => at })
    const summary = await service.start()
    expect(summary.recovered).toBe(true); expect(store.recordSummary).toHaveBeenCalledWith(8, summary)
    expect(recovered).toHaveBeenCalledOnce()
    expect(recovered.mock.calls[0]![0].payload.summary).toEqual(summary)
  })

  it('does not publish when an unclean marker has no stale state to change', async () => {
    const events = new EventBus(); const recovered = vi.fn(); events.subscribe('WORKSPACE_RECOVERED', recovered)
    const store = { beginStartup: () => ({ unclean: true, epoch: 9 }), recordSummary: vi.fn(), markClean: vi.fn(), snapshot: vi.fn() }
    const service = new RecoveryService({ store, events, reconcile: () => ({ projectId: null, terminalSessions: 0, browserSessions: 0, runs: 0, permissionRequests: 0, checklistItems: 0 }), clock: () => at })
    expect((await service.start()).recovered).toBe(false); expect(recovered).not.toHaveBeenCalled()
  })
})

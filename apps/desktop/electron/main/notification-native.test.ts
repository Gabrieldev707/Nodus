import { describe, expect, it, vi } from 'vitest'
import type { NotificationPresentation } from '@nodus/orchestration'
import { createNativeNotificationDelivery } from './notification-native.js'

const value: NotificationPresentation = {
  notificationId: '10000000-0000-4000-8000-000000000001', title: 'Codex completed', body: 'Nodus · 2 files changed · 42s',
  severity: 'success', silent: false,
  deepLink: { projectId: '20000000-0000-4000-8000-000000000001', workSessionId: null, nodeId: null, runId: '30000000-0000-4000-8000-000000000001', terminalSessionId: null, handoffId: null, noteId: null, checklistItemId: null, permissionRequestId: null, activityEventId: null, fallback: 'HISTORICAL' },
}

describe('EV10 native notification delivery', () => {
  it('shows with real sound policy and reveals/deep-links only after an explicit click', () => {
    let clicked: (() => void) | null = null
    const show = vi.fn(); const reveal = vi.fn(); const open = vi.fn(); const create = vi.fn(() => ({ on: (_name: 'click', listener: () => void) => { clicked = listener }, show }))
    const delivery = createNativeNotificationDelivery({ supported: () => true, create, reveal, open })
    delivery(value)
    expect(create).toHaveBeenCalledWith({ title: value.title, body: value.body, silent: false })
    expect(show).toHaveBeenCalledOnce(); expect(reveal).not.toHaveBeenCalled(); expect(open).not.toHaveBeenCalled()
    expect(clicked).not.toBeNull(); (clicked as unknown as () => void)()
    expect(reveal).toHaveBeenCalledOnce(); expect(open).toHaveBeenCalledWith(value.notificationId, value.deepLink)
  })

  it('reports unsupported native delivery instead of simulating it', () => {
    const delivery = createNativeNotificationDelivery({ supported: () => false, create: vi.fn(), reveal: vi.fn(), open: vi.fn() })
    expect(() => delivery(value)).toThrow('Native OS notifications are unavailable')
  })
})

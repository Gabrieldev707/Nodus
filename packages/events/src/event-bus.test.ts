import { describe, expect, it, vi } from 'vitest'

import { EventBus } from './event-bus.js'

const projectCreated = {
  type: 'PROJECT_CREATED' as const,
  occurredAt: '2026-09-04T04:00:00.000Z',
  payload: { projectId: '9d74067e-3df0-44d2-b214-f9debf646c95', name: 'Nodus' },
}

describe('EventBus', () => {
  it('delivers events to subscribers in registration order', async () => {
    const bus = new EventBus()
    const delivery: string[] = []
    bus.subscribe('PROJECT_CREATED', () => delivery.push('first'))
    bus.subscribe('PROJECT_CREATED', () => delivery.push('second'))

    await bus.publish(projectCreated)

    expect(delivery).toEqual(['first', 'second'])
  })

  it('stops delivering after unsubscribe', async () => {
    const bus = new EventBus()
    const subscriber = vi.fn()
    const unsubscribe = bus.subscribe('PROJECT_CREATED', subscriber)
    unsubscribe()

    await bus.publish(projectCreated)

    expect(subscriber).not.toHaveBeenCalled()
  })

  it('isolates a failing noncritical subscriber', async () => {
    const bus = new EventBus()
    const delivered = vi.fn()
    bus.subscribe('PROJECT_CREATED', () => {
      throw new Error('projection unavailable')
    })
    bus.subscribe('PROJECT_CREATED', delivered)

    await expect(bus.publish(projectCreated)).resolves.toEqual({ noncriticalFailures: 1 })
    expect(delivered).toHaveBeenCalledOnce()
  })

  it('rejects when a critical subscriber fails', async () => {
    const bus = new EventBus()
    bus.subscribe(
      'PROJECT_CREATED',
      () => {
        throw new Error('consistency failure')
      },
      { critical: true },
    )

    await expect(bus.publish(projectCreated)).rejects.toThrow('consistency failure')
  })
})

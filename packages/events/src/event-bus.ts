import type { EventOf, EventType, NodusEvent } from './event-map.js'

export type EventHandler<Type extends EventType> = (
  event: EventOf<Type>,
) => void | Promise<void>

interface Subscription {
  readonly critical: boolean
  readonly handler: (event: NodusEvent) => void | Promise<void>
}

export interface PublishResult {
  readonly noncriticalFailures: number
}

export class EventBus {
  readonly #subscriptions = new Map<EventType, Subscription[]>()

  subscribe<Type extends EventType>(
    type: Type,
    handler: EventHandler<Type>,
    options: Readonly<{ critical?: boolean }> = {},
  ): () => void {
    const subscription: Subscription = {
      critical: options.critical ?? false,
      handler: handler as (event: NodusEvent) => void | Promise<void>,
    }
    const subscriptions = this.#subscriptions.get(type) ?? []
    subscriptions.push(subscription)
    this.#subscriptions.set(type, subscriptions)

    return () => {
      const current = this.#subscriptions.get(type)
      if (!current) return
      const index = current.indexOf(subscription)
      if (index >= 0) current.splice(index, 1)
      if (current.length === 0) this.#subscriptions.delete(type)
    }
  }

  async publish<Type extends EventType>(event: EventOf<Type>): Promise<PublishResult> {
    const subscriptions = [...(this.#subscriptions.get(event.type) ?? [])]
    let noncriticalFailures = 0

    for (const subscription of subscriptions) {
      try {
        await subscription.handler(event as NodusEvent)
      } catch (error) {
        if (subscription.critical) throw error
        noncriticalFailures += 1
      }
    }

    return { noncriticalFailures }
  }
}

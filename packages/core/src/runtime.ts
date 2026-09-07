export type CoreRuntimeState = 'CREATED' | 'STARTED' | 'STOPPED'

export interface CoreRuntimeSnapshot {
  readonly name: 'Nodus'
  readonly state: CoreRuntimeState
}

export interface CoreRuntime {
  snapshot(): CoreRuntimeSnapshot
  start(): CoreRuntimeSnapshot
  stop(): CoreRuntimeSnapshot
}

export class CoreLifecycleError extends Error {
  readonly from: CoreRuntimeState
  readonly action: 'start' | 'stop'

  constructor(from: CoreRuntimeState, action: 'start' | 'stop') {
    super(`Cannot ${action} Nodus Core from ${from}`)
    this.name = 'CoreLifecycleError'
    this.from = from
    this.action = action
  }
}

class DeterministicCoreRuntime implements CoreRuntime {
  #state: CoreRuntimeState = 'CREATED'

  snapshot(): CoreRuntimeSnapshot {
    return Object.freeze({ name: 'Nodus', state: this.#state })
  }

  start(): CoreRuntimeSnapshot {
    if (this.#state !== 'CREATED') {
      throw new CoreLifecycleError(this.#state, 'start')
    }

    this.#state = 'STARTED'
    return this.snapshot()
  }

  stop(): CoreRuntimeSnapshot {
    if (this.#state !== 'STARTED') {
      throw new CoreLifecycleError(this.#state, 'stop')
    }

    this.#state = 'STOPPED'
    return this.snapshot()
  }
}

export function createCoreRuntime(): CoreRuntime {
  return new DeterministicCoreRuntime()
}

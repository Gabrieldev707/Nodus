import { describe, expect, it } from 'vitest'

import { CoreLifecycleError, createCoreRuntime } from './runtime.js'

describe('Core runtime lifecycle', () => {
  it('starts from a deterministic CREATED snapshot', () => {
    const runtime = createCoreRuntime()

    expect(runtime.snapshot()).toEqual({ name: 'Nodus', state: 'CREATED' })
  })

  it('moves through the only valid Gate 0 lifecycle', () => {
    const runtime = createCoreRuntime()

    expect(runtime.start()).toEqual({ name: 'Nodus', state: 'STARTED' })
    expect(runtime.stop()).toEqual({ name: 'Nodus', state: 'STOPPED' })
  })

  it('rejects duplicate starts instead of silently corrupting state', () => {
    const runtime = createCoreRuntime()
    runtime.start()

    expect(() => runtime.start()).toThrow(CoreLifecycleError)
    expect(runtime.snapshot()).toEqual({ name: 'Nodus', state: 'STARTED' })
  })

  it('rejects stopping a runtime that never started', () => {
    const runtime = createCoreRuntime()

    expect(() => runtime.stop()).toThrow(CoreLifecycleError)
    expect(runtime.snapshot()).toEqual({ name: 'Nodus', state: 'CREATED' })
  })
})

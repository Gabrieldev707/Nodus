import { describe, expect, it } from 'vitest'

import { InvalidHandoffTransitionError, transitionHandoff } from './handoff-state.js'
import { InvalidRunTransitionError, transitionRun } from './run-state.js'
import { InvalidSessionTransitionError, transitionTerminalSession } from './session-state.js'

describe('Run state machine', () => {
  it('allows the frozen execution lifecycle', () => {
    expect(transitionRun('CREATED', 'STARTING')).toBe('STARTING')
    expect(transitionRun('STARTING', 'RUNNING')).toBe('RUNNING')
    expect(transitionRun('RUNNING', 'WAITING_FOR_INPUT')).toBe('WAITING_FOR_INPUT')
    expect(transitionRun('WAITING_FOR_INPUT', 'RUNNING')).toBe('RUNNING')
    expect(transitionRun('RUNNING', 'COMPLETED')).toBe('COMPLETED')
  })

  it('rejects skipping from creation to completion', () => {
    expect(() => transitionRun('CREATED', 'COMPLETED')).toThrow(InvalidRunTransitionError)
  })

  it('keeps terminal Run states terminal', () => {
    expect(() => transitionRun('FAILED', 'RUNNING')).toThrow(InvalidRunTransitionError)
    expect(() => transitionRun('INTERRUPTED', 'STARTING')).toThrow(InvalidRunTransitionError)
  })
})

describe('Terminal session state machine', () => {
  it('allows an active session to become idle and active again', () => {
    expect(transitionTerminalSession('ACTIVE', 'IDLE')).toBe('IDLE')
    expect(transitionTerminalSession('IDLE', 'ACTIVE')).toBe('ACTIVE')
  })

  it('supports explicit shutdown', () => {
    expect(transitionTerminalSession('ACTIVE', 'STOPPING')).toBe('STOPPING')
    expect(transitionTerminalSession('STOPPING', 'STOPPED')).toBe('STOPPED')
  })

  it('rejects resurrection of a stopped session', () => {
    expect(() => transitionTerminalSession('STOPPED', 'ACTIVE')).toThrow(
      InvalidSessionTransitionError,
    )
  })
})

describe('Handoff state machine', () => {
  it('requires readiness before dispatch and rejects redispatch', () => {
    expect(transitionHandoff('DRAFT', 'READY')).toBe('READY')
    expect(transitionHandoff('READY', 'SENT')).toBe('SENT')
    expect(() => transitionHandoff('DRAFT', 'SENT')).toThrow(InvalidHandoffTransitionError)
    expect(() => transitionHandoff('SENT', 'READY')).toThrow(InvalidHandoffTransitionError)
  })
})

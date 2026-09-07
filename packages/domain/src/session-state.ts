export const TERMINAL_SESSION_STATES = [
  'CREATED',
  'STARTING',
  'ACTIVE',
  'IDLE',
  'SUSPENDED',
  'STOPPING',
  'STOPPED',
  'FAILED',
  'ORPHANED',
] as const

export type TerminalSessionStatus = (typeof TERMINAL_SESSION_STATES)[number]

const transitions: Readonly<Record<TerminalSessionStatus, readonly TerminalSessionStatus[]>> = {
  CREATED: ['STARTING', 'STOPPED'],
  STARTING: ['ACTIVE', 'STOPPING', 'FAILED', 'ORPHANED'],
  ACTIVE: ['IDLE', 'SUSPENDED', 'STOPPING', 'FAILED', 'ORPHANED'],
  IDLE: ['ACTIVE', 'SUSPENDED', 'STOPPING', 'FAILED', 'ORPHANED'],
  SUSPENDED: ['ACTIVE', 'IDLE', 'STOPPING', 'FAILED', 'ORPHANED'],
  STOPPING: ['STOPPED', 'FAILED', 'ORPHANED'],
  STOPPED: [],
  FAILED: [],
  ORPHANED: ['STOPPED'],
}

export class InvalidSessionTransitionError extends Error {
  constructor(
    readonly from: TerminalSessionStatus,
    readonly to: TerminalSessionStatus,
  ) {
    super(`Invalid TerminalSession transition: ${from} -> ${to}`)
    this.name = 'InvalidSessionTransitionError'
  }
}

export function transitionTerminalSession(
  current: TerminalSessionStatus,
  next: TerminalSessionStatus,
): TerminalSessionStatus {
  if (!transitions[current].includes(next)) {
    throw new InvalidSessionTransitionError(current, next)
  }

  return next
}

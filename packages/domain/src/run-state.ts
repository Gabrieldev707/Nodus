export const RUN_STATES = [
  'CREATED',
  'STARTING',
  'RUNNING',
  'WAITING_FOR_INPUT',
  'COMPLETED',
  'FAILED',
  'INTERRUPTED',
] as const

export type RunStatus = (typeof RUN_STATES)[number]

const transitions: Readonly<Record<RunStatus, readonly RunStatus[]>> = {
  CREATED: ['STARTING', 'INTERRUPTED'],
  STARTING: ['RUNNING', 'FAILED', 'INTERRUPTED'],
  RUNNING: ['WAITING_FOR_INPUT', 'COMPLETED', 'FAILED', 'INTERRUPTED'],
  WAITING_FOR_INPUT: ['RUNNING', 'FAILED', 'INTERRUPTED'],
  COMPLETED: [],
  FAILED: [],
  INTERRUPTED: [],
}

export class InvalidRunTransitionError extends Error {
  constructor(
    readonly from: RunStatus,
    readonly to: RunStatus,
  ) {
    super(`Invalid Run transition: ${from} -> ${to}`)
    this.name = 'InvalidRunTransitionError'
  }
}

export function transitionRun(current: RunStatus, next: RunStatus): RunStatus {
  if (!transitions[current].includes(next)) {
    throw new InvalidRunTransitionError(current, next)
  }

  return next
}

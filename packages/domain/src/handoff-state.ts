import type { HandoffStatus } from './entities.js'

const transitions: Readonly<Record<HandoffStatus, readonly HandoffStatus[]>> = {
  DRAFT: ['READY', 'FAILED'],
  READY: ['SENT', 'FAILED'],
  SENT: [],
  FAILED: [],
}

export class InvalidHandoffTransitionError extends Error {
  constructor(readonly from: HandoffStatus, readonly to: HandoffStatus) {
    super(`Invalid Handoff transition: ${from} -> ${to}`)
    this.name = 'InvalidHandoffTransitionError'
  }
}

export function transitionHandoff(current: HandoffStatus, next: HandoffStatus): HandoffStatus {
  if (!transitions[current].includes(next)) throw new InvalidHandoffTransitionError(current, next)
  return next
}

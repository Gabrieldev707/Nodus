import { z } from 'zod'

import { isoTimestampSchema } from './schemas.js'

export const recoverySummarySchema = z.object({
  recovered: z.boolean(),
  terminalSessions: z.number().int().nonnegative(),
  browserSessions: z.number().int().nonnegative(),
  runs: z.number().int().nonnegative(),
  permissionRequests: z.number().int().nonnegative(),
  checklistItems: z.number().int().nonnegative(),
  occurredAt: isoTimestampSchema,
}).strict()
export type RecoverySummary = z.infer<typeof recoverySummarySchema>

export interface RecoverySnapshot {
  readonly epoch: number
  readonly state: 'RUNNING' | 'CLEAN'
  readonly startedAt: string
  readonly cleanAt: string | null
  readonly summary: RecoverySummary | null
}

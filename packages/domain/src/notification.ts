import { z } from 'zod'
import { entityIdSchema } from './schemas.js'

export const notificationSeveritySchema = z.enum(['informational', 'success', 'warning', 'error', 'action-required'])
export type NotificationSeverity = z.infer<typeof notificationSeveritySchema>

export const notificationDeepLinkSchema = z.object({
  projectId: entityIdSchema, workSessionId: entityIdSchema.nullable(), nodeId: entityIdSchema.nullable(),
  runId: entityIdSchema.nullable(), terminalSessionId: entityIdSchema.nullable(), handoffId: entityIdSchema.nullable(),
  noteId: entityIdSchema.nullable(), checklistItemId: entityIdSchema.nullable(), permissionRequestId: entityIdSchema.nullable(),
  activityEventId: entityIdSchema.nullable(), fallback: z.enum(['PROJECT', 'HISTORICAL']),
}).strict()
export type NotificationDeepLink = z.infer<typeof notificationDeepLinkSchema>

export const notificationCategoriesSchema = z.object({
  runCompleted: z.boolean(), runFailed: z.boolean(), waitingActionRequired: z.boolean(),
  permissionRequests: z.boolean(), checklistBlocked: z.boolean(),
}).strict()
export const notificationPreferencesSchema = z.object({
  deliveryMode: z.enum(['OFF', 'IN_APP', 'SYSTEM']), importance: z.enum(['NORMAL', 'IMPORTANT_ONLY']),
  sound: z.boolean(), mutedUntil: z.string().datetime().nullable(), categories: notificationCategoriesSchema,
}).strict()
export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>
export const defaultNotificationPreferences = (): NotificationPreferences => ({
  deliveryMode: 'SYSTEM', importance: 'NORMAL', sound: true, mutedUntil: null,
  categories: { runCompleted: true, runFailed: true, waitingActionRequired: true, permissionRequests: true, checklistBlocked: true },
})

export interface NotificationRecord {
  readonly id: string; readonly projectId: string; readonly severity: NotificationSeverity
  readonly title: string; readonly body: string; readonly readAt: string | null
  readonly groupKey: string; readonly groupCount: number; readonly deepLink: NotificationDeepLink
  readonly sourceEventType: string; readonly sourceEventFingerprint: string; readonly sourceEventAvailable: boolean
  readonly occurredAt: string; readonly updatedAt: string; readonly presentedAt: string | null
}

export interface NotificationCapabilities {
  readonly nativeSupported: boolean; readonly soundSupported: boolean; readonly osDndObservable: boolean
  readonly conversationResponseSupported: boolean; readonly localOnly: true
}
export interface NotificationSnapshot {
  readonly notifications: readonly NotificationRecord[]; readonly unreadCount: number
  readonly effective: Readonly<{ source: 'GLOBAL' | 'PROJECT'; preferences: NotificationPreferences }>
  readonly globalPreferences: NotificationPreferences; readonly projectOverride: NotificationPreferences | null
  readonly capabilities: NotificationCapabilities
}

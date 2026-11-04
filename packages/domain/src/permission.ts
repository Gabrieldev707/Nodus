import { z } from 'zod'

import { entityIdSchema, isoTimestampSchema } from './schemas.js'

export const permissionCapabilitySchema = z.enum([
  'FILESYSTEM_READ', 'FILESYSTEM_WRITE',
  'PROCESS_START', 'PROCESS_INTERRUPT', 'PROCESS_TERMINATE',
  'NETWORK_ACCESS',
  'BROWSER_NAVIGATE', 'BROWSER_INTERACT', 'BROWSER_DOWNLOAD', 'BROWSER_UPLOAD',
  'GIT_WRITE', 'GIT_PUSH', 'GIT_DESTRUCTIVE',
  'OUTSIDE_WORKSPACE_ACCESS', 'EXTERNAL_INTEGRATION_ACTION',
])
export type PermissionCapability = z.infer<typeof permissionCapabilitySchema>

export const permissionDecisionSchema = z.enum(['ALLOW', 'ASK', 'DENY'])
export type PermissionDecision = z.infer<typeof permissionDecisionSchema>

export const permissionScopeSchema = z.enum(['GLOBAL', 'PROJECT', 'SESSION', 'NODE', 'RUN'])
export type PermissionScope = z.infer<typeof permissionScopeSchema>

export const permissionIntentSchema = z.object({
  projectId: entityIdSchema,
  workSessionId: entityIdSchema.nullable(),
  nodeId: entityIdSchema.nullable(),
  runId: entityIdSchema.nullable(),
  terminalSessionId: entityIdSchema.nullable(),
  capability: permissionCapabilitySchema,
  resource: z.string().trim().min(1).max(4096),
  action: z.string().trim().min(1).max(240),
  reason: z.string().trim().min(1).max(1000),
}).strict()
export type PermissionIntent = z.infer<typeof permissionIntentSchema>

/** A reviewed UI action grants only the operation carrying this one-use nonce. */
export const reviewedPermissionAction = (action: string, nonce: string) => `${action} [${nonce}]`

export const permissionRuleSchema = z.object({
  id: entityIdSchema,
  capability: permissionCapabilitySchema,
  decision: permissionDecisionSchema,
  scope: permissionScopeSchema,
  scopeId: entityIdSchema.nullable(),
  createdAt: isoTimestampSchema,
  updatedAt: isoTimestampSchema,
}).strict().superRefine((value, context) => {
  if (value.scope === 'GLOBAL' && value.scopeId !== null) context.addIssue({ code: 'custom', path: ['scopeId'], message: 'GLOBAL permission scope must not have an id' })
  if (value.scope !== 'GLOBAL' && value.scopeId === null) context.addIssue({ code: 'custom', path: ['scopeId'], message: 'Specific permission scope requires an id' })
})
export type PermissionRule = z.infer<typeof permissionRuleSchema>

export const resolvePermissionInputSchema = z.object({
  requestId: entityIdSchema,
  decision: z.enum(['ALLOW', 'DENY']),
  persistScope: permissionScopeSchema.nullable(),
}).strict()
export type ResolvePermissionInput = z.infer<typeof resolvePermissionInputSchema>

export const savePermissionRuleInputSchema = z.object({
  capability: permissionCapabilitySchema,
  decision: permissionDecisionSchema,
  scope: permissionScopeSchema,
  scopeId: entityIdSchema.nullable(),
}).strict().superRefine((value, context) => {
  if (value.scope === 'GLOBAL' && value.scopeId !== null) context.addIssue({ code: 'custom', path: ['scopeId'], message: 'GLOBAL permission scope must not have an id' })
  if (value.scope !== 'GLOBAL' && value.scopeId === null) context.addIssue({ code: 'custom', path: ['scopeId'], message: 'Specific permission scope requires an id' })
})
export type SavePermissionRuleInput = z.infer<typeof savePermissionRuleInputSchema>

export function permissionIntentKey(intent: PermissionIntent): string {
  const parsed = permissionIntentSchema.parse(intent)
  return [parsed.projectId, parsed.workSessionId, parsed.nodeId, parsed.runId, parsed.terminalSessionId, parsed.capability, parsed.resource, parsed.action]
    .map(value => encodeURIComponent(value ?? '-')).join('|')
}

export const permissionCapabilities = permissionCapabilitySchema.options

export const permissionCapabilityLabels: Readonly<Record<PermissionCapability, string>> = Object.freeze({
  FILESYSTEM_READ: 'Read workspace files', FILESYSTEM_WRITE: 'Write workspace files',
  PROCESS_START: 'Start a process', PROCESS_INTERRUPT: 'Interrupt a process', PROCESS_TERMINATE: 'Terminate a process',
  NETWORK_ACCESS: 'Access the network', BROWSER_NAVIGATE: 'Navigate isolated browser', BROWSER_INTERACT: 'Interact with isolated browser',
  BROWSER_DOWNLOAD: 'Download from browser', BROWSER_UPLOAD: 'Upload through browser', GIT_WRITE: 'Write Git state',
  GIT_PUSH: 'Push Git changes', GIT_DESTRUCTIVE: 'Run destructive Git action', OUTSIDE_WORKSPACE_ACCESS: 'Access outside workspace',
  EXTERNAL_INTEGRATION_ACTION: 'Act through external integration',
})

import { z } from 'zod'

const id = z.string().min(1).max(512)
const digest = z.string().regex(/^[a-f0-9]{64}$/u)
export const agentTypeSchema = z.enum(['CODEX', 'CLAUDE_CODE'])
export type AgentType = z.infer<typeof agentTypeSchema>
export const agentSessionStatusSchema = z.enum(['IDLE', 'PREPARING', 'RUNNING', 'COMPLETED', 'INTERRUPTED', 'FAILED', 'UNAVAILABLE'])
export const agentConfigurationSchema = z.object({
  profileId: id, profileVersion: z.number().int().positive(), executorId: z.enum(['codex', 'claude']),
  adapterVersion: id, model: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/u).nullable(), reasoningMode: z.enum(['low', 'medium', 'high', 'xhigh', 'max']).nullable(),
  sandboxMode: z.enum(['read-only', 'workspace-write']).nullable(), permissionMode: z.enum(['deny', 'ask']).nullable(),
}).strict().superRefine((value, ctx) => {
  if (value.executorId === 'codex' && (value.reasoningMode === 'xhigh' || value.reasoningMode === 'max')) ctx.addIssue({ code: 'custom', message: 'Unsupported Codex effort' })
  // Claude approvals stay CLI-managed; the reviewed sandbox decides whether it may edit project files.
  if (value.executorId === 'claude' && value.permissionMode !== null) ctx.addIssue({ code: 'custom', message: 'Claude approvals are CLI managed' })
})
export type AgentConfiguration = z.infer<typeof agentConfigurationSchema>
export const agentSessionSchema = z.object({
  id, projectId: id, agentType: agentTypeSchema, cwd: z.string().min(1).max(4096), configuration: agentConfigurationSchema,
  status: agentSessionStatusSchema, vendorSessionId: z.uuid().nullable(), lastRunId: id.nullable(), activeRunId: id.nullable(),
  reservationId: id.nullable(), createdAt: z.iso.datetime(), updatedAt: z.iso.datetime(),
}).strict()
export type AgentSession = z.infer<typeof agentSessionSchema>
/** References only. Exact supporting excerpts remain in the immutable Handoff snapshot. */
export const executionContractSchema = z.object({
  version: z.literal(1), id, project: z.object({ id, cwd: z.string().min(1).max(4096) }).strict(),
  task: z.object({ instruction: z.string().trim().min(1).max(32768) }).strict(),
  agent: z.object({ sessionId: id, type: agentTypeSchema, configuration: agentConfigurationSchema,
    continuation: z.object({ vendor: z.enum(['codex','claude']), vendorSessionId: z.uuid(), previousRunId: id }).strict().nullable(),
  }).strict(),
  context: z.object({ serializationSha256: digest, byteSize: z.number().int().nonnegative(), references: z.array(z.object({
    sourceId: id, type: id, sha256: digest, trust: z.enum(['TRUSTED_LOCAL', 'UNTRUSTED_DATA']), byteSize: z.number().int().nonnegative(),
  }).strict()).max(10000) }).strict(),
  permissions: z.object({ scope: z.literal('PROJECT'), capability: z.literal('EXTERNAL_INTEGRATION_ACTION'),
    resource: z.enum(['executor:codex', 'executor:claude']), gate: z.literal('NODUS_AUTHORIZE_BEFORE_DISPATCH'),
    effectiveSandbox: z.enum(['read-only', 'workspace-write', 'CLI_MANAGED']), approvalPolicy: z.enum(['deny', 'ask', 'CLI_DEFAULT']),
    network: z.literal('CLI_MANAGED'),
  }).strict(),
  provenance: z.object({ handoffId: id, conversationNodeId: id.nullable(), handoffCreatedAt: z.iso.datetime(), preparedAt: z.iso.datetime() }).strict(),
}).strict().superRefine((value, ctx) => {
  const executor = value.agent.configuration.executorId
  if (value.agent.type !== (executor === 'codex' ? 'CODEX' : 'CLAUDE_CODE') || value.permissions.resource !== `executor:${executor}`) ctx.addIssue({ code: 'custom', message: 'Agent and permissions mismatch' })
  if (value.permissions.approvalPolicy !== (value.agent.configuration.permissionMode ?? 'CLI_DEFAULT') || (executor === 'claude' && (value.agent.configuration.sandboxMode ? value.permissions.effectiveSandbox !== value.agent.configuration.sandboxMode : false)) || (executor === 'codex' && (value.permissions.effectiveSandbox === 'CLI_MANAGED' || value.agent.configuration.sandboxMode && value.permissions.effectiveSandbox !== value.agent.configuration.sandboxMode))) ctx.addIssue({ code: 'custom', message: 'Effective permissions differ from reviewed configuration' })
  if (value.agent.continuation && executor !== value.agent.continuation.vendor) ctx.addIssue({ code: 'custom', message: 'Unsupported continuation' })
})
export type ExecutionContract = z.infer<typeof executionContractSchema>
export interface PreparedExecutionContract { readonly contract: ExecutionContract; readonly sha256: string }
export const agentResponseSchema = z.object({
  id, projectId: id, agentSessionId: id.nullable(), runId: id, vendor: z.enum(['codex', 'claude']),
  source: z.enum(['CODEX_ITEM_COMPLETED_AGENT_MESSAGE', 'CLAUDE_ASSISTANT_MESSAGE']),
  text: z.string().max(131072), truncated: z.boolean(), redactions: z.number().int().nonnegative(),
  partial: z.boolean(), messageIds: z.array(id).max(10000), createdAt: z.iso.datetime(),
}).strict()
export type AgentResponse = z.infer<typeof agentResponseSchema>

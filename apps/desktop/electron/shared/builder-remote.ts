import { z } from 'zod'
import { builderAnswersSchema, entityIdSchema } from '@nodus/domain'

export const freeBuilderModels = ['nvidia/nemotron-3-super-120b-a12b:free', 'nvidia/nemotron-3.5-lightning:free', 'qwen/qwen3.8-27b:free'] as const
export const remoteBuilderConfigSchema = z.object({ provider: z.enum(['NONE', 'OPENROUTER']), model: z.enum(freeBuilderModels) }).strict()
export type RemoteBuilderConfig = z.infer<typeof remoteBuilderConfigSchema>
export interface RemoteBuilderStatus extends RemoteBuilderConfig { credentialConfigured: boolean; secureStorageAvailable: boolean; capability: 'BUILDER_ASSISTANCE'; persistentConsent: false }
export const remoteBuilderPrepareSchema = z.object({ projectId: entityIdSchema, answers: builderAnswersSchema, request: z.string().trim().min(1).max(4000) }).strict()
export interface BuilderConsentPreview {
  id: string; projectId: string; provider: 'OPENROUTER'; destination: 'https://openrouter.ai/api/v1/chat/completions'
  model: string; capability: 'BUILDER_ASSISTANCE'; purpose: string; included: string[]; excluded: string[]
  expiresAt: string; payloadSha256: string; payload: string
}
export const remoteBuilderDecisionSchema = z.object({ projectId: entityIdSchema, previewId: entityIdSchema, decision: z.enum(['CANCEL', 'ALLOW_ONCE']) }).strict()
export const remoteBuilderCredentialSchema = z.object({ provider: z.literal('OPENROUTER'), secret: z.string().trim().regex(/^sk-or-v1-[a-f0-9]{64}$/) }).strict()

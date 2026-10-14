import { z } from 'zod';
export const nativeProviderSchema = z.enum(['LOCAL', 'OPENAI', 'ANTHROPIC', 'GEMINI', 'CHATGPT']);
export type NativeProvider = z.infer<typeof nativeProviderSchema>;
const uuid = z.uuid(), timestamp = z.iso.datetime(), digest = z.string().regex(/^[a-f0-9]{64}$/u);
export const conversationAttachmentSchema = z.object({ name: z.string().min(1).max(160), text: z.string().max(65536) }).strict();
export const nativeConversationSchema = z.object({ id: uuid, projectId: uuid, nodeId: uuid, provider: nativeProviderSchema, model: z.string().max(128).nullable(), configRevision: z.number().int().nonnegative(), title: z.string().min(1).max(100), draft: z.string().max(32768), draftAttachments: z.array(conversationAttachmentSchema).max(4).default([]), draftSourceIds: z.array(uuid).max(50).default([]), draftVersion: z.number().int().nonnegative(), createdAt: timestamp, updatedAt: timestamp }).strict();
export type NativeConversation = z.infer<typeof nativeConversationSchema>;
export const nativeMessageSchema = z.object({ id: uuid, conversationId: uuid, projectId: uuid, nodeId: uuid, ordinal: z.number().int().nonnegative(), requestId: uuid, role: z.enum(['USER', 'ASSISTANT']), text: z.string().max(131072), sha256: digest, status: z.enum(['PENDING', 'COMPLETED', 'FAILED', 'CANCELLED']), provider: nativeProviderSchema, requestedModel: z.string().max(128).nullable(), reportedModel: z.string().max(128).nullable(), usage: z.object({ inputTokens: z.number().int().nonnegative().nullable(), outputTokens: z.number().int().nonnegative().nullable() }).strict().nullable(), context: z.array(z.object({ sourceId: uuid, sha256: digest, bytes: z.number().int().nonnegative(), trust: z.enum(['TRUSTED_LOCAL', 'UNTRUSTED_DATA']) }).strict()).max(50), attachments: z.array(z.object({ name: z.string().max(160), text: z.string().max(65536), sha256: digest }).strict()).max(4), historyMessages: z.number().int().nonnegative(), error: z.string().max(300).nullable(), partial: z.boolean(), createdAt: timestamp }).strict();
export type NativeMessage = z.infer<typeof nativeMessageSchema>;
export interface NativeProviderStatus {
    readonly provider: Exclude<NativeProvider, 'LOCAL'>;
    readonly model: string | null;
    readonly revision: number;
    readonly credentialConfigured: boolean;
    readonly secureStorageAvailable: boolean;
    readonly qualification: 'UNVERIFIED' | 'RESPONSE_OBSERVED';
    readonly text: true;
    readonly attachments: 'TEXT_ONLY';
    readonly streaming: false;
    readonly tools: false;
    readonly cost: 'UNKNOWN';
    readonly requestsDispatched: number;
}
export interface NativeConversationSnapshot {
    readonly conversations: readonly NativeConversation[];
    readonly selectedId: string | null;
    readonly providers: readonly NativeProviderStatus[];
}
export const nativeScopeSchema = z.object({ projectId: uuid, nodeId: uuid }).strict();
export const nativeCreateSchema = nativeScopeSchema.extend({ provider: nativeProviderSchema, title: z.string().max(100).optional() }).strict();
export const nativeThreadScopeSchema = nativeScopeSchema.extend({ conversationId: uuid }).strict();
export const nativeSendSchema = nativeThreadScopeSchema.extend({ requestId: uuid, text: z.string().trim().min(1).max(32768), sourceIds: z.array(uuid).max(50).refine(ids => new Set(ids).size === ids.length), includeHistory: z.boolean(), attachments: z.array(conversationAttachmentSchema).max(4) }).strict();
export const nativeConfigSchema = nativeScopeSchema.extend({ provider: z.enum(['OPENAI', 'ANTHROPIC', 'GEMINI', 'CHATGPT']), model: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/u), secret: z.string().min(1).max(8192).optional() }).strict().refine(value => value.provider !== 'CHATGPT' || value.secret === undefined, 'ChatGPT account sign-in does not accept an API key');
export const nativeDraftSchema = nativeThreadScopeSchema.extend({ draft: z.string().max(32768), attachments: z.array(conversationAttachmentSchema).max(4).default([]), sourceIds: z.array(uuid).max(50).default([]), expectedVersion: z.number().int().nonnegative() }).strict();
export const nativeMessagesSchema = nativeThreadScopeSchema.extend({ before: z.number().int().nonnegative().optional(), limit: z.number().int().min(1).max(50).default(50) }).strict();
export const nativeSourceSchema = nativeThreadScopeSchema.extend({ messageId: uuid, start: z.number().int().nonnegative(), end: z.number().int().positive() }).strict();

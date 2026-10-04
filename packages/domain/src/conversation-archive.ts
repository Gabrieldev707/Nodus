import { z } from 'zod'

export const archiveSourceKindSchema = z.enum(['CHATGPT_WEB', 'CLAUDE_WEB', 'GEMINI_WEB', 'CODEX_CLI', 'CLAUDE_CODE', 'TERMINAL', 'NODUS_CONVERSATION', 'MANUAL_IMPORT'])
export const capturePolicySchema = z.enum(['OFF', 'ASK', 'ALWAYS'])
export type CapturePolicy = z.infer<typeof capturePolicySchema>
export type ArchiveSourceKind = z.infer<typeof archiveSourceKindSchema>
const id = z.string().uuid()
export const archiveCaptureSchema = z.object({
  requestId: id, projectId: id, title: z.string().trim().min(1).max(200).refine(text => !/[\uD800-\uDFFF]/u.test(text), 'Expected valid Unicode title'),
  sourceKind: archiveSourceKindSchema, content: z.string().min(1).max(2_000_000),
  captureMethod: z.enum(['EXPLICIT_USER_PASTE', 'EXPLICIT_TEXT_IMPORT']),
  providerId: z.enum(['chatgpt', 'claude', 'gemini']).nullable().default(null),
  originNodeId: id.nullable().default(null),
  mode: z.enum(['EXPLICIT', 'ELIGIBLE_LOCAL_EVENT']).default('EXPLICIT'),
  decision: z.boolean().optional(),
}).strict()
export type ArchiveCaptureInput = z.input<typeof archiveCaptureSchema>
export const archiveScopeSchema = z.object({ projectId: id, archiveId: id }).strict()
export const archiveSelectionSchema = archiveScopeSchema.extend({
  range: z.object({ start: z.number().int().nonnegative(), end: z.number().int().positive() }).strict().refine(r => r.end > r.start).nullable().default(null),
  instruction: z.string().max(10000).default('Use this explicitly selected historical context.'),
}).strict()
export type ArchiveSelectionInput = z.input<typeof archiveSelectionSchema>
export const archiveQuerySchema = z.object({
  projectId: id.optional(), query: z.string().max(256).default(''),
  sourceKind: archiveSourceKindSchema.optional(), providerId: z.enum(['chatgpt', 'claude', 'gemini', 'local']).optional(),
  pinnedOnly: z.boolean().default(false), offset: z.number().int().nonnegative().max(1_000_000).default(0),
  limit: z.number().int().min(1).max(50).default(30),
}).strict()
export type ArchiveQuery = z.input<typeof archiveQuerySchema>
export interface CapturedTranscript {
  readonly id: string; readonly requestId: string; readonly projectId: string;
  readonly title: string; readonly sourceKind: ArchiveSourceKind; readonly capturedAt: string;
  readonly version: 1; readonly metadataVersion: number; readonly pinned: boolean;
  readonly contentHash: string; readonly recordHash: string; readonly contentLength: number; readonly contentBytes: number;
  readonly captureMethod: 'EXPLICIT_USER_PASTE' | 'EXPLICIT_TEXT_IMPORT';
  readonly providerId: 'chatgpt' | 'claude' | 'gemini' | null; readonly originNodeId: string | null;
  readonly authentication: 'UNKNOWN'; readonly remoteSessionId: null;
  readonly officialRemoteSessionIdStatus: 'UNAVAILABLE'; readonly remoteHistorySynced: false;
}
export interface ArchiveEntryView { readonly entry: CapturedTranscript; readonly content: string; readonly integrity: 'VERIFIED' | 'CORRUPT' }
export type ArchiveCaptureResult = { readonly status: 'CAPTURED'; readonly entry: CapturedTranscript } | { readonly status: 'NOT_ARCHIVED' | 'ASK_REQUIRED' }

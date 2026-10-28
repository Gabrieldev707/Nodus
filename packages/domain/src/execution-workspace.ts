import { z } from 'zod'
import { entityIdSchema } from './schemas.js'
export const executionPresentationSchema = z.object({ id: entityIdSchema, projectId: entityIdSchema, kind: z.enum(['SHELL','AGENT']), title: z.string().trim().min(1).max(80).nullable(), draft: z.string().max(32768), hidden: z.boolean(), createdAt: z.string(), updatedAt: z.string() }).strict()
export type ExecutionPresentation = z.infer<typeof executionPresentationSchema>
export interface ExecutionWorkspaceEntry { readonly id: string; readonly kind: 'SHELL' | 'AGENT'; readonly name: string; readonly status: string; readonly updatedAt: string; readonly hidden: boolean; readonly draft: string; readonly agentType: 'CODEX' | 'CLAUDE_CODE' | null }
export interface ExecutionWorkspaceSnapshot { readonly entries: readonly ExecutionWorkspaceEntry[]; readonly selectedId: string | null; readonly preferredProfileId: string | null; readonly sources: readonly { readonly id: string; readonly type: string; readonly label: string }[] }

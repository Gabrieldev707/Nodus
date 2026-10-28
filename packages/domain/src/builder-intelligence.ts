import { z } from 'zod'
import { blueprintSchema, builderAnswersSchema, builtInRecipes, validateComposition, type Blueprint, type IntegrationCapability } from './library.js'
import { entityIdSchema } from './schemas.js'

export const builderModelConfigSchema = z.object({ provider: z.enum(['NONE', 'NVIDIA_NIM', 'OPENROUTER', 'LOCAL']), model: z.string().trim().max(200), localEndpoint: z.string().max(2048).default('http://127.0.0.1:8000/v1/chat/completions') }).strict().superRefine((value, context) => {
  if (value.provider !== 'NONE' && !value.model) context.addIssue({ code: 'custom', message: 'Choose a model explicitly' })
  if (value.provider === 'LOCAL') {
    try { const url = new URL(value.localEndpoint); if (!['http:', 'https:'].includes(url.protocol) || !['127.0.0.1', '[::1]'].includes(url.hostname) || url.username || url.password || url.search || url.hash || url.pathname !== '/v1/chat/completions') throw new Error('endpoint') }
    catch { context.addIssue({ code: 'custom', message: 'Local model endpoint must be an explicit loopback /v1/chat/completions URL' }) }
  }
})
export type BuilderModelConfig = z.infer<typeof builderModelConfigSchema>
export interface BuilderModelStatus extends BuilderModelConfig { configured: boolean; secureStorageAvailable: boolean; authenticated: 'UNKNOWN'; evaluation: 'NOT_RUN'; }
export const builderProposalSchema = z.object({ blueprintId: z.string().regex(/^[a-z][a-z0-9_-]{0,79}$/), blueprintVersion: z.number().int().positive(), explanation: z.string().max(4000), questions: z.array(z.string().min(1).max(400)).max(6),
  nodes: blueprintSchema.shape.nodes.optional(), connections: blueprintSchema.shape.connections.optional(),
}).strict()
export type BuilderProposal = z.infer<typeof builderProposalSchema>
export interface BuilderIntelligenceAdapter {
  readonly provider: BuilderModelConfig['provider']
  readonly availability: 'AVAILABLE' | 'BLOCKED'
  interpret(input: { answers: z.infer<typeof builderAnswersSchema>; request: string; library: readonly Blueprint[] }): Promise<BuilderProposal>
}
export const builderAssistRequestSchema = z.object({ projectId: entityIdSchema, answers: builderAnswersSchema, request: z.string().trim().min(1).max(4000) }).strict()
export function resolveBuilderProposal(input: unknown, definitions: readonly Blueprint[], capabilities: readonly IntegrationCapability[], acknowledged: readonly IntegrationCapability[]): Blueprint {
  const proposal = builderProposalSchema.parse(input)
  const original = definitions.find(item => item.id === proposal.blueprintId && item.version === proposal.blueprintVersion)
  if (!original) throw new Error('Model proposed an unknown Blueprint ID or version')
  const blueprint = blueprintSchema.parse({ ...original, nodes: proposal.nodes ?? original.nodes, connections: proposal.connections ?? original.connections })
  return validateComposition(blueprint, builtInRecipes, capabilities, acknowledged).blueprint
}

/** Connector support is separate from account authentication. No mutation capabilities are declared. */
export const integrationConnectors = Object.freeze([
  { id: 'manual', name: 'Manual Sources / Browser', capabilities: ['MANUAL_SOURCES'] as const, status: 'AVAILABLE', detail: 'Select and capture Sources explicitly; no account is read.' },
  { id: 'drive', name: 'Google Drive', capabilities: ['DRIVE_READ', 'DRIVE_SEARCH'] as const, status: 'BLOCKED', detail: 'The Drive connector is not implemented in this version. Signing in cannot enable Drive access.' },
  { id: 'calendar', name: 'Google Calendar', capabilities: ['CALENDAR_READ'] as const, status: 'BLOCKED', detail: 'The Calendar connector is not implemented in this version. Signing in cannot enable Calendar access.' },
  { id: 'mail', name: 'Gmail', capabilities: ['MAIL_READ', 'MAIL_SEARCH'] as const, status: 'BLOCKED', detail: 'The Gmail connector is not implemented in this version. Reading and sending mail are unavailable.' },
  { id: 'github', name: 'GitHub', capabilities: ['GITHUB_READ'] as const, status: 'BLOCKED', detail: 'The GitHub account connector is not implemented in this version. Local Git remains available separately.' },
  { id: 'search', name: 'Web research connector', capabilities: ['WEB_RESEARCH'] as const, status: 'BLOCKED', detail: 'Live web search is not implemented in this version. Use Browser and manual Sources.' },
])

export const researchFindingSchema = z.object({ id: z.string().min(1).max(80), kind: z.enum(['COMPANY', 'PRODUCT', 'CATEGORY', 'UX_PATTERN', 'PRICING', 'TRUST', 'USER_PAIN', 'FINDING', 'OPPORTUNITY', 'QUESTION', 'RECOMMENDATION']), statement: z.string().min(1).max(4000), sourceIds: z.array(entityIdSchema).max(100), evidence: z.enum(['OBSERVED', 'INFERRED', 'OPEN_QUESTION']) }).strict().refine(item => item.evidence !== 'OBSERVED' || item.sourceIds.length > 0, 'Observed finding requires evidence')
export const researchReportSchema = z.object({ title: z.string().min(1).max(200), findings: z.array(researchFindingSchema).min(1).max(500) }).strict()
export function validateResearchReferences(input: unknown, sourceIds: readonly string[]) {
  const report = researchReportSchema.parse(input), known = new Set(sourceIds)
  if (new Set(report.findings.map(item => item.id)).size !== report.findings.length) throw new Error('Duplicate finding identity')
  if (report.findings.some(item => item.sourceIds.some(id => !known.has(id)))) throw new Error('Research references an unknown Source')
  return report
}

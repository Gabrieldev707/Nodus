import { z } from 'zod'
import { entityIdSchema } from './schemas.js'
const scope = { projectId: entityIdSchema, nodeId: entityIdSchema }
export const canvasAgentBindingSchema = z.discriminatedUnion('kind', [
  z.object({ ...scope, kind: z.literal('CLI'), profileId: entityIdSchema }).strict(),
  z.object({ ...scope, kind: z.literal('API'), provider: z.enum(['OPENAI', 'ANTHROPIC', 'GEMINI']) }).strict(),
])
export type CanvasAgentBindingInput = z.infer<typeof canvasAgentBindingSchema>

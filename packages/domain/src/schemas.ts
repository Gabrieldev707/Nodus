import { z } from 'zod'
import { isAllowedBrowserUrl, normalizeBrowserOrigin } from './browser-policy.js'

export const entityIdSchema = z.uuid()
export const isoTimestampSchema = z.iso.datetime({ offset: true })

export const createProjectInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  workspacePath: z.string().trim().min(1).max(4096),
})

export type CreateProjectInput = z.infer<typeof createProjectInputSchema>

export const startTerminalInputSchema = z.object({
  projectId: entityIdSchema,
  cwd: z.string().trim().min(1).max(4096),
  nodeId: entityIdSchema.nullish(),
})

export const terminalWriteInputSchema = z.object({
  sessionId: entityIdSchema,
  data: z.string().max(1_000_000),
})

export const contextItemTypeSchema = z.enum([
  'USER_INSTRUCTION', 'CONVERSATION_SELECTION', 'NOTE', 'FILE', 'FILE_REFERENCE',
  'GIT_DIFF', 'GIT_STATUS', 'RUN_RESULT', 'DIAGRAM_EXPORT',
])

export const createHandoffInputSchema = z.object({
  projectId: entityIdSchema,
  source: z.object({ kind: z.string().trim().min(1).max(64), id: entityIdSchema.nullable() }),
  destination: z.object({ kind: z.string().trim().min(1).max(64), id: entityIdSchema.nullable() }),
  instruction: z.string().trim().min(1).max(1_000_000),
  context: z.array(z.object({
    id: z.string().trim().min(1).max(256),
    type: contextItemTypeSchema,
    ordinal: z.number().int().nonnegative(),
    included: z.boolean(),
    source: z.record(z.string(), z.unknown()),
    content: z.string().max(10_000_000),
  })).max(10_000),
})

export type CreateHandoffInput = z.infer<typeof createHandoffInputSchema>

export const createSurfaceHandoffInputSchema = z.object({
  projectId: entityIdSchema,
  nodeId: entityIdSchema,
  destinationNodeId: entityIdSchema,
  instruction: z.string().trim().min(1).max(100_000),
})
export type CreateSurfaceHandoffInput = z.infer<typeof createSurfaceHandoffInputSchema>

const browserUrlSchema = z.string().max(8_192).refine((value) => {
  try { normalizeBrowserOrigin(value); return true } catch { return false }
}, 'Expected HTTP(S) URL without credentials')
const browserOriginSchema = browserUrlSchema.refine((value) => {
  try { return normalizeBrowserOrigin(value) === value } catch { return false }
}, 'Expected a canonical exact origin')
export const createBrowserSessionInputSchema = z.object({
  projectId: entityIdSchema, nodeId: entityIdSchema,
  url: browserUrlSchema,
  allowedOrigins: z.array(browserOriginSchema).min(1).max(8),
}).refine((value) => isAllowedBrowserUrl(value.url, value.allowedOrigins), 'Initial URL requires an explicit origin grant')
export const browserSessionScopeSchema = z.object({ projectId: entityIdSchema, sessionId: entityIdSchema })
export const navigateBrowserInputSchema = browserSessionScopeSchema.extend({ url: browserUrlSchema })
export const observeBrowserInputSchema = browserSessionScopeSchema.extend({ runId: entityIdSchema.nullable().default(null) })
export type CreateBrowserSessionInput = z.infer<typeof createBrowserSessionInputSchema>
export type NavigateBrowserInput = z.infer<typeof navigateBrowserInputSchema>
export type ObserveBrowserInput = z.infer<typeof observeBrowserInputSchema>

export const captureConversationSelectionInputSchema = z.object({
  projectId: entityIdSchema,
  providerId: z.string().trim().min(1).max(64),
  conversationSessionId: entityIdSchema.nullable(),
  destination: z.object({
    kind: z.string().trim().min(1).max(64),
    id: entityIdSchema.nullable(),
  }),
  instruction: z.string().trim().min(1).max(1_000_000),
  selectedText: z.string().min(1).max(10_000_000).refine((value) => value.trim().length > 0),
})

export type CaptureConversationSelectionInput = z.infer<typeof captureConversationSelectionInputSchema>

export const nodeTypeSchema = z.enum(['CONVERSATION', 'TERMINAL', 'NOTE', 'DIAGRAM', 'FILES', 'BROWSER'])
const canvasCoordinateSchema = z.number().finite().min(-1_000_000).max(1_000_000)
export const canvasPositionSchema = z.object({ x: canvasCoordinateSchema, y: canvasCoordinateSchema })
export const canvasSizeSchema = z.object({
  width: z.number().finite().min(220).max(1_000_000),
  height: z.number().finite().min(120).max(1_000_000),
})

export const createCanvasNodeInputSchema = z.object({
  projectId: entityIdSchema,
  type: nodeTypeSchema,
  position: canvasPositionSchema,
  size: canvasSizeSchema,
})

export const updateCanvasNodeGeometryInputSchema = z.object({
  projectId: entityIdSchema,
  nodeId: entityIdSchema,
  position: canvasPositionSchema,
  size: canvasSizeSchema,
})

export const createCanvasConnectionInputSchema = z.object({
  projectId: entityIdSchema,
  sourceNodeId: entityIdSchema,
  targetNodeId: entityIdSchema,
})

export type CreateCanvasNodeInput = z.infer<typeof createCanvasNodeInputSchema>
export type UpdateCanvasNodeGeometryInput = z.infer<typeof updateCanvasNodeGeometryInputSchema>
export type CreateCanvasConnectionInput = z.infer<typeof createCanvasConnectionInputSchema>

export const relativeWorkspacePathSchema = z.string().min(1).max(4096).refine((value) => {
  if (value.includes('\\') || value.startsWith('/') || value.includes(':') || value.includes('\0')) return false
  const segments = value.split('/')
  return segments.every((segment) => segment.length > 0 && segment !== '.' && segment !== '..')
}, 'Expected a normalized project-relative path')

export const setFileSelectionInputSchema = z.object({
  projectId: entityIdSchema,
  nodeId: entityIdSchema,
  path: relativeWorkspacePathSchema,
  selected: z.boolean(),
})

const optimisticVersionSchema = z.number().int().nonnegative().nullable()
export const saveNoteInputSchema = z.object({
  projectId: entityIdSchema,
  nodeId: entityIdSchema,
  markdown: z.string().max(2_000_000),
  expectedVersion: optimisticVersionSchema,
})

export const toggleChecklistItemInputSchema = z.object({
  projectId: entityIdSchema,
  noteId: entityIdSchema,
  line: z.number().int().nonnegative(),
  expectedVersion: z.number().int().nonnegative(),
})

const diagramLocalIdSchema = z.string().trim().min(1).max(64).regex(/^[A-Za-z0-9_-]+$/)
export const diagramElementSchema = z.object({
  id: diagramLocalIdSchema,
  kind: z.enum(['CONCEPT', 'PROCESS', 'DECISION', 'RESOURCE']),
  label: z.string().trim().min(1).max(200),
})
export const diagramEdgeSchema = z.object({
  id: diagramLocalIdSchema,
  sourceId: diagramLocalIdSchema,
  targetId: diagramLocalIdSchema,
  label: z.string().trim().max(200),
})
export const saveDiagramInputSchema = z.object({
  projectId: entityIdSchema,
  nodeId: entityIdSchema,
  title: z.string().trim().min(1).max(200),
  elements: z.array(diagramElementSchema).max(256),
  edges: z.array(diagramEdgeSchema).max(512),
  expectedVersion: optimisticVersionSchema,
}).superRefine((diagram, context) => {
  const elementIds = new Set<string>()
  for (const [index, element] of diagram.elements.entries()) {
    if (elementIds.has(element.id)) context.addIssue({ code: 'custom', path: ['elements', index, 'id'], message: 'Duplicate diagram element id' })
    elementIds.add(element.id)
  }
  const edgeIds = new Set<string>()
  for (const [index, edge] of diagram.edges.entries()) {
    if (edgeIds.has(edge.id)) context.addIssue({ code: 'custom', path: ['edges', index, 'id'], message: 'Duplicate diagram edge id' })
    edgeIds.add(edge.id)
    if (!elementIds.has(edge.sourceId) || !elementIds.has(edge.targetId) || edge.sourceId === edge.targetId) {
      context.addIssue({ code: 'custom', path: ['edges', index], message: 'Diagram edge endpoints must be distinct existing elements' })
    }
  }
})

export type SetFileSelectionInput = z.infer<typeof setFileSelectionInputSchema>
export type SaveNoteInput = z.infer<typeof saveNoteInputSchema>
export type ToggleChecklistItemInput = z.infer<typeof toggleChecklistItemInputSchema>
export type SaveDiagramInput = z.infer<typeof saveDiagramInputSchema>

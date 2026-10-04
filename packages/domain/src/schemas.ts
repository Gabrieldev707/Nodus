import { z } from 'zod'
import { isAllowedBrowserUrl, normalizeBrowserOrigin } from './browser-policy.js'

export const entityIdSchema = z.uuid()
export const isoTimestampSchema = z.iso.datetime({ offset: true })

export const createProjectInputSchema = z.object({
  name: z.string().trim().min(1).max(120),
  workspacePath: z.string().trim().min(1).max(4096),
})

export type CreateProjectInput = z.infer<typeof createProjectInputSchema>

export const executionSelectionSchema = z.object({
  executorId: z.enum(['shell', 'codex', 'claude', 'gemini']),
  model: z.string().trim().min(1).max(256).nullable(),
  reasoningMode: z.string().trim().min(1).max(64).nullable(),
  sandboxMode: z.string().trim().min(1).max(64).nullable(),
  permissionMode: z.string().trim().min(1).max(64).nullable(),
}).strict()

export const saveExecutionProfileInputSchema = executionSelectionSchema.extend({
  projectId: entityIdSchema,
  id: entityIdSchema.nullish(),
  name: z.string().trim().min(1).max(80),
  kind: z.enum(['QUICK', 'DEEP_WORK', 'REVIEW', 'CUSTOM']),
  isDefault: z.boolean(),
  expectedVersion: z.number().int().positive().nullish(),
}).strict()

export const configureExecutableNoteInputSchema = z.object({
  projectId: entityIdSchema, noteId: entityIdSchema, enabled: z.boolean(),
  profileId: entityIdSchema.nullable(), advancePolicy: z.enum(['MANUAL', 'ON_SUCCESS']),
}).strict()

export const transitionExecutableItemInputSchema = z.object({
  projectId: entityIdSchema, noteId: entityIdSchema, itemId: entityIdSchema,
  status: z.enum(['TODO', 'RUNNING', 'DONE', 'BLOCKED', 'SKIPPED']),
  reason: z.string().trim().max(1000).nullable().optional(),
}).strict()

export type SaveExecutionProfileInput = z.infer<typeof saveExecutionProfileInputSchema>
export type ConfigureExecutableNoteInput = z.infer<typeof configureExecutableNoteInputSchema>
export type TransitionExecutableItemInput = z.infer<typeof transitionExecutableItemInputSchema>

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
  'USER_INSTRUCTION', 'CONVERSATION_SELECTION', 'CAPTURED_TRANSCRIPT_SELECTION', 'NOTE', 'FILE', 'FILE_REFERENCE',
  'GIT_DIFF', 'GIT_STATUS', 'RUN_RESULT', 'DIAGRAM_EXPORT',
])

export const sourceTypeSchema = z.enum([
  'FILE', 'FOLDER', 'NOTE', 'DIAGRAM', 'GIT_STATUS', 'GIT_DIFF', 'GIT_COMMIT', 'RUN_RESULT',
  'CONVERSATION_SELECTION', 'CAPTURED_TRANSCRIPT_SELECTION', 'WEB_SOURCE', 'DOCUMENTATION_URL', 'REPOSITORY_REFERENCE', 'EXTERNAL_INTEGRATION',
])

const sourceLineRangeSchema = z.object({
  startLine: z.number().int().positive(),
  endLine: z.number().int().positive(),
}).strict().refine((value) => value.endLine >= value.startLine, 'Source range end must not precede start')

const sourceLocatorSchema = z.object({
  path: z.string().max(4096).optional(),
  url: z.string().url().max(8192).refine((value) => {
    const parsed = new URL(value)
    return ['http:', 'https:'].includes(parsed.protocol) && !parsed.username && !parsed.password
  }, 'Expected an HTTP(S) URL without credentials').optional(),
  noteId: entityIdSchema.optional(),
  diagramId: entityIdSchema.optional(),
  runId: entityIdSchema.optional(),
  handoffId: entityIdSchema.optional(),
  observationId: entityIdSchema.optional(),
  revision: z.string().trim().min(1).max(256).regex(/^[A-Za-z0-9._/-]+$/).optional(),
  reference: z.string().trim().min(1).max(4096).optional(),
  integrationKind: z.string().trim().min(1).max(128).regex(/^[A-Za-z0-9._-]+$/).optional(),
  range: sourceLineRangeSchema.optional(),
}).strict()

const sourceOrigins = {
  FILE: 'workspace', FOLDER: 'workspace', NOTE: 'note', DIAGRAM: 'diagram',
  GIT_STATUS: 'repository', GIT_DIFF: 'repository', GIT_COMMIT: 'repository',
  CAPTURED_TRANSCRIPT_SELECTION: 'archive', RUN_RESULT: 'run', CONVERSATION_SELECTION: 'conversation', WEB_SOURCE: 'browser',
  DOCUMENTATION_URL: 'documentation', REPOSITORY_REFERENCE: 'repository', EXTERNAL_INTEGRATION: 'external',
} as const satisfies Record<z.infer<typeof sourceTypeSchema>, string>

const sourceMetadataSchema = z.record(z.string().max(128), z.json()).superRefine((value, context) => {
  if (JSON.stringify(value).length > 65_536) context.addIssue({ code: 'custom', message: 'Source metadata exceeds 64 KiB' })
})

export const createSourceInputSchema = z.object({
  projectId: entityIdSchema,
  type: sourceTypeSchema,
  origin: z.string().trim().min(1).max(128),
  locator: sourceLocatorSchema,
  metadata: sourceMetadataSchema.default({}),
  content: z.string().max(10_000_000).optional(),
  selected: z.boolean().default(false),
}).strict().superRefine((value, context) => {
  if (value.origin !== sourceOrigins[value.type]) {
    context.addIssue({ code: 'custom', path: ['origin'], message: `Expected origin ${sourceOrigins[value.type]} for ${value.type}` })
  }
  const require = (key: keyof z.infer<typeof sourceLocatorSchema>) => {
    if (value.locator[key] === undefined) context.addIssue({ code: 'custom', path: ['locator', key], message: `${String(key)} is required for ${value.type}` })
  }
  if (value.type === 'FILE' || value.type === 'FOLDER') require('path')
  if (value.locator.path && (value.locator.path.includes('\\') || value.locator.path.startsWith('/') || value.locator.path.includes(':') || value.locator.path.includes('\0') || value.locator.path.split('/').some((segment) => !segment || segment === '.' || segment === '..'))) {
    context.addIssue({ code: 'custom', path: ['locator', 'path'], message: 'Expected a normalized project-relative path' })
  }
  if (value.type === 'NOTE') require('noteId')
  if (value.type === 'DIAGRAM') require('diagramId')
  if (value.type === 'GIT_COMMIT') require('revision')
  if (value.type === 'RUN_RESULT') require('runId')
  if (value.type === 'WEB_SOURCE' || value.type === 'DOCUMENTATION_URL') require('url')
  if (value.type === 'CAPTURED_TRANSCRIPT_SELECTION' || value.type === 'CONVERSATION_SELECTION' || value.type === 'REPOSITORY_REFERENCE' || value.type === 'EXTERNAL_INTEGRATION') require('reference')
  if (value.type === 'EXTERNAL_INTEGRATION') require('integrationKind')
  if (value.locator.range && value.type !== 'FILE') context.addIssue({ code: 'custom', path: ['locator', 'range'], message: 'Selected ranges apply only to File Sources' })
  if (['CONVERSATION_SELECTION', 'CAPTURED_TRANSCRIPT_SELECTION', 'WEB_SOURCE', 'EXTERNAL_INTEGRATION'].includes(value.type) && value.content === undefined) {
    context.addIssue({ code: 'custom', path: ['content'], message: `Explicit content is required for ${value.type}` })
  }
})

export const sourceScopeSchema = z.object({ projectId: entityIdSchema, sourceId: entityIdSchema }).strict()
export const setSourceSelectedInputSchema = sourceScopeSchema.extend({ selected: z.boolean() }).strict()
export const compileSourcesInputSchema = z.object({
  projectId: entityIdSchema,
  sourceIds: z.array(entityIdSchema).max(10_000).refine((ids) => new Set(ids).size === ids.length, 'Duplicate Source id'),
}).strict()
export type CreateSourceInput = z.infer<typeof createSourceInputSchema>
export type SetSourceSelectedInput = z.infer<typeof setSourceSelectedInputSchema>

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
  sourceIds: z.array(entityIdSchema).max(10_000).refine((ids) => new Set(ids).size === ids.length, 'Duplicate Source id').optional(),
})
export type CreateSurfaceHandoffInput = z.infer<typeof createSurfaceHandoffInputSchema>
export const confirmSurfaceHandoffInputSchema = z.object({ projectId: entityIdSchema, previewId: entityIdSchema }).strict()
export type ConfirmSurfaceHandoffInput = z.infer<typeof confirmSurfaceHandoffInputSchema>

export const connectionRoutingSchema = z.enum(['SMOOTH', 'STRAIGHT', 'STEP'])
export const updateCanvasConnectionInputSchema = z.object({
  projectId: entityIdSchema,
  connectionId: entityIdSchema,
  routing: connectionRoutingSchema,
  eligibleContextTypes: z.array(contextItemTypeSchema).max(9).refine((types) => new Set(types).size === types.length, 'Duplicate eligibility type'),
}).strict()
export type UpdateCanvasConnectionInput = z.infer<typeof updateCanvasConnectionInputSchema>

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

export const deleteCanvasConnectionInputSchema = z.object({
  projectId: entityIdSchema,
  connectionId: entityIdSchema,
}).strict()

export type CreateCanvasNodeInput = z.infer<typeof createCanvasNodeInputSchema>
export type UpdateCanvasNodeGeometryInput = z.infer<typeof updateCanvasNodeGeometryInputSchema>
export type CreateCanvasConnectionInput = z.infer<typeof createCanvasConnectionInputSchema>
export type DeleteCanvasConnectionInput = z.infer<typeof deleteCanvasConnectionInputSchema>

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
const diagramNumberSchema = z.number().finite().min(-1_000_000).max(1_000_000)
const diagramColorSchema = z.string().trim().min(1).max(32)
const diagramGeometrySchema = z.object({
  x: diagramNumberSchema,
  y: diagramNumberSchema,
  width: z.number().finite().positive().max(100_000),
  height: z.number().finite().positive().max(100_000),
  rotation: z.number().finite().min(-360_000).max(360_000),
}).strict()
const diagramStyleSchema = z.object({
  fill: diagramColorSchema,
  stroke: diagramColorSchema,
  strokeWidth: z.number().finite().min(0).max(32),
  textColor: diagramColorSchema,
}).strict()
const diagramPointSchema = z.object({ x: diagramNumberSchema, y: diagramNumberSchema }).strict()
const diagramAssetSchema = z.object({
  artifactRef: z.string().trim().min(1).max(512).regex(/^diagram-assets\/[A-Za-z0-9_-]+\/[a-f0-9]{64}\.(png|jpg|jpeg|webp|gif)$/),
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp', 'image/gif']),
  byteLength: z.number().int().positive().max(10_000_000),
}).strict()
export const diagramElementSchema = z.object({
  id: diagramLocalIdSchema,
  kind: z.enum(['CONCEPT', 'PROCESS', 'DECISION', 'RESOURCE', 'RECTANGLE', 'ROUNDED_RECTANGLE', 'ELLIPSE', 'DIAMOND', 'TEXT', 'FREEHAND', 'FRAME', 'IMAGE']),
  label: z.string().trim().min(1).max(200),
  geometry: diagramGeometrySchema.optional(),
  style: diagramStyleSchema.optional(),
  parentId: diagramLocalIdSchema.nullable().optional(),
  zIndex: z.number().int().min(-10_000).max(10_000).optional(),
  points: z.array(diagramPointSchema).max(5_000).optional(),
  asset: diagramAssetSchema.nullable().optional(),
}).strict().superRefine((element, context) => {
  if (element.kind === 'FREEHAND' && (!element.points || element.points.length < 2)) context.addIssue({ code: 'custom', path: ['points'], message: 'Freehand elements require at least two points' })
  if (element.kind === 'IMAGE' && !element.asset) context.addIssue({ code: 'custom', path: ['asset'], message: 'Image elements require an artifact reference' })
})
export const diagramEdgeSchema = z.object({
  id: diagramLocalIdSchema,
  sourceId: diagramLocalIdSchema,
  targetId: diagramLocalIdSchema,
  label: z.string().trim().max(200),
  kind: z.enum(['LINE', 'ARROW']).optional(),
  stroke: diagramColorSchema.optional(),
  strokeWidth: z.number().finite().min(0).max(32).optional(),
}).strict()
export const saveDiagramInputSchema = z.object({
  projectId: entityIdSchema,
  nodeId: entityIdSchema,
  title: z.string().trim().min(1).max(200),
  elements: z.array(diagramElementSchema).max(500),
  edges: z.array(diagramEdgeSchema).max(1_000),
  formatVersion: z.literal(2).optional(),
  expectedVersion: optimisticVersionSchema,
}).superRefine((diagram, context) => {
  const elementIds = new Set<string>()
  for (const [index, element] of diagram.elements.entries()) {
    if (elementIds.has(element.id)) context.addIssue({ code: 'custom', path: ['elements', index, 'id'], message: 'Duplicate diagram element id' })
    elementIds.add(element.id)
    if (element.parentId === element.id) context.addIssue({ code: 'custom', path: ['elements', index, 'parentId'], message: 'Diagram element cannot parent itself' })
  }
  const edgeIds = new Set<string>()
  for (const [index, edge] of diagram.edges.entries()) {
    if (edgeIds.has(edge.id)) context.addIssue({ code: 'custom', path: ['edges', index, 'id'], message: 'Duplicate diagram edge id' })
    edgeIds.add(edge.id)
    if (!elementIds.has(edge.sourceId) || !elementIds.has(edge.targetId) || edge.sourceId === edge.targetId) {
      context.addIssue({ code: 'custom', path: ['edges', index], message: 'Diagram edge endpoints must be distinct existing elements' })
    }
  }
  for (const [index, element] of diagram.elements.entries()) {
    if (element.parentId && !elementIds.has(element.parentId)) context.addIssue({ code: 'custom', path: ['elements', index, 'parentId'], message: 'Diagram parent must be an existing element' })
  }
  const elementsById = new Map(diagram.elements.map((element) => [element.id, element]))
  for (const [index, element] of diagram.elements.entries()) {
    const visited = new Set([element.id])
    let parentId = element.parentId
    while (parentId) {
      if (visited.has(parentId)) {
        context.addIssue({ code: 'custom', path: ['elements', index, 'parentId'], message: 'Diagram parent hierarchy cannot contain a cycle' })
        break
      }
      visited.add(parentId)
      parentId = elementsById.get(parentId)?.parentId
    }
  }
})

export type SetFileSelectionInput = z.infer<typeof setFileSelectionInputSchema>
export type SaveNoteInput = z.infer<typeof saveNoteInputSchema>
export type ToggleChecklistItemInput = z.infer<typeof toggleChecklistItemInputSchema>
export type SaveDiagramInput = z.infer<typeof saveDiagramInputSchema>

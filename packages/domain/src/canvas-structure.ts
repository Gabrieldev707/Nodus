import { z } from 'zod'
import { entityIdSchema, nodeTypeSchema } from './schemas.js'
import { NODE_MIN_SIZE } from './canvas-constants.js'
export { NODE_MIN_SIZE } from './canvas-constants.js'
const coordinate = z.number().finite().min(-1e6).max(1e6)
const position = z.object({ x: coordinate, y: coordinate }).strict()
const size = z.object({ width: z.number().finite().positive().max(1e6), height: z.number().finite().positive().max(1e6) }).strict()
export const canvasItemSchema = z.object({ id: entityIdSchema, type: nodeTypeSchema, position, size, frameId: entityIdSchema.nullable() }).strict().refine(item => item.size.width >= NODE_MIN_SIZE[item.type].width && item.size.height >= NODE_MIN_SIZE[item.type].height, 'Size below node type minimum')
export const canvasFrameSchema = z.object({ id: entityIdSchema, title: z.string().trim().min(1).max(200), position, size }).strict().refine(frame => frame.size.width >= 320 && frame.size.height >= 220, 'Size below Frame minimum')
export const canvasPreferencesSchema = z.object({ background: z.enum(['DOTS', 'GRID', 'PLAIN']), intensity: z.number().finite().min(0).max(1), minimap: z.boolean(), snap: z.boolean() }).strict()
export const defaultCanvasPreferences = () => ({ background: 'DOTS' as const, intensity: .35, minimap: true, snap: true })
export const canvasStructureSchema = z.object({ nodes: z.array(canvasItemSchema).max(5000), frames: z.array(canvasFrameSchema).max(1000), preferences: canvasPreferencesSchema }).strict().superRefine((value, context) => {
  const ids = [...value.nodes, ...value.frames].map(item => item.id)
  if (new Set(ids).size !== ids.length) context.addIssue({ code: 'custom', message: 'Duplicate spatial identity' })
  const frames = new Set(value.frames.map(frame => frame.id))
  if (value.nodes.some(node => node.frameId && !frames.has(node.frameId))) context.addIssue({ code: 'custom', message: 'Frame membership is outside this document' })
})
export const canvasCommitInputSchema = z.object({ projectId: entityIdSchema, expectedVersion: z.number().int().nonnegative(), structure: canvasStructureSchema }).strict()
export const canvasNodeScopeSchema = z.object({ projectId: entityIdSchema, nodeId: entityIdSchema }).strict()
export const canvasDocumentSchema = z.object({ projectId: entityIdSchema, version: z.number().int().nonnegative(), structure: canvasStructureSchema, updatedAt: z.string().datetime() }).strict()
export type CanvasItem = z.infer<typeof canvasItemSchema>
export type CanvasFrame = z.infer<typeof canvasFrameSchema>
export type CanvasPreferences = z.infer<typeof canvasPreferencesSchema>
export type CanvasStructure = z.infer<typeof canvasStructureSchema>
export type CanvasCommitInput = z.infer<typeof canvasCommitInputSchema>
export type CanvasDocument = z.infer<typeof canvasDocumentSchema>
export interface CanvasRuntimeItem { nodeId: string; kind: string; status: string; canStop: boolean }

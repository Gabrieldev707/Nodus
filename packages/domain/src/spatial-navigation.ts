import { z } from 'zod'

import { canvasPreferencesSchema, type CanvasStructure } from './canvas-structure.js'
import { entityIdSchema } from './schemas.js'

export const spatialTargetKindSchema = z.enum(['PROJECT', 'SESSION', 'NODE', 'NOTE', 'DIAGRAM', 'RUN_RESULT', 'SOURCE'])
export const spatialTargetSchema = z.object({ kind: spatialTargetKindSchema, projectId: entityIdSchema, entityId: entityIdSchema }).strict()
export type SpatialTarget = z.infer<typeof spatialTargetSchema>

export const favoriteReferenceSchema = z.object({
  id: z.string().trim().min(1).max(120), target: spatialTargetSchema, label: z.string().trim().min(1).max(200), createdAt: z.string().datetime(),
}).strict()
export type FavoriteReference = z.infer<typeof favoriteReferenceSchema>

const viewportSchema = z.object({ x: z.number().finite().min(-1e7).max(1e7), y: z.number().finite().min(-1e7).max(1e7), zoom: z.number().min(.05).max(2.2) }).strict().nullable()
const layoutCoordinateSchema = z.number().finite().min(-1e6).max(1e6)
const layoutPositionSchema = z.object({ x: layoutCoordinateSchema, y: layoutCoordinateSchema }).strict()
const layoutSizeSchema = z.object({ width: z.number().finite().positive().max(1e6), height: z.number().finite().positive().max(1e6) }).strict()
const layoutNodeSchema = z.object({ id: entityIdSchema, position: layoutPositionSchema, size: layoutSizeSchema, frameId: entityIdSchema.nullable() }).strict()
const layoutFrameSchema = z.object({ id: entityIdSchema, title: z.string().trim().min(1).max(200), position: layoutPositionSchema, size: layoutSizeSchema }).strict()
export const workspaceLayoutPresentationSchema = z.object({
  nodes: z.array(layoutNodeSchema).max(5000), frames: z.array(layoutFrameSchema).max(1000), preferences: canvasPreferencesSchema,
  viewport: viewportSchema, selectedNodeIds: z.array(entityIdSchema).max(5000), selectedFrameIds: z.array(entityIdSchema).max(1000),
  inspectorId: entityIdSchema.nullable(), inspectorPinned: z.boolean(), sidebarCollapsed: z.boolean(),
}).strict().refine(value => JSON.stringify(value).length <= 800_000, 'Workspace layout exceeds limit')
export type WorkspaceLayoutPresentation = z.infer<typeof workspaceLayoutPresentationSchema>

export const workspaceLayoutSchema = z.object({
  id: z.string().trim().min(1).max(120), projectId: entityIdSchema, name: z.string().trim().min(1).max(80), version: z.number().int().nonnegative(),
  presentation: workspaceLayoutPresentationSchema, createdAt: z.string().datetime(), updatedAt: z.string().datetime(),
}).strict()
export type WorkspaceLayout = z.infer<typeof workspaceLayoutSchema>

export function spatialTargetKey(target: SpatialTarget): string { return `${target.kind}:${target.projectId}:${target.entityId}` }

export function addFavorite(current: readonly FavoriteReference[], favorite: FavoriteReference): FavoriteReference[] {
  const parsed = favoriteReferenceSchema.parse(favorite)
  const key = spatialTargetKey(parsed.target)
  return [...current.filter(item => spatialTargetKey(item.target) !== key), parsed].slice(-200)
}

export function removeFavorite(current: readonly FavoriteReference[], target: SpatialTarget): FavoriteReference[] {
  const key = spatialTargetKey(spatialTargetSchema.parse(target))
  return current.filter(item => spatialTargetKey(item.target) !== key)
}

export function captureWorkspaceLayout(structure: CanvasStructure, presentation: Omit<WorkspaceLayoutPresentation, 'nodes' | 'frames' | 'preferences'>): WorkspaceLayoutPresentation {
  return workspaceLayoutPresentationSchema.parse({
    nodes: structure.nodes.map(({ id, position, size, frameId }) => ({ id, position, size, frameId })),
    frames: structure.frames, preferences: structure.preferences, ...presentation,
  })
}

export function applyWorkspaceLayout(current: CanvasStructure, saved: WorkspaceLayoutPresentation): { structure: CanvasStructure; presentation: Omit<WorkspaceLayoutPresentation, 'nodes' | 'frames' | 'preferences'> } {
  const layout = workspaceLayoutPresentationSchema.parse(saved)
  const storedNodes = new Map(layout.nodes.map(node => [node.id, node]))
  const storedFrames = new Map(layout.frames.map(frame => [frame.id, frame]))
  const currentFrameIds = new Set(current.frames.map(frame => frame.id))
  const nodeIds = new Set(current.nodes.map(node => node.id))
  const frameIds = new Set(current.frames.map(frame => frame.id))
  const structure = {
    nodes: current.nodes.map(node => {
      const stored = storedNodes.get(node.id)
      return stored ? { ...node, position: stored.position, size: stored.size, frameId: stored.frameId && currentFrameIds.has(stored.frameId) ? stored.frameId : null } : node
    }),
    frames: current.frames.map(frame => storedFrames.get(frame.id) ?? frame),
    preferences: layout.preferences,
  }
  return {
    structure,
    presentation: {
      viewport: layout.viewport,
      selectedNodeIds: layout.selectedNodeIds.filter(id => nodeIds.has(id)),
      selectedFrameIds: layout.selectedFrameIds.filter(id => frameIds.has(id)),
      inspectorId: layout.inspectorId && (nodeIds.has(layout.inspectorId) || frameIds.has(layout.inspectorId)) ? layout.inspectorId : null,
      inspectorPinned: layout.inspectorPinned,
      sidebarCollapsed: layout.sidebarCollapsed,
    },
  }
}

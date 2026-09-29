import { z } from 'zod'

import { canvasStructureSchema } from './canvas-structure.js'
import { notificationPreferencesSchema } from './notification.js'
import { diagramEdgeSchema, diagramElementSchema, entityIdSchema, isoTimestampSchema, nodeTypeSchema, relativeWorkspacePathSchema } from './schemas.js'
import { favoriteReferenceSchema, workspaceLayoutSchema } from './spatial-navigation.js'
import { workSessionSchema } from './work-session.js'

export const NODUS_BUNDLE_FORMAT = 'NODUS_PROJECT_BUNDLE' as const
export const NODUS_BUNDLE_VERSION = 1 as const
export const NODUS_BUNDLE_MAX_BYTES = 25_000_000

const jsonRecord = z.record(z.string().max(128), z.json()).refine(value => JSON.stringify(value).length <= 250_000, 'Metadata exceeds 250 KiB')
const position = z.object({ x: z.number().finite().min(-1e6).max(1e6), y: z.number().finite().min(-1e6).max(1e6) }).strict()
const size = z.object({ width: z.number().finite().min(1).max(1e6), height: z.number().finite().min(1).max(1e6) }).strict()

export const bundleNodeSchema = z.object({
  id: entityIdSchema, type: nodeTypeSchema, position, size, configuration: jsonRecord, visualState: jsonRecord,
  createdAt: isoTimestampSchema, updatedAt: isoTimestampSchema,
}).strict()

export const bundleConnectionSchema = z.object({
  id: entityIdSchema, sourceNodeId: entityIdSchema, targetNodeId: entityIdSchema,
  direction: z.enum(['FORWARD', 'REVERSE', 'BIDIRECTIONAL']), contextPolicy: jsonRecord,
  capabilities: z.array(z.string().trim().min(1).max(128)).max(64), lastHandoffId: z.null(),
  state: z.literal('IDLE'), createdAt: isoTimestampSchema, updatedAt: isoTimestampSchema,
}).strict()

export const bundleNoteSchema = z.object({
  id: entityIdSchema, nodeId: entityIdSchema.nullable(), markdown: z.string().max(2_000_000), version: z.number().int().nonnegative(),
  createdAt: isoTimestampSchema, updatedAt: isoTimestampSchema,
}).strict()

export const bundleDiagramSchema = z.object({
  id: entityIdSchema, nodeId: entityIdSchema, title: z.string().trim().min(1).max(200),
  elements: z.array(diagramElementSchema).max(500), edges: z.array(diagramEdgeSchema).max(1_000),
  formatVersion: z.number().int().positive().max(2), version: z.number().int().nonnegative(),
  createdAt: isoTimestampSchema, updatedAt: isoTimestampSchema,
}).strict()

export const bundleReferenceSchema = z.object({
  id: entityIdSchema, nodeId: entityIdSchema, kind: z.enum(['FILE', 'FOLDER']),
  classification: z.enum(['PORTABLE', 'WORKSPACE_RELATIVE', 'EXTERNAL_REFERENCE', 'UNRESOLVED']),
  path: relativeWorkspacePathSchema.nullable(), externalLabel: z.string().trim().min(1).max(512).nullable(),
  relinkRequired: z.boolean(),
}).strict()

const countsSchema = z.object({ nodes: z.number().int().nonnegative(), connections: z.number().int().nonnegative(), notes: z.number().int().nonnegative(), diagrams: z.number().int().nonnegative(), workSessions: z.number().int().nonnegative(), layouts: z.number().int().nonnegative(), favorites: z.number().int().nonnegative(), references: z.number().int().nonnegative() }).strict()

export const projectBundleV1Schema = z.object({
  format: z.literal(NODUS_BUNDLE_FORMAT), formatVersion: z.literal(NODUS_BUNDLE_VERSION),
  manifest: z.object({
    exportedAt: isoTimestampSchema, sourceProjectLabel: z.string().trim().min(1).max(120),
    sections: z.array(z.enum(['PROJECT', 'CANVAS', 'NODES', 'CONNECTIONS', 'NOTES', 'DIAGRAMS', 'WORK_SESSIONS', 'LAYOUTS', 'FAVORITES', 'SETTINGS', 'REFERENCES'])).min(1).max(11),
    secretsIncluded: z.literal(false), artifactPolicy: z.literal('NONE'), counts: countsSchema,
  }).strict(),
  project: z.object({ name: z.string().trim().min(1).max(120) }).strict(),
  canvas: canvasStructureSchema.nullable(),
  nodes: z.array(bundleNodeSchema).max(5_000), connections: z.array(bundleConnectionSchema).max(10_000),
  notes: z.array(bundleNoteSchema).max(5_000), diagrams: z.array(bundleDiagramSchema).max(2_000),
  workSessions: z.array(workSessionSchema.omit({ projectId: true })).max(200),
  layouts: z.array(workspaceLayoutSchema.omit({ projectId: true })).max(100),
  favorites: z.array(favoriteReferenceSchema).max(200),
  settings: z.object({ notifications: notificationPreferencesSchema.nullable() }).strict(),
  references: z.array(bundleReferenceSchema).max(10_000),
}).strict().superRefine((bundle, context) => {
  const unique = (values: readonly string[], path: string) => {
    if (new Set(values).size !== values.length) context.addIssue({ code: 'custom', path: [path], message: `Duplicate ${path} id` })
  }
  unique(bundle.nodes.map(value => value.id), 'nodes')
  unique(bundle.connections.map(value => value.id), 'connections')
  unique(bundle.notes.map(value => value.id), 'notes')
  unique(bundle.diagrams.map(value => value.id), 'diagrams')
  unique(bundle.workSessions.map(value => value.id), 'workSessions')
  unique(bundle.layouts.map(value => value.id), 'layouts')
  unique(bundle.favorites.map(value => value.id), 'favorites')
  unique(bundle.references.map(value => value.id), 'references')
  const nodeIds = new Set(bundle.nodes.map(value => value.id))
  if (bundle.canvas?.nodes.some(value => !nodeIds.has(value.id))) context.addIssue({ code: 'custom', path: ['canvas', 'nodes'], message: 'Canvas node is outside bundle nodes' })
  if (bundle.connections.some(value => !nodeIds.has(value.sourceNodeId) || !nodeIds.has(value.targetNodeId))) context.addIssue({ code: 'custom', path: ['connections'], message: 'Connection endpoint is outside bundle nodes' })
  if (bundle.notes.some(value => value.nodeId && !nodeIds.has(value.nodeId))) context.addIssue({ code: 'custom', path: ['notes'], message: 'Note node is outside bundle nodes' })
  if (bundle.diagrams.some(value => !nodeIds.has(value.nodeId))) context.addIssue({ code: 'custom', path: ['diagrams'], message: 'Diagram node is outside bundle nodes' })
  if (bundle.references.some(value => !nodeIds.has(value.nodeId))) context.addIssue({ code: 'custom', path: ['references'], message: 'Reference node is outside bundle nodes' })
  for (const reference of bundle.references) {
    if (reference.classification === 'WORKSPACE_RELATIVE' && (!reference.path || reference.externalLabel !== null || reference.relinkRequired)) context.addIssue({ code: 'custom', path: ['references'], message: 'Workspace-relative references must contain only a resolved relative path' })
    if (['EXTERNAL_REFERENCE', 'UNRESOLVED'].includes(reference.classification) && (reference.path !== null || !reference.externalLabel || !reference.relinkRequired)) context.addIssue({ code: 'custom', path: ['references'], message: 'External references must be unresolved and require relinking' })
    if (reference.classification === 'PORTABLE' && reference.relinkRequired) context.addIssue({ code: 'custom', path: ['references'], message: 'Portable references cannot require relinking' })
  }
  const counts = bundle.manifest.counts
  for (const key of Object.keys(counts) as Array<keyof typeof counts>) if (counts[key] !== bundle[key].length) context.addIssue({ code: 'custom', path: ['manifest', 'counts', key], message: `Manifest ${key} count mismatch` })
})

export type ProjectBundleV1 = z.infer<typeof projectBundleV1Schema>
export type BundleReference = z.infer<typeof bundleReferenceSchema>

const forbiddenKey = /(?:api.?key|auth|cookie|credential|password|private.?key|secret|token)/iu
const forbiddenValue = /(?:-----BEGIN(?: [A-Z]+)? PRIVATE KEY-----|gh[pousr]_[A-Za-z0-9]{32,}|sk-[A-Za-z0-9_-]{20,}|AKIA[A-Z0-9]{16}|AIza[0-9A-Za-z_-]{30,}|Bearer\s+[A-Za-z0-9._~+/-]{20,})/u
export function assertBundleContainsNoSecrets(value: unknown): void {
  const visit = (entry: unknown, path: string): void => {
    if (Array.isArray(entry)) return entry.forEach((child, index) => visit(child, `${path}[${index}]`))
    if (typeof entry === 'string' && forbiddenValue.test(entry)) throw new Error(`Bundle contains forbidden secret-shaped value at ${path}`)
    if (!entry || typeof entry !== 'object') return
    for (const [key, child] of Object.entries(entry)) {
      if (forbiddenKey.test(key) && !(path === '$.manifest' && key === 'secretsIncluded' && child === false)) throw new Error(`Bundle contains forbidden secret-shaped field at ${path}.${key}`)
      visit(child, `${path}.${key}`)
    }
  }
  visit(value, '$')
}

export function parseProjectBundle(text: string): ProjectBundleV1 {
  if (new TextEncoder().encode(text).byteLength > NODUS_BUNDLE_MAX_BYTES) throw new Error('Nodus bundle exceeds 25 MB limit')
  let value: unknown
  try { value = JSON.parse(text) } catch { throw new Error('Nodus bundle is malformed JSON') }
  if (value && typeof value === 'object' && 'formatVersion' in value && (value as { formatVersion?: unknown }).formatVersion !== NODUS_BUNDLE_VERSION) throw new Error(`Unsupported Nodus bundle version: ${String((value as { formatVersion?: unknown }).formatVersion)}`)
  assertBundleContainsNoSecrets(value)
  return projectBundleV1Schema.parse(value)
}

import { z } from 'zod'
import type { Project, Run } from './entities.js'
import { entityIdSchema, diagramElementSchema, diagramEdgeSchema } from './schemas.js'
import { favoriteReferenceSchema, workspaceLayoutSchema } from './spatial-navigation.js'

// Core-owned references are append-only; an arbitrary cap would block durable saves.
const ids = z.array(entityIdSchema)
const baseVersion = z.number().int().nonnegative().nullable()
export const sessionVisualSchema = z.object({
  viewport: z.object({ x: z.number().finite().min(-1e7).max(1e7), y: z.number().finite().min(-1e7).max(1e7), zoom: z.number().min(.05).max(2.2) }).strict().nullable(),
  selectedNodeId: entityIdSchema.nullable(),
  selectedNodeIds: z.array(entityIdSchema).max(5000).optional(),
  selectedFrameIds: z.array(entityIdSchema).max(1000).optional(),
  noteDrafts: z.record(entityIdSchema, z.object({ markdown: z.string().max(100000), baseVersion }).strict()),
  diagramDrafts: z.record(entityIdSchema, z.object({ title: z.string().max(200), elements: z.array(diagramElementSchema).max(500), edges: z.array(diagramEdgeSchema).max(1000), baseVersion }).strict()),
  conversationDrafts: z.record(entityIdSchema, z.object({ providerId: z.string().max(120), selection: z.string().max(100000), instruction: z.string().max(10000), destinationId: z.string().max(120) }).strict()).default({}),
}).strict().refine(value => JSON.stringify(value).length <= 500000, 'Session visual state exceeds limit')
export type SessionVisual = z.infer<typeof sessionVisualSchema>
export const emptySessionVisual = (): SessionVisual => ({ viewport: null, selectedNodeId: null, noteDrafts: {}, diagramDrafts: {}, conversationDrafts: {} })
export const workSessionSchema = z.object({
  id: entityIdSchema, projectId: entityIdSchema, title: z.string().min(1).max(200), pinned: z.boolean(), version: z.number().int().nonnegative(),
  visual: sessionVisualSchema, runIds: ids, handoffIds: ids,
  createdAt: z.string().datetime(), updatedAt: z.string().datetime(), lastOpenedAt: z.string().datetime(),
})
export type WorkSession = z.infer<typeof workSessionSchema>
export type WorkSessionSummary = Omit<WorkSession, 'visual' | 'runIds' | 'handoffIds'>
export const PROFILE_AVATAR_MAX_BYTES = 2 * 1024 * 1024
export const PROFILE_AVATAR_MAX_DATA_URI = Math.ceil(PROFILE_AVATAR_MAX_BYTES / 3) * 4 + 32
const avatarDataUri = z.string().max(PROFILE_AVATAR_MAX_DATA_URI).regex(/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/).refine(value => {
  const encoded = value.slice(value.indexOf(',') + 1)
  const padding = encoded.endsWith('==') ? 2 : encoded.endsWith('=') ? 1 : 0
  return encoded.length % 4 === 0 && encoded.length / 4 * 3 - padding <= PROFILE_AVATAR_MAX_BYTES
}, 'Avatar image exceeds 2 MB')
export const localProfileSchema = z.object({ name: z.string().trim().min(1).max(100), role: z.string().trim().max(80).optional(), bio: z.string().trim().max(280).optional(), avatar: avatarDataUri.nullable() }).strict()
const layoutsSchema = z.array(workspaceLayoutSchema).max(100)
const favoritesSchema = z.array(favoriteReferenceSchema).max(200)
export const setupMetadataSchema = z.object({ version: z.literal(1), status: z.enum(['IN_PROGRESS','COMPLETED','SKIPPED']), step: z.number().int().min(0).max(6), updatedAt: z.string().datetime() }).strict()
const navigationPreferencesFields = {
  collapsed: z.boolean(), activeSessionId: entityIdSchema.nullable(), profile: localProfileSchema,
  layouts: layoutsSchema.default([]), favorites: favoritesSchema.default([]), setup: setupMetadataSchema.optional(),
}
export const navigationPreferencesSchema = z.object(navigationPreferencesFields).strict().refine(value => JSON.stringify(value).length <= 2_000_000 + PROFILE_AVATAR_MAX_DATA_URI, 'Navigation preferences exceed limit')
export const navigationPreferencesPatchSchema = z.object({ collapsed: z.boolean(), activeSessionId: entityIdSchema.nullable(), profile: localProfileSchema, layouts: layoutsSchema, favorites: favoritesSchema, setup: setupMetadataSchema }).partial().strict()
export type NavigationPreferences = z.input<typeof navigationPreferencesSchema>
export const defaultNavigationPreferences = (): NavigationPreferences => ({ collapsed: false, activeSessionId: null, profile: { name: 'Nodus User', avatar: null }, layouts: [], favorites: [] })
export const saveWorkSessionSchema = z.object({ id: entityIdSchema, expectedVersion: z.number().int().nonnegative(), visual: sessionVisualSchema }).strict()
export const navigationCommandSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('CREATE'), projectId: entityIdSchema }).strict(),
  z.object({ type: z.literal('OPEN_PROJECT'), projectId: entityIdSchema }).strict(),
  z.object({ type: z.literal('SAVE'), input: saveWorkSessionSchema }).strict(),
  z.object({ type: z.literal('RESTORE'), id: entityIdSchema }).strict(),
  z.object({ type: z.literal('RENAME'), id: entityIdSchema, title: z.string().trim().max(200) }).strict(),
  z.object({ type: z.literal('PIN'), id: entityIdSchema, pinned: z.boolean() }).strict(),
  z.object({ type: z.literal('PREFERENCES'), patch: navigationPreferencesPatchSchema }).strict(),
  z.object({ type: z.literal('HIDE_PROJECT'), id: entityIdSchema }).strict(),
  z.object({ type: z.literal('SHOW_PROJECT'), id: entityIdSchema }).strict(),
])
export type NavigationCommand = z.infer<typeof navigationCommandSchema>
export interface NavigationSnapshot { projects: Project[]; sessions: WorkSessionSummary[]; preferences: NavigationPreferences }
export interface SessionRestore { session: WorkSession; runtime: { id: string; nodeId: string | null; kind: 'TERMINAL' | 'BROWSER'; status: string }[]; runs: Pick<Run, 'id' | 'status' | 'handoffId' | 'startedAt' | 'completedAt'>[] }
export type NavigationResult = NavigationSnapshot | WorkSession | SessionRestore

/** "15/12 17:42" no fuso do computador (nada de UTC cru para quem não é técnico). */
export function formatSessionMoment(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  const two = (value: number) => String(value).padStart(2, '0')
  return `${two(date.getDate())}/${two(date.getMonth() + 1)} ${two(date.getHours())}:${two(date.getMinutes())}`
}

export function sessionFallbackTitle(project: string, createdAt: string): string {
  return `${project.slice(0, 150)} · ${formatSessionMoment(createdAt)}`
}

/** Sessões criadas antes da mudança têm "projeto — 2026-12-15 20:42 UTC": exibe no formato curto local. */
export function friendlySessionTitle(title: string): string {
  return title.replace(/ — (\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}) UTC$/u, (_match, day: string, time: string) => ` · ${formatSessionMoment(`${day}T${time}:00Z`)}`)
}

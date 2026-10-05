import { t } from '../i18n/i18n.js'
import type { FavoriteReference, NodeType, SpatialTarget, WorkspaceLayout, WorkspaceLayoutPresentation } from '@nodus/domain'

export const keyboardOwnerSelector = 'input, textarea, select, [contenteditable="true"], .xterm, [data-canvas-keyboard-owner]'

export function requestedSpatialEntityId(requested: string | null | undefined, selected: string | undefined): string | null {
  return requested === undefined ? selected ?? null : requested
}

export function spatialEntityTarget(projectId: string, entity: Readonly<{ id: string; type: NodeType }>): SpatialTarget {
  return { kind: entity.type === 'NOTE' ? 'NOTE' : entity.type === 'DIAGRAM' ? 'DIAGRAM' : 'NODE', projectId, entityId: entity.id }
}

export function quickLookCapability(type: NodeType): Readonly<{ mode: 'CONTENT' | 'STATUS'; readOnly: true; label: string }> {
  if (type === 'NOTE') return { mode: 'CONTENT', readOnly: true, label: t("ui.markdown_preview_c62183") }
  if (type === 'DIAGRAM') return { mode: 'CONTENT', readOnly: true, label: t("ui.diagram_preview_34538f") }
  if (type === 'FILES') return { mode: 'CONTENT', readOnly: true, label: t("ui.files_preview_241b6b") }
  if (type === 'BROWSER') return { mode: 'CONTENT', readOnly: true, label: t("ui.latest_page_observation_89cbf2") }
  if (type === 'TERMINAL') return { mode: 'STATUS', readOnly: true, label: t("ui.terminal_status_and_scrollback_d44fc9") }
  return { mode: 'STATUS', readOnly: true, label: t("ui.conversation_provider_state_321f9f") }
}

export function favoriteAvailability(favorite: FavoriteReference, available: Readonly<{ projects: ReadonlySet<string>; sessions: ReadonlySet<string>; entities: ReadonlySet<string> }>): Readonly<{ available: boolean; reason: string | null }> {
  if (!available.projects.has(favorite.target.projectId)) return { available: false, reason: 'Project is no longer available' }
  const present = favorite.target.kind === 'PROJECT' ? true : favorite.target.kind === 'SESSION' ? available.sessions.has(favorite.target.entityId) : available.entities.has(favorite.target.entityId)
  return present ? { available: true, reason: null } : { available: false, reason: 'Target is no longer available' }
}

type LayoutMutation =
  | Readonly<{ type: 'RENAME'; id: string; name: string; at: string }>
  | Readonly<{ type: 'UPDATE'; id: string; presentation: WorkspaceLayoutPresentation; at: string }>
  | Readonly<{ type: 'DELETE'; id: string }>

export function layoutMutation(layouts: readonly WorkspaceLayout[], mutation: LayoutMutation): WorkspaceLayout[] {
  if (mutation.type === 'DELETE') return layouts.filter(layout => layout.id !== mutation.id)
  return layouts.map(layout => layout.id !== mutation.id ? layout : {
    ...layout,
    ...(mutation.type === 'RENAME' ? { name: mutation.name.trim() || layout.name } : { presentation: mutation.presentation }),
    version: layout.version + 1,
    updatedAt: mutation.at,
  })
}

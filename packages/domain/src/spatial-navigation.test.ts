import { describe, expect, it } from 'vitest'

import {
  addFavorite,
  applyWorkspaceLayout,
  captureWorkspaceLayout,
  defaultNavigationPreferences,
  navigationPreferencesSchema,
  navigationPreferencesPatchSchema,
  removeFavorite,
  spatialTargetKey,
  workspaceLayoutSchema,
  sessionVisualSchema,
  emptySessionVisual,
  type CanvasStructure,
  type FavoriteReference,
} from './index.js'

const projectId = '10000000-0000-4000-8000-000000000001'
const nodeA = '20000000-0000-4000-8000-000000000001'
const nodeB = '20000000-0000-4000-8000-000000000002'
const frameA = '30000000-0000-4000-8000-000000000001'

const structure = (): CanvasStructure => ({
  nodes: [
    { id: nodeA, type: 'NOTE', position: { x: 10, y: 20 }, size: { width: 240, height: 160 }, frameId: frameA },
    { id: nodeB, type: 'TERMINAL', position: { x: 400, y: 20 }, size: { width: 320, height: 220 }, frameId: null },
  ],
  frames: [{ id: frameA, title: 'Work', position: { x: 0, y: 0 }, size: { width: 760, height: 420 } }],
  preferences: { background: 'DOTS', intensity: .35, minimap: true, snap: true },
})

describe('EV11 durable navigation contracts', () => {
  it('restores legacy Session visuals with an empty provider-neutral conversation draft map', () => {
    const parsed = sessionVisualSchema.parse({ viewport: null, selectedNodeId: null, noteDrafts: {}, diagramDrafts: {} })
    expect(parsed.conversationDrafts).toEqual({})
    expect(emptySessionVisual().conversationDrafts).toEqual({})
  })

  it('restores legacy Navigation Preferences with empty layouts and favorites', () => {
    const parsed = navigationPreferencesSchema.parse({ collapsed: false, activeSessionId: null, profile: { name: 'Nodus User', avatar: null } })
    expect(parsed.layouts).toEqual([])
    expect(parsed.favorites).toEqual([])
    expect(defaultNavigationPreferences()).toMatchObject({ layouts: [], favorites: [] })
  })

  it('does not erase EV11 collections when an unrelated preference is patched', () => {
    expect(navigationPreferencesPatchSchema.parse({ collapsed: true })).toEqual({ collapsed: true })
  })

  it('uses one stable identity for target navigation and favorite de-duplication', () => {
    const first: FavoriteReference = { id: 'favorite-1', target: { kind: 'NODE', projectId, entityId: nodeA }, label: 'Plan', createdAt: '2026-09-12T00:00:00.000Z' }
    const renamed: FavoriteReference = { ...first, id: 'favorite-2', label: 'Plan renamed' }
    expect(spatialTargetKey(first.target)).toBe(`NODE:${projectId}:${nodeA}`)
    expect(addFavorite([], first)).toEqual([first])
    expect(addFavorite([first], renamed)).toEqual([renamed])
    expect(removeFavorite([renamed], renamed.target)).toEqual([])
  })

  it('captures presentation and applies it only to entities that still exist', () => {
    const captured = captureWorkspaceLayout(structure(), {
      viewport: { x: -120, y: 80, zoom: .8 }, selectedNodeIds: [nodeA], selectedFrameIds: [],
      inspectorId: nodeA, inspectorPinned: true, sidebarCollapsed: true,
    })
    const current: CanvasStructure = {
      ...structure(),
      nodes: [
        { ...structure().nodes[0]!, position: { x: 900, y: 900 }, size: { width: 300, height: 200 }, frameId: null },
        { id: '20000000-0000-4000-8000-000000000099', type: 'BROWSER', position: { x: 700, y: 20 }, size: { width: 300, height: 200 }, frameId: null },
      ],
      frames: [],
    }
    const applied = applyWorkspaceLayout(current, captured)
    expect(applied.structure.nodes.find(node => node.id === nodeA)).toMatchObject({ position: { x: 10, y: 20 }, size: { width: 240, height: 160 }, frameId: null })
    expect(applied.structure.nodes.find(node => node.id.endsWith('99'))).toMatchObject({ position: { x: 700, y: 20 } })
    expect(applied.structure.frames).toEqual([])
    expect(applied.presentation).toMatchObject({ viewport: { x: -120, y: 80, zoom: .8 }, selectedNodeIds: [nodeA], inspectorId: nodeA, inspectorPinned: true, sidebarCollapsed: true })
  })

  it('rejects layout payloads that can duplicate content or exceed bounded records', () => {
    const value = captureWorkspaceLayout(structure(), { viewport: null, selectedNodeIds: [], selectedFrameIds: [], inspectorId: null, inspectorPinned: false, sidebarCollapsed: false })
    expect(workspaceLayoutSchema.safeParse({ id: 'layout-1', projectId, name: 'Work', version: 0, presentation: value, createdAt: '2026-09-12T00:00:00.000Z', updatedAt: '2026-09-12T00:00:00.000Z', nodes: [] }).success).toBe(false)
    expect(workspaceLayoutSchema.safeParse({ id: 'layout-1', projectId, name: 'Work', version: 0, presentation: { ...value, nodes: Array.from({ length: 5001 }, () => value.nodes[0]) }, createdAt: '2026-09-12T00:00:00.000Z', updatedAt: '2026-09-12T00:00:00.000Z' }).success).toBe(false)
  })
})

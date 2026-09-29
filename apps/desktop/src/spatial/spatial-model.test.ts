import { describe, expect, it } from 'vitest'

import {
  favoriteAvailability,
  keyboardOwnerSelector,
  layoutMutation,
  quickLookCapability,
  requestedSpatialEntityId,
  spatialEntityTarget,
} from './spatial-model.js'

const projectId = '10000000-0000-4000-8000-000000000001'
const nodeId = '20000000-0000-4000-8000-000000000001'

describe('EV11 renderer spatial rules', () => {
  it('keeps null as a closed transient surface and uses selection only for an omitted target', () => {
    expect(requestedSpatialEntityId(null, nodeId)).toBeNull()
    expect(requestedSpatialEntityId(undefined, nodeId)).toBe(nodeId)
    expect(requestedSpatialEntityId(undefined, undefined)).toBeNull()
  })

  it('maps Note and Diagram nodes to their stable entity identity', () => {
    expect(spatialEntityTarget(projectId, { id: nodeId, type: 'NOTE' })).toEqual({ kind: 'NOTE', projectId, entityId: nodeId })
    expect(spatialEntityTarget(projectId, { id: nodeId, type: 'DIAGRAM' })).toEqual({ kind: 'DIAGRAM', projectId, entityId: nodeId })
    expect(spatialEntityTarget(projectId, { id: nodeId, type: 'TERMINAL' })).toEqual({ kind: 'NODE', projectId, entityId: nodeId })
  })

  it('keeps Space owned by every editable or interactive work surface', () => {
    expect(keyboardOwnerSelector).toContain('textarea')
    expect(keyboardOwnerSelector).toContain('.xterm')
    expect(keyboardOwnerSelector).toContain('[data-canvas-keyboard-owner]')
    expect(keyboardOwnerSelector).toContain('[contenteditable="true"]')
  })

  it('defines truthful read-mostly previews for every node type', () => {
    expect(quickLookCapability('NOTE')).toMatchObject({ mode: 'CONTENT', readOnly: true })
    expect(quickLookCapability('DIAGRAM')).toMatchObject({ mode: 'CONTENT', readOnly: true })
    expect(quickLookCapability('TERMINAL')).toMatchObject({ mode: 'STATUS', readOnly: true })
    expect(quickLookCapability('CONVERSATION')).toMatchObject({ mode: 'STATUS', readOnly: true })
  })

  it('marks removed favorite targets unavailable without dropping their reference', () => {
    const favorite = { id: 'favorite-1', target: { kind: 'NODE' as const, projectId, entityId: nodeId }, label: 'Terminal', createdAt: '2026-09-12T00:00:00.000Z' }
    expect(favoriteAvailability(favorite, { projects: new Set([projectId]), sessions: new Set(), entities: new Set([nodeId]) })).toEqual({ available: true, reason: null })
    expect(favoriteAvailability(favorite, { projects: new Set([projectId]), sessions: new Set(), entities: new Set() })).toEqual({ available: false, reason: 'Target is no longer available' })
  })

  it('renames, updates and deletes layouts explicitly without affecting siblings', () => {
    const layout = { id: 'layout-1', projectId, name: 'Work', version: 0, presentation: {} as never, createdAt: '2026-09-12T00:00:00.000Z', updatedAt: '2026-09-12T00:00:00.000Z' }
    const sibling = { ...layout, id: 'layout-2', name: 'Review' }
    expect(layoutMutation([layout, sibling], { type: 'RENAME', id: layout.id, name: 'Deep work', at: '2026-09-12T01:00:00.000Z' })[0]).toMatchObject({ name: 'Deep work', version: 1 })
    expect(layoutMutation([layout, sibling], { type: 'DELETE', id: layout.id }).map(item => item.id)).toEqual(['layout-2'])
  })
})

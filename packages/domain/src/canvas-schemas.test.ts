import { describe, expect, it } from 'vitest'

import {
  createCanvasConnectionInputSchema,
  createCanvasNodeInputSchema,
  updateCanvasNodeGeometryInputSchema,
} from './schemas.js'

const projectId = '9d74067e-3df0-44d2-b214-f9debf646c95'

describe('Canvas boundary schemas', () => {
  it('accepts only the frozen V1 node taxonomy with bounded geometry', () => {
    const validTypes = ['CONVERSATION', 'TERMINAL', 'NOTE', 'DIAGRAM', 'FILES', 'BROWSER']
    for (const type of validTypes) {
      expect(createCanvasNodeInputSchema.safeParse({
        projectId, type, position: { x: 120, y: -40 }, size: { width: 280, height: 180 },
      }).success).toBe(true)
    }
    expect(createCanvasNodeInputSchema.safeParse({
      projectId, type: 'TASK', position: { x: 0, y: 0 }, size: { width: 280, height: 180 },
    }).success).toBe(false)
  })

  it('rejects non-finite positions and unusably small nodes', () => {
    expect(updateCanvasNodeGeometryInputSchema.safeParse({
      projectId, nodeId: '2539baf9-af3c-42b4-982d-ea64baa76440',
      position: { x: Number.NaN, y: 0 }, size: { width: 280, height: 180 },
    }).success).toBe(false)
    expect(updateCanvasNodeGeometryInputSchema.safeParse({
      projectId, nodeId: '2539baf9-af3c-42b4-982d-ea64baa76440',
      position: { x: 0, y: 0 }, size: { width: 100, height: 50 },
    }).success).toBe(false)
  })

  it('requires two valid node IDs for an explicit connection command', () => {
    expect(createCanvasConnectionInputSchema.safeParse({
      projectId,
      sourceNodeId: '2539baf9-af3c-42b4-982d-ea64baa76440',
      targetNodeId: '54148376-f6b7-4ecc-9a9e-6e9f033c3bc6',
    }).success).toBe(true)
    expect(createCanvasConnectionInputSchema.safeParse({
      projectId, sourceNodeId: 'not-an-id', targetNodeId: 'also-not-an-id',
    }).success).toBe(false)
  })
})


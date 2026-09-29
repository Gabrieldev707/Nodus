import { describe, expect, it } from 'vitest'

import { inspectorPresentation } from './inspector-presentation.js'

describe('post-EV11 adaptive Inspector presentation', () => {
  it.each([
    [1440, 'WIDE', 440, true],
    [1200, 'MEDIUM', 420, true],
    [1000, 'NARROW', 340, false],
    [880, 'COMPACT', 880, false],
  ] as const)('maps %ipx to %s without making the Canvas impossible', (workspaceWidth, mode, maximumWidth, reservesCanvas) => {
    expect(inspectorPresentation(workspaceWidth, 680)).toEqual({ mode, width: maximumWidth, reservesCanvas })
  })

  it('keeps user width inside the presentation-specific safe range', () => {
    expect(inspectorPresentation(1440, 260).width).toBe(320)
    expect(inspectorPresentation(1440, 390).width).toBe(390)
    expect(inspectorPresentation(1200, 680).width).toBe(420)
    expect(inspectorPresentation(1000, 680).width).toBe(340)
  })
})

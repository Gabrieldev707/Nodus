import { describe, expect, it } from 'vitest'

import { inspectorPresentation, inspectorTarget } from './inspector-presentation.js'

describe('EV13-B Canvas-protecting Inspector', () => {
  it.each([
    [1368, 'WIDE', 440, true],
    [1048, 'MEDIUM', 440, true],
    [960, 'MEDIUM', 400, true],
    [959, 'NARROW', 440, false],
    [880, 'NARROW', 440, false],
    [860, 'NARROW', 440, false],
    [859, 'NARROW', 440, false],
    [836, 'NARROW', 440, false],
    [656, 'NARROW', 440, false],
    [576, 'NARROW', 440, false],
    [256, 'COMPACT', 256, false],
  ] as const)('maps %ipx to %s without making the Canvas impossible', (workspaceWidth, mode, maximumWidth, reservesCanvas) => {
    expect(inspectorPresentation(workspaceWidth, 680)).toMatchObject({ mode, width: maximumWidth, reservesCanvas })
  })

  it('keeps user width inside the presentation-specific safe range', () => {
    expect(inspectorPresentation(1440, 260).width).toBe(320)
    expect(inspectorPresentation(1440, 390).width).toBe(390)
    expect(inspectorPresentation(960, 260).width).toBe(300)
    expect(inspectorPresentation(960, 390).width).toBe(390)
    expect(inspectorPresentation(960, 680).width).toBe(400)
    expect(inspectorPresentation(576, 340).width).toBe(340)
  })

  it.each([960, 961, 1000, 1048, 1080, 1299, 1300, 1368])('leaves at least 560px when docked in %ipx', workspace => {
    const presentation = inspectorPresentation(workspace, 10_000)
    expect(presentation.reservesCanvas).toBe(true)
    expect(workspace - presentation.width).toBeGreaterThanOrEqual(560)
  })

  it('provides truthful accessible resize limits', () => {
    expect(inspectorPresentation(1368, 340)).toMatchObject({ minWidth: 320, maxWidth: 440 })
    expect(inspectorPresentation(960, 340)).toMatchObject({ minWidth: 300, maxWidth: 400 })
  })

  it('keeps startup and malformed measurements finite and non-negative', () => {
    for (const workspace of [0, -1, Number.NaN]) {
      const presentation = inspectorPresentation(workspace, Number.NaN)
      expect(presentation.width).toBe(0)
      expect(presentation.reservesCanvas).toBe(false)
    }
    expect(inspectorPresentation(960, Number.NaN).width).toBe(340)
  })
})

describe('Inspector identity recovery', () => {
  it('opens the selected node instead of an unrelated remembered node', () => {
    expect(inspectorTarget(['files'], 'note', ['files', 'note'])).toBe('files')
  })
  it('ignores deleted selections, recovers only a valid remembered identity, and otherwise clears', () => {
    expect(inspectorTarget(['deleted', 'terminal'], 'note', ['terminal', 'note'])).toBe('terminal')
    expect(inspectorTarget(['deleted'], 'note', ['note'])).toBe('note')
    expect(inspectorTarget(['deleted'], 'deleted', ['note'])).toBeNull()
  })
})

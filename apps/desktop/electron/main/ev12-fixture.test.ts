import { describe, expect, it, vi } from 'vitest'

import { ensureEv12Fixture, validateEv12Fixture } from './ev12-fixture.js'

describe('EV12 native evidence fixture isolation', () => {
  it('accepts only an unpackaged synthetic temp workspace with a contained database', () => {
    expect(() => validateEv12Fixture(false, 'C:\\Temp\\nodus-ev12-native-a', 'C:\\Temp', 'C:\\Temp\\nodus-ev12-native-a\\nodus.sqlite')).not.toThrow()
    expect(() => validateEv12Fixture(true, 'C:\\Temp\\nodus-ev12-native-a', 'C:\\Temp', 'C:\\Temp\\nodus-ev12-native-a\\nodus.sqlite')).toThrow()
    expect(() => validateEv12Fixture(false, 'C:\\Dev\\Nodus', 'C:\\Temp', 'C:\\Dev\\Nodus\\nodus.sqlite')).toThrow()
    expect(() => validateEv12Fixture(false, 'C:\\Temp\\nodus-ev12-native-a', 'C:\\Temp', 'C:\\outside.sqlite')).toThrow()
  })

  it('seeds all three policy decisions plus contextual pending and recent records without an external operation', async () => {
    const project = { id: 'project-1', workspacePath: 'C:\\Temp\\nodus-ev12-native-a' }
    const pending: Array<Record<string, unknown>> = []
    const recent: Array<Record<string, unknown>> = []
    const authorize = vi.fn((input: Record<string, unknown>) => {
      pending.push({ ...input, id: String(input.resource), status: 'PENDING' })
      return new Promise<void>((_resolve, reject) => { if (input.resource === 'fixture:blocked-upload') (pending.at(-1) as Record<string, unknown>).reject = reject })
    })
    const resolve = vi.fn(async ({ requestId }: { requestId: string }) => {
      const index = pending.findIndex(request => request.id === requestId); const [request] = pending.splice(index, 1)
      recent.push({ ...request, status: 'DENIED' }); (request?.reject as ((error: Error) => void) | undefined)?.(new Error('denied'))
    })
    const core = {
      projectService: { list: () => [project] },
      canvasService: { snapshot: () => ({ nodes: [{ id: 'node-1', type: 'BROWSER' }] }) },
      permissionService: { saveRule: vi.fn(), authorize, resolve, snapshot: () => ({ pending, recent, rules: [] }) },
    }
    await ensureEv12Fixture(core as never, false, project.workspacePath, 'C:\\Temp', 'C:\\Temp\\nodus-ev12-native-a\\nodus.sqlite')
    expect(core.permissionService.saveRule.mock.calls.map(([rule]) => rule.decision)).toEqual(['ALLOW', 'ASK', 'DENY'])
    expect(recent).toEqual([expect.objectContaining({ resource: 'fixture:blocked-upload', status: 'DENIED' })])
    expect(pending).toEqual([expect.objectContaining({ resource: 'external:backup-location', status: 'PENDING' })])
  })
})

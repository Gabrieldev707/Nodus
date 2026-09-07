import { expect, it, vi } from 'vitest'
import { registerCanvasStructureIpc } from './canvas-structure-ipc.js'
it('rejects untrusted and malformed input before fixed GraphQL execution', async () => {
  const handlers = new Map<string, (event: unknown, input?: unknown) => unknown>(); const query = vi.fn().mockResolvedValue('[]')
  const detach = registerCanvasStructureIpc({ handle: (name, handler) => { handlers.set(name, handler) }, removeHandler: name => { handlers.delete(name) } }, query, event => event === 'trusted')
  await expect(handlers.get('nodus:canvas-structure:runtime')!('foreign', '550e8400-e29b-41d4-a716-446655440000')).rejects.toThrow(/Untrusted/)
  await expect(handlers.get('nodus:canvas-structure:snapshot')!('trusted', 'bad')).rejects.toThrow()
  expect(query).not.toHaveBeenCalled()
  expect(await handlers.get('nodus:canvas-structure:runtime')!('trusted', '550e8400-e29b-41d4-a716-446655440000')).toEqual([])
  expect(query.mock.calls[0]?.[0]).toBe('query($projectId: ID!) { canvasRuntime(projectId: $projectId) }')
  detach(); expect(handlers.size).toBe(0)
})

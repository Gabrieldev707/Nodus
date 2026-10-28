import { describe, expect, it, vi } from 'vitest'
import { BuilderRemoteService } from './builder-remote-service.js'

const projectId = '10000000-0000-4000-8000-000000000001', model = 'nvidia/nemotron-3-super-120b-a12b:free' as const
const request = { projectId, answers: { idea: 'Explicit public app idea', region: '', goal: 'BUILD' as const, research: false, acknowledgedMissing: [] }, request: 'Suggest a public Library composition' }
function fixture() {
  const network = vi.fn<typeof fetch>(async () => { throw new Error('Synthetic offline transport') })
  const credentials = { available: () => true, configured: () => true, read: vi.fn(() => 'synthetic protected fixture'), save() {}, remove() {} }
  const create = () => new BuilderRemoteService({ credentials, config: { read: () => ({ provider: 'OPENROUTER', model }), save() {} }, validateProject() {}, fetch: network })
  return { network, credentials, create }
}
describe('EV15-E remote consent lifecycle', () => {
  it('cannot transfer one-use authorization into a restarted service with the same persisted configuration', async () => {
    const f = fixture(), first = f.create(), preview = first.prepare(request), second = f.create()
    expect(second.status()).toMatchObject({ provider: 'OPENROUTER', model, persistentConsent: false })
    await expect(second.decide({ projectId, previewId: preview.id, decision: 'ALLOW_ONCE' })).rejects.toThrow('not found')
    expect(f.network).not.toHaveBeenCalled(); expect(f.credentials.read).not.toHaveBeenCalled()
  })
  it('consumes authorized offline attempts without reading credentials or inventing a proposal/fallback', async () => {
    const f = fixture(), service = f.create(), preview = service.prepare(request)
    expect(preview.destination).toBe('https://openrouter.ai/api/v1/chat/completions'); expect(preview.model).toBe(model)
    expect(preview.excluded).toContain('Project files and private Sources')
    const decision = { projectId, previewId: preview.id, decision: 'ALLOW_ONCE' as const }
    await expect(service.decide(decision)).rejects.toThrow('guided Builder remains available')
    await expect(service.decide(decision)).rejects.toThrow('not found')
    expect(f.network).toHaveBeenCalledOnce(); expect(f.credentials.read).not.toHaveBeenCalled()
    expect(preview.payload).not.toContain('synthetic protected fixture')
  })
})

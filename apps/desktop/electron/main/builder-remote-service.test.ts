import { builtInBlueprints } from '@nodus/domain'
import { describe, expect, it, vi } from 'vitest'
import { BuilderRemoteService } from './builder-remote-service.js'
import { registerBuilderRemoteIpc } from './builder-remote-ipc.js'
import type { RemoteBuilderConfig } from '../shared/builder-remote.js'
const projectId = '10000000-0000-4000-8000-000000000001', otherProject = '10000000-0000-4000-8000-000000000002'
const model = 'nvidia/nemotron-3-super-120b-a12b:free' as const
const request = { projectId, answers: { idea: 'Synthetic bicycle catalog', region: 'Fortaleza', goal: 'BUILD' as const, research: false, acknowledgedMissing: [] }, request: 'Choose a public Blueprint for this synthetic catalog' }
const proposal = { blueprintId: 'web_app', blueprintVersion: builtInBlueprints.find(item => item.id === 'web_app')!.version, explanation: 'Public app structure', questions: [] }
const catalog = { data: [{ id: model, pricing: { prompt: '0', completion: '0' } }] }
function fixture(response: unknown = { choices: [{ message: { content: JSON.stringify(proposal) } }], usage: { cost: 0 } }) {
  let config: RemoteBuilderConfig = { provider: 'OPENROUTER', model }, now = Date.now(), key: string | null = 'protected-fixture-value'
  const network = vi.fn<typeof fetch>(async url => new Response(JSON.stringify(String(url).endsWith('/models') ? catalog : response), { status: 200 }))
  const credentials = { available: vi.fn(() => true), configured: vi.fn(() => key !== null), read: vi.fn(() => key), save: vi.fn((value: string) => { key = value }), remove: vi.fn(() => { key = null }) }
  const service = new BuilderRemoteService({ credentials, config: { read: () => config, save: value => { config = value } }, validateProject: id => { if (id !== projectId && id !== otherProject) throw new Error('Unknown project') }, fetch: network, now: () => now, timeoutMs: 10 })
  return { service, network, credentials, advance: () => { now += 300_001 } }
}
describe('Remote Builder authorization boundary', () => {
  it('prepares exact public-only payload locally without reading a secret or calling a provider', () => {
    const f = fixture(), preview = f.service.prepare(request)
    expect(preview.capability).toBe('BUILDER_ASSISTANCE'); expect(preview.provider).toBe('OPENROUTER')
    expect(JSON.parse(preview.payload)).toMatchObject({ model, provider: { max_price: { prompt: 0, completion: 0 }, allow_fallbacks: false } })
    expect(preview.payload).not.toContain(projectId); expect(preview.payload).not.toContain('protected-fixture-value')
    expect(f.network).not.toHaveBeenCalled(); expect(f.credentials.read).not.toHaveBeenCalled()
    expect(() => f.service.prepare({ ...request, privateSources: [] })).toThrow()
  })
  it('cancel consumes consent and never calls a provider', async () => {
    const f = fixture(), preview = f.service.prepare(request), decision = { projectId, previewId: preview.id, decision: 'CANCEL' as const }
    expect(await f.service.decide(decision)).toEqual({ status: 'CANCELLED' }); expect(f.network).not.toHaveBeenCalled()
    await expect(f.service.decide({ ...decision, decision: 'ALLOW_ONCE' })).rejects.toThrow('not found')
  })
  it('enforces project scope without consuming another project authorization', async () => {
    const f = fixture(), preview = f.service.prepare(request)
    await expect(f.service.decide({ projectId: otherProject, previewId: preview.id, decision: 'ALLOW_ONCE' })).rejects.toThrow('not found')
    expect(f.network).not.toHaveBeenCalled(); expect((await f.service.decide({ projectId, previewId: preview.id, decision: 'CANCEL' })).status).toBe('CANCELLED')
  })
  it('rejects expiry and configuration changes before network activity', async () => {
    const f = fixture(), first = f.service.prepare(request); f.advance()
    await expect(f.service.decide({ projectId, previewId: first.id, decision: 'ALLOW_ONCE' })).rejects.toThrow('expired')
    const next = f.service.prepare(request); f.service.configure({ provider: 'NONE', model })
    await expect(f.service.decide({ projectId, previewId: next.id, decision: 'ALLOW_ONCE' })).rejects.toThrow('not found'); expect(f.network).not.toHaveBeenCalled()
  })
  it('rejects paid models, arbitrary destinations, capabilities and credential-like prompt values', () => {
    const f = fixture()
    expect(() => f.service.configure({ provider: 'OPENROUTER', model: model.replace(':free', '') })).toThrow()
    expect(() => f.service.configure({ provider: 'OPENROUTER', model, destination: 'https://attacker.invalid' })).toThrow()
    expect(() => f.service.prepare({ ...request, capability: 'PROJECT_FILE_USE' })).toThrow()
    expect(() => f.service.prepare({ ...request, request: `sk-or-v1-${'a'.repeat(64)}` })).toThrow('credential-like')
  })
  it('rechecks zero pricing before accessing credentials or sending a completion', async () => {
    const f = fixture(), preview = f.service.prepare(request)
    f.network.mockResolvedValueOnce(new Response(JSON.stringify({ data: [{ id: model, pricing: { prompt: '0.000001', completion: '0' } }] })))
    await expect(f.service.decide({ projectId, previewId: preview.id, decision: 'ALLOW_ONCE' })).rejects.toThrow('entirely free')
    expect(f.network).toHaveBeenCalledTimes(1); expect(f.credentials.read).not.toHaveBeenCalled()
  })
  it('sends exactly the reviewed payload once, through pinned HTTPS with redirects denied', async () => {
    const f = fixture(), preview = f.service.prepare(request), decision = { projectId, previewId: preview.id, decision: 'ALLOW_ONCE' as const }
    const result = await f.service.decide(decision)
    expect(result).toMatchObject({ status: 'PROPOSAL', proposal, payloadSha256: preview.payloadSha256 })
    expect(f.network.mock.calls[1]).toMatchObject(['https://openrouter.ai/api/v1/chat/completions', { method: 'POST', redirect: 'error', body: preview.payload }])
    expect(f.network.mock.calls[0]?.[1]?.headers).toBeUndefined()
    await expect(f.service.decide(decision)).rejects.toThrow('not found'); expect(f.network).toHaveBeenCalledTimes(2)
  })
  it.each([
    { choices: [{ message: { content: 'not JSON' } }] },
    { choices: [{ message: { content: JSON.stringify({ ...proposal, blueprintId: 'invented' }) } }] },
    { choices: [{ message: { content: JSON.stringify({ ...proposal, execute: true }) } }] },
    { choices: [{ message: { content: JSON.stringify(proposal), tool_calls: [{ function: { name: 'execute' } }] } }] },
    { choices: [{ message: { content: JSON.stringify(proposal) } }], usage: { cost: 1 } },
  ])('rejects malformed, invented, privileged, tool or priced output %#', async response => {
    const f = fixture(response), preview = f.service.prepare(request)
    await expect(f.service.decide({ projectId, previewId: preview.id, decision: 'ALLOW_ONCE' })).rejects.toThrow()
  })
  it.each([401, 429, 503])('reports HTTP %i without echoing provider body or credential', async status => {
    const f = fixture(), preview = f.service.prepare(request)
    f.network.mockResolvedValueOnce(new Response(JSON.stringify(catalog))).mockResolvedValueOnce(new Response('protected-fixture-value', { status }))
    const result = await f.service.decide({ projectId, previewId: preview.id, decision: 'ALLOW_ONCE' }).catch(error => String(error))
    expect(result).not.toContain('protected-fixture-value'); expect(result).toContain(status === 429 ? 'rate limit' : status === 401 ? 'credential or access' : 'HTTP 503')
  })
  it('handles timeout and leaves deterministic composition untouched', async () => {
    const f = fixture(), preview = f.service.prepare(request)
    f.network.mockImplementation((_url, init) => new Promise((_resolve, reject) => init?.signal?.addEventListener('abort', () => reject(new Error('transport details must not be exposed')))))
    await expect(f.service.decide({ projectId, previewId: preview.id, decision: 'ALLOW_ONCE' })).rejects.toThrow('timed out or was cancelled')
    expect(f.service.status().provider).toBe('OPENROUTER')
  })
  it('revocation during public catalog fetch prevents credential access and completion dispatch', async () => {
    const f = fixture(), preview = f.service.prepare(request); let resume!: (response: Response) => void
    f.network.mockImplementationOnce(() => new Promise(resolve => { resume = resolve }))
    const pending = f.service.decide({ projectId, previewId: preview.id, decision: 'ALLOW_ONCE' })
    f.service.disconnect(); resume(new Response(JSON.stringify(catalog)))
    await expect(pending).rejects.toThrow('revoked'); expect(f.network).toHaveBeenCalledTimes(1); expect(f.credentials.read).not.toHaveBeenCalled()
  })
  it('fails closed when protected credential storage is unavailable', () => {
    const f = fixture(); f.credentials.available.mockReturnValue(false)
    expect(() => f.service.prepare(request)).toThrow('protected credential'); expect(f.network).not.toHaveBeenCalled()
  })
  it('rejects remote-frame access to every IPC operation before any service call', () => {
    const f = fixture(), handlers = new Map<string, (event: unknown, value: unknown) => unknown>()
    const ipc = { handle: (name: string, operation: (event: unknown, value: unknown) => unknown) => { handlers.set(name, operation) }, removeHandler: (name: string) => { handlers.delete(name) } }
    const dispose = registerBuilderRemoteIpc(ipc, f.service, event => event === 'trusted-main-frame')
    for (const handler of handlers.values()) expect(() => handler('remote-provider', request)).toThrow('Untrusted')
    expect(() => handlers.get('nodus:builder-remote:credential')!('trusted-main-frame', { provider: 'OPENROUTER', secret: 'invalid' })).toThrow('Invalid OpenRouter credential format')
    expect(f.network).not.toHaveBeenCalled(); expect(f.credentials.save).not.toHaveBeenCalled(); dispose(); expect(handlers.size).toBe(0)
  })
})

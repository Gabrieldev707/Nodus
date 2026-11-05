import { builtInBlueprints } from '@nodus/domain'
import { describe, expect, it, vi } from 'vitest'
import { BuilderRemoteService } from './builder-remote-service.js'
import { registerBuilderRemoteIpc } from './builder-remote-ipc.js'
import type { RemoteBuilderConfig } from '../shared/builder-remote.js'
const projectId = '10000000-0000-4000-8000-000000000001', otherProject = '10000000-0000-4000-8000-000000000002'
const model = 'nvidia/nemotron-3-super-120b-a12b:free' as const
const request = { projectId, answers: { idea: 'Synthetic bicycle catalog', region: 'Fortaleza', goal: 'BUILD' as const, research: false, acknowledgedMissing: [] }, request: 'Choose a public Blueprint for this synthetic catalog' }
const proposal = { blueprintId: 'flow_web_app', blueprintVersion: builtInBlueprints.find(item => item.id === 'flow_web_app')!.version, explanation: 'Public app structure', questions: [] }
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
    const body = JSON.parse(preview.payload)
    expect(body.reasoning).toEqual({ enabled: false, exclude: true })
    const publicCatalog = JSON.parse(body.messages[1].content).library
    expect(publicCatalog).toHaveLength(27)
    expect(publicCatalog.some((item: { id: string }) => item.id === 'web_app')).toBe(false)
    expect(publicCatalog.some((item: { id: string }) => item.id === 'flow_web_app')).toBe(true)
    expect(f.network).not.toHaveBeenCalled(); expect(f.credentials.read).not.toHaveBeenCalled()
    expect(() => f.service.prepare({ ...request, privateSources: [] })).toThrow()
  })
  it('requires provider support for a typed proposal when structured Nemotron is selected', () => {
    const f = fixture()
    f.service.configure({ provider: 'OPENROUTER', model: 'nvidia/nemotron-3.5-super-vl:free' })
    const body = JSON.parse(f.service.prepare(request).payload)
    expect(body.provider).toMatchObject({ require_parameters: true, max_price: { prompt: 0, completion: 0 } })
    expect(body.response_format).toMatchObject({ type: 'json_schema', json_schema: { strict: true, schema: { additionalProperties: false, properties: { blueprintVersion: { type: 'integer' } } } } })
    expect(f.network).not.toHaveBeenCalled()
  })
  it('reviews paid Haiku pricing separately, enforces provider ceilings and accepts bounded reported cost', async () => {
    const f = fixture()
    f.service.configure({ provider: 'OPENROUTER', model: 'anthropic/claude-haiku-5.5' })
    const preview = f.service.prepare(request), body = JSON.parse(preview.payload)
    expect(preview.pricing).toMatchObject({ paid: true, maxPromptPerMillionUsd: .2, maxCompletionPerMillionUsd: 1 })
    expect(preview.pricing.estimatedUpperBoundUsd).toBeLessThan(.01)
    expect(body.provider.max_price).toEqual({ prompt: .2, completion: 1, request: 0, image: 0 })
    expect(body.response_format.type).toBe('json_schema')
    expect(body.temperature).toBeUndefined()
    f.network.mockResolvedValueOnce(new Response(JSON.stringify({ data: [{ id: 'anthropic/claude-haiku-5.5', pricing: { prompt: '0.0000001', completion: '0.0000005' } }] })))
    f.network.mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(proposal) } }], usage: { cost: .0003 } })))
    expect(await f.service.decide({ projectId, previewId: preview.id, decision: 'ALLOW_ONCE' })).toMatchObject({ status: 'PROPOSAL', proposal })
  })
  it('does not let preview mutation raise the paid price ceiling before credential access', async () => {
    const f = fixture()
    f.service.configure({ provider: 'OPENROUTER', model: 'anthropic/claude-haiku-5.5' })
    const preview = f.service.prepare(request)
    preview.pricing.maxPromptPerMillionUsd = 100
    f.network.mockResolvedValueOnce(new Response(JSON.stringify({ data: [{ id: 'anthropic/claude-haiku-5.5', pricing: { prompt: '0.000001', completion: '0.0000005' } }] })))
    await expect(f.service.decide({ projectId, previewId: preview.id, decision: 'ALLOW_ONCE' })).rejects.toThrow('price ceiling')
    expect(f.credentials.read).not.toHaveBeenCalled(); expect(f.network).toHaveBeenCalledOnce()
  })
  it.each([undefined, null, '', '0.0003', -1, .5])('rejects missing, negative or excessive paid usage cost %#', async cost => {
    const f = fixture()
    f.service.configure({ provider: 'OPENROUTER', model: 'anthropic/claude-haiku-5.5' })
    const preview = f.service.prepare(request)
    f.network.mockResolvedValueOnce(new Response(JSON.stringify({ data: [{ id: 'anthropic/claude-haiku-5.5', pricing: { prompt: '0.0000001', completion: '0.0000005' } }] })))
    f.network.mockResolvedValueOnce(new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(proposal) } }], usage: { cost } })))
    await expect(f.service.decide({ projectId, previewId: preview.id, decision: 'ALLOW_ONCE' })).rejects.toThrow('unexpected cost')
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
  it('rejects unlisted paid models, arbitrary destinations, capabilities and credential-like prompt values', () => {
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
  it('reports exhausted output instead of treating a reasoning-only response as an unsupported tool call', async () => {
    const f = fixture({ choices: [{ finish_reason: 'length', message: { content: null } }], usage: { cost: 0 } }), preview = f.service.prepare(request)
    await expect(f.service.decide({ projectId, previewId: preview.id, decision: 'ALLOW_ONCE' })).rejects.toThrow('output limit reached')
  })
  it('rejects a retired public Blueprint that the Builder cannot select', async () => {
    const f = fixture({ choices: [{ message: { content: JSON.stringify({ ...proposal, blueprintId: 'web_app' }) } }] }), preview = f.service.prepare(request)
    await expect(f.service.decide({ projectId, previewId: preview.id, decision: 'ALLOW_ONCE' })).rejects.toThrow('Library or Recipe validation')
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

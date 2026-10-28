import { createHash, randomUUID } from 'node:crypto'
import { builtInBlueprints, builtInRecipes, builderProposalSchema, resolveBuilderProposal, type BuilderProposal } from '@nodus/domain'
import { remoteBuilderConfigSchema, remoteBuilderPrepareSchema, remoteBuilderDecisionSchema, type RemoteBuilderConfig, type RemoteBuilderStatus, type BuilderConsentPreview } from '../shared/builder-remote.js'

export interface BuilderCredentialStore { available(): boolean; configured(): boolean; read(): string | null; save(secret: string): void; remove(): void }
export interface BuilderConfigStore { read(): RemoteBuilderConfig; save(config: RemoteBuilderConfig): void }
interface Prepared { preview: BuilderConsentPreview; body: string; revision: number; expires: number }
const destination = 'https://openrouter.ai/api/v1/chat/completions' as const
const system = 'You are an optional Nodus Builder composer. Return ONLY a JSON object with blueprintId, blueprintVersion, explanation, questions. Select an existing public Blueprint ID/version from the supplied catalog. Never return tools, code, commands, executors, files, credentials or novel primitives. Do not claim research happened. questions must be an array of at most 6 strings. explanation max 4000 characters. Do not wrap JSON in markdown.'

export class BuilderRemoteService {
  private readonly previews = new Map<string, Prepared>()
  private readonly controllers = new Set<AbortController>()
  private revision = 0
  constructor(private readonly dependencies: { credentials: BuilderCredentialStore; config: BuilderConfigStore; validateProject: (id: string) => void; fetch: typeof fetch; now?: () => number; timeoutMs?: number }) {}
  status(): RemoteBuilderStatus {
    return { ...remoteBuilderConfigSchema.parse(this.dependencies.config.read()), credentialConfigured: this.dependencies.credentials.configured(), secureStorageAvailable: this.dependencies.credentials.available(), capability: 'BUILDER_ASSISTANCE', persistentConsent: false }
  }
  configure(input: unknown): RemoteBuilderStatus {
    const config = remoteBuilderConfigSchema.parse(input)
    this.invalidate(); this.dependencies.config.save(config); return this.status()
  }
  saveCredential(secret: string): RemoteBuilderStatus { this.invalidate(); this.dependencies.credentials.save(secret); return this.status() }
  disconnect(): RemoteBuilderStatus { this.invalidate(); this.dependencies.credentials.remove(); this.dependencies.config.save({ provider: 'NONE', model: 'nvidia/nemotron-3-super-120b-a12b:free' }); return this.status() }
  private now() { return this.dependencies.now?.() ?? Date.now() }
  private invalidate() { this.revision++; this.previews.clear(); for (const controller of this.controllers) controller.abort(); this.controllers.clear() }
  shutdown() { this.invalidate() }
  prepare(input: unknown): BuilderConsentPreview {
    const value = remoteBuilderPrepareSchema.parse(input); this.dependencies.validateProject(value.projectId)
    const status = this.status()
    if (status.provider !== 'OPENROUTER' || !status.credentialConfigured || !status.secureStorageAvailable) throw new Error('Configure an OpenRouter free model and protected credential first; guided Builder remains available.')
    const user = JSON.stringify({ request: value.request, answers: value.answers, library: builtInBlueprints.map(item => ({ id: item.id, version: item.version, name: item.name, description: item.description, recipes: item.nodes.map(node => node.recipeId) })), recipes: builtInRecipes.map(item => ({ id: item.id, version: item.version, primitive: item.primitive, inputs: item.inputs, outputs: item.outputs })) })
    if (/\b(?:sk-[a-zA-Z0-9_-]{16,}|nvapi-[a-zA-Z0-9_-]{16,}|gh[pousr]_[a-zA-Z0-9]{20,})\b|-----BEGIN .*PRIVATE KEY-----/.test(user)) throw new Error('Remove credential-like values from the Builder request before remote assistance.')
    for (const [id, item] of this.previews) if (item.expires <= this.now()) this.previews.delete(id)
    if (this.previews.size >= 20) throw new Error('Too many pending authorizations; cancel an older preview.')
    const body = JSON.stringify({ model: status.model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], stream: false, max_tokens: 1800, temperature: 0, provider: { allow_fallbacks: false, max_price: { prompt: 0, completion: 0 } }, reasoning: { effort: 'low', exclude: true } })
    const expires = this.now() + 300_000
    const preview: BuilderConsentPreview = { id: randomUUID(), projectId: value.projectId, provider: 'OPENROUTER', destination, model: status.model, capability: 'BUILDER_ASSISTANCE', purpose: 'Interpret this explicit Builder request and propose a public Library structure.', included: ['Current explicit Builder request, idea, region and goal', 'Manual-research choice and capability acknowledgements', 'Public built-in Blueprint/Recipe IDs, descriptions and logical I/O'], excluded: ['Project files and private Sources', 'History and provider conversations', 'User-owned Blueprint content and current Canvas', 'Credentials in the model prompt', 'Execution tools and permissions'], expiresAt: new Date(expires).toISOString(), payloadSha256: createHash('sha256').update(body).digest('hex'), payload: body }
    this.previews.set(preview.id, { preview: { ...preview }, body, revision: this.revision, expires }); return preview
  }
  private async json(url: string, init: RequestInit, controller: AbortController): Promise<unknown> {
    let response: Response
    try { response = await this.dependencies.fetch(url, { ...init, redirect: 'error', signal: controller.signal }) }
    catch { throw new Error(controller.signal.aborted ? 'Remote request timed out or was cancelled; guided Builder remains available.' : 'Remote provider unavailable; guided Builder remains available.') }
    if (!response.ok) throw new Error(response.status === 429 ? 'Free provider rate limit reached; retry later or use guided Builder.' : response.status === 401 || response.status === 403 ? 'Provider rejected the credential or access; guided Builder remains available.' : `Remote provider HTTP ${response.status}; guided Builder remains available.`)
    const reader = response.body?.getReader(); if (!reader) throw new Error('Remote provider returned an empty response')
    let size = 0; const chunks: Uint8Array[] = []
    try {
      while (true) { const item = await reader.read(); if (item.done) break; size += item.value.length; if (size > 4_000_000) { await reader.cancel(); throw new Error('Remote response exceeds the allowed limit') } chunks.push(item.value) }
      return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown
    } catch { throw new Error('Remote response was cancelled, malformed or too large; guided Builder remains available.') }
  }
  async decide(input: unknown): Promise<{ status: 'CANCELLED' | 'PROPOSAL'; proposal?: BuilderProposal; payloadSha256?: string }> {
    const value = remoteBuilderDecisionSchema.parse(input); this.dependencies.validateProject(value.projectId)
    const item = this.previews.get(value.previewId)
    if (!item || item.preview.projectId !== value.projectId) throw new Error('Authorization not found in this project')
    this.previews.delete(value.previewId)
    if (value.decision === 'CANCEL') return { status: 'CANCELLED' }
    if (item.expires <= this.now() || item.revision !== this.revision) throw new Error('Authorization expired or configuration changed; review a fresh payload.')
    const revision = this.revision, controller = new AbortController(); this.controllers.add(controller)
    const timeout = setTimeout(() => controller.abort(), this.dependencies.timeoutMs ?? 45_000)
    try {
      const catalog = await this.json('https://openrouter.ai/api/v1/models', {}, controller) as { data?: Array<{ id?: string; pricing?: Record<string, string> }> }
      const model = catalog.data?.find(model => model.id === item.preview.model)
      if (!model?.pricing || !['prompt', 'completion'].every(key => Number(model.pricing?.[key]) === 0) || Object.values(model.pricing).some(price => !Number.isFinite(Number(price)) || Number(price) !== 0)) throw new Error('Selected model is unavailable or no longer entirely free; no completion request sent.')
      if (controller.signal.aborted || revision !== this.revision) throw new Error('Authorization revoked; no completion request sent.')
      const secret = this.dependencies.credentials.read(); if (!secret) throw new Error('Protected credential unavailable; configure it again.')
      const response = await this.json(destination, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${secret}` }, body: item.body }, controller) as { choices?: Array<{ message?: { content?: unknown; tool_calls?: unknown } }>; usage?: { cost?: unknown } }
      if (controller.signal.aborted || revision !== this.revision) throw new Error('Authorization revoked; returned proposal was discarded.')
      if (response.usage?.cost !== undefined && Number(response.usage.cost) !== 0) throw new Error('Provider reported unexpected cost; proposal rejected.')
      const message = response.choices?.[0]?.message
      if (message?.tool_calls || typeof message?.content !== 'string' || message.content.length > 50_000) throw new Error('Provider returned unsupported content; no tools or Canvas mutations allowed.')
      let proposal: BuilderProposal
      try { proposal = builderProposalSchema.parse(JSON.parse(message.content)); resolveBuilderProposal(proposal, builtInBlueprints, ['MANUAL_SOURCES'], []) }
      catch { throw new Error('Provider proposal failed strict schema, Library or Recipe validation; guided Builder remains available.') }
      return { status: 'PROPOSAL', proposal, payloadSha256: item.preview.payloadSha256 }
    } finally { clearTimeout(timeout); this.controllers.delete(controller) }
  }
}

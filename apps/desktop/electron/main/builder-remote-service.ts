import { createHash, randomUUID } from 'node:crypto'
import { builtInBlueprints, builtInRecipes, supersededBlueprints, flowGuideForModel, builderProposalSchema, resolveBuilderProposal, type BuilderProposal } from '@nodus/domain'
import { defaultBuilderModel, remoteBuilderConfigSchema, remoteBuilderPrepareSchema, remoteBuilderDecisionSchema, type RemoteBuilderConfig, type RemoteBuilderStatus, type BuilderConsentPreview } from '../shared/builder-remote.js'

export interface BuilderCredentialStore { available(): boolean; configured(): boolean; read(): string | null; save(secret: string): void; remove(): void }
export interface BuilderConfigStore { read(): RemoteBuilderConfig; save(config: RemoteBuilderConfig): void }
interface Prepared { preview: BuilderConsentPreview; body: string; revision: number; expires: number }
const destination = 'https://openrouter.ai/api/v1/chat/completions' as const
// Match the selectable public catalog: legacy definitions remain resolvable for existing Paths only.
const publicBlueprints = builtInBlueprints.filter(item => !supersededBlueprints[item.id])
const pricingFor = (model: string) => model === 'anthropic/claude-haiku-5.5'
  ? { paid: true, maxPromptPerMillionUsd: .2, maxCompletionPerMillionUsd: 1, maxOutputTokens: 1800 }
  : { paid: false, maxPromptPerMillionUsd: 0, maxCompletionPerMillionUsd: 0, maxOutputTokens: 1800 }
const proposalFormat = { type: 'json_schema', json_schema: { name: 'builder_proposal', strict: true, schema: {
  type: 'object', additionalProperties: false, required: ['blueprintId', 'blueprintVersion', 'explanation', 'questions'],
  properties: { blueprintId: { type: 'string', enum: publicBlueprints.map(item => item.id) }, blueprintVersion: { type: 'integer', enum: [...new Set(publicBlueprints.map(item => item.version))] }, explanation: { type: 'string', maxLength: 4000 }, questions: { type: 'array', maxItems: 6, items: { type: 'string', minLength: 1, maxLength: 400 } } },
} } }
const system = 'You are an optional Nodus Builder composer. Return ONLY a JSON object with exactly these fields and types: {"blueprintId": string, "blueprintVersion": integer, "explanation": string, "questions": string[]}. Select an existing public Blueprint ID/version from the supplied catalog. Each library entry has a plain-language `guide` (summary, useWhen, doNotUseWhen, examples): the request is usually written by a non-technical person in Portuguese, so match the intent to useWhen/examples and respect doNotUseWhen; when two flows fit, prefer the one whose doNotUseWhen does not apply, and ask a question instead of guessing; copy the numeric version as an integer, never as a quoted string. Never return tools, code, commands, executors, files, credentials or novel primitives. Describe proposed work, not completed work. Do not claim research, tests or code inspection happened, or that selecting a flow guarantees security or correctness. Follow answers.locale for the explanation and questions. questions must be an array of at most 6 strings. explanation max 4000 characters. Do not wrap JSON in markdown.'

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
  disconnect(): RemoteBuilderStatus { this.invalidate(); this.dependencies.credentials.remove(); this.dependencies.config.save({ provider: 'NONE', model: defaultBuilderModel }); return this.status() }
  private now() { return this.dependencies.now?.() ?? Date.now() }
  private invalidate() { this.revision++; this.previews.clear(); for (const controller of this.controllers) controller.abort(); this.controllers.clear() }
  shutdown() { this.invalidate() }
  prepare(input: unknown): BuilderConsentPreview {
    const value = remoteBuilderPrepareSchema.parse(input); this.dependencies.validateProject(value.projectId)
    const status = this.status()
    if (status.provider !== 'OPENROUTER' || !status.credentialConfigured || !status.secureStorageAvailable) throw new Error('Configure a supported OpenRouter model and protected credential first; guided Builder remains available.')
    const user = JSON.stringify({ request: value.request, answers: value.answers, library: publicBlueprints.map(item => ({ id: item.id, version: item.version, name: item.name, description: item.description, guide: flowGuideForModel(item.id), recipes: item.nodes.map(node => node.recipeId) })), recipes: builtInRecipes.map(item => ({ id: item.id, version: item.version, primitive: item.primitive, inputs: item.inputs, outputs: item.outputs })) })
    if (/\b(?:sk-[a-zA-Z0-9_-]{16,}|nvapi-[a-zA-Z0-9_-]{16,}|gh[pousr]_[a-zA-Z0-9]{20,})\b|-----BEGIN .*PRIVATE KEY-----/.test(user)) throw new Error('Remove credential-like values from the Builder request before remote assistance.')
    for (const [id, item] of this.previews) if (item.expires <= this.now()) this.previews.delete(id)
    if (this.previews.size >= 20) throw new Error('Too many pending authorizations; cancel an older preview.')
    // This bounded task selects a catalog entry. Excluding reasoning only hides it; it still consumes
    // the output budget and can leave content empty. Disable it explicitly for the composer.
    const limits = pricingFor(status.model), structured = status.model === 'nvidia/nemotron-3.5-super-vl:free' || limits.paid
    const body = JSON.stringify({ model: status.model, messages: [{ role: 'system', content: system }, { role: 'user', content: user }], stream: false, max_tokens: limits.maxOutputTokens, ...(limits.paid ? {} : { temperature: 0 }), provider: { allow_fallbacks: false, max_price: { prompt: limits.maxPromptPerMillionUsd, completion: limits.maxCompletionPerMillionUsd, ...(limits.paid ? { request: 0, image: 0 } : {}) }, ...(structured ? { require_parameters: true } : {}) }, reasoning: { enabled: false, exclude: true }, ...(structured ? { response_format: proposalFormat } : {}) })
    // UTF-8 bytes plus framing allowance conservatively overestimate prompt tokens; not a billing quote.
    const estimatedUpperBoundUsd = ((Buffer.byteLength(body, 'utf8') + 2048) * limits.maxPromptPerMillionUsd + limits.maxOutputTokens * limits.maxCompletionPerMillionUsd) / 1_000_000
    if (estimatedUpperBoundUsd > .01) throw new Error('Builder request exceeds the local USD 0.01 estimate limit; shorten the request before authorizing.')
    const pricing = { ...limits, estimatedUpperBoundUsd }
    const expires = this.now() + 300_000
    const preview: BuilderConsentPreview = { id: randomUUID(), projectId: value.projectId, provider: 'OPENROUTER', destination, model: status.model, pricing, capability: 'BUILDER_ASSISTANCE', purpose: 'Interpret this explicit Builder request and propose a public Library structure.', included: ['Current explicit Builder request, idea, region and goal', 'Manual-research choice and capability acknowledgements', 'Public built-in Blueprint/Recipe IDs, descriptions and logical I/O'], excluded: ['Project files and private Sources', 'History and provider conversations', 'User-owned Blueprint content and current Canvas', 'Credentials in the model prompt', 'Execution tools and permissions'], expiresAt: new Date(expires).toISOString(), payloadSha256: createHash('sha256').update(body).digest('hex'), payload: body }
    this.previews.set(preview.id, { preview: structuredClone(preview), body, revision: this.revision, expires }); return preview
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
      const catalog = await this.json('https://openrouter.ai/api/v1/models', {}, controller) as { data?: Array<{ id?: string; pricing?: Record<string, unknown> }> }
      const model = catalog.data?.find(model => model.id === item.preview.model)
      const limits = item.preview.pricing
      if (!model?.pricing) throw new Error('Selected model is unavailable; no completion request sent.')
      if (!limits.paid && (!['prompt', 'completion'].every(key => Number(model.pricing?.[key]) === 0) || Object.values(model.pricing).some(price => !Number.isFinite(Number(price)) || Number(price) !== 0))) throw new Error('Selected model is unavailable or no longer entirely free; no completion request sent.')
      if (limits.paid && !(['prompt', 'completion'] as const).every(key => { const raw = model.pricing?.[key], price = (typeof raw === 'number' || typeof raw === 'string' && raw.trim() !== '') ? Number(raw) : NaN, cap = key === 'prompt' ? limits.maxPromptPerMillionUsd : limits.maxCompletionPerMillionUsd; return Number.isFinite(price) && price >= 0 && price * 1_000_000 <= cap })) throw new Error('Selected model exceeds the reviewed price ceiling; no completion request sent.')
      if (controller.signal.aborted || revision !== this.revision) throw new Error('Authorization revoked; no completion request sent.')
      const secret = this.dependencies.credentials.read(); if (!secret) throw new Error('Protected credential unavailable; configure it again.')
      const response = await this.json(destination, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${secret}` }, body: item.body }, controller) as { choices?: Array<{ finish_reason?: string; message?: { content?: unknown; tool_calls?: unknown } }>; usage?: { cost?: unknown } }
      if (controller.signal.aborted || revision !== this.revision) throw new Error('Authorization revoked; returned proposal was discarded.')
      const cost = response.usage?.cost
      if (limits.paid ? typeof cost !== 'number' || !Number.isFinite(cost) || cost < 0 || cost > limits.estimatedUpperBoundUsd : cost !== undefined && Number(cost) !== 0) throw new Error('Provider reported missing or unexpected cost; proposal rejected.')
      if (response.choices?.[0]?.finish_reason === 'length') throw new Error('Provider output limit reached before a complete proposal; retry or use guided Builder. No changes applied.')
      const message = response.choices?.[0]?.message
      if (message?.tool_calls || typeof message?.content !== 'string' || message.content.length > 50_000) throw new Error('Provider returned unsupported content; no tools or Canvas mutations allowed.')
      let proposal: BuilderProposal
      try { proposal = builderProposalSchema.parse(JSON.parse(message.content)); resolveBuilderProposal(proposal, publicBlueprints, ['MANUAL_SOURCES'], []) }
      catch { throw new Error('Provider proposal failed strict schema, Library or Recipe validation; guided Builder remains available.') }
      return { status: 'PROPOSAL', proposal, payloadSha256: item.preview.payloadSha256 }
    } finally { clearTimeout(timeout); this.controllers.delete(controller) }
  }
}

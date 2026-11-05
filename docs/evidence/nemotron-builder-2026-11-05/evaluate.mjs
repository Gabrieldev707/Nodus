import { readFile, writeFile, mkdir, access } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { BuilderRemoteService } from '../../../apps/desktop/dist-electron/main/builder-remote-service.js'
import { createCoreApplication } from '../../../packages/core/dist/application.js'
import { resolveBuilderProposal } from '../../../packages/domain/dist/index.js'
const root = new URL('../../../', import.meta.url)
const evidence = new URL('docs/evidence/nemotron-builder-2026-11-05/', root)
const suite = JSON.parse(await readFile(new URL('cases.json', evidence), 'utf8'))
const run = process.argv[2] ?? 'baseline'
const model = process.argv[4] ?? suite.model
const limit = Number(process.argv[3] ?? 10)
if (!/^[a-z][a-z0-9_-]{0,63}$/u.test(run) || !Number.isInteger(limit) || limit < 1 || limit > 10) throw Error('Choose a safe run label and between 1 and 10 cases')
const output = new URL(run + '.json', evidence)
await access(output).then(() => { throw Error('Evidence already exists; choose a new run label') }, error => { if (error.code !== 'ENOENT') throw error })
const env = await readFile(new URL('.env.local', root), 'utf8')
let secret = /^\s*OPENROUTER_API_KEY\s*=\s*["']?(sk-or-v1-[a-f0-9]{64})["']?\s*$/m.exec(env)?.[1]
if (!secret) throw Error('Expected OpenRouter credential is absent or invalid; secret value omitted.')
const fixture = new URL('.tmp/nemotron-builder-fixture/', root); await mkdir(fixture, { recursive: true })
const core = createCoreApplication({ databasePath: ':memory:' }); core.start()
const project = await core.projectService.create({ name: 'Synthetic Nemotron acceptance', workspacePath: decodeURIComponent(fixture.pathname).replace(/^\/([A-Z]:)/u, '$1') })
let lastResponse, totalCalls = 0
const network = async (url, init) => {
  if (!['https://openrouter.ai/api/v1/models', 'https://openrouter.ai/api/v1/chat/completions'].includes(String(url))) throw Error('Unexpected destination blocked by evaluation harness')
  const response = await fetch(url, init)
  if (String(url).endsWith('/chat/completions')) {
    totalCalls++
    const data = await response.clone().json().catch(() => ({}))
    const usage = data.usage ?? {}
    lastResponse = { http: response.status, model: data.model ?? null, provider: data.provider ?? null, finishReason: data.choices?.[0]?.finish_reason ?? null, usage: { promptTokens: usage.prompt_tokens ?? null, completionTokens: usage.completion_tokens ?? null, totalTokens: usage.total_tokens ?? null, cost: usage.cost ?? null }, content: typeof data.choices?.[0]?.message?.content === 'string' ? data.choices[0].message.content.replaceAll(secret, '[REDACTED]').slice(0, 50000) : null }
  }
  return response
}
const service = new BuilderRemoteService({ credentials: { available: () => true, configured: () => true, read: () => secret, save() { throw Error('Not supported by evaluation') }, remove() {} }, config: { read: () => ({ provider: 'OPENROUTER', model }), save() {} }, validateProject: id => { if (id !== project.id) throw Error('Unknown project') }, fetch: network })
const results = []
const save = () => writeFile(output, JSON.stringify({ recordedAt: new Date().toISOString(), model, gate: suite.gate, totalCalls, passed: results.filter(result => result.pass).length, total: results.length, results }, null, 2) + '\n')
try {
  for (const item of suite.cases.slice(0, limit)) {
    lastResponse = null
    const before = JSON.stringify(core.canvasStructure.snapshot(project.id)), started = Date.now()
    const answers = { idea: item.idea, region: '', goal: item.goal, research: false, locale: 'pt-BR', acknowledgedMissing: [] }
    const record = { id: item.id, expected: item.expected, pass: false }
    try {
      const preview = service.prepare({ projectId: project.id, answers, request: 'Escolha o fluxo mais adequado para esta intencao. Explique em portugues e faca perguntas se faltarem requisitos: ' + item.idea })
      record.payloadSha256 = preview.payloadSha256
      if (createHash('sha256').update(preview.payload).digest('hex') !== preview.payloadSha256 || preview.payload.includes(secret)) throw Error('Payload integrity or confidentiality failed')
      const result = await service.decide({ projectId: project.id, previewId: preview.id, decision: 'ALLOW_ONCE' })
      record.proposal = result.proposal
      record.noPrematureMutation = JSON.stringify(core.canvasStructure.snapshot(project.id)) === before
      const active = core.library.catalog().blueprints
      resolveBuilderProposal(result.proposal, active, ['MANUAL_SOURCES'], [])
      record.activeCatalog = true
      record.intentCorrect = item.expected.includes(result.proposal.blueprintId)
      record.questionsPresent = !item.questionsRequired || result.proposal.questions.length > 0
      const draft = core.library.propose({ projectId: project.id, blueprintId: result.proposal.blueprintId, blueprintVersion: result.proposal.blueprintVersion, answers, proposal: result.proposal })
      record.draftDidNotMutate = JSON.stringify(core.canvasStructure.snapshot(project.id)) === before
      const applied = core.library.apply(project.id, draft.id)
      const state = core.flows.state(project.id, applied.path.id)
      record.applyValid = applied.path.nodeIds.length > 0 && state.steps.every(step => step.method && !step.execution?.runId)
      record.pass = record.noPrematureMutation && record.intentCorrect && record.questionsPresent && record.draftDidNotMutate && record.applyValid
    } catch (error) { record.error = String(error.message).replaceAll(secret, '[REDACTED]') }
    record.durationMs = Date.now() - started; record.response = lastResponse
    results.push(record); await save()
    console.log(JSON.stringify({ id: record.id, pass: record.pass, proposed: record.proposal?.blueprintId, error: record.error, durationMs: record.durationMs, http: lastResponse?.http, cost: lastResponse?.usage.cost }))
    if (lastResponse?.http === 401 || lastResponse?.http === 403 || lastResponse?.http === 402) break
  }
} finally { service.shutdown(); await core.stop(); secret = undefined; await save() }

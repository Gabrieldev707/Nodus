import { readFile, mkdir, access } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { connectNodus } from './supervisor-client.mjs'
import { supervise } from './supervisor-engine.mjs'
import { createSupervisorModel } from './supervisor-model.mjs'
import { writeSupervisorReport } from './supervisor-report.mjs'

async function main() {
const args = process.argv.slice(2), values = new Map(), flags = new Set(['--run', '--help', '--list-projects'])
for (let i = 0; i < args.length; i++) {
  if (flags.has(args[i])) values.set(args[i], true)
  else if (['--config', '--project', '--goal', '--mode', '--model', '--budget', '--turns', '--format', '--env-file', '--reports'].includes(args[i]) && args[i + 1] && !args[i + 1].startsWith('--')) values.set(args[i], args[++i])
  else throw Error('SUPERVISOR_INVALID_ARGUMENT')
}
if (values.has('--help')) {
  process.stdout.write('Nodus MCP Supervisor\n--config <JSON copied from Nodus Connections> --project <UUID> --goal <text>\n[--mode READ|ORGANIZE|DELEGATE] [--format REPORT|VALUE] [--model anthropic/claude-haiku-5.5] [--budget 0.05] [--turns 8]\n[--env-file .env.local] [--reports .data/supervisor] --run\n--config <JSON> --list-projects lists authorized project IDs without a model call.\nWithout --run: connect and inspect scope only; no model call or mutation.\nORGANIZE creates and edits only its own review note. DELEGATE may request one local human execution review, never approve it.\n')
  process.exit(0)
}
const configuration = JSON.parse((await readFile(resolve(String(values.get('--config') ?? '')), 'utf8')).replace(/^\uFEFF/u, ''))
const projectId = String(values.get('--project') ?? ''), goal = String(values.get('--goal') ?? ''), mode = String(values.get('--mode') ?? 'READ').toUpperCase(), modelId = String(values.get('--model') ?? 'anthropic/claude-haiku-5.5'), budgetUsd = Number(values.get('--budget') ?? .05), maxTurns = Number(values.get('--turns') ?? 8)
const controller = new AbortController(), deadline = setTimeout(() => controller.abort(), 240000)
process.on('SIGINT', () => controller.abort()); process.on('SIGTERM', () => controller.abort())
let mcp
try {
  mcp = await connectNodus(configuration, { signal: controller.signal })
  if (values.has('--list-projects')) { process.stdout.write(JSON.stringify(await mcp.call('nodus_list_projects', {}, controller.signal), null, 2) + '\n'); return }
  const status = await mcp.call('nodus_get_status', {}, controller.signal)
  if (!status.projectIds?.includes(projectId)) throw Error('SUPERVISOR_SCOPE_DENIED')
  process.stdout.write(JSON.stringify({ actorId: status.actorId, projectId, mode, model: modelId, budgetUsd, maxTurns, data: 'Chosen project Canvas, workflow metadata, explicitly read notes/Sources and owned task results may be sent to OpenRouter. No credentials or shell access.', execution: status.execution }) + '\n')
  if (values.has('--run')) {
    let secret = process.env.OPENROUTER_API_KEY
    if (!secret && values.has('--env-file')) { const env = await readFile(resolve(String(values.get('--env-file'))), 'utf8'); secret = /^\s*OPENROUTER_API_KEY\s*=\s*["']?(sk-or-v1-[a-f0-9]{64})["']?\s*$/mu.exec(env)?.[1] }
    const model = await createSupervisorModel({ model: modelId, credential: () => secret, signal: controller.signal })
    const folder = resolve(String(values.get('--reports') ?? '.data/supervisor')); await mkdir(folder, { recursive: true, mode: 0o700 })
    let target
    const result = await supervise({ mcp, model, projectId, goal, mode, budgetUsd, maxTurns, answerFormat: String(values.get('--format') ?? 'REPORT').toUpperCase(), signal: controller.signal, onEvent: async state => {
      if (!target) { target = join(folder, state.id + '.json'); await access(target).then(() => { throw Error('SUPERVISOR_REPORT_EXISTS') }, error => { if (error.code !== 'ENOENT') throw error }) }
      await writeSupervisorReport(target, state)
      const last = state.events.at(-1); process.stdout.write(JSON.stringify({ runId: state.id, state: state.status, step: last?.state, tool: last?.tool, costUsd: state.costUsd }) + '\n')
    } })
    secret = undefined
    process.stdout.write(JSON.stringify({ runId: result.id, state: result.status, reviewNodeId: result.reviewNodeId, reviewTaskId: result.reviewTaskId, summary: result.summary, error: result.error, costUsd: result.costUsd, unconfirmedChargeUsd: result.unconfirmedChargeUsd, report: target }) + '\n')
    if (!['COMPLETED', 'WAITING_REVIEW'].includes(result.status)) process.exitCode = 1
  }
} catch (error) { process.stderr.write((error instanceof Error && /^SUPERVISOR_[A-Z0-9_]+$/u.test(error.message) ? error.message : 'SUPERVISOR_OPERATION_FAILED') + '\n'); process.exitCode = 1 }
finally { clearTimeout(deadline); await mcp?.close().catch(() => undefined) }
}
await main().catch(() => { process.stderr.write('SUPERVISOR_INVALID_CONFIGURATION\n'); process.exitCode = 1 })

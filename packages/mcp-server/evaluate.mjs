import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { resolve, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { randomUUID } from 'node:crypto'

// Fixed, independent, read-only cases; no XML entities, external documents or executable configuration.
const directory = dirname(fileURLToPath(import.meta.url)), projectRoot = resolve(directory, '../..')
const xml = await readFile(join(directory, 'evaluation.xml'), 'utf8')
const cases = [...xml.matchAll(/<qa_pair>\s*<question>([^<>]+)<\/question>\s*<answer>([^<>]+)<\/answer>\s*<\/qa_pair>/gu)].map(([, question, answer]) => ({ question: question.trim(), answer: answer.trim() }))
if (cases.length !== 10) throw Error('Expected ten independent evaluation cases')
const args = process.argv.slice(2), options = new Map()
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--run') options.set('--run', true)
  else if (['--config', '--project', '--budget', '--reports', '--env-file'].includes(args[i]) && args[i + 1]) options.set(args[i], args[++i])
  else throw Error('Invalid evaluation argument')
}
if (!options.has('--run')) { console.log(JSON.stringify({ cases: cases.length, mode: 'READ', model: 'anthropic/claude-haiku-5.5', totalBudgetUsd: .12, notice: 'No calls made. Pass --config, --project and --run to send these selected project contents to OpenRouter.' })); process.exit(0) }
const budget = Number(options.get('--budget') ?? .12)
if (!Number.isFinite(budget) || budget < .01 || budget > .25 || !options.get('--config') || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/iu.test(options.get('--project') ?? '')) throw Error('Invalid scope or total budget')
const folder = resolve(String(options.get('--reports') ?? join(projectRoot, '.data/supervisor-evaluation')))
await mkdir(folder, { recursive: true })
const perCaseBudget = Math.floor(budget * 1_000_000 / cases.length) / 1_000_000
const report = { id: randomUUID(), model: 'anthropic/claude-haiku-5.5', projectId: options.get('--project'), budgetUsd: budget, reservedUsd: 0, startedAt: new Date().toISOString(), cases: [] }
const target = join(folder, report.id + '.json'), execute = promisify(execFile)
for (const [index, item] of cases.entries()) {
  if (report.reservedUsd + perCaseBudget > budget + Number.EPSILON) throw Error('Evaluation total budget exhausted')
  report.reservedUsd += perCaseBudget
  await writeFile(target, JSON.stringify(report, null, 2))
  const parameters = [join(projectRoot, 'apps/desktop/mcp/supervisor.mjs'), '--config', resolve(String(options.get('--config'))), '--project', report.projectId, '--goal', item.question, '--mode', 'READ', '--format', 'VALUE', '--turns', '6', '--budget', String(perCaseBudget), '--env-file', resolve(String(options.get('--env-file') ?? join(projectRoot, '.env.local'))), '--reports', folder, '--run']
  let stdout
  try { ({ stdout } = await execute(join(projectRoot, 'apps/desktop/mcp/node.exe'), parameters, { windowsHide: true, timeout: 260000, maxBuffer: 1_048_576 })) }
  catch (error) { stdout = typeof error.stdout === 'string' ? error.stdout : '' }
  let result
  try { result = JSON.parse(stdout.trim().split('\n').at(-1)) } catch { result = { state: 'STOPPED', error: 'EVALUATION_CHILD_FAILED', summary: '' } }
  const entry = { ...item, runId: result.runId ?? null, status: result.state, actual: result.summary ?? '', error: result.error ?? null, costUsd: result.costUsd ?? null, unconfirmedChargeUsd: result.unconfirmedChargeUsd ?? null, passed: result.state === 'COMPLETED' && result.summary?.trim() === item.answer }
  report.cases.push(entry); await writeFile(target, JSON.stringify(report, null, 2))
  console.log(JSON.stringify({ case: index + 1, passed: entry.passed, error: entry.error, costUsd: entry.costUsd }))
}
report.finishedAt = new Date().toISOString(); report.passed = report.cases.filter(item => item.passed).length
report.costUsd = report.cases.reduce((sum, item) => sum + (item.costUsd ?? 0), 0)
report.unconfirmedChargeUsd = report.cases.reduce((sum, item) => sum + (item.unconfirmedChargeUsd ?? 0), 0)
await writeFile(target, JSON.stringify(report, null, 2)); console.log(JSON.stringify({ passed: report.passed, total: cases.length, costUsd: report.costUsd, unconfirmedChargeUsd: report.unconfirmedChargeUsd, report: target }))
if (report.passed !== cases.length) process.exitCode = 1

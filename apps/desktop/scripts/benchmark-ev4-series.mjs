/* global process */
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const evidence = resolve(desktop, '../../docs/evidence/ev4', `performance-series-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })

const childEnvironment = { ...process.env, NODUS_BENCHMARK_EVIDENCE_GATE: 'ev4' }
delete childEnvironment.ELECTRON_RUN_AS_NODE
for (const key of ['NODUS_EV3_COMPOSITING_PROBE', 'NODUS_EV3_EDGE_HITTEST_PROBE', 'NODUS_EV3_PAN_HITTEST_PROBE', 'NODUS_EV3_EDGE_LAYER_PROBE', 'NODUS_EV3_DETAIL_PROBE', 'NODUS_EV3_SVG_BOUNDS_PROBE', 'NODUS_EV3_BACKGROUND_PROBE', 'NODUS_EV3_PROFILE', 'NODUS_EV3_TRACE', 'NODUS_EV3_LAYERS']) delete childEnvironment[key]

const plan = [
  { id: 'full-1', scenario: null, requiredStatus: 'PASS' },
  { id: 'stress-1', scenario: 'stress', requiredStatus: 'SCOPED_TARGET_MET' },
  { id: 'stress-2', scenario: 'stress', requiredStatus: 'SCOPED_TARGET_MET' },
  { id: 'stress-3', scenario: 'stress', requiredStatus: 'SCOPED_TARGET_MET' },
]
await writeFile(join(evidence, 'plan.json'), JSON.stringify({ createdAt: new Date().toISOString(), frozenWorkload: { normal: [24, 48], reference: [100, 200], stress: [320, 640] }, runs: plan, automaticRetry: false, experimentalFlags: false }, null, 2))

const runs = []
for (const entry of plan) {
  const startedAt = new Date().toISOString()
  const env = { ...childEnvironment }
  if (entry.scenario) env.NODUS_EV3_BENCH_SCENARIO = entry.scenario
  else delete env.NODUS_EV3_BENCH_SCENARIO
  const child = spawn(process.execPath, [join(desktop, 'scripts/benchmark-ev4.mjs')], { cwd: resolve(desktop, '../..'), env, windowsHide: false, stdio: ['ignore', 'pipe', 'pipe'] })
  let stdout = ''; let stderr = ''
  child.stdout.on('data', chunk => { stdout += chunk.toString() })
  child.stderr.on('data', chunk => { stderr += chunk.toString() })
  const exitCode = await new Promise(resolve => child.once('close', resolve))
  let summary
  try { summary = JSON.parse(stdout.trim().split(/\r?\n/).filter(Boolean).at(-1)) } catch { summary = { status: 'RUN_OUTPUT_INVALID' } }
  const run = { ...entry, startedAt, finishedAt: new Date().toISOString(), exitCode, summary, stdoutFile: `${entry.id}.stdout.log`, stderrFile: `${entry.id}.stderr.log` }
  runs.push(run)
  await writeFile(join(evidence, run.stdoutFile), stdout)
  await writeFile(join(evidence, run.stderrFile), stderr)
  await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'IN_PROGRESS', runs }, null, 2))
  process.stdout.write(`${JSON.stringify({ event: 'run-complete', id: entry.id, exitCode, status: summary.status, evidence: summary.evidence ?? null })}\n`)
}

const invalidRuns = runs.filter(run => run.summary?.status === 'BENCHMARK_INVALID')
const performanceFailedRuns = runs.filter(run => run.summary?.status === 'PERFORMANCE_FAIL')
const executionFailedRuns = runs.filter(run => !run.summary || !['PASS', 'SCOPED_TARGET_MET', 'BENCHMARK_INVALID', 'PERFORMANCE_FAIL'].includes(run.summary.status))
const unexpectedRuns = runs.filter(run => run.summary && run.summary.status !== run.requiredStatus && !['BENCHMARK_INVALID', 'PERFORMANCE_FAIL'].includes(run.summary.status))
const validRuns = runs.filter(run => run.summary && ['PASS', 'SCOPED_TARGET_MET'].includes(run.summary.status))
const status = performanceFailedRuns.length ? 'PERFORMANCE_REGRESSION_CONFIRMED'
  : invalidRuns.length || executionFailedRuns.length || unexpectedRuns.length ? 'BENCHMARK_INVALID'
    : validRuns.length === plan.length ? 'PASS' : 'BENCHMARK_INVALID'
const result = { status, finishedAt: new Date().toISOString(), frozenWorkload: { normal: [24, 48], reference: [100, 200], stress: [320, 640] }, experimentalFlags: false, automaticRetry: false, runs, categories: { validRuns: validRuns.map(run => run.id), invalidRuns: invalidRuns.map(run => run.id), performanceFailedRuns: performanceFailedRuns.map(run => run.id), executionFailedRuns: executionFailedRuns.map(run => run.id), unexpectedRuns: unexpectedRuns.map(run => run.id) } }
await writeFile(join(evidence, 'result.json'), JSON.stringify(result, null, 2))
process.stdout.write(`${JSON.stringify({ status, evidence, categories: result.categories })}\n`)
if (status === 'BENCHMARK_INVALID') process.exitCode = 2
else if (status === 'PERFORMANCE_REGRESSION_CONFIRMED') process.exitCode = 1

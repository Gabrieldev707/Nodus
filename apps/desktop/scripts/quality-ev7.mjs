/* global process */
import { spawnSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const evidence = join(root, 'docs/evidence/ev7', `quality-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
const checks = []
const cleanEnvironment = Object.fromEntries(Object.entries(process.env).filter(([key]) => key !== 'ELECTRON_RUN_AS_NODE'))
for (const [name, command] of [['typecheck', 'pnpm typecheck'], ['lint', 'pnpm lint'], ['tests', 'pnpm test --maxWorkers=4'], ['build', 'pnpm build'], ['smoke', 'node apps/desktop/scripts/smoke-ev1.mjs']]) {
  const started = Date.now()
  const result = spawnSync('powershell.exe', ['-NoProfile', '-Command', command], { cwd: root, env: cleanEnvironment, encoding: 'utf8', windowsHide: true, timeout: 300_000, maxBuffer: 24 * 1024 * 1024 })
  await writeFile(join(evidence, `${name}.stdout.log`), result.stdout ?? '')
  await writeFile(join(evidence, `${name}.stderr.log`), result.stderr ?? '')
  checks.push({ name, command, exitCode: result.status, durationMs: Date.now() - started, error: result.error?.message ?? null })
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status: result.status === 0 ? 'IN_PROGRESS' : 'FAIL', evidence, checks }, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify(checks.at(-1))}\n`)
  if (result.status !== 0) { process.exitCode = 1; break }
}
const status = checks.length === 5 && checks.every(check => check.exitCode === 0) ? 'PASS' : 'FAIL'
await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status, evidence, checks }, null, 2)}\n`)
process.stdout.write(`${JSON.stringify({ status, evidence })}\n`)

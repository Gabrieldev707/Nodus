/* global process */
import { spawnSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const evidence = join(root, 'docs/evidence/ev8', `regression-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
const scripts = [
  ['EV1', 'apps/desktop/scripts/capture-ev1.mjs'],
  ['EV2', 'apps/desktop/scripts/capture-ev2.mjs'],
  ['EV3', 'apps/desktop/scripts/interactions-ev3.mjs'],
  ['EV4 Inspector', 'apps/desktop/scripts/inspector-ev4.mjs'],
  ['EV4 Connections', 'apps/desktop/scripts/connections-ev4.mjs'],
  ['EV5', 'apps/desktop/scripts/capture-ev5.mjs'],
  ['EV6', 'apps/desktop/scripts/capture-ev6.mjs'],
  ['EV7', 'apps/desktop/scripts/acceptance-ev7.mjs'],
]
const environment = Object.fromEntries(Object.entries(process.env).filter(([key]) => key !== 'ELECTRON_RUN_AS_NODE'))
const checks = []
for (const [name, script] of scripts) {
  const started = Date.now()
  const result = spawnSync(process.execPath, [script], { cwd: root, env: environment, encoding: 'utf8', windowsHide: true, timeout: 300_000, maxBuffer: 24 * 1024 * 1024 })
  const slug = name.toLowerCase().replaceAll(' ', '-')
  await writeFile(join(evidence, `${slug}.stdout.log`), result.stdout ?? '')
  await writeFile(join(evidence, `${slug}.stderr.log`), result.stderr ?? '')
  checks.push({ name, script, exitCode: result.status, durationMs: Date.now() - started, error: result.error?.message ?? null })
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status: result.status === 0 ? 'IN_PROGRESS' : 'FAIL', evidence, checks }, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify(checks.at(-1))}\n`)
  if (result.status !== 0) { process.exitCode = 1; break }
}
const status = checks.length === scripts.length && checks.every(check => check.exitCode === 0) ? 'PASS' : 'FAIL'
await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status, evidence, checks }, null, 2)}\n`)
process.stdout.write(`${JSON.stringify({ status, evidence })}\n`)

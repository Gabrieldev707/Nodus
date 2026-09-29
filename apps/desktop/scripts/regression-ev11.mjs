/* global process */
import { spawnSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const evidence = join(root, 'docs/evidence/ev11', `regression-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
const scripts = [
  ['EV1', 'capture-ev1.mjs'], ['EV2', 'capture-ev2.mjs'], ['EV3', 'interactions-ev3.mjs'],
  ['EV4 Inspector', 'inspector-ev4.mjs'], ['EV4 Connections', 'connections-ev4.mjs'],
  ['EV5', 'capture-ev5.mjs'], ['EV6', 'capture-ev6.mjs'], ['EV7', 'acceptance-ev7.mjs'],
  ['EV8', 'acceptance-ev8.mjs'], ['EV9', 'acceptance-ev9.mjs'], ['EV10', 'acceptance-ev10.mjs'],
  ['EV11', 'acceptance-ev11.mjs'],
]
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => key !== 'ELECTRON_RUN_AS_NODE'))
const checks = []
for (const [name, file] of scripts) {
  const started = Date.now(); const script = `apps/desktop/scripts/${file}`
  const result = spawnSync(process.execPath, [script], { cwd: root, env, encoding: 'utf8', windowsHide: true, timeout: 300_000, maxBuffer: 24 * 1024 * 1024 })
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

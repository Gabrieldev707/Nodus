/* global process */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const evidence = resolve(desktop, '../../docs/evidence/ev1', `smoke-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
const results = []
for (let attempt = 0; attempt < 3; attempt++) {
  const profile = await mkdtemp(join(tmpdir(), 'nodus-ev1-smoke-'))
  const environment = { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_CANVAS_FIXTURE: '', NODUS_SMOKE_TEST: '1', NODUS_DATA_PATH: ':memory:' }
  delete environment.ELECTRON_RUN_AS_NODE
  const result = await new Promise((resolveRun, reject) => {
    const child = spawn(join(desktop, 'node_modules/electron/dist/electron.exe'), [desktop, `--user-data-dir=${profile}`], {
      cwd: profile, windowsHide: true,
      env: environment,
      timeout: 30000,
    })
    let stdout = ''; let stderr = ''
    child.stdout.on('data', data => { stdout += data })
    child.stderr.on('data', data => { stderr += data })
    child.on('error', reject)
    child.on('close', (code, signal) => resolveRun({ code, signal, stdout, stderr }))
  })
  results.push(result)
}
await writeFile(join(evidence, 'roundtrip.json'), JSON.stringify({ results }, null, 2))
for (const result of results) {
  assert.equal(result.code, 0)
  assert.match(result.stdout, /"event":"NODUS_DESKTOP_READY"/)
  assert.doesNotMatch(result.stderr, /No handler registered|Error occurred in handler/)
}
process.stdout.write(`${JSON.stringify({ status: 'PASS', attempts: results.length, evidence })}\n`)

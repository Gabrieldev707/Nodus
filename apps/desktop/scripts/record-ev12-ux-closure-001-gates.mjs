/* global process */
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const outputPath = resolve(root, 'docs/evidence/ev12/final-certification/ux-closure-001-repair/AUTOMATED_GATE_TRANSCRIPT.json')
const pnpmCli = resolve(dirname(process.execPath), 'node_modules/corepack/dist/pnpm.js')
const sha256 = value => createHash('sha256').update(value).digest('hex')
const commands = [
  { name: 'offline-oracle-and-evidence-contract', executable: process.execPath, args: ['--test', 'apps/desktop/scripts/ev12-ux-closure-001-evidence.test.mjs', 'apps/desktop/scripts/ev12-ux-closure-001-oracle.test.mjs'] },
  { name: 'targeted-permission-governance', executable: process.execPath, args: [pnpmCli, 'exec', 'vitest', 'run', 'packages/domain/src/permission.test.ts', 'packages/orchestration/src/permission-service.test.ts', 'packages/persistence/src/ev12-repositories.test.ts', 'packages/core/src/ev12-permission-recovery.test.ts', 'apps/desktop/electron/main/ev12-fixture.test.ts', 'apps/desktop/electron/main/ev12-ipc.test.ts', 'apps/desktop/src/permissions/permission-refresh.test.ts', 'packages/orchestration/src/notification-service.test.ts', '--maxWorkers=2'] },
  { name: 'repository-typescript-suite', executable: process.execPath, args: [pnpmCli, 'exec', 'vitest', 'run', '--exclude', 'apps/desktop/scripts/*.test.mjs', '--maxWorkers=1', '--testTimeout=30000'] },
  { name: 'typecheck', executable: process.execPath, args: [pnpmCli, 'typecheck'] },
  { name: 'authoritative-scoped-lint', executable: process.execPath, args: [pnpmCli, 'exec', 'eslint', 'apps/desktop/scripts/ev12-ux-closure-001-evidence.mjs', 'apps/desktop/scripts/ev12-ux-closure-001-evidence.test.mjs', 'apps/desktop/scripts/ev12-ux-closure-001-oracle.mjs', 'apps/desktop/scripts/ev12-ux-closure-001-oracle.test.mjs', 'apps/desktop/scripts/validate-ev12-ux-closure-001.mjs', 'apps/desktop/scripts/validate-ev12-ux-closure-001-deterministic.mjs', 'apps/desktop/scripts/fixtures/ev12-ux-closure-001-renderer.tsx', 'apps/desktop/scripts/record-ev12-ux-closure-001-gates.mjs', '--max-warnings=0'] },
  { name: 'build', executable: process.execPath, args: [pnpmCli, 'build'] },
]

const run = command => new Promise((resolveRun, reject) => {
  const startedAt = new Date().toISOString()
  const child = spawn(command.executable, command.args, { cwd: root, windowsHide: true })
  let stdout = ''
  let stderr = ''
  child.stdout.on('data', chunk => { stdout += chunk })
  child.stderr.on('data', chunk => { stderr += chunk })
  child.on('error', reject)
  child.on('close', (exitCode, signal) => resolveRun({
    ...command,
    command: [command.executable, ...command.args],
    startedAt,
    completedAt: new Date().toISOString(),
    exitCode,
    signal,
    stdout,
    stderr,
    stdoutSha256: sha256(stdout),
    stderrSha256: sha256(stderr),
  }))
})

const results = []
for (const command of commands) {
  const result = await run(command)
  results.push(result)
  process.stdout.write(`${command.name}: exit ${result.exitCode}\n`)
  if (result.exitCode !== 0) break
}
const transcript = {
  schemaVersion: 1,
  evidenceType: 'AUTOMATED_GATE_TRANSCRIPT',
  finding: 'EV12-UX-CLOSURE-001',
  status: results.length === commands.length && results.every(result => result.exitCode === 0) ? 'PASS' : 'FAIL',
  nativeExecutions: 0,
  performanceBenchmarks: 0,
  results,
}
await mkdir(dirname(outputPath), { recursive: true })
await writeFile(outputPath, `${JSON.stringify(transcript, null, 2)}\n`)
if (transcript.status !== 'PASS') process.exitCode = 1

/* global process */
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const electron = join(desktop, 'node_modules/electron/dist/electron.exe')
const stamp = new Date().toISOString().replaceAll(':', '-')
const evidence = join(root, 'docs/evidence/ev12/startup-differential', `profile-path-matrix-${stamp}`)
const nestedRoot = await mkdtemp(join(tmpdir(), 'nodus-ev12-profile-root-'))
await mkdir(evidence, { recursive: true })

const configurations = [
  { name: 'direct-temp-original-prefix', direct: true, prefix: 'nodus-ev1-smoke-' },
  { name: 'direct-temp-neutral-prefix', direct: true, prefix: 'nodus-ev12-control-' },
  { name: 'nested-original-prefix', direct: false, prefix: 'nodus-ev1-smoke-' },
]

function exitHex(code) {
  if (code === null) return null
  return `0x${(code >>> 0).toString(16).padStart(8, '0').toUpperCase()}`
}

async function run(configuration) {
  const profile = await mkdtemp(join(configuration.direct ? tmpdir() : nestedRoot, configuration.prefix))
  const environment = {
    ...process.env,
    VITE_DEV_SERVER_URL: '',
    NODUS_CANVAS_FIXTURE: '',
    NODUS_SMOKE_TEST: '1',
    NODUS_DATA_PATH: ':memory:',
  }
  delete environment.ELECTRON_RUN_AS_NODE
  const args = [desktop, `--user-data-dir=${profile}`]
  const startedAt = new Date()
  const result = await new Promise((resolveRun, reject) => {
    const child = spawn(electron, args, { cwd: profile, windowsHide: true, env: environment, timeout: 30_000 })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', data => { stdout += data })
    child.stderr.on('data', data => { stderr += data })
    child.on('error', reject)
    child.on('close', (code, signal) => resolveRun({ code, signal, stdout, stderr }))
  })
  const endedAt = new Date()
  return {
    ...configuration,
    executable: electron,
    args,
    cwd: profile,
    profile,
    startedAt: startedAt.toISOString(),
    endedAt: endedAt.toISOString(),
    durationMs: endedAt.getTime() - startedAt.getTime(),
    code: result.code,
    exitHex: exitHex(result.code),
    signal: result.signal,
    desktopReady: /"event":"NODUS_DESKTOP_READY"/u.test(result.stdout),
    gpuExitCodes: [...result.stderr.matchAll(/GPU process exited unexpectedly: exit_code=(-?\d+)/gu)].map(match => Number(match[1])),
    fatalGpu: /GPU process isn't usable/u.test(result.stderr),
    stdout: result.stdout,
    stderr: result.stderr,
  }
}

const results = []
for (const configuration of configurations) results.push(await run(configuration))
const summary = {
  status: 'DIAGNOSTIC_ONLY',
  hypothesis: 'The direct %TEMP% profile topology or nodus-ev1-smoke prefix is associated with the smoke-only GPU failure.',
  change: 'Vary only direct-versus-nested profile topology and directory prefix; cwd remains the profile.',
  expected: 'A split by topology or prefix identifies the remaining objective launch-path difference.',
  evidence,
  versions: { launcherNode: process.version, arch: process.arch, electron: '44.2.0', chromium: '152.0.7977.76' },
  results,
  reverted: 'No product state changed; all userData directories are isolated under the host temp directory.',
}
await writeFile(join(evidence, 'result.json'), `${JSON.stringify(summary, null, 2)}\n`)
process.stdout.write(`${JSON.stringify({ evidence, results: results.map(({ name, direct, prefix, code, exitHex, desktopReady, gpuExitCodes, fatalGpu, durationMs }) => ({ name, direct, prefix, code, exitHex, desktopReady, gpuExitCodes, fatalGpu, durationMs })) }, null, 2)}\n`)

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
const evidence = join(root, 'docs/evidence/ev12/startup-differential', `cwd-matrix-${stamp}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev12-cwd-matrix-'))
await mkdir(evidence, { recursive: true })

function signedExit(code) {
  if (code === null) return null
  return code > 0x7fffffff ? code - 0x100000000 : code
}

function exitHex(code) {
  if (code === null) return null
  return `0x${(code >>> 0).toString(16).padStart(8, '0').toUpperCase()}`
}

const configurations = [
  { name: 'parent-cwd-profile-absent', cwdKind: 'parent', precreateProfile: false },
  { name: 'parent-cwd-profile-present', cwdKind: 'parent', precreateProfile: true },
  { name: 'profile-cwd-profile-present', cwdKind: 'profile', precreateProfile: true },
  { name: 'project-cwd-profile-present', cwdKind: 'project', precreateProfile: true },
]

async function run(configuration) {
  const profile = join(fixture, `profile-${configuration.name}`)
  if (configuration.precreateProfile) await mkdir(profile)
  const cwd = configuration.cwdKind === 'profile' ? profile : configuration.cwdKind === 'project' ? desktop : fixture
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
    const child = spawn(electron, args, { cwd, windowsHide: true, env: environment, timeout: 30_000 })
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
    cwd,
    profile,
    startedAt: startedAt.toISOString(),
    endedAt: endedAt.toISOString(),
    durationMs: endedAt.getTime() - startedAt.getTime(),
    code: result.code,
    signedCode: signedExit(result.code),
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
  hypothesis: 'The smoke failure is caused by pre-existing userData, cwd=userData, or their combination.',
  change: 'Vary only userData pre-existence and cwd while holding executable, Nodus build, env, args, pipes, windowsHide and timeout constant.',
  expected: 'A stable result split identifies which launch-context variable is associated with GPU 0xC0000135.',
  evidence,
  fixture,
  versions: { launcherNode: process.version, arch: process.arch, electron: '44.2.0', chromium: '152.0.7977.76' },
  results,
  reverted: 'No product state changed; all profiles are isolated under the host temp directory.',
}
await writeFile(join(evidence, 'result.json'), `${JSON.stringify(summary, null, 2)}\n`)
process.stdout.write(`${JSON.stringify({ evidence, results: results.map(({ name, cwdKind, precreateProfile, code, exitHex, desktopReady, gpuExitCodes, fatalGpu, durationMs }) => ({ name, cwdKind, precreateProfile, code, exitHex, desktopReady, gpuExitCodes, fatalGpu, durationMs })) }, null, 2)}\n`)

/* global process */
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const electron = join(desktop, 'node_modules/electron/dist/electron.exe')
const stamp = new Date().toISOString().replaceAll(':', '-')
const evidence = join(root, 'docs/evidence/ev12/native-certification-recovery', `diagnostic-${stamp}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev12-native-diagnostic-'))
const minimalApp = join(fixture, 'minimal-app')
await mkdir(evidence, { recursive: true })
await mkdir(minimalApp)

await writeFile(join(minimalApp, 'package.json'), JSON.stringify({ name: 'nodus-ev12-minimal-electron', main: 'main.cjs' }))
await writeFile(join(minimalApp, 'main.cjs'), `
const { app, BrowserWindow } = require('electron')
app.on('child-process-gone', (_event, details) => process.stderr.write('CHILD_PROCESS_GONE ' + JSON.stringify(details) + '\\n'))
app.on('render-process-gone', (_event, _contents, details) => process.stderr.write('RENDER_PROCESS_GONE ' + JSON.stringify(details) + '\\n'))
app.whenReady().then(async () => {
  const window = new BrowserWindow({ show: false, webPreferences: { sandbox: true } })
  window.webContents.on('did-fail-load', (_event, code, description) => process.stderr.write('DID_FAIL_LOAD ' + JSON.stringify({ code, description }) + '\\n'))
  await window.loadURL('data:text/html,<title>EV12 minimal Electron</title><main>ready</main>')
  process.stdout.write(JSON.stringify({ event: 'DIAGNOSTIC_READY', title: window.getTitle(), versions: process.versions }) + '\\n')
  setTimeout(() => app.quit(), Number(process.env.NODUS_DIAGNOSTIC_HOLD_MS || 0))
}).catch(error => {
  process.stderr.write('MINIMAL_APP_ERROR ' + (error?.stack ?? String(error)) + '\\n')
  app.exit(1)
})
`)

const allowedEnvironment = [
  'ALLUSERSPROFILE', 'APPDATA', 'COMSPEC', 'COMMONPROGRAMFILES', 'COMMONPROGRAMFILES(X86)',
  'COMMONPROGRAMW6432', 'HOMEDRIVE', 'HOMEPATH', 'LOCALAPPDATA', 'NUMBER_OF_PROCESSORS',
  'OS', 'PATH', 'PATHEXT', 'PROCESSOR_ARCHITECTURE', 'PROCESSOR_IDENTIFIER', 'PROGRAMDATA',
  'PROGRAMFILES', 'PROGRAMFILES(X86)', 'PROGRAMW6432', 'PSMODULEPATH', 'PUBLIC', 'SYSTEMDRIVE',
  'SYSTEMROOT', 'TEMP', 'TMP', 'USERDOMAIN', 'USERNAME', 'USERPROFILE', 'WINDIR',
]

function environmentFor(clean, target) {
  const source = clean
    ? Object.fromEntries(Object.entries(process.env).filter(([key]) => allowedEnvironment.includes(key.toUpperCase())))
    : { ...process.env }
  delete source.ELECTRON_RUN_AS_NODE
  return {
    ...source,
    VITE_DEV_SERVER_URL: '',
    NODUS_CANVAS_FIXTURE: '',
    NODUS_EV12_FIXTURE: '',
    NODUS_SMOKE_TEST: target === 'nodus' ? '1' : '',
    NODUS_DATA_PATH: target === 'nodus' ? ':memory:' : '',
    NODUS_DIAGNOSTIC_HOLD_MS: target === 'minimal' ? '5000' : '',
  }
}

function signedExit(code) {
  if (code === null) return null
  return code > 0x7fffffff ? code - 0x100000000 : code
}

function exitHex(code) {
  if (code === null) return null
  return `0x${(code >>> 0).toString(16).padStart(8, '0').toUpperCase()}`
}

async function run(configuration) {
  const profile = join(fixture, `profile-${configuration.name}`)
  const target = configuration.target === 'nodus' ? desktop : minimalApp
  const args = [...configuration.flags, target, `--user-data-dir=${profile}`]
  const startedAt = new Date()
  const result = await new Promise((resolveRun, reject) => {
    const child = spawn(electron, args, {
      cwd: configuration.cwd === 'project' ? desktop : fixture,
      windowsHide: true,
      env: environmentFor(configuration.cleanEnvironment, configuration.target),
      shell: configuration.shell ?? false,
      timeout: 30_000,
    })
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
    profile,
    startedAt: startedAt.toISOString(),
    endedAt: endedAt.toISOString(),
    durationMs: endedAt.getTime() - startedAt.getTime(),
    code: result.code,
    signedCode: signedExit(result.code),
    exitHex: exitHex(result.code),
    signal: result.signal,
    desktopReady: /"event":"NODUS_DESKTOP_READY"/u.test(result.stdout),
    minimalReady: /"event":"DIAGNOSTIC_READY"/u.test(result.stdout),
    gpuExitCodes: [...result.stderr.matchAll(/GPU process exited unexpectedly: exit_code=(-?\d+)/gu)].map(match => Number(match[1])),
    stdout: result.stdout,
    stderr: result.stderr,
  }
}

const configurations = [
  { name: 'minimal-normal-inherited-fresh', target: 'minimal', flags: [], cleanEnvironment: false, cwd: 'temp' },
  { name: 'minimal-playwright-flags-inherited-fresh', target: 'minimal', flags: ['--inspect=0', '--remote-debugging-port=0'], cleanEnvironment: false, cwd: 'temp' },
  { name: 'minimal-playwright-shell-inherited-fresh', target: 'minimal', flags: ['--inspect=0', '--remote-debugging-port=0'], cleanEnvironment: false, cwd: 'temp', shell: true },
  { name: 'nodus-normal-inherited-fresh', target: 'nodus', flags: [], cleanEnvironment: false, cwd: 'temp' },
  { name: 'minimal-normal-clean-fresh', target: 'minimal', flags: [], cleanEnvironment: true, cwd: 'temp' },
  { name: 'nodus-normal-clean-fresh', target: 'nodus', flags: [], cleanEnvironment: true, cwd: 'temp' },
  { name: 'minimal-disable-gpu-diagnostic', target: 'minimal', flags: ['--disable-gpu'], cleanEnvironment: true, cwd: 'temp' },
  { name: 'nodus-disable-gpu-diagnostic', target: 'nodus', flags: ['--disable-gpu'], cleanEnvironment: true, cwd: 'temp' },
  { name: 'minimal-normal-project-cwd', target: 'minimal', flags: [], cleanEnvironment: true, cwd: 'project' },
  { name: 'nodus-normal-project-cwd', target: 'nodus', flags: [], cleanEnvironment: true, cwd: 'project' },
]

const requestedConfiguration = process.env['NODUS_DIAGNOSTIC_FILTER']
const selectedConfigurations = requestedConfiguration
  ? configurations.filter(configuration => configuration.name === requestedConfiguration)
  : configurations
if (selectedConfigurations.length === 0) throw new Error(`Unknown diagnostic configuration: ${requestedConfiguration}`)

const results = []
for (const configuration of selectedConfigurations) results.push(await run(configuration))

const relevantEnvironment = Object.fromEntries(Object.entries(process.env)
  .filter(([key]) => /^(?:ELECTRON|NODE|NODUS|PATH$|TEMP$|TMP$|SYSTEMROOT$|WINDIR$)/iu.test(key))
  .map(([key, value]) => [key, key.toUpperCase() === 'PATH' ? { sha256: createHash('sha256').update(value ?? '').digest('hex'), entries: (value ?? '').split(';') } : value]))

const summary = {
  status: 'DIAGNOSTIC_ONLY',
  automaticRetry: false,
  evidence,
  fixture,
  electron,
  process: { execPath: process.execPath, version: process.version, arch: process.arch, platform: process.platform },
  relevantEnvironment,
  results,
}
await writeFile(join(evidence, 'result.json'), `${JSON.stringify(summary, null, 2)}\n`)
process.stdout.write(`${JSON.stringify({ evidence, results: results.map(({ name, code, signedCode, exitHex, desktopReady, minimalReady, gpuExitCodes }) => ({ name, code, signedCode, exitHex, desktopReady, minimalReady, gpuExitCodes })) }, null, 2)}\n`)

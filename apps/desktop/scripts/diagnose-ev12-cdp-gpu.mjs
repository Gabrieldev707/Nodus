/* global clearTimeout, process, setTimeout, WebSocket */
import { spawn } from 'node:child_process'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const stamp = new Date().toISOString().replaceAll(':', '-')
const evidence = join(root, 'docs/evidence/ev12/native-certification-recovery', `cdp-gpu-${stamp}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev12-cdp-gpu-'))
const minimal = join(fixture, 'minimal')
await mkdir(evidence, { recursive: true }); await mkdir(minimal)
await writeFile(join(minimal, 'package.json'), JSON.stringify({ name: 'ev12-cdp-gpu', main: 'main.cjs' }))
await writeFile(join(minimal, 'main.cjs'), `
const { app, BrowserWindow } = require('electron')
app.on('child-process-gone', (_event, details) => process.stderr.write('CHILD_PROCESS_GONE ' + JSON.stringify(details) + '\\n'))
app.whenReady().then(async () => {
  const window = new BrowserWindow({ width: 1440, height: 920, minWidth: 960, minHeight: 640, show: false, backgroundColor: '#111318', titleBarStyle: 'hidden', titleBarOverlay: { color: '#171a20', symbolColor: '#f4f6fa', height: 44 }, webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true } })
  await window.loadURL('data:text/html,<title>EV12 CDP GPU</title><main>ready</main>')
  process.stdout.write('MINIMAL_READY\\n')
})
`)

const cleanEnvironment = process.env.NODUS_CDP_CLEAN_ENV === '1'
const clientMode = process.env.NODUS_CDP_CLIENT === 'playwright' ? 'PLAYWRIGHT_CDP' : 'RAW_WEBSOCKET'
const targetMode = process.env.NODUS_CDP_TARGET === 'nodus' ? 'NODUS' : 'MINIMAL'
const ev12FixtureMode = process.env.NODUS_CDP_EV12_FIXTURE === '1'
const allowedEnvironment = new Set(['ALLUSERSPROFILE', 'APPDATA', 'COMSPEC', 'COMMONPROGRAMFILES', 'COMMONPROGRAMFILES(X86)', 'COMMONPROGRAMW6432', 'HOMEDRIVE', 'HOMEPATH', 'LOCALAPPDATA', 'NUMBER_OF_PROCESSORS', 'OS', 'PATH', 'PATHEXT', 'PROCESSOR_ARCHITECTURE', 'PROCESSOR_IDENTIFIER', 'PROGRAMDATA', 'PROGRAMFILES', 'PROGRAMFILES(X86)', 'PROGRAMW6432', 'PSMODULEPATH', 'PUBLIC', 'SYSTEMDRIVE', 'SYSTEMROOT', 'TEMP', 'TMP', 'USERDOMAIN', 'USERNAME', 'USERPROFILE', 'WINDIR'])
const environment = cleanEnvironment ? Object.fromEntries(Object.entries(process.env).filter(([key]) => allowedEnvironment.has(key.toUpperCase()))) : { ...process.env }
delete environment.ELECTRON_RUN_AS_NODE; delete environment.NODE_OPTIONS; delete environment.NODUS_CDP_CLEAN_ENV; delete environment.NODUS_CDP_CLIENT; delete environment.NODUS_CDP_TARGET; delete environment.NODUS_CDP_EV12_FIXTURE
if (targetMode === 'NODUS') Object.assign(environment, { VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_EV12_FIXTURE: '', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') })
if (targetMode === 'NODUS' && ev12FixtureMode) {
  await mkdir(join(fixture, 'imported-workspace'))
  await writeFile(join(fixture, 'selected-import.nodus'), '{ malformed fixture')
  Object.assign(environment, { NODUS_EV12_FIXTURE: '1', NODUS_EV12_EXPORT_PATH: join(fixture, 'exported-project.nodus'), NODUS_EV12_IMPORT_PATH: join(fixture, 'selected-import.nodus'), NODUS_EV12_WORKSPACE_PATH: join(fixture, 'imported-workspace') })
}
const executable = join(desktop, 'node_modules/electron/dist/electron.exe')
const args = ['--remote-debugging-port=0', targetMode === 'NODUS' ? desktop : minimal, `--user-data-dir=${join(fixture, 'profile')}`]
let stderr = ''; let stdout = ''; let socket; let browser
const child = spawn(executable, args, { cwd: fixture, env: environment, windowsHide: true })
child.stderr.on('data', chunk => { stderr += String(chunk) }); child.stdout.on('data', chunk => { stdout += String(chunk) })
try {
  const endpoint = await new Promise((resolveEndpoint, reject) => {
    const deadline = setTimeout(() => reject(new Error(`CDP endpoint timeout\n${stderr}`)), 20_000)
    const inspect = () => { const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/u); if (match) { clearTimeout(deadline); resolveEndpoint(match[1]) } }
    child.stderr.on('data', inspect); child.once('exit', code => { clearTimeout(deadline); reject(new Error(`Electron exited ${code}\n${stderr}`)) })
  })
  if (clientMode === 'PLAYWRIGHT_CDP') browser = await chromium.connectOverCDP(endpoint, { timeout: 20_000 })
  else {
    socket = new WebSocket(endpoint)
    await new Promise((resolveOpen, reject) => { socket.addEventListener('open', resolveOpen, { once: true }); socket.addEventListener('error', reject, { once: true }) })
  }
  if (targetMode === 'MINIMAL') await new Promise((resolveReady, reject) => {
    const deadline = setTimeout(() => reject(new Error(`Renderer ready timeout\n${stderr}`)), 15_000)
    const inspect = () => { if (stdout.includes('MINIMAL_READY')) { clearTimeout(deadline); resolveReady() } }
    child.stdout.on('data', inspect); inspect()
  })
  else if (browser) {
    const page = browser.contexts()[0]?.pages()[0]
    if (!page) throw new Error('Nodus renderer page missing')
    await page.locator('.canvas-node').first().waitFor({ timeout: 20_000 })
  }
  else await new Promise(resolveWait => setTimeout(resolveWait, 5_000))
  await new Promise(resolveWait => setTimeout(resolveWait, 2_000))
  if (child.exitCode !== null || /GPU process exited unexpectedly/u.test(stderr)) throw new Error(`GPU process did not remain healthy\n${stderr}`)
  const result = { status: 'READY', evidence, executable, args, cwd: fixture, environmentMode: cleanEnvironment ? 'CLEAN_ALLOWLIST' : 'INHERITED', clientMode, targetMode, ev12FixtureMode, endpoint, stdout, stderr }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify({ status: result.status, evidence, gpuExits: [...stderr.matchAll(/GPU process exited unexpectedly: exit_code=(-?\d+)/gu)].map(match => Number(match[1])) }, null, 2)}\n`)
} catch (error) {
  const result = { status: 'FAILED', evidence, executable, args, cwd: fixture, environmentMode: cleanEnvironment ? 'CLEAN_ALLOWLIST' : 'INHERITED', clientMode, targetMode, ev12FixtureMode, stdout, stderr, error: String(error), stack: error?.stack }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify({ status: result.status, evidence, error: result.error }, null, 2)}\n`)
  process.exitCode = 1
} finally {
  socket?.close()
  await browser?.close().catch(() => undefined)
  if (!child.killed) child.kill()
}

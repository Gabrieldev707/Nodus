/* global process */
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const stamp = new Date().toISOString().replaceAll(':', '-')
const evidence = join(root, 'docs/evidence/ev12/native-certification-recovery', `playwright-gpu-${stamp}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev12-playwright-gpu-'))
const minimal = join(fixture, 'minimal')
await mkdir(evidence, { recursive: true }); await mkdir(minimal)
await writeFile(join(minimal, 'package.json'), JSON.stringify({ name: 'ev12-playwright-gpu', main: 'main.cjs' }))
await writeFile(join(minimal, 'main.cjs'), `
const { app, BrowserWindow } = require('electron')
app.on('child-process-gone', (_event, details) => process.stderr.write('CHILD_PROCESS_GONE ' + JSON.stringify(details) + '\\n'))
app.whenReady().then(async () => {
  const window = new BrowserWindow({ show: false, webPreferences: { sandbox: true } })
  await window.loadURL('data:text/html,<title>EV12 Playwright GPU</title><main>ready</main>')
})
`)

const environment = { ...process.env }; delete environment.ELECTRON_RUN_AS_NODE
const launch = {
  executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'),
  args: [minimal, `--user-data-dir=${join(fixture, 'profile')}`],
  cwd: fixture, env: environment, timeout: 20_000,
}
let application
try {
  application = await electron.launch(launch)
  const page = await application.firstWindow({ timeout: 15_000 })
  await page.getByText('ready', { exact: true }).waitFor({ timeout: 15_000 })
  const gpu = await application.evaluate(async ({ app }) => ({ features: app.getGPUFeatureStatus(), info: await app.getGPUInfo('complete') }))
  const result = { status: 'READY', evidence, launch: { ...launch, env: 'inherited-minus-ELECTRON_RUN_AS_NODE' }, gpu }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify({ status: result.status, evidence, features: gpu.features }, null, 2)}\n`)
} catch (error) {
  const result = { status: 'FAILED', evidence, launch: { ...launch, env: 'inherited-minus-ELECTRON_RUN_AS_NODE' }, error: String(error), stack: error?.stack, log: error?.log ?? null }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify({ status: result.status, evidence, error: result.error }, null, 2)}\n`)
  process.exitCode = 1
} finally {
  await application?.close().catch(() => undefined)
}

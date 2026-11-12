/* global Buffer, document, getComputedStyle, process, requestAnimationFrame */
// Captures every sheet-style surface at 1440×920, Graphite, pt-BR: node scripts/capture-sheets.mjs <label>
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'

const label = process.argv[2] ?? 'capture'
const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const evidence = join(root, 'docs/evidence/sheet-redesign', label)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-sheets-'))
await mkdir(evidence, { recursive: true })
await writeFile(join(fixture, 'README.md'), '# Sheet fixture\n')
execFileSync('git', ['init'], { cwd: fixture, stdio: 'ignore' })
execFileSync('git', ['-c', 'user.email=nodus@example.invalid', '-c', 'user.name=Nodus', 'add', 'README.md'], { cwd: fixture })
execFileSync('git', ['-c', 'user.email=nodus@example.invalid', '-c', 'user.name=Nodus', 'commit', '-m', 'fixture'], { cwd: fixture, stdio: 'ignore' })

const environment = { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }
delete environment.ELECTRON_RUN_AS_NODE
const surface = 'dialog[open], aside.sheet[data-presentation="panel"]'
const results = []
const pageErrors = []
let app
let page

const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
const capture = async name => {
  await page.waitForTimeout(260); await settle()
  const native = await app.browserWindow(page)
  const png = await native.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64'))
  await writeFile(join(evidence, `${name}.png`), Buffer.from(png, 'base64'))
}
// Records where focus landed and whether a ring is painted, so mouse-opened sheets can be checked for stray outlines.
const focusReport = () => page.evaluate(() => {
  const element = document.activeElement
  if (!element || element === document.body) return { element: 'body', outline: 'none' }
  const style = getComputedStyle(element)
  return { element: `${element.tagName.toLowerCase()}${element.className && typeof element.className === 'string' ? '.' + element.className.trim().split(/\s+/u).join('.') : ''}`, outline: style.outlineStyle === 'none' || style.outlineWidth === '0px' ? 'none' : `${style.outlineWidth} ${style.outlineStyle}` }
})
const closeSurface = async () => {
  for (let attempt = 0; attempt < 3 && await page.locator(surface).count(); attempt++) { await page.keyboard.press('Escape'); await page.waitForTimeout(150) }
}
const record = async (name, open) => {
  await closeSurface()
  try {
    await open(); await page.locator(surface).first().waitFor({ timeout: 8000 })
    await capture(name); results.push({ name, focus: await focusReport() })
  } catch (error) { results.push({ name, error: String(error) }) }
}
const runCommand = async text => {
  await page.locator('.canvas-workspace, .navigation-content').first().click({ position: { x: 4, y: 4 } }).catch(() => undefined)
  await page.keyboard.press('Control+k')
  const input = page.locator('dialog[open] input[role="combobox"]'); await input.waitFor()
  await input.fill(text); await page.waitForTimeout(120); await page.keyboard.press('Enter')
}

try {
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, '--lang=pt-BR', `--user-data-dir=${join(fixture, 'profile')}`], cwd: fixture, env: environment, timeout: 60_000 })
  page = await app.firstWindow(); page.on('pageerror', error => pageErrors.push(error.message))
  await page.locator('.navigation-sidebar').waitFor({ timeout: 30_000 })
  const native = await app.browserWindow(page)
  await native.evaluate(win => win.setContentSize(1440, 920)); await page.waitForTimeout(600); await settle()
  if (await page.locator(surface).count()) { await capture('00-first-run'); results.push({ name: '00-first-run', focus: await focusReport() }) }
  await closeSurface()
  await page.keyboard.press('Control+,')
  const appearance = page.locator('dialog.appearance-dialog[open]'); await appearance.waitFor()
  await appearance.getByRole('button', { name: 'Grafite', exact: true }).first().click()
  await closeSurface()

  await record('01-settings-mouse', () => page.locator('.navigation-sidebar').getByRole('button', { name: 'Configurações', exact: true }).click())
  await record('02-notification-settings-mouse', async () => {
    const row = page.locator('.navigation-sidebar').getByRole('button', { name: 'Configurações de notificações', exact: true })
    if (await row.count()) return row.click()
    await page.locator('.navigation-sidebar').getByRole('button', { name: 'Configurações', exact: true }).click()
    await page.locator('dialog[open]').getByRole('option', { name: /Configurações de notificações/u }).click()
  })
  await record('03-command-palette', async () => { await page.keyboard.press('Control+k') })
  await record('04-builder', () => runCommand('Iniciar Builder'))
  if (!results.at(-1)?.error) {
    const describe = page.getByRole('button', { name: 'Descrever uma ideia', exact: true })
    if (await describe.count()) { await describe.click(); await capture('05-builder-configure'); results.push({ name: '05-builder-configure', focus: await focusReport() }) }
    await page.keyboard.press('Escape'); await page.waitForTimeout(200)
    results.push({ name: 'builder-escape-closes', pass: await page.locator(surface).count() === 0 })
  }
  await record('06-profile-mouse', () => page.locator('.navigation-sidebar .profile-button').click())
  if (!results.at(-1)?.error) { await page.keyboard.press('Enter'); await page.waitForTimeout(400); results.push({ name: 'profile-enter-confirms', pass: await page.locator(surface).count() === 0 }) }
  await record('07-remove-project', () => runCommand('Remover projeto do Nodus'))
  await record('08-onboarding', () => runCommand('Executar configuração novamente'))
  await closeSurface()

  const result = { label, evidence, size: '1440x920', theme: 'graphite', locale: 'pt-BR', results, pageErrors }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`)
} catch (error) {
  if (page && app) await capture('failure').catch(() => undefined)
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ label, results, pageErrors, error: String(error), stack: error?.stack }, null, 2)}\n`)
  throw error
} finally {
  await app?.close().catch(() => undefined)
}

/* global Buffer, document, process, requestAnimationFrame */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const stamp = new Date().toISOString().replaceAll(':', '-')
const evidence = join(root, 'docs/evidence/post-ev11-design-correction', `capture-${stamp}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-post-ev11-design-'))
const databasePath = join(fixture, 'nodus.sqlite')
await mkdir(evidence, { recursive: true })
await writeFile(join(fixture, 'README.md'), '# Post-EV11 visual fixture\n')
execFileSync('git', ['init'], { cwd: fixture, stdio: 'ignore' })
execFileSync('git', ['config', 'user.email', 'nodus@example.invalid'], { cwd: fixture })
execFileSync('git', ['config', 'user.name', 'Nodus'], { cwd: fixture })
execFileSync('git', ['add', 'README.md'], { cwd: fixture })
execFileSync('git', ['commit', '-m', 'fixture'], { cwd: fixture, stdio: 'ignore' })

const environment = { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: databasePath }
delete environment.ELECTRON_RUN_AS_NODE
const captures = []
const checks = []
const pageErrors = []
let app
let page

const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
const capture = async name => {
  await page.waitForTimeout(220); await settle()
  const native = await app.browserWindow(page)
  const png = await native.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64'))
  const path = join(evidence, `${name}.png`)
  await writeFile(path, Buffer.from(png, 'base64')); captures.push(path)
}
const node = type => page.getByRole('article', { name: `${type[0]}${type.slice(1).toLowerCase()} node`, exact: true })
const selectNode = async type => {
  const current = node(type)
  if (!await current.getByText('Selected', { exact: true }).isVisible()) {
    const close = page.getByRole('button', { name: 'Close inspector', exact: true })
    if (await close.isVisible()) await close.click()
    await current.click()
  }
  await current.getByText('Selected', { exact: true }).waitFor()
}
const setWindow = async (width, height = 900) => {
  const native = await app.browserWindow(page)
  await native.evaluate((win, size) => win.setSize(size.width, size.height), { width, height })
  await page.waitForTimeout(180); await settle()
}
const waitForInspectorPresentation = async expected => {
  await page.waitForFunction(
    mode => document.querySelector('.canvas-inspector')?.getAttribute('data-presentation') === mode,
    expected,
  )
  const workspaceWidth = await page.locator('.canvas-workspace').evaluate(element => element.getBoundingClientRect().width)
  return { expected, workspaceWidth }
}

try {
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: fixture, env: environment, timeout: 60_000 })
  page = await app.firstWindow(); page.on('pageerror', error => pageErrors.push(error.message))
  await page.locator('.canvas-node').first().waitFor(); await setWindow(1800, 1000)
  await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click(); await settle()

  const header = await page.locator('.project-path').innerText()
  assert.match(header, /^Local project/u); assert.equal(header.includes(fixture), false)
  checks.push('Primary header uses semantic project/session context; the raw workspace path remains outside primary chrome')
  await capture('primary-header-graphite')

  await selectNode('CONVERSATION'); await capture('conversation-canvas-graphite')
  await page.getByRole('button', { name: 'Focus', exact: true }).click()
  let focus = page.getByRole('dialog', { name: /Conversation Focus Mode$/u }); await focus.waitFor()
  await focus.getByText('No local excerpt yet', { exact: true }).waitFor(); await capture('conversation-focus-empty-graphite')
  const composer = focus.getByLabel('Explicit conversation selection', { exact: true })
  await composer.fill('User: Review the post-EV11 structure.\nAssistant: Preserve provider neutrality and explicit capture.\nUser: Keep execution outside this surface.')
  await focus.getByRole('article').first().waitFor(); await capture('conversation-focus-populated-fixture-graphite')
  assert.equal(await focus.getByText('Not configured', { exact: true }).isVisible(), true)
  assert.equal(await focus.getByText(/Remote history and responses remain unavailable/u).isVisible(), true)
  checks.push('Conversation Focus is content-first, populated only by an explicit local fixture, and reports unavailable bridge capabilities truthfully')
  await focus.getByRole('button', { name: 'Back to Canvas', exact: true }).click(); await focus.waitFor({ state: 'detached' })

  await selectNode('BROWSER')
  const inspectorWidths = []
  inspectorWidths.push(await waitForInspectorPresentation('wide')); await capture('inspector-wide')
  await setWindow(1500)
  inspectorWidths.push(await waitForInspectorPresentation('medium')); await capture('inspector-medium')
  await setWindow(1300)
  inspectorWidths.push(await waitForInspectorPresentation('narrow')); await capture('inspector-narrow')
  await setWindow(960, 780)
  inspectorWidths.push(await waitForInspectorPresentation('compact')); await capture('inspector-compact')
  assert.equal(await page.getByRole('button', { name: 'Close inspector', exact: true }).isVisible(), true)
  checks.push('Inspector deterministically covers wide, medium, narrow, and compact supported widths; close remains available')
  await page.getByRole('button', { name: 'Close inspector', exact: true }).click(); await setWindow(1600, 960)

  await page.keyboard.press('Control+,')
  let appearance = page.getByRole('dialog', { name: 'Appearance', exact: true }); await appearance.waitFor()
  assert.equal(await appearance.getByText('nodus / workspace / ação', { exact: true }).isVisible(), true)
  await appearance.getByRole('button', { name: 'Dark', exact: true }).click(); await appearance.getByRole('button', { name: 'Graphite', exact: true }).click()
  await capture('appearance-utf8-corrected-graphite')
  await appearance.getByRole('button', { name: 'Close appearance', exact: true }).click(); await capture('theme-graphite')
  await page.keyboard.press('Control+,'); appearance = page.getByRole('dialog', { name: 'Appearance', exact: true }); await appearance.getByRole('button', { name: 'Pure Light', exact: true }).click(); await appearance.getByRole('button', { name: 'Close appearance', exact: true }).click(); await capture('theme-pure-light')
  await page.keyboard.press('Control+,'); appearance = page.getByRole('dialog', { name: 'Appearance', exact: true }); await appearance.getByRole('button', { name: 'Dark', exact: true }).click(); await appearance.getByRole('button', { name: 'True Black', exact: true }).click(); await appearance.getByRole('button', { name: 'Close appearance', exact: true }).click(); await capture('theme-true-black')
  checks.push('Appearance renders the UTF-8 Portuguese sample and Graphite, Pure Light, and True Black after states')

  assert.deepEqual(pageErrors, [])
  const result = { status: 'PASS', evidence, fixture: { kind: 'clearly-labeled-local-fixture', path: fixture, providerConnection: 'NOT SIMULATED' }, checks, captures, inspectorWidths, pageErrors }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify({ status: 'PASS', evidence, checks, captures: captures.length })}\n`)
} catch (error) {
  if (page && app) await capture('failure').catch(() => undefined)
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status: 'FAIL', evidence, fixture, checks, captures, pageErrors, error: String(error), stack: error?.stack }, null, 2)}\n`)
  throw error
} finally {
  await app?.close().catch(() => undefined)
}

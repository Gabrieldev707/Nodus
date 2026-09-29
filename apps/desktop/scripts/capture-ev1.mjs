/* global Buffer, process, window, document, getComputedStyle */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { performance } from 'node:perf_hooks'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'

const appDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const temporary = await mkdtemp(join(tmpdir(), 'nodus-ev1-ui-'))
const evidence = resolve(appDirectory, '../../docs/evidence/ev1', new Date().toISOString().replaceAll(':', '-'))
await mkdir(evidence, { recursive: true })
const errors = []
const measurements = {}
let application
const started = performance.now()
try {
  application = await electron.launch({ executablePath: join(appDirectory, 'node_modules/electron/dist/electron.exe'), args: [appDirectory, `--user-data-dir=${join(temporary, 'profile')}`], cwd: temporary,
    env: { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(temporary, 'nodus.sqlite') }, timeout: 60000 })
  const page = await application.firstWindow()
  page.on('pageerror', error => errors.push(error.message))
  await page.locator('.react-flow__node').first().waitFor()
  measurements.readyMs = Math.round(performance.now() - started)
  assert.equal(await page.getByRole('button', { name: 'Settings', exact: true }).isEnabled(), true)
  await page.locator('.react-flow__node').filter({ has: page.getByText('Note', { exact: true }) }).click()
  await page.locator('.note-editor').fill('Unsaved EV1 appearance draft')
  const preservedNode = await page.locator('.react-flow__node').first().elementHandle()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Appearance', exact: true })
  await dialog.waitFor()
  const before = await page.locator('.react-flow__node').evaluateAll(nodes => nodes.map(node => node.dataset.id))
  assert.equal(await page.locator('html').getAttribute('data-density'), 'comfortable')
  const capture = async name => {
    await page.evaluate(() => Promise.all(document.getAnimations()
      .filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity)
      .map(animation => animation.finished.catch(() => undefined))))
    await page.evaluate(() => new Promise(done => window.requestAnimationFrame(() => window.requestAnimationFrame(done))))
    const handle = await application.browserWindow(page)
    const png = await handle.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64'))
    await writeFile(join(evidence, name), Buffer.from(png, 'base64'))
  }
  const assertTheme = async theme => { await page.waitForFunction(theme => document.documentElement.dataset.theme === theme, theme) }
  const luminance = rgb => rgb.match(/[\d.]+/g).slice(0, 3).map(Number).map(value => { const c = value / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4 }).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0)
  measurements.contrast = {}
  for (const [theme, tone] of [['light', null], ['graphite', 'Graphite'], ['true-black', 'True Black']]) {
    await page.getByRole('button', { name: tone ? 'Dark' : 'Pure Light', exact: true }).click()
    if (tone) await page.getByRole('button', { name: tone, exact: true }).click()
    await assertTheme(theme)
    const colors = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement)
      const probe = document.createElement('span'); document.body.append(probe)
      const values = ['text', 'text-secondary', 'text-muted', 'surface', 'background'].map(key => { probe.style.color = root.getPropertyValue(`--${key}`); return getComputedStyle(probe).color })
      probe.remove(); return values
    })
    const ratios = colors.slice(0, 3).flatMap(color => colors.slice(3).map(bg => { const a = luminance(color), b = luminance(bg); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05) }))
    assert.ok(Math.min(...ratios) >= 4.5, `${theme} ordinary text contrast`)
    measurements.contrast[theme] = Math.min(...ratios)
    await capture(`${theme}-appearance.png`)
    await page.getByRole('button', { name: 'Close appearance', exact: true }).click()
    assert.equal(await preservedNode.evaluate(element => element.isConnected), true)
    assert.equal(await page.locator('.note-editor').inputValue(), 'Unsaved EV1 appearance draft')
    await page.getByRole('button', { name: 'Save note', exact: true }).hover()
    await page.waitForTimeout(180)
    const primaryColors = await page.getByRole('button', { name: 'Save note', exact: true }).evaluate(el => { const s = getComputedStyle(el); return [s.color, s.backgroundColor] })
    const p = primaryColors.map(luminance)
    assert.ok((Math.max(...p) + .05) / (Math.min(...p) + .05) >= 4.5, `${theme} primary hover contrast`)
    await page.mouse.move(2, 50)
    await capture(`${theme}-canvas.png`)
    assert.equal(await page.getByRole('button', { name: 'Settings', exact: true }).evaluate(el => el === document.activeElement), true)
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
  }
  const heights = []
  for (const density of ['Compact', 'Comfortable', 'Spacious']) {
    await page.getByRole('button', { name: density, exact: true }).click()
    heights.push(await page.getByRole('button', { name: density, exact: true }).evaluate(el => el.getBoundingClientRect().height))
    assert.equal(await page.locator('body').evaluate(el => getComputedStyle(el).zoom), '1')
  }
  assert.ok(heights[0] < heights[1] && heights[1] < heights[2]); measurements.densityHeights = heights
  await page.getByRole('button', { name: 'Comfortable', exact: true }).click()
  await page.getByRole('button', { name: 'System', exact: true }).click()
  await page.emulateMedia({ colorScheme: 'light' }); await assertTheme('light')
  await page.emulateMedia({ colorScheme: 'dark' }); await assertTheme('true-black')
  await page.getByRole('button', { name: 'Graphite', exact: true }).click(); await assertTheme('graphite')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  assert.equal(await page.locator('.workspace-shell').evaluate(el => parseFloat(getComputedStyle(el).transitionDuration)), 0)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => document.fonts.ready)
  assert.ok(await page.evaluate(() => ['Geist Variable', 'JetBrains Mono Variable'].every(name => [...document.fonts].some(face => face.family.replaceAll('"', '').replaceAll("'", '') === name && face.status === 'loaded'))))
  await page.getByLabel('Interface font', { exact: true }).selectOption('SYSTEM')
  assert.ok(!(await page.locator('body').evaluate(el => getComputedStyle(el).fontFamily)).includes('Geist'))
  await page.getByLabel('Interface font', { exact: true }).selectOption('GEIST')
  await page.getByLabel('Code font', { exact: true }).selectOption('SYSTEM')
  assert.ok(!(await page.locator('.appearance-code-sample').evaluate(el => getComputedStyle(el).fontFamily)).includes('JetBrains'))
  await page.getByLabel('Code font', { exact: true }).selectOption('JETBRAINS_MONO')
  await page.keyboard.press('Tab')
  const focus = await page.evaluate(() => { const style = getComputedStyle(document.activeElement); return { width: parseFloat(style.outlineWidth), style: style.outlineStyle, tag: document.activeElement.tagName, label: document.activeElement.getAttribute('aria-label'), visible: document.activeElement.matches(':focus-visible'), dpr: window.devicePixelRatio } })
  process.stdout.write(`Focus diagnostic: ${JSON.stringify(focus)}\n`)
  assert.ok(focus.width >= 2 && focus.style !== 'none')
  measurements.focus = focus
  await page.keyboard.press('Escape')
  assert.equal(await dialog.isVisible(), false)
  assert.deepEqual(await page.locator('.react-flow__node').evaluateAll(nodes => nodes.map(node => node.dataset.id)), before)
  await page.reload(); await page.locator('.react-flow__node').first().waitFor(); await assertTheme('graphite')
  const native = await application.browserWindow(page)
  const folders = []
  for (let i = 0; i < 18; i++) { const folder = join(temporary, `Project ${i}`); await mkdir(folder); folders.push(folder) }
  await application.evaluate(({ dialog }, folders) => { let index = 0; dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [folders[index++]] }) }, folders)
  for (let i = 0; i < folders.length; i++) await page.evaluate(() => window.nodus.canvas.openProject())
  await page.reload(); await page.locator('.react-flow__node').first().waitFor()
  await native.evaluate(win => win.setSize(960, 640))
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Spacious', exact: true }).click()
  await page.keyboard.press('Escape')
  const sidebar = await page.getByRole('button', { name: 'Settings', exact: true }).evaluate(el => ({ bottom: el.getBoundingClientRect().bottom, viewport: window.innerHeight }))
  assert.ok(sidebar.bottom <= sidebar.viewport, 'Settings remains visible with long project navigation')
  const navigation = await page.getByRole('navigation', { name: 'Nodus navigation', exact: true }).evaluate(el => ({ client: el.clientHeight, scroll: el.scrollHeight, overflow: getComputedStyle(el).overflowY }))
  assert.ok(navigation.scroll > navigation.client && navigation.overflow === 'auto')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('button', { name: 'Comfortable', exact: true }).click()
  await page.keyboard.press('Escape')
  await native.evaluate(win => win.setSize(1440, 920))
  const hardening = await native.evaluate(win => { const prefs = win.webContents.getLastWebPreferences(); return { sandbox: prefs.sandbox, nodeIntegration: prefs.nodeIntegration, contextIsolation: prefs.contextIsolation } })
  assert.deepEqual(hardening, { sandbox: true, nodeIntegration: false, contextIsolation: true })
  await native.evaluate(win => win.maximize()); await page.waitForTimeout(250)
  assert.equal(await native.evaluate(win => win.isMaximized()), true)
  await native.evaluate(win => win.unmaximize()); await native.evaluate(win => win.minimize()); await page.waitForTimeout(250)
  assert.equal(await native.evaluate(win => win.isMinimized()), true)
  await native.evaluate(win => win.restore()); await page.waitForTimeout(250)
  assert.equal(await native.evaluate(win => win.isVisible() && !win.isMinimized()), true)
  await page.route('**/*.woff2', route => route.abort())
  await page.reload(); await page.locator('.react-flow__node').first().waitFor()
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.evaluate(() => document.fonts.ready)
  const fallback = await page.locator('.appearance-code-sample').evaluate(el => ({ visible: el.getBoundingClientRect().width > 0, fonts: [...document.fonts].map(face => face.status), text: el.textContent }))
  assert.ok(fallback.visible && fallback.text.includes('ação') && fallback.fonts.includes('error'), 'Fallback remains readable when local font requests fail')
  await capture('font-fallback.png')
  measurements.fontFallback = 'forced font request failure; text remains rendered'
  assert.deepEqual(errors, [])
  const result = { status: 'PASS', locality: 'isolated local fixture; no provider calls', evidence, temporary, measurements, hardening, pageErrors: errors, systemEmulated: true, physicalSnapTest: false }
  await writeFile(join(evidence, 'roundtrip.json'), JSON.stringify(result, null, 2))
  process.stdout.write(JSON.stringify(result) + '\n')
} finally { await application?.close().catch(() => undefined); process.stdout.write(`Evidence directory: ${evidence}\n`) }

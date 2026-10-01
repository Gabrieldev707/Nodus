/* global window, document, process, innerWidth, requestAnimationFrame */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { URL } from 'node:url'
import { Script } from 'node:vm'
import { chromium } from 'playwright'

const root = resolve(import.meta.dirname, '..')
const before = process.argv.includes('--before')
const light = process.argv.includes('--light')
const baseTheme = before || light ? 'system-light' : 'graphite'
const output = resolve(root, '../..', `docs/evidence/ev13/b/${before ? 'before' : 'after'}`)
await mkdir(output, { recursive: true })
const accepted = (await readFile(join(root, 'scripts/capture-pre-ev13-execution-connections.mjs'), 'utf8')).replaceAll('\r\n', '\n')
const foundation = (await readFile(join(root, 'scripts/acceptance-ev13-a.mjs'), 'utf8')).replaceAll('\r\n', '\n')
function fixture(source, start, end) {
  assert(source.includes(start) && source.includes(end), 'Accepted fixture boundaries')
  const from = source.lastIndexOf(start) + start.length
  return source.slice(from, source.indexOf(end, from))
}
const initializers = [
  `(() => {${fixture(accepted, 'await context.addInitScript(() => {', '\n})\n\nconst page')}\n})()`,
  `(() => {${fixture(foundation, 'await context.addInitScript(() => {', '\n})\nconst page')}\n})()`,
]
for (const source of initializers) new Script(source)
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1')
    const path = resolve(root, 'dist', '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
    assert(path.startsWith(resolve(root, 'dist') + '/') || path.startsWith(resolve(root, 'dist') + '\\'))
    response.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' })[extname(path)] ?? 'application/octet-stream')
    response.end(await readFile(path))
  } catch { response.statusCode = 404; response.end('Not found') }
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, colorScheme: before || light ? 'light' : 'dark' })
for (const source of initializers) await context.addInitScript({ content: source })
await context.addInitScript(() => {
  const api = window.nodus
  const snapshot = api.navigation.snapshot
  const command = api.navigation.command
  const title = 'Adaptive workspace with deliberately long project and session identifiers'
  const path = 'C:/fixture/adaptive/long-workspace-identity/'.repeat(4)
  let collapsed = false
  api.navigation.snapshot = async () => {
    const value = await snapshot()
    value.projects[0].name = title; value.projects[0].workspacePath = path
    value.sessions[0].title = title; value.preferences.collapsed = collapsed
    if (value.sessions.length === 1) for (let index = 0; index < 14; index++) value.sessions.push({ ...value.sessions[0], id: `fixture-session-${index}`, title: `${title} ${index + 1}`, pinned: index < 7 })
    return value
  }
  api.navigation.command = async input => {
    if (input.type === 'PREFERENCES') { collapsed = input.patch.collapsed ?? collapsed; return api.navigation.snapshot() }
    const result = await command(input)
    if (input.type === 'RESTORE') result.session.title = title
    return result
  }
  const environment = api.environment.snapshot
  api.environment.snapshot = async () => { const value = await environment(); value.project.workspacePath = path; value.git.root = path; value.git.branch = title; return value }
  const canvas = api.canvas.snapshot
  api.canvas.snapshot = async (...args) => { const value = await canvas(...args); value.nodes[0].configuration.title = title; return value }
})
const page = await context.newPage()
page.setDefaultTimeout(7000)
const results = [], observations = [], screenshots = [], pageErrors = []
const onlyWidth = Number(process.argv.find(item => item.startsWith('--width='))?.slice(8))
page.on('pageerror', error => pageErrors.push(error.stack))
const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
const load = async width => { await page.setViewportSize({ width, height: 1000 }); await page.goto(`http://127.0.0.1:${server.address().port}`, { waitUntil: 'networkidle' }); await page.locator('.canvas-node').first().waitFor(); await settle() }
const check = async (name, test) => {
  try { await test(); results.push({ name, status: 'PASS' }) }
  catch (error) { results.push({ name, status: 'FAIL', error: error.message }); process.stdout.write(`FAIL ${name}: ${error.message}\n`) }
}
const capture = async name => { await page.screenshot({ path: join(output, `${name}.png`) }); screenshots.push(`${name}.png`) }
const inViewport = async (locator, label) => {
  const box = await locator.boundingBox(); const viewport = page.viewportSize()
  assert(box && box.width > 0 && box.height > 0 && box.x >= -1 && box.y >= -1 && box.x + box.width <= viewport.width + 1 && box.y + box.height <= viewport.height + 1, `${label} off-screen: ${JSON.stringify(box)}`)
}
const noPageOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)
const inspect = async () => {
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  const origin = page.locator('.react-flow__node').first(); await origin.focus(); await origin.press('Enter')
  await page.locator('.canvas-inspector').waitFor(); await settle(); return origin
}
try {
  for (const width of [1600, 1440, 1280, 1024, 900, 720, 640].filter(item => !onlyWidth || item === onlyWidth)) {
    await check(`${width}: Canvas reservation and Inspector width`, async () => {
      await load(width); await inspect()
      const geometry = await page.evaluate(() => ({
        workspace: document.querySelector('.canvas-workspace').getBoundingClientRect().width,
        canvas: document.querySelector('.canvas-flow-surface').getBoundingClientRect().width,
        inspector: document.querySelector('.canvas-inspector').getBoundingClientRect().width,
        mode: document.querySelector('.canvas-inspector').dataset.presentation,
        shell: document.querySelector('.workspace-shell').getBoundingClientRect().width,
        space: document.querySelector('.project-space').getBoundingClientRect().width,
        content: document.querySelector('.navigation-content').getBoundingClientRect().width,
        canvasContainer: document.querySelector('.navigation-canvas').getBoundingClientRect().width,
        root: document.querySelector('#root').getBoundingClientRect().width,
        viewportWidth: innerWidth,
      }))
      observations.push({ width, ...geometry })
      if (width !== 1440) await capture(`shell-inspector-${width}-${baseTheme}`)
      await inViewport(page.getByRole('button', { name: 'Close inspector', exact: true }), 'Inspector close')
      assert.equal(await noPageOverflow(), true, 'No global horizontal scroll')
      if (width >= 1024) { assert(['wide', 'medium'].includes(geometry.mode), JSON.stringify(geometry)); assert(geometry.canvas >= 560, JSON.stringify(geometry)) }
      else { assert.equal(geometry.mode, 'narrow'); assert(geometry.inspector <= 440, JSON.stringify(geometry)) }
    })
    await check(`${width}: navigation, modal, contextual controls and restoration`, async () => {
      await load(width)
      const sidebar = page.getByRole('complementary', { name: 'Workspace navigation' })
      assert.equal(await sidebar.getAttribute('data-collapsed'), String(width <= 1080))
      await inViewport(sidebar.getByRole('button', { name: 'Settings', exact: true }), 'Settings')
      await inViewport(sidebar.getByRole('button', { name: 'User profile' }), 'Profile')
      for (const button of await page.locator('.project-header button').all()) await inViewport(button, `Header action ${await button.getAttribute('aria-label')}`)
      const origin = await inspect(); const inspector = page.locator('.canvas-inspector')
      if (await inspector.getAttribute('role') === 'complementary') {
        const resize = inspector.getByRole('separator'); await resize.focus(); await resize.press('ArrowLeft'); await settle()
        assert.equal(Number(await resize.getAttribute('aria-valuenow')), (await inspector.boundingBox()).width)
        await inViewport(page.getByRole('button', { name: 'Fit Canvas', exact: true }), 'Fit Canvas')
      } else {
        assert.equal(await inspector.evaluate(el => el.contains(document.activeElement)), true)
        await page.keyboard.press('Shift+Tab'); assert.equal(await inspector.evaluate(el => el.contains(document.activeElement)), true)
      }
      await inspector.getByRole('button', { name: 'Close inspector', exact: true }).click()
      await page.keyboard.press('Control+i'); await inspector.waitFor()
      await inspector.getByRole('button', { name: 'Close inspector', exact: true }).click()
      await origin.focus(); const viewport = await page.locator('.react-flow__viewport').getAttribute('style')
      const quick = page.getByRole('button', { name: 'Quick Look', exact: true }); await quick.focus(); await quick.press('Enter')
      const preview = page.locator('.quick-look'); await preview.waitFor(); await inViewport(preview, 'Quick Look')
      await inViewport(preview.getByRole('button', { name: 'Close Quick Look' }), 'Quick Look close')
      if (width === 640) await capture(`quick-look-640-${baseTheme}`)
      await page.keyboard.press('Escape'); await preview.waitFor({ state: 'detached' })
      assert.equal(await quick.evaluate(el => el === document.activeElement), true)
      const focus = page.getByRole('button', { name: 'Focus', exact: true }); await focus.focus(); await focus.press('Enter')
      const immersive = page.locator('.focus-mode'); await immersive.waitFor()
      assert.equal(await sidebar.isVisible(), false)
      await inViewport(immersive.getByRole('button', { name: 'Back to Canvas', exact: true }), 'Focus back')
      await immersive.evaluate(element => Promise.all(element.getAnimations().map(animation => animation.finished)))
      if (width === 900) await capture(`focus-900-${baseTheme}`)
      await immersive.getByRole('button', { name: 'Back to Canvas', exact: true }).click(); await immersive.waitFor({ state: 'detached' })
      assert.equal(await page.locator('.react-flow__viewport').getAttribute('style'), viewport)
      await page.keyboard.press('Control+k'); const palette = page.getByRole('dialog', { name: 'Commands', exact: true }); await inViewport(palette, 'Command Palette'); await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Project environment', exact: true }).click()
      const environment = page.getByRole('dialog', { name: 'Project environment', exact: true }); await inViewport(environment, 'Environment')
      const tabs = environment.getByRole('tablist'); await tabs.getByRole('tab').first().focus(); await page.keyboard.press('ArrowRight')
      assert.equal(await tabs.getByRole('tab', { name: /Processes/ }).getAttribute('aria-selected'), 'true')
      if (width === 720) await capture(`environment-720-${baseTheme}`)
      await page.keyboard.press('Escape'); assert.equal(await noPageOverflow(), true)
      await inViewport(page.locator('.canvas-save-status'), 'Save status')
    })
    await check(`${width}: Canvas chrome remains inside its surface without collisions`, async () => {
      await load(width); await inspect()
      const inspector = page.locator('.canvas-inspector')
      const docked = await inspector.getAttribute('role') === 'complementary'
      if (!docked) await inspector.getByRole('button', { name: 'Close inspector', exact: true }).click()
      const boxes = await page.evaluate(() => {
        const box = selector => { const rect = document.querySelector(selector).getBoundingClientRect(); return { x: rect.x, y: rect.y, right: rect.right, bottom: rect.bottom } }
        return { flow: box('.canvas-flow-surface'), mode: box('.canvas-mode-tools'), spatial: box('.canvas-spatial-tools'), toolbar: box('.canvas-toolbar'), minimap: box('.canvas-minimap-region'), status: box('.canvas-save-status') }
      })
      const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y))
      for (const name of ['mode', 'spatial', 'toolbar', 'minimap', 'status']) {
        assert(boxes[name].x >= boxes.flow.x - 1 && boxes[name].right <= boxes.flow.right + 1, `${name} outside Canvas at ${width}: ${JSON.stringify(boxes)}`)
      }
      assert(overlap(boxes.mode, boxes.spatial) < 1, `Mode/spatial overlap at ${width}: ${JSON.stringify(boxes)}`)
      assert(overlap(boxes.toolbar, boxes.minimap) < 1, `Toolbar/minimap overlap at ${width}: ${JSON.stringify(boxes)}`)
      assert(overlap(boxes.toolbar, boxes.status) < 1, `Toolbar/status overlap at ${width}: ${JSON.stringify(boxes)}`)
    })
  }
  await check('Sidebar preference survives temporary rail', async () => {
    await load(1600); const sidebar = page.locator('.navigation-sidebar')
    await sidebar.getByRole('button', { name: 'Collapse sidebar', exact: true }).click()
    assert.equal(await sidebar.getAttribute('data-collapsed'), 'true')
    await sidebar.getByRole('button', { name: 'Expand sidebar', exact: true }).click()
    await page.setViewportSize({ width: 640, height: 1000 }); await settle(); assert.equal(await sidebar.getAttribute('data-collapsed'), 'true')
    await page.setViewportSize({ width: 1600, height: 1000 }); await settle(); assert.equal(await sidebar.getAttribute('data-collapsed'), 'false')
  })
  await check('Dock resize clamps and reverses; pin survives overlay', async () => {
    await load(1024); await inspect(); const inspector = page.locator('.canvas-inspector'); const resize = inspector.getByRole('separator')
    await resize.focus(); const trace = []
    for (let i = 0; i < 25; i++) { await resize.press('ArrowLeft'); trace.push(Number(await resize.getAttribute('aria-valuenow'))) }
    assert.equal(Number(await resize.getAttribute('aria-valuenow')), 400, `Resize trace ${trace.join(',')}`)
    assert.equal(Number(await resize.getAttribute('aria-valuemax')), 400)
    await resize.press('ArrowRight'); assert.equal(Number(await resize.getAttribute('aria-valuenow')), 380)
    await inspector.getByRole('button', { name: 'Pin Inspector', exact: true }).click()
    await page.setViewportSize({ width: 720, height: 1000 }); await settle()
    assert.equal(await inspector.getAttribute('role'), 'dialog')
    assert.equal(await inspector.getByRole('button', { name: 'Unpin Inspector' }).getAttribute('aria-pressed'), 'true')
    await page.keyboard.press('Escape'); await inspector.waitFor({ state: 'detached' })
  })
  await check('Dock pointer resize reverses immediately after clamping', async () => {
    await load(1024); await inspect()
    const resize = page.locator('.canvas-inspector').getByRole('separator')
    const box = await resize.boundingBox(); assert(box)
    const y = box.y + box.height / 2
    await page.mouse.move(box.x + box.width / 2, y); await page.mouse.down()
    await page.mouse.move(box.x - 400, y); await settle()
    assert.equal(Number(await resize.getAttribute('aria-valuenow')), 400)
    await page.mouse.move(box.x - 380, y); await settle()
    assert(Number(await resize.getAttribute('aria-valuenow')) < 400, 'Pointer reverses without traversing the overshoot')
    await page.mouse.up()
  })
  await check('Compact node actions menu remains reachable', async () => {
    await load(640)
    await page.locator('.react-flow__node').first().dispatchEvent('contextmenu', { button: 2 })
    const menu = page.getByRole('dialog', { name: 'Node actions', exact: true })
    await menu.waitFor(); await inViewport(menu, 'Node actions')
    await inViewport(menu.getByRole('button', { name: 'Inspect node', exact: true }), 'Inspect node')
    await capture(`node-actions-640-${baseTheme}`)
    await page.keyboard.press('Escape'); await menu.waitFor({ state: 'detached' })
  })
  await check('Compact system surfaces retain local scrolling and primary actions', async () => {
    await load(640)
    await page.locator('.project-header').getByRole('button', { name: 'Permission Center', exact: true }).click()
    const permissions = page.getByRole('dialog', { name: 'Permission Center', exact: true })
    await inViewport(permissions, 'Permission Center')
    await inViewport(permissions.getByRole('button', { name: 'Save global rule', exact: true }), 'Policy action')
    await page.keyboard.press('Escape')
    await page.getByRole('complementary', { name: 'Workspace navigation' }).getByRole('button', { name: 'Usage', exact: true }).click()
    const usage = page.getByRole('region', { name: 'Local Usage' }); await usage.waitFor()
    await inViewport(usage.getByRole('button', { name: 'Back to Canvas', exact: true }), 'Usage back')
    assert.equal(await noPageOverflow(), true)
    const tables = await usage.locator('.usage-table-scroll').evaluateAll(elements => elements.map(el => ({ client: el.clientWidth, scroll: el.scrollWidth })))
    assert(tables.length >= 2 && tables.every(table => table.client > 0 && table.scroll >= table.client), JSON.stringify(tables))
    await usage.getByRole('button', { name: 'Back to Canvas', exact: true }).click()
    await page.getByRole('button', { name: 'Project environment', exact: true }).click()
    const environment = page.getByRole('dialog', { name: 'Project environment', exact: true })
    await environment.getByRole('tab', { name: /Activity/ }).click()
    await inViewport(environment, 'Activity')
    assert.equal(await noPageOverflow(), true)
  })
  await check('Compact Files Focus keeps its shell exit and tree inside the viewport', async () => {
    await load(640)
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.getByRole('article', { name: 'Changed Files node', exact: true }).click()
    await page.getByRole('button', { name: 'Close inspector', exact: true }).click()
    await page.getByRole('button', { name: 'Focus', exact: true }).click()
    const focus = page.locator('.focus-mode'); await focus.waitFor()
    await inViewport(focus.getByRole('button', { name: 'Back to Canvas', exact: true }), 'Files back')
    assert.equal(await noPageOverflow(), true)
    await page.keyboard.press('Escape'); await focus.waitFor({ state: 'detached' })
  })
  await check('EV13-A Execute handoff retains eventual Run focus and restores header focus', async () => {
    await load(1024)
    await page.keyboard.press('Control+k')
    const input = page.getByRole('combobox', { name: 'Search commands, projects and sessions' })
    await input.fill('Execute with'); await input.press('Enter')
    const execute = page.getByRole('dialog', { name: 'Execute with...', exact: true })
    await execute.getByRole('textbox', { name: 'Run instruction' }).fill('Offline EV13-B regression fixture; no provider call')
    await execute.getByRole('button', { name: 'Run with Codex', exact: true }).click()
    const run = page.getByRole('complementary', { name: 'Run workspace' }); await run.waitFor()
    await page.waitForFunction(() => { const panel = document.querySelector('[aria-label="Run workspace"]'); return panel && panel.contains(document.activeElement) })
    assert.equal(await page.locator('.canvas-flow-surface').evaluate(el => el.inert), false)
    await page.keyboard.press('Escape'); await run.waitFor({ state: 'detached' })
    assert.equal(await page.locator('.project-header').evaluate(el => el.contains(document.activeElement)), true)
  })
  for (const [theme, width] of [['Pure Light', 1280], ['True Black', 640]]) await check(`${theme}: surfaces remain contained`, async () => {
    await load(width); await page.keyboard.press('Control+,')
    const appearance = page.getByRole('dialog', { name: 'Appearance', exact: true })
    if (theme !== 'Pure Light') await appearance.getByRole('button', { name: 'Dark', exact: true }).click()
    await appearance.getByRole('button', { name: theme, exact: true }).click(); await page.keyboard.press('Escape')
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), theme === 'Pure Light' ? 'light' : 'true-black')
    await inspect(); await capture(`shell-inspector-${width}-${theme.toLowerCase().replaceAll(' ', '-')}-from-${baseTheme}`)
    await page.getByRole('button', { name: 'Close inspector', exact: true }).click()
    await page.keyboard.press('Control+k'); const input = page.getByRole('combobox', { name: 'Search commands, projects and sessions' }); await input.fill('Execute with'); await input.press('Enter')
    const execution = page.getByRole('dialog', { name: 'Execute with...', exact: true }); await inViewport(execution, 'Execute With'); await page.keyboard.press('Escape')
    await page.locator('.project-header').getByRole('button', { name: '0 unread notifications', exact: true }).click()
    await inViewport(page.getByRole('dialog', { name: 'Notifications', exact: true }), 'Notifications'); await page.keyboard.press('Escape')
  })
} finally {
  const sha = bytes => createHash('sha256').update(bytes).digest('hex')
  const html = await readFile(join(root, 'dist/index.html'), 'utf8')
  const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(match => match[1].replace(/^\//, ''))
  const build = Object.fromEntries(await Promise.all(assets.map(async asset => [asset, sha(await readFile(join(root, 'dist', asset)))])))
  const screenshotHashes = Object.fromEntries(await Promise.all(screenshots.map(async name => [name, sha(await readFile(join(output, name)))])))
  await writeFile(join(output, light ? 'light-result.json' : 'result.json'), JSON.stringify({ evidenceKind: 'OFFLINE_DETERMINISTIC_RENDERER_NOT_NATIVE_CERTIFICATION', sourceBaseline: 'b3ee75db2128d0f3bd0389f77028497c4d9870bc', recordedAt: new Date().toISOString(), browser: browser.version(), before, baseTheme, scriptSha256: sha(await readFile(import.meta.filename)), fixtureSha256LF: sha(accepted), foundationSha256LF: sha(foundation), build, results, observations, screenshots, screenshotHashes, pageErrors }, null, 2) + '\n')
  await browser.close(); await new Promise(done => server.close(done))
}
process.stdout.write(JSON.stringify({ passed: results.filter(r => r.status === 'PASS').length, failed: results.filter(r => r.status === 'FAIL').length, pageErrors, output }) + '\n')
if (results.some(r => r.status === 'FAIL') || pageErrors.length) process.exitCode = 1

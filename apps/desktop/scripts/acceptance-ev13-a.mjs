/* global window, document, process, getComputedStyle, innerWidth */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { URL } from 'node:url'
import { chromium } from 'playwright'

const root = resolve(import.meta.dirname, '..')
const baseline = process.argv.includes('--baseline')
const output = resolve(root, '../..', baseline ? '.tmp/ev13-a-baseline' : 'docs/evidence/ev13/a')
await mkdir(output, { recursive: true })
// Reuse the accepted offline renderer fixture without editing historical evidence.
const previous = (await readFile(join(root, 'scripts/capture-pre-ev13-execution-connections.mjs'), 'utf8')).replaceAll('\r\n', '\n')
const start = 'await context.addInitScript(() => {'
const end = '\n})\n\nconst page'
assert(previous.includes(start) && previous.includes(end), 'Accepted renderer fixture boundaries')
const fixture = previous.slice(previous.indexOf(start) + start.length, previous.indexOf(end))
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
const context = await browser.newContext({ viewport: { width: 1600, height: 1000 } })
await context.addInitScript({ content: `(() => {${fixture}\n})()` })
await context.addInitScript(() => {
  const now = '2026-09-29T12:00:00.000Z'
  const projectId = '10000000-0000-4000-8000-000000000001'
  const api = window.nodus
  const originalCanvas = api.canvas.snapshot
  const originalStructure = api.canvasStructure.snapshot
  const extra = ['BROWSER', 'DIAGRAM'].map((type, index) => ({ id: `30000000-0000-4000-8000-00000000000${5 + index}`, projectId, type, position: { x: 80 + index * 390, y: 720 }, size: { width: 300, height: 210 }, configuration: { title: type === 'BROWSER' ? 'Browser' : 'Diagram' }, visualState: { status: 'IDLE' }, createdAt: now, updatedAt: now }))
  api.canvas.snapshot = async (...args) => { const snapshot = await originalCanvas(...args); return { ...snapshot, nodes: [...snapshot.nodes, ...extra] } }
  api.canvasStructure.snapshot = async (...args) => { const snapshot = await originalStructure(...args); return { ...snapshot, structure: { ...snapshot.structure, nodes: [...snapshot.structure.nodes, ...extra.map(node => ({ id: node.id, type: node.type, position: node.position, size: node.size, frameId: null }))] } } }
  api.environment.snapshot = async () => ({ project: { id: projectId, name: 'EV13-A offline fixture', workspacePath: 'C:/fixture' }, platform: 'win32', shell: 'fixture shell', git: { available: true, root: 'C:/fixture', branch: 'fixture', revision: '1234567890', changedFiles: 0 }, adapters: [], profiles: [], runs: [], processes: [], activity: [] })
  api.environment.log = async () => ({ sessionId: 'fixture', content: 'Offline fixture log', bytes: 19, truncated: false })
  api.context.filesSnapshot = async () => [{ name: 'README.md', path: 'README.md', kind: 'FILE', depth: 0, selected: true, gitStatus: 'MODIFIED', children: [] }]
  api.context.getDiagram = async () => ({ id: 'fixture-diagram', projectId, nodeId: 'fixture', title: 'Diagram', elements: [], edges: [], version: 1, createdAt: now, updatedAt: now })
  api.usage.snapshot = async () => ({ sampledAt: now, sessions: [], runs: [], context: [], metricsAvailable: false })
  api.permissions.snapshot = async () => ({ pending: [], recent: [], rules: [] })
  api.notifications.snapshot = async () => ({ notifications: [], unreadCount: 0 })
  api.bundle = { ...api.bundle, summary: async () => null }
})
const page = await context.newPage()
page.setDefaultTimeout(7000)
const results = []
const errors = []
const screenshots = []
page.on('pageerror', error => errors.push(error.message))
const check = async (name, test) => {
  try { await test(); results.push({ name, status: 'PASS' }) }
  catch (error) { const focus = await page.evaluate(() => ({ tag: document.activeElement?.tagName, label: document.activeElement?.getAttribute('aria-label'), class: document.activeElement?.className })); results.push({ name, status: 'FAIL', error: error.stack, focus }); process.stdout.write(`FAIL ${name}: ${error.stack}\nFOCUS ${JSON.stringify(focus)}\n`) }
}
const load = async (width = 1600) => { await page.setViewportSize({ width, height: 1000 }); await page.goto(`http://127.0.0.1:${server.address().port}`, { waitUntil: 'networkidle' }); await page.locator('.canvas-node').first().waitFor() }
const activeWithin = locator => locator.evaluate(element => element.contains(document.activeElement))
const capture = async name => { if (!baseline) { await page.screenshot({ path: join(output, `${name}.png`) }); screenshots.push(`${name}.png`) } }
const palette = async query => { await page.keyboard.press('Control+k'); const input = page.getByRole('combobox'); await input.fill(query); return input }
const command = async name => { const input = await palette(name); await input.press('Enter') }
try {
  await check('Overlay Inspector acquires focus, contains Tab, marks Canvas inert and restores origin', async () => {
    await load(1000)
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    const origin = page.locator('.react-flow__node').first()
    await origin.focus(); await page.keyboard.press('Enter')
    const inspector = page.locator('.canvas-inspector'); await inspector.waitFor()
    assert.equal(await inspector.getAttribute('role'), 'dialog')
    assert.equal(await inspector.getAttribute('aria-modal'), 'true')
    assert.equal(await activeWithin(inspector), true)
    assert.equal(await page.locator('.canvas-flow-surface').evaluate(el => el.inert), true)
    for (let i = 0; i < 18; i++) { await page.keyboard.press(i % 2 ? 'Shift+Tab' : 'Tab'); assert.equal(await activeWithin(inspector), true) }
    await capture('01-overlay-inspector-keyboard')
    await page.keyboard.press('Escape'); await inspector.waitFor({ state: 'detached' })
    assert.equal(await origin.evaluate(el => el === document.activeElement), true)
    assert.equal(await page.locator('.canvas-flow-surface').evaluate(el => el.inert), false)
  })
  await check('Quick Look initial Shift+Tab and Tab cannot escape; Escape restores focus', async () => {
    await load(); await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.locator('.react-flow__node').first().click()
    await page.getByRole('button', { name: 'Close inspector', exact: true }).click()
    const trigger = page.getByRole('button', { name: 'Quick Look', exact: true })
    await trigger.focus(); await trigger.press('Enter')
    const dialog = page.getByRole('dialog', { name: /^Quick Look:/ }); await dialog.waitFor()
    await page.keyboard.press('Shift+Tab'); assert.equal(await activeWithin(dialog), true)
    for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); assert.equal(await activeWithin(dialog), true) }
    await capture('02-quick-look-keyboard')
    await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'detached' })
    assert.equal(await trigger.evaluate(el => el === document.activeElement), true)
  })
  await check('Environment roving tabs use arrows, Home/End and named panels', async () => {
    await load(); await command('Project environment')
    const tabs = page.getByRole('tablist', { name: 'Project environment sections' })
    const overview = tabs.getByRole('tab', { name: 'Overview' }); await overview.focus()
    await overview.press('ArrowRight')
    const processes = tabs.getByRole('tab', { name: /^Processes/ })
    assert.equal(await processes.getAttribute('aria-selected'), 'true')
    assert.equal(await processes.evaluate(el => el === document.activeElement), true)
    assert.equal(await overview.getAttribute('tabindex'), '-1')
    const panel = page.getByRole('tabpanel'); assert.equal(await panel.getAttribute('aria-labelledby'), await processes.getAttribute('id'))
    await processes.press('End'); assert.equal(await tabs.getByRole('tab', { name: 'Activity' }).getAttribute('aria-selected'), 'true')
    await page.keyboard.press('Home'); assert.equal(await overview.getAttribute('aria-selected'), 'true')
    await capture('03-environment-tabs-keyboard')
  })
  await check('Disabled command Enter does not dismiss palette or activate command', async () => {
    await load(); const input = await palette('Remove selected visual items')
    const option = page.getByRole('option').first(); await option.waitFor(); assert.equal(await option.isDisabled(), true)
    await input.press('Enter'); assert.equal(await input.isVisible(), true)
  })
  await check('Native palette arrows, active descendant, Escape and focus return', async () => {
    await load(); const trigger = page.locator('.project-header').getByRole('button', { name: 'Commands', exact: true })
    await trigger.focus(); await trigger.press('Enter')
    const input = page.getByRole('combobox'); await input.press('ArrowDown')
    const active = await input.getAttribute('aria-activedescendant'); assert(active)
    assert.equal(await page.locator(`[id="${active}"]`).getAttribute('aria-selected'), 'true')
    await capture('04-command-palette-keyboard')
    await input.press('Escape'); assert.equal(await trigger.evaluate(el => el === document.activeElement), true)
  })
  await check('Node tabs name their panel and support keyboard navigation', async () => {
    await load(); await page.getByRole('button', { name: 'Edit', exact: true }).click()
    const node = page.locator('.react-flow__node').first(); await node.focus(); await node.press('Enter')
    const tabs = node.getByRole('tablist'); const first = tabs.getByRole('tab').first()
    await first.focus(); await first.press('ArrowRight')
    const selected = tabs.locator('[aria-selected="true"]')
    assert.equal(await node.getByRole('tabpanel').getAttribute('aria-labelledby'), await selected.getAttribute('id'))
    assert(await selected.getAttribute('id'))
  })
  await check('Compact primary close target and focus ring are usable', async () => {
    await load(); await page.keyboard.press('Control+,')
    const dialog = page.getByRole('dialog', { name: 'Appearance', exact: true })
    await dialog.getByRole('button', { name: 'Compact', exact: true }).click()
    const close = dialog.getByRole('button', { name: 'Close appearance', exact: true }); await close.focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab')
    const box = await close.boundingBox(); assert(box.width >= 40 && box.height >= 40)
    const focus = await close.evaluate(el => ({ visible: el.matches(':focus-visible'), width: getComputedStyle(el).outlineWidth }))
    assert(focus.visible && parseFloat(focus.width) >= 2)
  })
  await check('Diagram modal disables background while preserving keyboard tool ownership', async () => {
    await load(); await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.getByRole('article', { name: 'Diagram node', exact: true }).click()
    await page.getByRole('button', { name: 'Close inspector', exact: true }).click()
    await page.getByRole('button', { name: 'Focus', exact: true }).focus(); await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Diagram Diagram editor' }); await dialog.waitFor()
    assert.equal(await page.locator('.canvas-flow-surface').evaluate(el => el.inert), true)
    assert.equal(await activeWithin(dialog), true)
    await page.getByRole('button', { name: 'Back to Canvas', exact: true }).focus(); await page.keyboard.press('Enter')
    await dialog.waitFor({ state: 'detached' }); assert.equal(await page.locator('.canvas-flow-surface').evaluate(el => el.inert), false)
  })
  await check('Execute With keyboard launch preserves nonmodal Run focus, FAILED reason and Escape', async () => {
    await load(); await command('Execute with')
    const dialog = page.getByRole('dialog', { name: 'Execute with...', exact: true }); await dialog.waitFor()
    await dialog.getByRole('textbox', { name: 'Run instruction' }).fill('Offline accessibility fixture; no provider call')
    const launch = dialog.getByRole('button', { name: 'Run with Codex', exact: true }); await launch.focus()
    await capture('05-execute-with-keyboard')
    await page.keyboard.press('Enter')
    const run = page.getByRole('complementary', { name: 'Run workspace' }); await run.waitFor()
    assert.equal(await activeWithin(run), true)
    assert.equal(await page.locator('.canvas-flow-surface').evaluate(el => el.inert), false)
    await page.evaluate(() => { window.__captureState.runStatus = 'FAILED' })
    await run.getByText('Adapter process terminated unexpectedly', { exact: true }).waitFor()
    assert.match(await run.innerText(), /failed/i)
    assert.match(await run.getByRole('status').innerText(), /failed/i)
    await capture('06-failed-run-keyboard')
    await page.keyboard.press('Escape'); await run.waitFor({ state: 'detached' })
    assert.equal(await page.locator('.project-header').evaluate(el => el.contains(document.activeElement)), true)
  })
  await check('Six Focus surfaces contain keyboard focus and restore the initiating control', async () => {
    for (const title of ['Conversation', 'Project Shell', 'Implementation Brief', 'Changed Files', 'Browser', 'Diagram']) {
      await load(); await page.getByRole('button', { name: 'Edit', exact: true }).click()
      await page.getByRole('article', { name: `${title} node`, exact: true }).click()
      await page.getByRole('button', { name: 'Close inspector', exact: true }).click()
      const trigger = page.getByRole('button', { name: 'Focus', exact: true }); await trigger.focus(); await trigger.press('Enter')
      const dialog = page.getByRole('dialog'); await dialog.waitFor()
      for (let i = 0; i < 20; i++) {
        const before = await page.evaluate(() => ({ tag: document.activeElement.tagName, label: document.activeElement.getAttribute('aria-label'), text: document.activeElement.textContent?.slice(0, 80) }))
        await page.keyboard.press('Tab')
        assert.equal(await activeWithin(dialog), true, `${title}: Tab ${i + 1}; before=${JSON.stringify(before)}; open=${await page.locator('dialog[open]').count()}`)
      }
      const textbox = dialog.getByRole('textbox').first()
      if (await textbox.count() && title !== 'Diagram') {
        await textbox.focus(); await page.keyboard.press('Escape'); assert.equal(await dialog.isVisible(), true)
      }
      const back = dialog.getByRole('button', { name: 'Back to Canvas', exact: true }); await back.focus(); await back.press('Enter')
      await dialog.waitFor({ state: 'detached' }); assert.equal(await trigger.evaluate(el => el === document.activeElement), true)
    }
  })
  await check('Native Permission, Notifications and Settings dialogs retain focus and accessible names', async () => {
    for (const name of ['Permission Center', 'Notifications', 'Appearance']) {
      await load(); await command(name)
      const dialog = page.getByRole('dialog', { name, exact: true }); await dialog.waitFor()
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press('Tab')
        // Native dialogs may cycle through browser chrome (BODY), never another app control.
        if (!await activeWithin(dialog)) {
          assert.equal(await page.evaluate(() => document.activeElement === document.body), true, `${name}: Tab ${i + 1}`)
          await page.keyboard.press('Tab'); assert.equal(await activeWithin(dialog), true)
        }
      }
      assert.match(await dialog.ariaSnapshot(), /dialog/)
      await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'detached' })
    }
  })
  await check('Retained Inspector suspends modal ownership beneath Focus and Quick Look across resize', async () => {
    for (const name of ['Focus', 'Quick Look']) {
      await load(); await page.getByRole('button', { name: 'Edit', exact: true }).click()
      await page.getByRole('article', { name: 'Conversation node', exact: true }).click()
      const trigger = page.getByRole('button', { name, exact: true }); await trigger.focus(); await trigger.press('Enter')
      const top = page.locator(name === 'Focus' ? '.focus-mode' : '.quick-look'); await top.waitFor()
      for (const width of [1000, 1600, 1000]) {
        await page.setViewportSize({ width, height: 1000 }); await page.waitForTimeout(100)
        assert.equal(await top.evaluate(el => Boolean(el.closest('[inert]'))), false)
        await page.keyboard.press('Tab'); assert.equal(await activeWithin(top), true)
      }
      await page.keyboard.press('Escape'); await top.waitFor({ state: 'detached' })
      const inspector = page.getByRole('dialog', { name: 'Contextual Inspector' }); await inspector.waitFor()
      assert.equal(await activeWithin(inspector), true)
      await page.keyboard.press('Escape'); await inspector.waitFor({ state: 'detached' })
      assert.equal(await page.locator('.canvas-flow-surface').evaluate(el => el.inert), false)
    }
  })
  await check('Inspector Execute cancellation retains ownership; successful launch transfers to nonmodal Run', async () => {
    await load(1000); await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.getByRole('article', { name: 'Implementation Brief node', exact: true }).click()
    const inspector = page.getByRole('dialog', { name: 'Contextual Inspector' }); await inspector.waitFor()
    const trigger = inspector.getByRole('button', { name: 'Execute with...', exact: true }).first()
    await trigger.focus(); await trigger.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Execute with...', exact: true }); await dialog.waitFor()
    await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'detached' })
    assert.equal(await activeWithin(inspector), true)
    await trigger.press('Enter'); await dialog.waitFor()
    await dialog.getByRole('textbox', { name: 'Run instruction' }).fill('Offline ownership regression')
    await dialog.getByRole('button', { name: 'Run with Codex', exact: true }).press('Enter')
    const run = page.getByRole('complementary', { name: 'Run workspace' }); await run.waitFor()
    await inspector.waitFor({ state: 'detached' }); assert.equal(await activeWithin(run), true)
    assert.equal(await page.locator('.canvas-flow-surface').evaluate(el => el.inert), false)
    await page.keyboard.press('Escape'); await run.waitFor({ state: 'detached' })
    assert.equal(await page.evaluate(() => document.activeElement.tabIndex >= 0 && !document.activeElement.closest('[inert]')), true)
  })
  await check('Usage tables and transfer dialog retain native labels, headings and keyboard return', async () => {
    await load(); await command('Usage')
    const usage = page.locator('.usage-view'); await usage.waitFor()
    assert.equal(await usage.getByRole('table').count(), 3)
    assert.equal(await usage.getByRole('combobox', { name: 'Project', exact: true }).count(), 1)
    await usage.getByRole('button', { name: 'Back to Canvas', exact: true }).press('Enter')
    await usage.waitFor({ state: 'hidden' })
    await command('Import or export project')
    const transfer = page.getByRole('dialog', { name: 'Project transfer', exact: true }); await transfer.waitFor()
    assert.equal(await transfer.getByRole('button', { name: 'Export .nodus', exact: true }).count(), 1)
    assert.equal(await transfer.getByRole('button', { name: 'Choose import', exact: true }).count(), 1)
    await page.keyboard.press('Escape'); await transfer.waitFor({ state: 'detached' })
  })
  await check('Three themes and two densities preserve keyboard focus contrast and shell names', async () => {
    for (const theme of ['Graphite', 'Pure Light', 'True Black']) {
      for (const density of ['Comfortable', 'Compact']) {
        await load(); await page.keyboard.press('Control+,')
        const dialog = page.getByRole('dialog', { name: 'Appearance', exact: true })
        if (theme !== 'Pure Light') await dialog.getByRole('button', { name: 'Dark', exact: true }).click()
        await dialog.getByRole('button', { name: theme, exact: true }).click()
        await dialog.getByRole('button', { name: density, exact: true }).click()
        await page.keyboard.press('Escape')
        const sidebar = page.locator('.navigation-sidebar').getByRole('button').first(); await sidebar.focus(); await page.keyboard.press('Tab')
        const focus = await page.evaluate(() => ({ visible: document.activeElement.matches(':focus-visible'), width: getComputedStyle(document.activeElement).outlineWidth, color: getComputedStyle(document.activeElement).outlineColor, theme: document.documentElement.dataset.theme, density: document.documentElement.dataset.density }))
        assert(focus.visible && parseFloat(focus.width) >= 2)
        if (density === 'Comfortable') await capture(`07-focus-${theme.toLowerCase().replaceAll(' ', '-')}`)
        await writeFile(join(output, `tree-${theme.toLowerCase().replaceAll(' ', '-')}-${density.toLowerCase()}.txt`), await page.locator('.workspace-shell').ariaSnapshot())
      }
    }
  })
  await check('Reduced motion suppresses transitions and animation without hiding controls', async () => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); await load()
    await page.keyboard.press('Control+,')
    const dialog = page.getByRole('dialog', { name: 'Appearance', exact: true })
    const style = await dialog.evaluate(el => ({ animation: getComputedStyle(el).animationName, transition: getComputedStyle(el.querySelector('button')).transitionDuration }))
    assert.equal(style.animation, 'none'); assert.equal(style.transition, '0s')
    assert.equal(await dialog.getByRole('button', { name: 'Close appearance', exact: true }).isVisible(), true)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
  })
  await check('Representative renderer scaling keeps dialog primary actions reachable at 100/125/150/200%', async () => {
    const cdp = await context.newCDPSession(page)
    for (const width of [1280, 900, 640]) {
      for (const scale of [1, 1.25, 1.5, 2]) {
        await load(width)
        // Keep Playwright's viewport in sync: screenshot cleanup otherwise resets CDP's override.
        await page.setViewportSize({ width: Math.round(width / scale), height: Math.round(1000 / scale) })
        await cdp.send('Emulation.setDeviceMetricsOverride', { width: Math.round(width / scale), height: Math.round(1000 / scale), deviceScaleFactor: scale, mobile: false })
        assert.equal(await page.evaluate(() => innerWidth), Math.round(width / scale))
        await page.keyboard.press('Control+,')
        const close = page.getByRole('button', { name: 'Close appearance', exact: true }); await close.focus()
        await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab')
        const box = await close.boundingBox()
        assert(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= Math.round(width / scale) + 1 && box.y + box.height <= Math.round(1000 / scale) + 1)
        assert.equal(await close.evaluate(el => el === document.activeElement), true)
        if (width === 1280 && scale === 2) await capture('10-renderer-zoom-200-percent')
        await page.keyboard.press('Escape')
        if (scale === 2) {
          await page.getByRole('button', { name: 'Edit', exact: true }).press('Enter')
          const node = page.locator('.react-flow__node').first(); await node.focus(); await node.press('Enter')
          const inspector = page.getByRole('dialog', { name: 'Contextual Inspector', exact: true }); await inspector.waitFor()
          const closeInspector = inspector.getByRole('button', { name: 'Close inspector', exact: true })
          await closeInspector.focus()
          const inspectorBox = await closeInspector.boundingBox()
          assert(inspectorBox && inspectorBox.x >= 0 && inspectorBox.x + inspectorBox.width <= Math.round(width / scale) + 1, `${width}/${scale}: Inspector close ${JSON.stringify(inspectorBox)}; viewport=${await page.evaluate(() => innerWidth)}`)
          await closeInspector.press('Enter'); await inspector.waitFor({ state: 'detached' })
          const focus = page.getByRole('button', { name: 'Focus', exact: true }); await focus.focus(); await focus.press('Enter')
          const back = page.getByRole('button', { name: 'Back to Canvas', exact: true }); await back.focus()
          const backBox = await back.boundingBox()
          assert(backBox && backBox.x >= 0 && backBox.y >= 0 && backBox.x + backBox.width <= Math.round(width / scale) + 1 && backBox.y + backBox.height <= Math.round(1000 / scale) + 1)
          await back.press('Enter')
        }
      }
    }
    await cdp.send('Emulation.clearDeviceMetricsOverride'); await cdp.detach()
  })
} finally {
  const sha256 = bytes => createHash('sha256').update(bytes).digest('hex')
  const html = await readFile(join(root, 'dist/index.html'), 'utf8')
  const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(match => match[1].replace(/^\//, ''))
  const build = Object.fromEntries(await Promise.all(assets.map(async asset => [asset, sha256(await readFile(join(root, 'dist', asset)))])))
  const screenshotHashes = Object.fromEntries(await Promise.all(screenshots.map(async name => [name, sha256(await readFile(join(output, name)))])))
  await writeFile(join(output, 'result.json'), JSON.stringify({ evidenceKind: 'OFFLINE_DETERMINISTIC_RENDERER_NOT_NATIVE_CERTIFICATION', sourceBaseline: '4ffb0c1b07fd3b6d058044ad7a80d0f16c779b3f', branch: 'codex/ev13-accessibility-performance-polish', recordedAt: new Date().toISOString(), browser: browser.version(), scriptSha256: sha256(await readFile(import.meta.filename)), fixtureSha256LF: sha256(previous), build, normalViewport: [1600, 1000], themes: ['Graphite', 'Pure Light', 'True Black'], densities: ['Comfortable', 'Compact'], scaling: { physicalWidths: [1280, 900, 640], factors: [1, 1.25, 1.5, 2], method: 'CSS viewport divided by factor; emulated device pixel ratio; not native OS scaling certification' }, baseline, results, screenshots, screenshotHashes, pageErrors: errors }, null, 2) + '\n')
  await browser.close(); await new Promise(done => server.close(done))
}
process.stdout.write(JSON.stringify({ passed: results.filter(r => r.status === 'PASS').length, failed: results.filter(r => r.status === 'FAIL').length, pageErrors: errors, output }) + '\n')
if (results.some(r => r.status === 'FAIL') || errors.length) process.exitCode = 1

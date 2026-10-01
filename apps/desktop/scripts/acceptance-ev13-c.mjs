/* global window, document, innerWidth, requestAnimationFrame, process */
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
const probe = process.argv.includes('--probe')
const onlyKind = process.argv.find(value => value.startsWith('--kind='))?.slice(7)
const output = resolve(root, '../..', probe ? '.tmp/ev13-c-probe' : `docs/evidence/ev13/c/${before ? 'before' : 'after'}`)
await mkdir(output, { recursive: true })
const accepted = (await readFile(join(root, 'scripts/capture-pre-ev13-execution-connections.mjs'), 'utf8')).replaceAll('\r\n', '\n')
const foundation = (await readFile(join(root, 'scripts/acceptance-ev13-a.mjs'), 'utf8')).replaceAll('\r\n', '\n')
function initializer(source, start, end) {
  assert(source.includes(start) && source.includes(end), 'Accepted fixture boundaries')
  const from = source.lastIndexOf(start) + start.length
  return `(() => {${source.slice(from, source.indexOf(end, from))}\n})()`
}
const initializers = [
  initializer(accepted, 'await context.addInitScript(() => {', '\n})\n\nconst page'),
  initializer(foundation, 'await context.addInitScript(() => {', '\n})\nconst page'),
]
for (const source of initializers) new Script(source)
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1')
    const base = resolve(root, 'dist')
    const path = resolve(base, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
    assert(path.startsWith(base + '/') || path.startsWith(base + '\\'))
    response.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' })[extname(path)] ?? 'application/octet-stream')
    response.end(await readFile(path))
  } catch { response.statusCode = 404; response.end('Not found') }
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'dark' })
for (const source of initializers) await context.addInitScript({ content: source })
await context.addInitScript(() => {
  const api = window.nodus
  const ids = { conversation: '30000000-0000-4000-8000-000000000001', note: '30000000-0000-4000-8000-000000000003', files: '30000000-0000-4000-8000-000000000004' }
  const now = '2026-09-29T12:00:00.000Z'
  const oldCommand = api.navigation.command
  api.navigation.command = async input => {
    const value = await oldCommand(input)
    if (input.type === 'RESTORE') value.session.visual.conversationDrafts[ids.conversation] = {
      providerId: 'manual', destinationId: '30000000-0000-4000-8000-000000000002', instruction: 'Use the selected excerpt as context.',
      selection: window.location.search.includes('empty') ? '' : 'User: How do we keep the execution preview deterministic?\nAssistant: Freeze the profile, context and scope before dispatch.\nUser: What if the target node moves?\nAssistant: Resolve the selected destination by its persistent node id.',
    }
    return value
  }
  const entry = (name, path, kind, gitStatus, selected, children = []) => ({ name, path, kind, size: kind === 'FILE' ? 4200 : null, gitStatus, selected, children })
  const tree = [entry('apps', 'apps', 'DIRECTORY', 'CLEAN', false, [entry('desktop', 'apps/desktop', 'DIRECTORY', 'CLEAN', false, [entry('src', 'apps/desktop/src', 'DIRECTORY', 'CLEAN', false, [entry('execution', 'apps/desktop/src/execution', 'DIRECTORY', 'CLEAN', false, [entry('RunWorkspace.tsx', 'apps/desktop/src/execution/RunWorkspace.tsx', 'FILE', 'MODIFIED', true), entry('an-extraordinarily-long-file-name-that-should-not-break-the-focus-layout.test.ts', 'apps/desktop/src/execution/an-extraordinarily-long-file-name-that-should-not-break-the-focus-layout.test.ts', 'FILE', 'CLEAN', false)])])])]), entry('README.md', 'README.md', 'FILE', 'CLEAN', false)]
  api.context.filesSnapshot = async () => tree
  const filePath = 'apps/desktop/src/execution/RunWorkspace.tsx'
  const fileSource = { id: 'fixture-file-source', projectId: '10000000-0000-4000-8000-000000000001', type: 'FILE', origin: 'workspace', locator: { path: filePath }, metadata: { nodeId: ids.files }, selected: true, trust: 'TRUSTED_LOCAL_DATA', referenceMode: 'LIVE_REFERENCE', baselineBytes: 4200, baselineSha256: null }
  api.context.contextForNode = async () => { throw new Error('Unrelated selected file is unavailable in the all-file context export') }
  api.context.compileSources = async (_projectId, sourceIds) => {
    if (sourceIds.length !== 1 || sourceIds[0] !== fileSource.id) throw new Error('Preview must request only the active Source')
    return { selections: [{ id: fileSource.id, type: 'FILE', ordinal: 0, included: true, source: { sourceId: fileSource.id, pathOrUrl: filePath }, content: 'export function RunWorkspace() {\n  // Offline fixture: preview data, not repository content.\n  return null\n}' }], excluded: [] }
  }
  api.context.getNote = async () => ({ id: ids.note, projectId: '10000000-0000-4000-8000-000000000001', nodeId: ids.note, markdown: '# Deterministic execution brief\n\nKeep the preview faithful to the selected profile and Sources.\n\n- [ ] Verify context snapshot\n- [ ] Review permission scope\n- [x] Confirm terminal remains the normal shell\n\n## Acceptance\nThe saved Markdown is the source of truth for this local note.', version: 2, createdAt: now, updatedAt: now })
  api.browser.snapshot = async () => ({ session: window.location.search.includes('empty') ? null : { id: 'fixture-browser', projectId: '10000000-0000-4000-8000-000000000001', nodeId: '30000000-0000-4000-8000-000000000005', status: 'ACTIVE', currentUrl: 'http://localhost:4173/workspace', processId: null, createdAt: now, updatedAt: now }, allowedOrigins: ['http://localhost:4173'], observations: window.location.search.includes('empty') ? [] : [{ id: 'fixture-observation', sessionId: 'fixture-browser', url: 'http://localhost:4173/workspace', title: 'Build verification dashboard — offline fixture', text: 'Build summary\n8 workspace packages compiled.\nFocused tests: 138 passed.\nThe selected preview is data from a deterministic local fixture, not a live browser page.\n\nReview the changed files and permission boundary before running the next task.', truncated: false, actor: 'LOCAL_USER', observedAt: now }] })
  api.context.listSources = async () => [fileSource]
  api.context.listHandoffs = async () => []
})
const page = await context.newPage()
page.setDefaultTimeout(7000)
const results = [], screenshots = [], pageErrors = []
page.on('pageerror', error => pageErrors.push(error.message))
const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
const check = async (name, run) => {
  try { await run(); results.push({ name, status: 'PASS' }) }
  catch (error) { results.push({ name, status: 'FAIL', error: error.message }); process.stdout.write(`FAIL ${name}: ${error.message}\n`) }
}
const capture = async name => { await page.screenshot({ path: join(output, `${name}.png`) }); screenshots.push(`${name}.png`) }
const load = async (width, scenario = 'content', theme = 'Graphite') => {
  await page.setViewportSize({ width, height: 900 })
  await page.goto(`http://127.0.0.1:${server.address().port}/?scenario=${scenario}`, { waitUntil: 'networkidle' })
  await page.locator('.canvas-node').first().waitFor()
  if (await page.evaluate(() => document.documentElement.dataset.theme) !== ({ Graphite: 'graphite', 'Pure Light': 'light', 'True Black': 'true-black' })[theme]) {
    await page.keyboard.press('Control+,')
    const appearance = page.getByRole('dialog', { name: 'Appearance', exact: true })
    if (theme === 'True Black' || theme === 'Graphite') await appearance.getByRole('button', { name: 'Dark', exact: true }).click()
    await appearance.getByRole('button', { name: theme, exact: true }).click()
    await page.waitForFunction(expected => document.documentElement.dataset.theme === expected, ({ Graphite: 'graphite', 'Pure Light': 'light', 'True Black': 'true-black' })[theme])
    await page.keyboard.press('Escape')
  }
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), ({ Graphite: 'graphite', 'Pure Light': 'light', 'True Black': 'true-black' })[theme])
}
const focus = async title => {
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByRole('article', { name: `${title} node`, exact: true }).click()
  await page.getByRole('button', { name: 'Close inspector', exact: true }).click()
  const trigger = page.getByRole('button', { name: 'Focus', exact: true })
  await trigger.focus(); await trigger.press('Enter')
  const surface = page.locator('.focus-mode'); await surface.waitFor(); await surface.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished))); await settle()
  return { surface, trigger }
}
const inViewport = async (locator, label) => {
  const box = await locator.boundingBox(); const viewport = page.viewportSize()
  assert(box && box.width > 0 && box.height > 0 && box.x >= -1 && box.y >= -1 && box.x + box.width <= viewport.width + 1 && box.y + box.height <= viewport.height + 1, `${label} offscreen`)
}
const noPageOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)
try {
  const surfaces = [['Conversation', 'conversation'], ['Changed Files', 'files'], ['Browser', 'browser'], ['Implementation Brief', 'note']].filter(([, kind]) => !onlyKind || kind === onlyKind)
  for (const width of [1440, 1280, 1024, 900, 720, 640]) for (const [title, kind] of surfaces) await check(`${kind} Focus at ${width}`, async () => {
    await load(width)
    const { surface, trigger } = await focus(title)
    await inViewport(surface.getByRole('button', { name: 'Back to Canvas', exact: true }), 'Focus exit')
    assert.equal(await noPageOverflow(), true)
    if ((before && [1280, 640].includes(width)) || (!before && ({ conversation: [1440, 720, 640], files: [1280, 720, 640], browser: [1440, 720, 640], note: [1280, 720, 640] })[kind].includes(width))) await capture(`${kind}-${width}-graphite`)
    if (before && width !== 1280) {
      await surface.getByRole('button', { name: 'Back to Canvas', exact: true }).click()
      await surface.waitFor({ state: 'detached' })
      assert.equal(await trigger.evaluate(el => el === document.activeElement), true)
      return
    }
    if (kind === 'conversation') {
      assert.equal(await surface.getByText('Local selected excerpt · not live provider history').count(), 1, 'Manual context is not presented as live provider history')
      assert((await surface.getByText(/Freeze the profile, context and scope before dispatch/).count()) >= 1, 'Existing selected excerpt remains available')
      const composer = surface.locator('.conversation-focus__composer textarea')
      const composerBox = await composer.boundingBox(); assert(composerBox && composerBox.height >= 90, 'Capture textarea exposes multiple lines of the selected excerpt')
      await surface.getByRole('tab', { name: 'Sources', exact: true }).click()
      assert.equal(await surface.getByRole('region', { name: 'Project Sources' }).count(), 1, 'Real Sources surface is available')
      await surface.getByRole('tab', { name: 'Handoffs', exact: true }).click()
      assert.equal(await surface.getByRole('region', { name: 'Context Handoff' }).count(), 1, 'Canonical Handoff surface is available')
    }
    if (kind === 'files') {
      const tree = surface.getByRole('navigation', { name: 'Workspace files' }); if (!before) await tree.waitFor()
      assert.equal(await tree.count(), 1, 'Hierarchical Files tree is available')
      const file = tree.getByRole('button', { name: /RunWorkspace.tsx/ }); assert.equal(await file.count(), 1, 'Selected file is exposed in the initially expanded tree'); await file.click()
      assert.equal(await tree.getByRole('checkbox', { name: 'Use apps/desktop/src/execution/RunWorkspace.tsx as Source' }).count(), 1, 'Source control names the full relative path')
      assert.equal(await surface.getByRole('region', { name: 'Selected file' }).count(), 1)
      await inViewport(file, 'File row')
      if (width === 1280) {
        await surface.getByRole('button', { name: 'Preview selected Source' }).click()
        assert.equal(await surface.getByRole('region', { name: 'Selected Source preview' }).getByText(/Offline fixture: preview data/).count(), 1)
        const folder = tree.locator('details').first()
        await folder.locator(':scope > summary').click(); assert.equal(await file.count(), 0, 'Folder can collapse')
        await folder.locator(':scope > summary').click(); assert.equal(await file.count(), 1, 'Folder can expand without losing file selection')
      }
    }
    if (kind === 'browser') {
      const observation = surface.getByRole('region', { name: 'Page observation' }); if (!before) await observation.waitFor()
      assert.equal(await observation.count(), 1, 'Page observation is available')
      const box = await observation.boundingBox(); assert(box && box.height >= 300, 'Observed content has substantial height')
    }
    if (kind === 'note') {
      const editor = surface.getByRole('textbox', { name: 'Note Markdown' }); await editor.waitFor()
      const box = await editor.boundingBox(); assert(box && box.height >= 350, 'Markdown has a practical work area')
      const checklistItem = surface.getByRole('button', { name: /Verify context snapshot/ })
      assert.equal(await checklistItem.count(), 1)
      await inViewport(checklistItem, 'Checklist action')
      if (width === 1280) {
        await editor.fill('# Unsaved EV13-C local draft')
        await surface.getByRole('button', { name: 'Back to Canvas', exact: true }).click()
        await surface.waitFor({ state: 'detached' })
        await trigger.focus(); await trigger.press('Enter')
        await page.locator('.focus-mode').getByRole('textbox', { name: 'Note Markdown' }).waitFor()
        assert.equal(await page.locator('.focus-mode').getByRole('textbox', { name: 'Note Markdown' }).inputValue(), '# Unsaved EV13-C local draft', 'Local Note draft survives Focus exit and re-entry')
        await page.locator('.focus-mode').getByRole('button', { name: 'Back to Canvas', exact: true }).click()
        await page.locator('.focus-mode').waitFor({ state: 'detached' })
        assert.equal(await trigger.evaluate(el => el === document.activeElement), true)
        return
      }
    }
    await surface.getByRole('button', { name: 'Back to Canvas', exact: true }).click()
    await surface.waitFor({ state: 'detached' })
    assert.equal(await trigger.evaluate(el => el === document.activeElement), true)
  })
  if (!before) for (const [title, kind, theme, width] of [['Conversation', 'conversation', 'Pure Light', 1280], ['Changed Files', 'files', 'True Black', 720], ['Browser', 'browser', 'Pure Light', 1024], ['Implementation Brief', 'note', 'True Black', 640]].filter(([, kind]) => !onlyKind || kind === onlyKind)) await check(`${kind} Focus ${theme}`, async () => {
    await load(width, 'content', theme); const { surface } = await focus(title)
    await capture(`${kind}-${width}-${theme.toLowerCase().replaceAll(' ', '-')}`)
    await inViewport(surface.getByRole('button', { name: 'Back to Canvas', exact: true }), 'Themed exit')
    assert.equal(await noPageOverflow(), true)
  })
  if (!before) for (const [title, kind, theme, width] of [['Conversation', 'conversation', 'True Black', 900], ['Changed Files', 'files', 'Pure Light', 1024], ['Browser', 'browser', 'True Black', 1280], ['Implementation Brief', 'note', 'Pure Light', 720]].filter(([, kind]) => !onlyKind || kind === onlyKind)) await check(`${kind} Focus ${theme} layout`, async () => {
    await load(width, 'content', theme); const { surface } = await focus(title)
    await inViewport(surface.getByRole('button', { name: 'Back to Canvas', exact: true }), 'Themed exit')
    assert.equal(await noPageOverflow(), true)
  })
  if (!before && (!onlyKind || onlyKind === 'conversation')) {
    await check('conversation Handoff draft and constrained scroll', async () => {
      await load(640); await page.setViewportSize({ width: 640, height: 600 }); const { surface } = await focus('Conversation')
      await surface.getByRole('tab', { name: 'Handoffs', exact: true }).click()
      const panel = surface.locator('.node-visual__content')
      assert.equal(await panel.evaluate(el => window.getComputedStyle(el).overflowY), 'auto', 'Secondary content scrolls in the constrained Focus viewport')
      const instruction = surface.getByRole('textbox', { name: 'Handoff instruction' })
      await instruction.fill('Preserve this local handoff draft across tabs.')
      await surface.getByRole('button', { name: 'Handoff Preview' }).scrollIntoViewIfNeeded()
      await inViewport(surface.getByRole('button', { name: 'Handoff Preview' }), 'Handoff action')
      await surface.getByRole('tab', { name: 'Sources', exact: true }).click()
      await surface.getByRole('tab', { name: 'Handoffs', exact: true }).click()
      assert.equal(await surface.getByRole('textbox', { name: 'Handoff instruction' }).inputValue(), 'Preserve this local handoff draft across tabs.')
    })
    await check('conversation secondary states', async () => {
      await load(1280); const { surface } = await focus('Conversation')
      await surface.getByRole('tab', { name: 'Sources', exact: true }).click(); await surface.getByRole('region', { name: 'Project Sources' }).waitFor(); await capture('conversation-1280-sources')
      await surface.getByRole('tab', { name: 'Handoffs', exact: true }).click(); await surface.getByRole('region', { name: 'Context Handoff' }).waitFor(); await capture('conversation-1280-handoffs')
    })
    await check('conversation empty state', async () => {
      await load(1280, 'empty'); const { surface } = await focus('Conversation')
      assert.equal(await surface.getByText('No local excerpt yet').count(), 1)
      assert.equal(await surface.getByRole('button', { name: 'Capture selection' }).isDisabled(), true)
      await capture('conversation-1280-empty')
    })
  }
  if (!before && (!onlyKind || onlyKind === 'files')) await check('files selected Source preview', async () => {
    await load(1280); const { surface } = await focus('Changed Files')
    await surface.getByRole('button', { name: 'Preview selected Source' }).click()
    await surface.getByRole('region', { name: 'Selected Source preview' }).waitFor()
    await capture('files-1280-selected-source')
  })
  if (!before && (!onlyKind || onlyKind === 'note')) await check('note execution disclosure', async () => {
    await load(1280); const { surface } = await focus('Implementation Brief')
    await surface.locator('.note-focus__execution > summary').click()
    await capture('note-1280-execution')
  })
  if (!before && (!onlyKind || onlyKind === 'browser')) await check('browser empty state', async () => {
    await load(1280, 'empty'); const { surface } = await focus('Browser')
    assert.equal(await surface.getByRole('region', { name: 'Page observation' }).getByText('No page observation yet').count(), 1)
    assert.equal(await surface.getByRole('button', { name: 'Open isolated browser' }).isDisabled(), true, 'Origin grant remains required')
    await capture('browser-1280-empty')
  })
} finally {
  const sha = bytes => createHash('sha256').update(bytes).digest('hex')
  const html = await readFile(join(root, 'dist/index.html'), 'utf8')
  const assets = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map(match => match[1].replace(/^\//, ''))
  const build = Object.fromEntries(await Promise.all(assets.map(async asset => [asset, sha(await readFile(join(root, 'dist', asset)))])))
  const screenshotHashes = Object.fromEntries(await Promise.all(screenshots.map(async name => [name, sha(await readFile(join(output, name)))])))
  await writeFile(join(output, 'result.json'), JSON.stringify({ evidenceKind: 'OFFLINE_DETERMINISTIC_RENDERER_NOT_NATIVE_OR_PROVIDER_CERTIFICATION', sourceBaseline: 'a688e92dd7bf6fe467094dacb141d10cdae35f49', recordedAt: new Date().toISOString(), browser: browser.version(), before, scriptSha256: sha(await readFile(import.meta.filename)), fixtureSha256LF: [sha(accepted), sha(foundation)], build, results, screenshots, screenshotHashes, pageErrors }, null, 2) + '\n')
  await browser.close(); await new Promise(done => server.close(done))
}
process.stdout.write(JSON.stringify({ passed: results.filter(item => item.status === 'PASS').length, failed: results.filter(item => item.status === 'FAIL').length, pageErrors, output }) + '\n')
if (!before && (results.some(item => item.status === 'FAIL') || pageErrors.length)) process.exitCode = 1

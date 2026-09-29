/* global Buffer, document, Element, getComputedStyle, process, requestAnimationFrame, window */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const evidence = join(root, 'docs/evidence/ev11', `acceptance-${new Date().toISOString().replaceAll(':', '-')}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev3-ev11-acceptance-'))
const workspace = fixture
const databasePath = join(fixture, 'nodus.sqlite')
await mkdir(evidence, { recursive: true })
await writeFile(join(workspace, 'focus.txt'), 'same entity, same state\n')
execFileSync('git', ['init'], { cwd: workspace, stdio: 'ignore' })
execFileSync('git', ['config', 'user.email', 'nodus@example.invalid'], { cwd: workspace })
execFileSync('git', ['config', 'user.name', 'Nodus'], { cwd: workspace })
execFileSync('git', ['add', 'focus.txt'], { cwd: workspace })
execFileSync('git', ['commit', '-m', 'fixture'], { cwd: workspace, stdio: 'ignore' })

const previewServer = createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end('<!doctype html><title>EV11 Browser State</title><main>Browser state survives Focus without reload.</main>')
})
await new Promise((resolveListen, reject) => { previewServer.once('error', reject); previewServer.listen(0, '127.0.0.1', resolveListen) })
const address = previewServer.address()
if (!address || typeof address === 'string') throw new Error('EV11 preview server did not bind')
const browserOrigin = `http://127.0.0.1:${address.port}`

const environment = { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_EV3_PTY_NODE: process.execPath, NODUS_DATA_PATH: databasePath }
delete environment.ELECTRON_RUN_AS_NODE
let app; let page; const pageErrors = []; const checks = []; const captures = []
const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
const capture = async name => {
  await page.waitForTimeout(250); await settle(); const native = await app.browserWindow(page)
  const png = await native.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64'))
  const path = join(evidence, `${name}.png`); await writeFile(path, Buffer.from(png, 'base64')); captures.push(path)
}
const launch = async profile => {
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, profile)}`], cwd: workspace, env: environment, timeout: 60_000 })
  page = await app.firstWindow(); page.on('pageerror', error => pageErrors.push(error.message)); await page.locator('.canvas-node').first().waitFor()
  const native = await app.browserWindow(page); await native.evaluate(win => win.setSize(1480, 940)); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click(); await settle(); return native
}
const node = type => page.getByRole('article', { name: `${type[0]}${type.slice(1).toLowerCase()} node`, exact: true })
const selectNode = async type => {
  const item = node(type); const selected = item.getByText('Selected', { exact: true })
  if (!await selected.isVisible()) {
    const closeInspector = page.getByRole('button', { name: 'Close inspector', exact: true })
    if (await closeInspector.isVisible()) await closeInspector.click()
    await item.click()
  }
  await selected.waitFor(); return item
}
const focusDialog = type => type === 'DIAGRAM' ? page.getByRole('dialog', { name: /Diagram editor$/u }) : page.getByRole('dialog', { name: new RegExp(`${type[0]}${type.slice(1).toLowerCase()} Focus Mode$`, 'u') })
const enterFocus = async type => { await selectNode(type); await page.getByRole('button', { name: 'Focus', exact: true }).click(); const dialog = focusDialog(type); await dialog.waitFor(); return dialog }
const exitFocus = async dialog => { await dialog.getByRole('button', { name: 'Back to Canvas', exact: true }).click(); await dialog.waitFor({ state: 'detached' }); await settle() }
const waitForInputValue = (label, value) => page.waitForFunction(({ label, value }) => [...document.querySelectorAll('input,textarea,select')].some(element => element.getAttribute('aria-label') === label && element.value === value), { label, value })
const getState = () => page.evaluate(async () => {
  const [project] = await window.nodus.canvas.listProjects(); const canvas = await window.nodus.canvas.snapshot(project.id); const navigation = await window.nodus.navigation.snapshot()
  return { project, canvas, navigation, ids: Object.fromEntries(canvas.nodes.map(item => [item.type, item.id])) }
})

try {
  const native = await launch('profile')
  const initial = await getState(); const projectId = initial.project.id; const ids = initial.ids
  assert.deepEqual(Object.keys(ids).sort(), ['BROWSER', 'CONVERSATION', 'DIAGRAM', 'FILES', 'NOTE', 'TERMINAL'])
  assert.equal(await page.locator('.focus-mode,.diagram-focus,.quick-look').count(), 0)
  await page.evaluate(() => {
    window.__ev11InputTrace = []
    for (const type of ['click', 'dblclick', 'keydown']) window.addEventListener(type, event => window.__ev11InputTrace.push({ type, key: event.key ?? null, detail: event.detail ?? null, target: event.target instanceof Element ? `${event.target.tagName}.${event.target.className}` : String(event.target) }), true)
  })

  await page.evaluate(async ({ projectId, noteId, browserId, browserOrigin }) => {
    await window.nodus.context.saveNote({ projectId, nodeId: noteId, markdown: '# EV11\n\n- [ ] node -e "process.exit(0)"', expectedVersion: null })
    const session = await window.nodus.browser.create({ projectId, nodeId: browserId, url: browserOrigin, allowedOrigins: [browserOrigin] })
    await window.nodus.browser.observe({ projectId, sessionId: session.id, runId: null })
  }, { projectId, noteId: ids.NOTE, browserId: ids.BROWSER, browserOrigin })
  await page.waitForFunction(async ({ projectId, terminalId }) => Boolean((await window.nodus.terminal.snapshot(projectId, terminalId)).session), { projectId, terminalId: ids.TERMINAL })
  const terminalBefore = await page.evaluate(async ({ projectId, id }) => window.nodus.terminal.snapshot(projectId, id), { projectId, id: ids.TERMINAL })
  const browserBefore = await page.evaluate(async ({ projectId, id }) => window.nodus.browser.snapshot(projectId, id), { projectId, id: ids.BROWSER })
  assert.ok(terminalBefore.session?.processId); assert.ok(browserBefore.session?.id)

  const overlaysBeforeSelect = await page.locator('.focus-mode,.diagram-focus,.quick-look').count()
  if (overlaysBeforeSelect) throw new Error(`Unexpected spatial overlay before selection: ${JSON.stringify(await page.evaluate(() => ({ input: window.__ev11InputTrace, overlays: [...document.querySelectorAll('.focus-mode,.diagram-focus,.quick-look')].map(item => item.outerHTML.slice(0, 240)) })))}`)
  await selectNode('NOTE')
  const unexpectedOverlay = await page.locator('.focus-mode,.diagram-focus,.quick-look').count()
  if (unexpectedOverlay) throw new Error(`Unexpected spatial overlay after selection: ${JSON.stringify(await page.evaluate(() => ({ input: window.__ev11InputTrace, overlays: [...document.querySelectorAll('.focus-mode,.diagram-focus,.quick-look')].map(item => item.outerHTML.slice(0, 240)) })))}`)
  await page.getByRole('button', { name: 'Zoom In', exact: true }).click(); await page.getByRole('button', { name: 'Zoom In', exact: true }).click(); await settle()
  const returnBefore = await page.evaluate(() => ({ transform: document.querySelector('.react-flow__viewport')?.getAttribute('style'), selected: [...document.querySelectorAll('.canvas-node[aria-selected="true"]')].map(item => item.getAttribute('data-id')) }))
  let dialog = await enterFocus('NOTE')
  const noteEditor = dialog.getByLabel('Note Markdown', { exact: true }); await noteEditor.fill('# EV11 draft remains on the same entity')
  await capture('focus-note-graphite-comfortable')
  await exitFocus(dialog)
  const returnAfter = await page.evaluate(() => ({ transform: document.querySelector('.react-flow__viewport')?.getAttribute('style'), selected: [...document.querySelectorAll('.canvas-node[aria-selected="true"]')].map(item => item.getAttribute('data-id')) }))
  assert.deepEqual(returnAfter, returnBefore)
  dialog = await enterFocus('NOTE'); await waitForInputValue('Note Markdown', '# EV11 draft remains on the same entity'); assert.equal(await dialog.getByLabel('Note Markdown', { exact: true }).inputValue(), '# EV11 draft remains on the same entity'); await exitFocus(dialog)
  checks.push('Canvas → Focus → Canvas restores exact viewport and selection; unsaved Note draft remains attached to the same node')

  dialog = await enterFocus('CONVERSATION')
  const conversation = dialog.getByLabel('Explicit conversation selection', { exact: true }); await conversation.fill('provider-neutral selection'); await conversation.press('Space')
  assert.equal(await conversation.inputValue(), 'provider-neutral selection '); assert.equal(await page.locator('.quick-look').count(), 0)
  await dialog.getByText(/Provider-neutral explicit capture/u).waitFor(); await exitFocus(dialog)
  dialog = await enterFocus('CONVERSATION'); await waitForInputValue('Explicit conversation selection', 'provider-neutral selection '); assert.equal(await dialog.getByLabel('Explicit conversation selection', { exact: true }).inputValue(), 'provider-neutral selection '); await exitFocus(dialog)
  checks.push('Conversation Focus is provider-neutral, preserves its explicit-selection draft and editor ownership prevents Space from opening Quick Look')

  const terminalLengthBefore = terminalBefore.scrollback.length
  dialog = await enterFocus('TERMINAL'); await page.waitForTimeout(1_100)
  const terminalDuring = await page.evaluate(async ({ projectId, id }) => window.nodus.terminal.snapshot(projectId, id), { projectId, id: ids.TERMINAL })
  assert.equal(terminalDuring.session.id, terminalBefore.session.id); assert.equal(terminalDuring.session.processId, terminalBefore.session.processId); assert.ok(terminalDuring.scrollback.length > terminalLengthBefore)
  await exitFocus(dialog)
  const terminalAfter = await page.evaluate(async ({ projectId, id }) => window.nodus.terminal.snapshot(projectId, id), { projectId, id: ids.TERMINAL })
  assert.equal(terminalAfter.session.id, terminalBefore.session.id); assert.equal(terminalAfter.session.processId, terminalBefore.session.processId)
  checks.push('Terminal Focus attaches to the same live PTY; session id and PID remain unchanged while output advances')

  dialog = await enterFocus('BROWSER'); await dialog.getByText('EV11 Browser State', { exact: true }).waitFor(); await exitFocus(dialog)
  const browserAfter = await page.evaluate(async ({ projectId, id }) => window.nodus.browser.snapshot(projectId, id), { projectId, id: ids.BROWSER })
  assert.equal(browserAfter.session.id, browserBefore.session.id); assert.equal(browserAfter.session.currentUrl, browserBefore.session.currentUrl); assert.equal(browserAfter.observations.length, browserBefore.observations.length)
  checks.push('Browser Focus reuses the same isolated Browser session and observation without reload')

  dialog = await enterFocus('FILES'); await dialog.getByText(/focus\.txt/u).waitFor(); await exitFocus(dialog)
  dialog = await enterFocus('DIAGRAM'); const title = dialog.getByLabel('Diagram title', { exact: true }); await title.fill('EV11 same diagram draft'); await title.press('Escape'); await dialog.waitFor()
  const diagramFocusables = dialog.locator('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex]:not([tabindex="-1"])'); const diagramFirst = diagramFocusables.first(); const diagramLast = diagramFocusables.last()
  await diagramFirst.focus(); await page.keyboard.press('Shift+Tab'); assert.equal(await dialog.evaluate(element => element.contains(document.activeElement)), true)
  await diagramLast.focus(); await page.keyboard.press('Tab'); assert.equal(await dialog.evaluate(element => element.contains(document.activeElement)), true); await exitFocus(dialog)
  dialog = await enterFocus('DIAGRAM'); await waitForInputValue('Diagram title', 'EV11 same diagram draft'); assert.equal(await dialog.getByLabel('Diagram title', { exact: true }).inputValue(), 'EV11 same diagram draft'); await exitFocus(dialog)
  checks.push('Files Focus uses the live workspace and Diagram Focus preserves the same unsaved structured draft')

  await selectNode('NOTE'); await page.keyboard.press('Space'); const quick = page.getByRole('dialog', { name: /Quick Look: Note/u }); await quick.waitFor(); await quick.getByText(/EV11 draft remains/u).waitFor(); assert.equal(await quick.getByRole('button').count(), 1)
  await capture('quick-look-note-graphite'); await page.keyboard.press('Space'); await quick.waitFor({ state: 'detached' })
  await page.keyboard.press('Space'); await quick.waitFor(); await page.keyboard.press('Escape'); await quick.waitFor({ state: 'detached' })
  checks.push('Quick Look is read-mostly, opens only when safe, closes with Space or Esc and exposes no mutation action')

  const terminalIdentityBeforeLayouts = await page.evaluate(async ({ projectId, id }) => (await window.nodus.terminal.snapshot(projectId, id)).session, { projectId, id: ids.TERMINAL })
  const structureBeforeLayouts = await page.evaluate(async projectId => window.nodus.canvasStructure.snapshot(projectId), projectId)
  const connectionsBeforeLayouts = await page.evaluate(async projectId => (await window.nodus.canvas.snapshot(projectId)).connections.length, projectId)
  await page.getByRole('button', { name: 'Layouts', exact: true }).click(); let layouts = page.getByRole('dialog', { name: 'Workspace layouts', exact: true }); await layouts.waitFor()
  await layouts.getByLabel('Layout name', { exact: true }).fill('EV11 Layout A'); await layouts.getByRole('button', { name: 'Save current layout', exact: true }).click(); let row = layouts.locator('.layout-list article').filter({ hasText: 'EV11 Layout A' }); await row.waitFor()
  await row.getByRole('button', { name: 'Apply', exact: true }).click(); await page.waitForTimeout(150); await row.getByRole('button', { name: 'Update', exact: true }).click(); await row.getByText(/v1/u).waitFor()
  await row.getByRole('button', { name: 'Rename', exact: true }).click(); await row.getByLabel('Rename EV11 Layout A', { exact: true }).fill('EV11 Layout Renamed'); await row.getByRole('button', { name: 'Save rename', exact: true }).click(); row = layouts.locator('.layout-list article').filter({ hasText: 'EV11 Layout Renamed' }); await row.waitFor(); await row.getByRole('button', { name: 'Delete', exact: true }).click(); await row.waitFor({ state: 'detached' })
  await layouts.getByLabel('Layout name', { exact: true }).fill('EV11 Restart Layout'); await layouts.getByRole('button', { name: 'Save current layout', exact: true }).click(); await layouts.getByText('EV11 Restart Layout', { exact: true }).waitFor(); await layouts.getByRole('button', { name: 'Close Workspace layouts', exact: true }).click()
  const terminalIdentityAfterLayouts = await page.evaluate(async ({ projectId, id }) => (await window.nodus.terminal.snapshot(projectId, id)).session, { projectId, id: ids.TERMINAL })
  const structureAfterLayouts = await page.evaluate(async projectId => window.nodus.canvasStructure.snapshot(projectId), projectId)
  const connectionsAfterLayouts = await page.evaluate(async projectId => (await window.nodus.canvas.snapshot(projectId)).connections.length, projectId)
  assert.equal(terminalIdentityAfterLayouts.id, terminalIdentityBeforeLayouts.id); assert.equal(terminalIdentityAfterLayouts.processId, terminalIdentityBeforeLayouts.processId)
  assert.equal(structureAfterLayouts.structure.nodes.length, structureBeforeLayouts.structure.nodes.length); assert.equal(connectionsAfterLayouts, connectionsBeforeLayouts)
  checks.push('Workspace Layout save/apply/update/rename/delete changes presentation only and never duplicates content or restarts the PTY')

  await selectNode('NOTE'); await page.keyboard.press('Control+k'); let commands = page.getByRole('dialog', { name: 'Commands', exact: true }); await commands.getByLabel('Search commands, projects and sessions', { exact: true }).fill('Add selected to Favorites'); await commands.getByRole('option', { name: /Add selected to Favorites/u }).waitFor(); assert.equal(await commands.getByRole('option', { name: /Add selected to Favorites/u }).isEnabled(), true); await commands.getByRole('button', { name: 'Close Commands', exact: true }).click()
  dialog = await enterFocus('NOTE'); await dialog.getByRole('button', { name: 'Add favorite', exact: true }).click(); await dialog.getByRole('button', { name: 'Remove favorite', exact: true }).waitFor(); await exitFocus(dialog)
  await page.keyboard.press('Control+k'); commands = page.getByRole('dialog', { name: 'Commands', exact: true }); await commands.getByLabel('Search commands, projects and sessions', { exact: true }).fill('Remove selected from Favorites'); await commands.getByRole('option', { name: /Remove selected from Favorites/u }).waitFor(); assert.equal(await commands.getByRole('option', { name: /Remove selected from Favorites/u }).isEnabled(), true); await commands.getByLabel('Search commands, projects and sessions', { exact: true }).fill('Favorite: Note'); await commands.getByRole('option', { name: /Favorite: Note/u }).waitFor(); await commands.getByRole('button', { name: 'Close Commands', exact: true }).click()
  checks.push('Favorite uses one stable target reference and is discoverable in the central Command Registry without a permanent sidebar section')

  await page.emulateMedia({ reducedMotion: 'reduce' }); await page.keyboard.press('Control+,'); let appearance = page.getByRole('dialog', { name: 'Appearance', exact: true }); await appearance.getByRole('button', { name: 'Pure Light', exact: true }).click(); await appearance.getByRole('button', { name: 'Compact', exact: true }).click(); await appearance.getByRole('button', { name: 'Close appearance', exact: true }).click()
  dialog = await enterFocus('CONVERSATION'); assert.equal(await dialog.evaluate(element => getComputedStyle(element).animationName), 'none'); await capture('focus-conversation-light-compact-reduced-motion'); await exitFocus(dialog)
  await page.keyboard.press('Control+,'); await appearance.getByRole('button', { name: 'Dark', exact: true }).click(); await appearance.getByRole('button', { name: 'True Black', exact: true }).click(); await appearance.getByRole('button', { name: 'Spacious', exact: true }).click(); await appearance.getByRole('button', { name: 'Close appearance', exact: true }).click()
  await selectNode('BROWSER'); await page.keyboard.press('Space'); await page.getByRole('dialog', { name: /Quick Look: Browser/u }).waitFor(); await native.evaluate(win => win.setSize(700, 820)); await capture('quick-look-browser-true-black-spacious-narrow'); await page.keyboard.press('Escape')
  checks.push('Focus and Quick Look render under light/graphite/true-black, compact/comfortable/spacious, narrow and reduced-motion conditions')

  await native.evaluate(win => win.setSize(1180, 820)); await app.close(); app = null
  await launch('profile-restart'); const restarted = await getState()
  assert.ok(restarted.navigation.preferences.layouts.some(item => item.name === 'EV11 Restart Layout')); assert.ok(restarted.navigation.preferences.favorites.some(item => item.target.entityId === ids.NOTE))
  assert.equal(await page.locator('.focus-mode,.diagram-focus,.quick-look').count(), 0)
  dialog = await enterFocus('NOTE'); await waitForInputValue('Note Markdown', '# EV11 draft remains on the same entity'); assert.equal(await dialog.getByLabel('Note Markdown', { exact: true }).inputValue(), '# EV11 draft remains on the same entity'); await exitFocus(dialog)
  checks.push('restart restores durable Layout/Favorite and session drafts while transient Focus/Quick Look remain closed')

  await page.getByRole('button', { name: 'New work session', exact: true }).click(); await page.locator('.canvas-node').first().waitFor(); assert.equal(await page.locator('.focus-mode,.diagram-focus,.quick-look').count(), 0)
  const afterSessionSwitch = await page.evaluate(async () => window.nodus.navigation.snapshot()); assert.ok(afterSessionSwitch.sessions.length >= 2)
  checks.push('session switching completes with no transient spatial surface restored and no process start action')

  const executionState = await page.evaluate(async ({ projectId, noteId }) => {
    const note = await window.nodus.context.getNote(projectId, noteId); const profile = (await window.nodus.execution.profiles(projectId)).find(value => value.kind === 'QUICK')
    await window.nodus.execution.configureNote({ projectId, noteId: note.id, enabled: true, profileId: profile.id, advancePolicy: 'MANUAL' })
    const item = (await window.nodus.execution.note(projectId, note.id)).items[0]; const preview = await window.nodus.execution.previewItem(projectId, note.id, item.id); await window.nodus.execution.executeItem(projectId, note.id, item.id, preview.previewId)
    return { noteId: note.id }
  }, { projectId, noteId: ids.NOTE })
  assert.ok(executionState.noteId); await page.getByRole('button', { name: /unread notifications/u }).click(); const center = page.getByRole('dialog', { name: 'Notifications', exact: true }); await center.waitFor(); const focusAction = center.getByRole('button', { name: 'Focus', exact: true }).first(); await focusAction.waitFor(); await focusAction.click(); await page.getByRole('dialog', { name: /Note Focus Mode$/u }).waitFor(); await exitFocus(page.getByRole('dialog', { name: /Note Focus Mode$/u }))
  checks.push('notification target optionally routes through the same stable identity into Focus Mode')

  assert.deepEqual(pageErrors, [])
  const result = { status: 'PASS', evidence, fixture, checks, captures, pageErrors }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`); process.stdout.write(`${JSON.stringify({ status: 'PASS', evidence, checks })}\n`)
} catch (error) {
  if (page && app) await capture('failure').catch(() => undefined)
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status: 'FAIL', evidence, fixture, checks, captures, pageErrors, error: String(error), stack: error?.stack }, null, 2)}\n`)
  throw error
} finally { await app?.close().catch(() => undefined); await new Promise(resolveClose => previewServer.close(resolveClose)) }

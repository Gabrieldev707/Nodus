/* global Buffer, process, window, document, requestAnimationFrame */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'
const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev4-inspector-'))
const evidence = resolve(desktop, '../../docs/evidence/ev4', `inspector-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
let app; let page; const checks = []; const errors = []
const electronEnvironment = { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }; delete electronEnvironment.ELECTRON_RUN_AS_NODE
const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
const panel = () => page.getByRole('complementary', { name: 'Contextual Inspector', exact: true })
const snapshot = () => page.evaluate(async () => window.nodus.canvasStructure.snapshot((await window.nodus.canvas.listProjects())[0].id))
const saved = async () => { await page.keyboard.press('Control+s'); await page.waitForFunction(() => document.querySelector('.canvas-save-status')?.textContent === 'Saved locally'); assert.equal(await page.locator('.canvas-error').count(), 0) }
const capture = async name => { await settle(); const win = await app.browserWindow(page); await writeFile(join(evidence, `${name}.png`), Buffer.from(await win.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64')), 'base64')) }
const emptyClick = async () => {
  const point = await page.locator('.react-flow__pane').evaluate(element => {
    const box = element.getBoundingClientRect()
    for (let y = box.bottom - 120; y > box.top + 140; y -= 30) for (let x = box.left + 110; x < box.right - 450; x += 30) if (document.elementFromPoint(x, y)?.classList.contains('react-flow__pane')) return { x, y }
    return null
  })
  assert.ok(point, 'must find a real uncovered Canvas pane point'); await page.mouse.click(point.x, point.y)
}
try {
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: fixture, env: electronEnvironment, timeout: 60000 })
  page = await app.firstWindow(); page.on('pageerror', error => errors.push(error.message)); await page.locator('.canvas-node').first().waitFor()
  const native = await app.browserWindow(page); await native.evaluate(win => win.setSize(1440, 920))
  await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  for (const type of ['Conversation', 'Terminal', 'Files', 'Note', 'Diagram', 'Browser']) {
    await page.getByRole('article', { name: `${type} node`, exact: true }).first().click(); await panel().waitFor()
    assert.ok((await panel().innerText()).toLowerCase().includes(type.toLowerCase()))
    assert.equal(await page.locator('aside aside').count(), 0, 'embedded content must not create a second Inspector')
    if (type === 'Note') await page.getByRole('textbox', { name: 'Note Markdown', exact: true }).waitFor()
    if (type === 'Diagram') await page.getByRole('button', { name: 'Save diagram', exact: true }).waitFor()
    if (type === 'Browser') await page.getByRole('textbox', { name: 'Browser URL', exact: true }).waitFor()
    await capture(`node-${type.toLowerCase()}`)
    await page.getByRole('button', { name: 'Close inspector', exact: true }).click(); assert.equal(await panel().count(), 0)
    assert.equal(await page.evaluate(() => !!document.activeElement?.closest('.canvas-workspace') && !document.activeElement?.closest('.canvas-inspector')), true, 'close returns focus to Canvas')
  }
  checks.push('all six node types open one centralized Inspector with actual content; close restores Canvas focus')
  await page.getByRole('article', { name: 'Note node', exact: true }).click(); await page.getByRole('textbox', { name: 'Note Markdown', exact: true }).fill('EV4 unsaved draft retained')
  await page.getByRole('button', { name: 'Close inspector', exact: true }).click(); await page.keyboard.press('Control+i'); await panel().waitFor()
  await page.waitForFunction(() => document.querySelector('textarea[aria-label="Note Markdown"]')?.value === 'EV4 unsaved draft retained')
  assert.equal(await page.getByRole('textbox', { name: 'Note Markdown', exact: true }).inputValue(), 'EV4 unsaved draft retained')
  await page.locator('.canvas-workspace').focus(); await page.keyboard.press('Control+i'); assert.equal(await panel().count(), 0)
  await page.keyboard.press('Control+i'); await panel().waitFor()
  const resize = page.getByRole('separator', { name: 'Resize Inspector', exact: true }); const before = (await panel().boundingBox()).width
  await resize.focus(); await resize.press('ArrowLeft'); assert.ok((await panel().boundingBox()).width > before)
  const box = await resize.boundingBox(); await page.mouse.move(box.x + box.width / 2, box.y + 160); await page.mouse.down(); await page.mouse.move(box.x - 70, box.y + 160, { steps: 8 }); await page.mouse.up()
  assert.ok((await panel().boundingBox()).width >= before + 70)
  await page.getByRole('button', { name: 'Pin Inspector', exact: true }).click(); await emptyClick(); assert.equal(await panel().count(), 1)
  await page.getByRole('button', { name: 'Unpin Inspector', exact: true }).click(); await emptyClick(); assert.equal(await panel().count(), 0)
  checks.push('Ctrl+I toggles; unsaved Note draft retained; pointer and keyboard resizing; pinned pane click keeps Inspector; unpinned click closes')
  await page.getByRole('button', { name: 'Edit', exact: true }).click(); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  await page.getByRole('article', { name: 'Conversation node', exact: true }).click()
  await page.getByRole('article', { name: 'Terminal node', exact: true }).click({ modifiers: ['Shift'] }); await panel().getByText('2 selected', { exact: true }).waitFor()
  const selectedIds = await page.locator('.react-flow__node.selected').evaluateAll(items => items.map(item => item.getAttribute('data-id')))
  assert.equal(selectedIds.length, 2); await panel().getByRole('button', { name: 'Align top', exact: true }).click(); await saved()
  assert.equal(new Set((await snapshot()).structure.nodes.filter(item => selectedIds.includes(item.id)).map(item => item.position.y)).size, 1)
  assert.equal(await panel().getByRole('button', { name: 'Distribute horizontal', exact: true }).isEnabled(), false)
  await panel().getByRole('button', { name: 'Group selection in Frame', exact: true }).click(); await saved()
  const framed = (await snapshot()).structure; assert.ok(framed.frames.length > 0); assert.ok(framed.nodes.filter(item => selectedIds.includes(item.id)).every(item => item.frameId))
  checks.push('Shift selection opens multi Inspector; align persists; distribution requires three; group creates durable Frame')
  await page.getByRole('button', { name: 'Close inspector', exact: true }).click(); await page.getByRole('button', { name: 'View', exact: true }).click(); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click(); await page.getByRole('article', { name: 'Note node', exact: true }).click(); await panel().waitFor()
  for (const [theme, appearance, tone] of [['light', 'Pure Light', null], ['graphite', 'Dark', 'Graphite'], ['true-black', 'Dark', 'True Black']]) {
    await page.keyboard.press('Control+,'); await page.getByRole('button', { name: appearance, exact: true }).click(); if (tone) await page.getByRole('button', { name: tone, exact: true }).click(); await page.getByRole('button', { name: 'Close appearance', exact: true }).click()
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme); await capture(`${theme}-inspector`)
    await native.evaluate(win => win.setSize(960, 680)); await settle(); const bounds = await panel().boundingBox(); const view = await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight })); assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= view.width + 1 && bounds.y + bounds.height <= view.height + 1)
    await capture(`${theme}-narrow-inspector`); await native.evaluate(win => win.setSize(1440, 920))
  }
  checks.push('all three themes and narrow native bounds captured without panel overflow')
  assert.deepEqual(errors, []); await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'PASS', fixture, checks, errors }, null, 2)); process.stdout.write(JSON.stringify({ status: 'PASS', evidence, checks }) + '\n')
} catch (error) {
  if (page && app) await capture('failure').catch(() => undefined)
  await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'FAIL', fixture, checks, errors, error: String(error), stack: error.stack }, null, 2)); throw error
} finally { if (app) await app.close() }

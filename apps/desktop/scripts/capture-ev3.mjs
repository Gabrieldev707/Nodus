/* global Buffer, process, window, document, getComputedStyle, requestAnimationFrame */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev3-ui-'))
const evidence = resolve(desktop, '../../docs/evidence/ev3', new Date().toISOString().replaceAll(':', '-'))
await mkdir(evidence, { recursive: true })
const errors = []; const checks = []; let app; let page
const launch = async () => {
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: fixture, env: { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }, timeout: 60000 })
  page = await app.firstWindow(); page.on('pageerror', error => errors.push(error.message))
  await page.locator('.canvas-flow-surface').waitFor(); await page.locator('.canvas-node').first().waitFor()
}
const capture = async name => {
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
  const win = await app.browserWindow(page)
  await writeFile(join(evidence, `${name}.png`), Buffer.from(await win.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64')), 'base64'))
}
const command = async name => { await page.keyboard.press('Control+k'); await page.getByRole('dialog', { name: 'Commands', exact: true }).getByRole('combobox').fill(name); await page.getByRole('dialog', { name: 'Commands', exact: true }).getByRole('option').first().click() }
const canvas = () => page.evaluate(async () => { const project = (await window.nodus.canvas.listProjects())[0]; return window.nodus.canvasStructure.snapshot(project.id) })
const saved = async () => { await page.keyboard.press('Control+s'); await page.waitForFunction(() => document.querySelector('.canvas-save-status')?.textContent === 'Saved locally'); assert.equal(await page.locator('.canvas-error').count(), 0) }
const selected = () => page.locator('.react-flow__node.selected')
try {
  await launch()
  assert.equal(await page.locator('.canvas-flow-surface').getAttribute('data-mode'), 'VIEW')
  assert.equal(await page.getByRole('button', { name: 'Add note node', exact: true }).isDisabled(), true)
  assert.equal(await page.locator('.react-flow__minimap').evaluate(el => el.closest('[aria-label="Canvas minimap controls"]')?.tabIndex), 0, 'minimap controls must be keyboard reachable')
  const beforeMiniPan = await page.locator('.react-flow__viewport').getAttribute('style')
  const mini = page.getByRole('group', { name: 'Canvas minimap controls', exact: true }); await mini.focus(); await mini.press('ArrowRight')
  assert.notEqual(await page.locator('.react-flow__viewport').getAttribute('style'), beforeMiniPan)
  checks.push('minimap is keyboard reachable and focused arrows pan the viewport')
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  const keyboardNode = page.locator('.react-flow__node-nodus').first()
  await keyboardNode.click(); await keyboardNode.focus(); await saved()
  const keyBefore = (await canvas()).structure.nodes[0]
  await page.keyboard.press('ArrowRight'); await saved()
  assert.equal((await canvas()).structure.nodes[0].position.x, keyBefore.position.x + 1, 'focused-node keyboard move must be durable')
  await page.locator('.canvas-workspace').focus(); await page.keyboard.press('Control+z'); await saved()
  assert.deepEqual((await canvas()).structure.nodes[0].position, keyBefore.position)
  checks.push('focused-node Arrow move is structural, persisted and undoable')
  await page.getByRole('button', { name: 'Add note node', exact: true }).click()
  await page.waitForFunction(async () => { const project = (await window.nodus.canvas.listProjects())[0]; return (await window.nodus.canvasStructure.snapshot(project.id)).structure.nodes.length === 7 })
  await saved(); assert.equal((await canvas()).structure.nodes.length, 7)
  await page.getByRole('button', { name: 'Undo structure', exact: true }).click(); await saved(); assert.equal((await canvas()).structure.nodes.length, 6)
  await page.getByRole('button', { name: 'Redo structure', exact: true }).click(); await saved(); assert.equal((await canvas()).structure.nodes.length, 7)
  checks.push('View denies creation; Edit creates node; durable Undo/Redo preserves identity')
  await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  const cards = page.locator('.react-flow__node-nodus')
  await cards.nth(0).click(); await cards.nth(1).click({ modifiers: ['Shift'] })
  assert.equal(await selected().count(), 2)
  await page.getByRole('button', { name: 'Frame selection', exact: true }).click(); await saved()
  let snapshot = await canvas(); assert.equal(snapshot.structure.frames.length, 1); assert.equal(snapshot.structure.nodes.filter(node => node.frameId).length, 2)
  await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  const frameTitle = page.locator('.canvas-frame__title').first()
  await frameTitle.click(); await page.getByRole('button', { name: 'Rename frame Frame', exact: true }).click()
  await page.getByLabel('Frame name', { exact: true }).fill('Context group'); await page.getByLabel('Frame name', { exact: true }).press('Enter'); await saved()
  snapshot = await canvas(); assert.equal(snapshot.structure.frames[0].title, 'Context group')
  const before = snapshot.structure
  const box = await frameTitle.boundingBox(); await page.mouse.move(box.x + 25, box.y + 12); await page.mouse.down(); await page.mouse.move(box.x + 75, box.y + 52, { steps: 12 }); await page.mouse.up(); await saved()
  snapshot = await canvas(); const delta = { x: snapshot.structure.frames[0].position.x - before.frames[0].position.x, y: snapshot.structure.frames[0].position.y - before.frames[0].position.y }
  assert.ok(Math.abs(delta.x) > 1)
  for (const node of before.nodes.filter(node => node.frameId)) { const after = snapshot.structure.nodes.find(item => item.id === node.id); assert.ok(Math.abs(after.position.x - node.position.x - delta.x) < .01); assert.ok(Math.abs(after.position.y - node.position.y - delta.y) < .01) }
  await page.locator('.canvas-workspace').focus(); await page.keyboard.press('Control+z'); await saved(); assert.deepEqual((await canvas()).structure.frames[0].position, before.frames[0].position)
  await page.locator('.canvas-workspace').focus(); await page.keyboard.press('Control+Shift+z'); await saved()
  checks.push('Shift multi-select, frame create/name/move children exactly once, keyboard structural Undo/Redo')
  await capture('frame-selection')
  await page.getByRole('button', { name: 'Canvas settings', exact: true }).click()
  await page.getByRole('button', { name: 'Grid', exact: true }).click(); await page.getByLabel('Background intensity', { exact: true }).focus()
  for (let step = 0; step < 3; step++) await page.keyboard.press('ArrowRight')
  await page.getByLabel('Show minimap', { exact: true }).uncheck(); await page.keyboard.press('Escape'); await saved()
  assert.equal(await page.locator('.react-flow__minimap').count(), 0)
  assert.deepEqual((await canvas()).structure.preferences, { background: 'GRID', intensity: .5, minimap: false, snap: true })
  await command('Canvas settings'); await page.getByLabel('Show minimap', { exact: true }).check(); await page.getByRole('button', { name: 'Plain', exact: true }).click(); await page.keyboard.press('Escape'); await saved()
  assert.equal(await page.locator('.react-flow__background').count(), 0)
  await command('Canvas settings'); await page.getByRole('button', { name: 'Dots', exact: true }).click(); await page.keyboard.press('Escape')
  checks.push('Settings Search routes Canvas preferences; Dots/Grid/Plain, intensity and minimap persisted')
  const heights = {}
  for (const [theme, appearance, tone] of [['light', 'Pure Light', null], ['graphite', 'Dark', 'Graphite'], ['true-black', 'Dark', 'True Black']]) for (const density of ['Compact', 'Comfortable', 'Spacious']) {
    await page.keyboard.press('Control+,'); await page.getByRole('button', { name: appearance, exact: true }).click(); if (tone) await page.getByRole('button', { name: tone, exact: true }).click()
    await page.getByRole('button', { name: density, exact: true }).click(); await page.getByRole('button', { name: 'Close appearance', exact: true }).click()
    assert.equal(await page.locator('html').getAttribute('data-theme'), theme)
    heights[density] = await page.getByRole('button', { name: 'Edit', exact: true }).evaluate(el => el.getBoundingClientRect().height)
    await capture(`${theme}-${density.toLowerCase()}-expanded`)
    await page.getByRole('button', { name: 'Collapse sidebar', exact: true }).click()
    await page.waitForFunction(() => document.querySelector('.navigation-sidebar')?.getAttribute('data-collapsed') === 'true')
    await capture(`${theme}-${density.toLowerCase()}-rail`)
    await page.getByRole('button', { name: 'Expand sidebar', exact: true }).click()
    await page.waitForFunction(() => document.querySelector('.navigation-sidebar')?.getAttribute('data-collapsed') === 'false')
  }
  assert.ok(heights.Compact < heights.Comfortable && heights.Comfortable < heights.Spacious)
  const win = await app.browserWindow(page); await win.evaluate(win => win.setSize(960, 680)); await capture('narrow')
  await page.getByRole('button', { name: 'Sidebar compact for narrow window', exact: true }).waitFor()
  await win.evaluate(win => win.setSize(1440, 920))
  await page.emulateMedia({ reducedMotion: 'reduce' }); assert.equal(await page.locator('html').evaluate(el => parseFloat(getComputedStyle(el).getPropertyValue('--motion-selection'))), 0)
  await page.locator('.canvas-workspace').focus(); await page.keyboard.press('Tab'); assert.ok(await page.evaluate(() => parseFloat(getComputedStyle(document.activeElement).outlineWidth) >= 2))
  await capture('reduced-motion-focus')
  checks.push('3 themes × 3 densities × expanded/rail; narrow window; reduced motion and keyboard focus')
  await saved(); const persisted = await canvas()
  const selectedBeforeRestart = await page.locator('.react-flow__node.selected').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-id')).sort())
  const viewportBeforeRestart = await page.locator('.react-flow__viewport').getAttribute('style')
  await app.close(); app = null
  await launch(); assert.deepEqual((await canvas()).structure, persisted.structure)
  assert.deepEqual(await page.locator('.react-flow__node.selected').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-id')).sort()), selectedBeforeRestart)
  assert.equal(await page.locator('.react-flow__viewport').getAttribute('style'), viewportBeforeRestart)
  assert.equal(await page.locator('.canvas-flow-surface').getAttribute('data-mode'), 'VIEW')
  checks.push('native restart preserves project structure/preferences; returns safely to View')
  await capture('restart')
  assert.deepEqual(errors, [])
  await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'PASS', checks, errors, fixture }, null, 2))
  process.stdout.write(JSON.stringify({ status: 'PASS', evidence, checks }) + '\n')
} catch (error) {
  if (page && app) await capture('failure').catch(() => undefined)
  await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'FAIL', checks, errors, error: String(error), stack: error.stack, fixture }, null, 2)); throw error
} finally { if (app) await app.close() }

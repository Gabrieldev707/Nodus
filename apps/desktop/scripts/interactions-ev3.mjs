/* global Buffer, process, window, document, requestAnimationFrame */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'
const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev3-interactions-'))
const evidence = resolve(desktop, '../../docs/evidence/ev3', `interactions-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
let app; let page; let db; const checks = []; const errors = []
const saved = async () => { await page.keyboard.press('Control+s'); await page.waitForFunction(() => document.querySelector('.canvas-save-status')?.textContent === 'Saved locally'); assert.equal(await page.locator('.canvas-error').count(), 0) }
const canvas = () => page.evaluate(async () => { const project = (await window.nodus.canvas.listProjects())[0]; return window.nodus.canvasStructure.snapshot(project.id) })
const capture = async name => { await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))); const win = await app.browserWindow(page); await writeFile(join(evidence, `${name}.png`), Buffer.from(await win.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64')), 'base64')) }
try {
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: fixture, env: { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }, timeout: 60000 })
  page = await app.firstWindow(); page.on('pageerror', error => errors.push(error.message)); await page.locator('.canvas-node').first().waitFor()
  db = new DatabaseSync(join(fixture, 'nodus.sqlite'))
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  db.exec("CREATE TRIGGER ev3_inspect_fail BEFORE INSERT ON canvas_documents BEGIN SELECT RAISE(FAIL, 'synthetic write failure'); END;")
  await page.getByRole('button', { name: 'Add diagram node', exact: true }).click()
  await page.getByRole('article', { name: 'Diagram node', exact: true }).last().click()
  await page.locator('.canvas-error').waitFor()
  assert.equal(await page.getByRole('button', { name: 'Close inspector', exact: true }).count(), 0, 'failed creation must not open an inspector for a missing node row')
  assert.equal((await canvas()).structure.nodes.length, 6)
  db.exec('DROP TRIGGER ev3_inspect_fail')
  await page.getByRole('button', { name: 'Retry save', exact: true }).first().click(); await saved()
  await page.getByRole('article', { name: 'Diagram node', exact: true }).last().click()
  await page.getByRole('button', { name: 'Save diagram', exact: true }).waitFor()
  assert.equal(await page.getByRole('button', { name: 'Save diagram', exact: true }).isEnabled(), true)
  await page.getByRole('button', { name: 'Close inspector', exact: true }).click()
  checks.push('SQLite failure retains local structure and blocks missing-row inspector; explicit retry persists and opens usable Diagram')
  const conversation = page.locator('.react-flow__node-nodus').filter({ has: page.getByRole('article', { name: 'Conversation node', exact: true }) })
  await conversation.click(); await conversation.focus(); const beforeKey = (await canvas()).structure.nodes.find(node => node.type === 'CONVERSATION')
  await page.keyboard.press('Shift+ArrowRight'); await saved(); assert.equal((await canvas()).structure.nodes.find(node => node.id === beforeKey.id).position.x, beforeKey.position.x + 10)
  await page.getByRole('button', { name: 'Undo structure', exact: true }).click(); await saved()
  await conversation.focus(); await page.keyboard.down('ArrowRight'); await page.keyboard.down('ArrowRight'); await page.keyboard.up('ArrowRight'); await saved()
  assert.equal((await canvas()).structure.nodes.find(node => node.id === beforeKey.id).position.x, beforeKey.position.x + 2, 'repeated arrows must both persist')
  const arrowStyle = await conversation.getAttribute('style'); await conversation.press('Control+ArrowRight'); assert.equal(await conversation.getAttribute('style'), arrowStyle, 'unregistered modifier arrows must not bypass structural commands')
  await page.getByRole('button', { name: 'Undo structure', exact: true }).click(); await page.getByRole('button', { name: 'Undo structure', exact: true }).click(); await saved()
  await page.getByRole('button', { name: 'View', exact: true }).click()
  const beforeView = (await canvas()).structure
  const viewBox = await conversation.boundingBox(); await page.mouse.move(viewBox.x + 45, viewBox.y + 40); await page.mouse.down(); await page.mouse.move(viewBox.x + 100, viewBox.y + 85, { steps: 8 }); await page.mouse.up(); await saved()
  assert.deepEqual((await canvas()).structure, beforeView)
  await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  await page.getByRole('article', { name: 'Note node', exact: true }).click()
  const note = page.getByRole('textbox', { name: 'Note Markdown', exact: true }); await note.fill('EV3 retained content'); await note.press('End'); await note.press('!')
  const beforeTextUndo = (await canvas()).structure; await note.press('Control+z'); assert.deepEqual((await canvas()).structure, beforeTextUndo)
  const text = await note.inputValue(); await page.getByRole('button', { name: 'Edit', exact: true }).click(); assert.equal(await note.inputValue(), text)
  await page.getByRole('button', { name: 'View', exact: true }).click(); assert.equal(await note.inputValue(), text)
  await page.getByRole('button', { name: 'Close inspector', exact: true }).click()
  checks.push('Shift nudge persists; View pan does not move structure; Note works in View; editor Undo is not Canvas Undo; mode preserves draft')
  await page.getByRole('button', { name: 'Edit', exact: true }).click(); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click(); await conversation.click()
  const oldSize = (await canvas()).structure.nodes.find(node => node.type === 'CONVERSATION').size
  const handle = conversation.locator('.react-flow__resize-control.handle.bottom.right'); const sizeBox = await handle.boundingBox()
  await page.mouse.move(sizeBox.x + sizeBox.width / 2, sizeBox.y + sizeBox.height / 2); await page.mouse.down(); await page.mouse.move(sizeBox.x + 140, sizeBox.y + 90, { steps: 12 }); await page.mouse.up(); await saved()
  const newSize = (await canvas()).structure.nodes.find(node => node.type === 'CONVERSATION').size; assert.ok(newSize.width > oldSize.width); assert.ok(newSize.height > oldSize.height)
  await page.getByRole('button', { name: 'Undo structure', exact: true }).click(); await saved(); assert.deepEqual((await canvas()).structure.nodes.find(node => node.type === 'CONVERSATION').size, oldSize)
  checks.push('real pointer resize is durable and Undo restores exact dimensions')
  const checkpointStart = (await canvas()).structure.nodes.find(node => node.type === 'CONVERSATION').position
  const dragBox = await conversation.boundingBox()
  await page.mouse.move(dragBox.x + 50, dragBox.y + 45); await page.mouse.down()
  await page.mouse.move(dragBox.x + 80, dragBox.y + 75, { steps: 8 }); await saved()
  const midDrag = (await canvas()).structure.nodes.find(node => node.type === 'CONVERSATION').position
  assert.notDeepEqual(midDrag, checkpointStart, 'Ctrl+S must checkpoint geometry while pointer remains down')
  await page.mouse.move(dragBox.x + 115, dragBox.y + 105, { steps: 8 }); await page.mouse.up(); await saved()
  const endDrag = (await canvas()).structure.nodes.find(node => node.type === 'CONVERSATION').position
  assert.notDeepEqual(endDrag, midDrag, 'continued pointer movement after checkpoint must persist')
  await page.getByRole('button', { name: 'Undo structure', exact: true }).click(); await saved()
  assert.deepEqual((await canvas()).structure.nodes.find(node => node.type === 'CONVERSATION').position, midDrag)
  await page.getByRole('button', { name: 'Undo structure', exact: true }).click(); await saved()
  assert.deepEqual((await canvas()).structure.nodes.find(node => node.type === 'CONVERSATION').position, checkpointStart)
  checks.push('Ctrl+S checkpoints an active pointer drag; continued drag persists and both segments undo exactly')
  await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  const terminalCard = page.locator('.react-flow__node-nodus').filter({ has: page.getByRole('article', { name: 'Terminal node', exact: true }) })
  const a = await conversation.boundingBox(); const b = await terminalCard.boundingBox()
  await page.mouse.move(a.x - 10, Math.min(a.y, b.y) - 10); await page.mouse.down(); await page.mouse.move(b.x + b.width + 10, Math.max(a.y + a.height, b.y + b.height) + 10, { steps: 15 }); await page.mouse.up()
  assert.ok(await page.locator('.react-flow__node.selected').count() >= 2, 'selection rectangle must select multiple nodes')
  const rectangleIds = await page.locator('.react-flow__node.selected').evaluateAll(nodes => nodes.map(node => node.getAttribute('data-id')))
  await page.getByLabel('Align or distribute selection', { exact: true }).selectOption('canvas.align.top'); await saved()
  const aligned = (await canvas()).structure.nodes.filter(node => rectangleIds.includes(node.id)); assert.equal(new Set(aligned.map(node => node.position.y)).size, 1)
  const selectionRect = page.locator('.react-flow__nodesselection-rect')
  const selectionProjection = () => page.locator('.react-flow__node.selected').evaluateAll(nodes => nodes.map(node => ({ id: node.getAttribute('data-id'), transform: node.style.transform })).sort((left, right) => left.id.localeCompare(right.id)))
  const beforeSelectionArrows = { projection: await selectionProjection(), structure: (await canvas()).structure }
  for (const modifier of ['Control', 'Meta', 'Alt']) {
    await selectionRect.focus()
    assert.equal(await selectionRect.evaluate(element => document.activeElement === element), true, 'modifier-arrow regression must exercise the focused selection rectangle')
    await page.keyboard.press(`${modifier}+ArrowRight`)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    assert.deepEqual(await selectionProjection(), beforeSelectionArrows.projection, `${modifier}+ArrowRight must not move selection outside structural commands`)
    await saved()
    assert.deepEqual((await canvas()).structure, beforeSelectionArrows.structure, `${modifier}+ArrowRight must not change persisted selection geometry`)
    assert.deepEqual(await selectionProjection(), beforeSelectionArrows.projection, `${modifier}+ArrowRight must not leave unsaved projection changes after checkpoint`)
  }
  checks.push('focused selection rectangle rejects Control/Meta/Alt arrows without changing projected or persisted geometry')
  await page.getByRole('button', { name: 'Frame selection', exact: true }).click(); await saved()
  const firstFrame = (await canvas()).structure.frames[0]
  await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  await page.getByRole('article', { name: 'Browser node', exact: true }).click(); await page.getByRole('button', { name: 'Close inspector', exact: true }).click()
  await page.getByRole('button', { name: 'Frame selection', exact: true }).click(); await saved(); assert.equal((await canvas()).structure.frames.length, 2)
  await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click(); await capture('multiple-frames')
  await conversation.click(); await page.getByLabel('Frame membership', { exact: true }).selectOption({ label: 'Outside Frames' }); await saved()
  assert.equal((await canvas()).structure.nodes.find(node => node.type === 'CONVERSATION').frameId, null)
  await page.getByRole('button', { name: 'Undo structure', exact: true }).click(); await saved(); assert.equal((await canvas()).structure.nodes.find(node => node.type === 'CONVERSATION').frameId, firstFrame.id)
  const childrenBefore = (await canvas()).structure.nodes
  await page.locator(`.react-flow__node-frame[data-id="${firstFrame.id}"] .canvas-frame__title`).click()
  await page.getByRole('button', { name: 'Remove selected visual items', exact: true }).click(); await saved()
  assert.equal((await canvas()).structure.frames.length, 1); assert.deepEqual((await canvas()).structure.nodes.map(node => node.position), childrenBefore.map(node => node.position))
  assert.equal(await page.getByRole('dialog').count(), 0)
  await page.getByRole('button', { name: 'Undo structure', exact: true }).click(); await saved(); assert.equal((await canvas()).structure.frames.length, 2)
  checks.push('rectangle multi-selection, align, multiple Frames, membership detach/Undo, frame removal keeps children and needs no modal')
  await capture('interaction-checks')
  assert.deepEqual(errors, [])
  await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'PASS', fixture, checks, errors }, null, 2)); process.stdout.write(JSON.stringify({ status: 'PASS', evidence, checks }) + '\n')
} catch (error) {
  if (page && app) await capture('failure').catch(() => undefined)
  await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'FAIL', fixture, checks, errors, error: String(error), stack: error.stack }, null, 2)); throw error
} finally { db?.exec('DROP TRIGGER IF EXISTS ev3_inspect_fail'); db?.close(); if (app) { if (page) await page.keyboard.press('Control+s').catch(() => undefined); await app.close() } }

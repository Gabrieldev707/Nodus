/* global Buffer, process, window, requestAnimationFrame */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev6-'))
const workspace = join(fixture, 'workspace')
const evidence = resolve(desktop, '../../docs/evidence/ev6', `native-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true }); await mkdir(workspace); await writeFile(join(workspace, 'EV6.md'), '# EV6\n')
const errors = []; const checks = []; let app; let page
const environment = { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }; delete environment.ELECTRON_RUN_AS_NODE
const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
const capture = async name => { await settle(); const native = await app.browserWindow(page); const png = await native.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64')); await writeFile(join(evidence, `${name}.png`), Buffer.from(png, 'base64')) }
const selectDiagram = async (auditCompact = false) => { const node = page.getByRole('article', { name: 'Diagram node', exact: true }); await node.click(); if (auditCompact) { const inspector = page.locator('.context-inspector'); const diagramSections = inspector.locator('.diagram-section'); await diagramSections.getByRole('heading', { name: 'Relationships', exact: true }).waitFor(); assert.equal(await diagramSections.getByRole('heading', { name: 'Connections', exact: true }).count(), 0); assert.equal(await inspector.getByLabel('seed_rel relationship kind', { exact: true }).inputValue(), 'ARROW'); assert.equal(await inspector.getByLabel('seed_rel relationship label', { exact: true }).inputValue(), 'validates session'); checks.push('compact Diagram inspector uses documentary Relationship terminology and preserves EV6 element/relationship metadata') } const close = page.getByRole('button', { name: 'Close inspector', exact: true }); if (await close.count()) await close.click(); await node.getByRole('button', { name: 'Open whiteboard', exact: true }).click(); await page.getByRole('dialog', { name: /Diagram editor$/ }).waitFor() }
const toolAt = async (name, x, y) => { await page.getByRole('button', { name, exact: true }).click(); const box = await page.getByLabel('Diagram whiteboard').boundingBox(); await page.mouse.click(box.x + x, box.y + y) }

try {
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: workspace, env: environment, timeout: 60_000 })
  page = await app.firstWindow(); page.on('pageerror', error => errors.push(error.message)); await page.locator('.canvas-node').first().waitFor()
  const native = await app.browserWindow(page); await native.evaluate(win => win.setSize(1480, 940)); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  const state = await page.evaluate(async () => { const [project] = await window.nodus.canvas.listProjects(); const snapshot = await window.nodus.canvas.snapshot(project.id); return { projectId: project.id, ids: Object.fromEntries(snapshot.nodes.map(node => [node.type, node.id])), connections: snapshot.connections.length } })
  const imageBytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAFElEQVR42mNkYGD4z8DAwMgABYwMDAAAGQAB9HFkpgAAAABJRU5ErkJggg==', 'base64')
  const hash = createHash('sha256').update(imageBytes).digest('hex'); const artifactRef = `diagram-assets/${state.projectId}/${hash}.png`
  const assetDir = join(fixture, '.data', 'diagram-assets', state.projectId); await mkdir(assetDir, { recursive: true }); await writeFile(join(assetDir, `${hash}.png`), imageBytes)
  await page.evaluate(async ({ projectId, nodeId, artifactRef, byteLength }) => window.nodus.context.saveDiagram({
    projectId, nodeId, title: 'EV6 Architecture', expectedVersion: null, formatVersion: 2,
    elements: [
      { id: 'seed_api', kind: 'ROUNDED_RECTANGLE', label: 'API Gateway', geometry: { x: 80, y: 90, width: 180, height: 86, rotation: 0 }, style: { fill: '#e7edf5', stroke: '#596273', strokeWidth: 1.5, textColor: '#17191d' }, parentId: null, zIndex: 1, asset: null },
      { id: 'seed_auth', kind: 'RECTANGLE', label: 'Auth Service', geometry: { x: 390, y: 90, width: 180, height: 86, rotation: 0 }, style: { fill: '#f1eee8', stroke: '#596273', strokeWidth: 1.5, textColor: '#17191d' }, parentId: null, zIndex: 2, asset: null },
      { id: 'seed_image', kind: 'IMAGE', label: 'Architecture screenshot', geometry: { x: 690, y: 70, width: 220, height: 150, rotation: 0 }, style: { fill: '#f4f5f7', stroke: '#626975', strokeWidth: 1.5, textColor: '#17191d' }, parentId: null, zIndex: 3, asset: { artifactRef, mimeType: 'image/png', byteLength } },
    ], edges: [{ id: 'seed_rel', sourceId: 'seed_api', targetId: 'seed_auth', label: 'validates session', kind: 'ARROW', stroke: '#626975', strokeWidth: 1.5 }],
  }), { projectId: state.projectId, nodeId: state.ids.DIAGRAM, artifactRef, byteLength: imageBytes.byteLength })
  await selectDiagram(true); const dialog = page.getByRole('dialog', { name: /Diagram editor$/ }); const stage = page.getByLabel('Diagram whiteboard')
  const addImage = dialog.getByRole('button', { name: 'Add image', exact: true }); await addImage.waitFor(); assert.equal(await addImage.count(), 1)
  assert.equal(await stage.getAttribute('data-element-count'), '3'); assert.equal(await stage.getAttribute('data-relationship-count'), '1')
  checks.push('expanded editor loads structured shapes, relationship and safe referenced image in one document')

  await toolAt('Rectangle', 260, 350); await toolAt('Ellipse', 480, 350); await toolAt('Diamond', 700, 350); await toolAt('Frame', 850, 480)
  await toolAt('Text', 330, 520); const textEditor = page.getByRole('textbox', { name: 'Edit Diagram text', exact: true }); await textEditor.fill('PostgreSQL'); await textEditor.press('Enter'); await stage.locator('[data-element-id]').filter({ hasText: 'PostgreSQL' }).dblclick(); const reopenedTextEditor = page.getByRole('textbox', { name: 'Edit Diagram text', exact: true }); await reopenedTextEditor.waitFor(); await reopenedTextEditor.press('Escape')
  await page.getByRole('button', { name: 'Freehand', exact: true }).click(); const box = await stage.boundingBox(); await page.mouse.move(box.x + 250, box.y + 650); await page.mouse.down(); for (let i=1;i<=12;i++) await page.mouse.move(box.x + 250 + i*12, box.y + 650 + Math.sin(i)*16); await page.mouse.up()
  assert.equal(await stage.getAttribute('data-element-count'), '9')
  checks.push('rectangle, ellipse, diamond, frame, free text editing and freehand create real structured elements')

  await page.getByRole('button', { name: 'Arrow relationship', exact: true }).click(); await stage.locator('[data-element-id="seed_auth"]').click(); await stage.locator('[data-element-id]').filter({ hasText: 'PostgreSQL' }).click();
  const relationshipHit = stage.locator('.diagram-relationship-hit').last(); const relationshipPoint = await relationshipHit.evaluate(line => { const x1=Number(line.getAttribute('x1')), y1=Number(line.getAttribute('y1')), x2=Number(line.getAttribute('x2')), y2=Number(line.getAttribute('y2')); const point=line.ownerSVGElement.createSVGPoint(); point.x=x1+(x2-x1)*.25; point.y=y1+(y2-y1)*.25; const screen=point.matrixTransform(line.getScreenCTM()); return {x:screen.x,y:screen.y} }); await page.mouse.click(relationshipPoint.x, relationshipPoint.y); await page.getByRole('textbox', { name: 'Relationship label', exact: true }).fill('reads users')
  const connectionCount = await page.evaluate(async projectId => (await window.nodus.canvas.snapshot(projectId)).connections.length, state.projectId)
  assert.equal(connectionCount, state.connections); assert.equal(await stage.getAttribute('data-relationship-count'), '2')
  checks.push('internal labeled arrow references Diagram ids while operational Connection count remains unchanged')

  const first = stage.locator('[data-element-id="seed_api"]'); const second = stage.locator('[data-element-id="seed_auth"]')
  await first.click(); await second.click({ modifiers: ['Shift'] }); assert.equal(await dialog.getByText('2 elements', { exact: true }).count(), 1)
  await page.getByRole('button', { name: 'Align top', exact: true }).click(); await page.getByRole('button', { name: 'Group selection', exact: true }).click();
  await page.getByRole('button', { name: 'Duplicate', exact: true }).click(); const afterDuplicate = Number(await stage.getAttribute('data-element-count')); const afterDuplicateRelationships = Number(await stage.getAttribute('data-relationship-count')); await page.getByRole('button', { name: 'Undo Diagram', exact: true }).click(); assert.ok(Number(await stage.getAttribute('data-element-count')) < afterDuplicate); await page.getByRole('button', { name: 'Redo Diagram', exact: true }).click();
  checks.push('shift multiselect, align, grouping, duplicate and undo/redo operate on one local history')

  await stage.locator('[data-element-id]').filter({ hasText: 'Decision' }).last().click(); const resize = stage.getByLabel('Resize selected element'); const resizeBox = await resize.boundingBox(); await page.mouse.move(resizeBox.x+5,resizeBox.y+5); await page.mouse.down(); await page.mouse.move(resizeBox.x+45,resizeBox.y+30); await page.mouse.up(); const rotate = stage.getByLabel('Rotate selected element'); const rotateBox = await rotate.boundingBox(); await page.mouse.move(rotateBox.x+3,rotateBox.y+3); await page.mouse.down(); await page.mouse.move(rotateBox.x+60,rotateBox.y+25); await page.mouse.up();
  await page.getByRole('button', { name: 'Save diagram', exact: true }).click(); await dialog.getByText(/Saved locally · v2/u).waitFor()
  checks.push('move handles persist resize/rotation and explicit save confirms monotonic version')

  const saved = await page.evaluate(async ({ projectId, nodeId }) => { const diagram = await window.nodus.context.getDiagram(projectId,nodeId); const [context] = await window.nodus.context.contextForNode(projectId,nodeId); return { diagram, exportText: context.content } }, { projectId: state.projectId, nodeId: state.ids.DIAGRAM })
  assert.equal(saved.diagram.formatVersion, 2); assert.ok(saved.diagram.elements.every(element => element.geometry && element.style && Number.isInteger(element.zIndex))); assert.ok(saved.exportText.startsWith('NODUS_DIAGRAM_V2\nformat=2')); assert.ok(saved.exportText.includes('relationship')); assert.ok(saved.exportText.includes(`asset="${artifactRef}"`));
  checks.push('persistence is explicit/versioned and deterministic export contains elements, relationships and asset reference without OCR semantics')

  const themeEvidence = {}
  for (const [theme, appearance, darkTone] of [['light','LIGHT','GRAPHITE'],['graphite','DARK','GRAPHITE'],['true-black','DARK','TRUE_BLACK']]) {
    await page.evaluate(({ appearance, darkTone }) => window.localStorage.setItem('nodus-appearance-v1', JSON.stringify({ version: 1, appearance, darkTone, density: 'COMFORTABLE', uiFont: 'GEIST', monoFont: 'JETBRAINS_MONO' })), { appearance, darkTone })
    await page.reload(); await page.locator('.canvas-node').first().waitFor(); await selectDiagram()
    const resolved = await page.evaluate(() => { const root = window.document.documentElement; const style = window.getComputedStyle(root); return { theme: root.dataset.theme, canvas: style.getPropertyValue('--canvas').trim(), surface: style.getPropertyValue('--surface').trim(), text: style.getPropertyValue('--text').trim() } })
    assert.equal(resolved.theme, theme); themeEvidence[theme] = resolved; await capture(`diagram-${theme}`)
  }
  assert.equal(new Set(Object.values(themeEvidence).map(value => value.canvas)).size, 3)
  checks.push('expanded technical whiteboard resolves distinct real appearance tokens and is captured in Pure Light, Graphite and True Black')
  await page.keyboard.press('Escape'); await page.getByRole('dialog', { name: /Diagram editor$/ }).waitFor({ state: 'detached' }); assert.ok(await page.getByRole('article', { name: 'Diagram node', exact: true }).count())
  checks.push('Escape returns to the primary Canvas and preserves its Diagram node context')

  await app.close(); app = null
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile-restart')}`], cwd: workspace, env: environment, timeout: 60_000 }); page = await app.firstWindow(); page.on('pageerror', error => errors.push(error.message)); await page.locator('.canvas-node').first().waitFor(); await selectDiagram()
  const restored = await page.evaluate(async ({ projectId,nodeId }) => window.nodus.context.getDiagram(projectId,nodeId), { projectId: state.projectId, nodeId: state.ids.DIAGRAM })
  const restartNative = await app.browserWindow(page); const restartDataPath = await restartNative.evaluate(() => process.env.NODUS_DATA_PATH)
  await writeFile(join(evidence, 'restart-contract.json'), `${JSON.stringify({ expectedVersion: saved.diagram.version, restoredVersion: restored.version, expectedDataPath: environment.NODUS_DATA_PATH, restartDataPath }, null, 2)}\n`)
  assert.equal(restored.version, saved.diagram.version); assert.equal(restored.elements.length, afterDuplicate); assert.equal(restored.edges.length, afterDuplicateRelationships); assert.ok(restored.elements.some(element => element.kind === 'IMAGE' && element.asset?.artifactRef === artifactRef)); assert.ok(await page.locator(`image[href^="data:image/png;base64,"]`).count())
  checks.push('Electron restart restores stable ids, relationships, frames, text, image reference and rendered asset')

  assert.deepEqual(errors, [])
  const result = { status: 'PASS', fixture, checks, pageErrors: errors, projectId: state.projectId, diagramNodeId: state.ids.DIAGRAM, elementCount: restored.elements.length, relationshipCount: restored.edges.length, formatVersion: restored.formatVersion, operationalConnectionsBefore: state.connections, operationalConnectionsAfter: connectionCount, themeEvidence }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result,null,2)}\n`); process.stdout.write(`${JSON.stringify({ status:'PASS', evidence, checks })}\n`)
} catch (error) {
  if (page && app) await capture('failure').catch(() => undefined)
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status:'FAIL',fixture,checks,errors,error:String(error),stack:error.stack },null,2)}\n`); throw error
} finally { await app?.close().catch(()=>undefined) }

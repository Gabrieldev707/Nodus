/* global Buffer, process, window, document */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'
const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev4-connections-'))
const evidence = resolve(desktop, '../../docs/evidence/ev4', `connections-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
let app; let page; const checks = []; const errors = []
const electronEnvironment = { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }; delete electronEnvironment.ELECTRON_RUN_AS_NODE
const launch = async () => { app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: fixture, env: electronEnvironment, timeout: 60000 }); page = await app.firstWindow(); page.on('pageerror', error => errors.push(error.message)); await page.locator('.canvas-node').first().waitFor(); const win = await app.browserWindow(page); await win.evaluate(win => win.setSize(1600, 1000)) }
const snapshot = () => page.evaluate(async () => window.nodus.canvas.snapshot((await window.nodus.canvas.listProjects())[0].id))
const node = type => page.locator('.react-flow__node-nodus').filter({ has: page.getByRole('article', { name: `${type} node`, exact: true }) }).first()
const close = async () => { const button = page.getByRole('button', { name: 'Close inspector', exact: true }); if (await button.count()) await button.click() }
const capture = async name => { const win = await app.browserWindow(page); await writeFile(join(evidence, `${name}.png`), Buffer.from(await win.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64')), 'base64')) }
const empty = async () => { const point = await page.locator('.react-flow__pane').evaluate(el => { const b = el.getBoundingClientRect(); for (let y = b.bottom - 140; y > b.top + 200; y -= 30) for (let x = b.left + 140; x < b.right - 100; x += 30) if (document.elementFromPoint(x, y)?.classList.contains('react-flow__pane')) return { x, y }; return null }); assert.ok(point); return point }
try {
  await launch(); await page.getByRole('button', { name: 'Edit', exact: true }).click(); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  const baseline = await snapshot(); const ids = Object.fromEntries(baseline.nodes.map(node => [node.type, node.id])); let count = baseline.connections.length
  await page.getByRole('button', { name: 'Connect', exact: true }).click(); await node('Note').click()
  assert.ok(await page.locator('.is-connect-target').count() > 0); await capture('compatible-targets')
  await node('Terminal').click(); await page.waitForFunction(count => document.querySelectorAll('.react-flow__edge').length === count, ++count)
  checks.push('Connect tool creates persisted directed edge and highlights eligible targets')
  await node('Browser').click({ button: 'right' }); await page.getByRole('button', { name: 'Connect from this node', exact: true }).click(); await node('Conversation').click(); await page.waitForFunction(count => document.querySelectorAll('.react-flow__edge').length === count, ++count)
  checks.push('native context menu creates connection')
  await node('Files').click(); await page.getByRole('combobox', { name: 'Connection destination', exact: true }).selectOption(ids.NOTE); await page.getByRole('button', { name: 'Connect destination', exact: true }).click(); await page.waitForFunction(count => document.querySelectorAll('.react-flow__edge').length === count, ++count); await page.getByRole('button', { name: 'Handoff Preview', exact: true }).waitFor(); await close()
  checks.push('Inspector creates a saved connection without automatic dispatch and exposes its Handoff Preview immediately')
  const source = await node('Diagram').locator('.canvas-handle--source').boundingBox(); const target = await node('Terminal').locator('.canvas-handle--target').boundingBox(); assert.ok(source && target)
  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2); await page.mouse.down(); await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 16 }); await page.mouse.up(); await page.waitForFunction(count => document.querySelectorAll('.react-flow__edge').length === count, ++count)
  checks.push('real handle drag saves compatible edge')
  await page.getByRole('button', { name: 'Connect', exact: true }).click(); await node('Terminal').click(); const point = await empty(); await page.mouse.click(point.x, point.y); await page.getByRole('dialog', { name: 'Choose connection destination', exact: true }).waitFor(); await page.getByRole('button', { name: 'Create and connect', exact: true }).click(); await page.waitForFunction(count => document.querySelectorAll('.react-flow__edge').length === count, ++count)
  assert.equal((await snapshot()).nodes.length, 7); checks.push('empty Canvas destination flow creates and connects real persisted node')
  await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click(); await node('Note').click(); await page.getByRole('textbox', { name: 'Note Markdown', exact: true }).fill('EV4 immutable preview content'); await page.getByRole('button', { name: 'Save note', exact: true }).click(); await page.getByRole('button', { name: 'Inspect outgoing connection to Terminal', exact: true }).click()
  await page.getByRole('combobox', { name: 'Connection routing', exact: true }).selectOption('STRAIGHT'); await page.getByRole('button', { name: 'Save connection', exact: true }).click(); await page.getByText('Connection saved locally.', { exact: true }).waitFor()
  let edge = (await snapshot()).connections.find(edge => edge.sourceNodeId === ids.NOTE && edge.targetNodeId === ids.TERMINAL); assert.equal(edge.contextPolicy.routing, 'STRAIGHT')
  await page.getByRole('combobox', { name: 'Connection routing', exact: true }).selectOption('STEP'); await page.getByRole('checkbox', { name: 'File content', exact: true }).uncheck(); await page.getByRole('button', { name: 'Save connection', exact: true }).click(); await page.getByText('Connection saved locally.', { exact: true }).waitFor(); await capture('connection-policy-step')
  await page.locator('.canvas-workspace').focus(); await page.keyboard.press('Control+i'); await page.locator('.canvas-inspector').waitFor({ state: 'detached' }); await page.locator('.canvas-workspace').focus(); await page.keyboard.press('Control+i'); await page.locator('.canvas-inspector').waitFor(); await page.getByRole('combobox', { name: 'Connection routing', exact: true }).waitFor()
  await page.getByRole('button', { name: 'Open source and Handoff Preview', exact: true }).click(); await page.getByRole('textbox', { name: 'Handoff instruction', exact: true }).fill('Review saved context'); await page.getByRole('button', { name: 'Handoff Preview', exact: true }).click(); const preview = page.getByRole('dialog', { name: 'Handoff Preview', exact: true }); await preview.waitFor(); assert.ok((await preview.innerText()).includes('estimatedTokens')); await capture('handoff-preview')
  await page.getByRole('button', { name: 'Edit Context', exact: true }).click(); assert.equal(await preview.count(), 0); await page.getByRole('button', { name: 'Handoff Preview', exact: true }).click(); await preview.waitFor(); await preview.getByRole('button', { name: 'Create local Handoff', exact: true }).click(); const receipt = page.getByText(/Local snapshot ready/); await receipt.waitFor()
  edge = (await snapshot()).connections.find(item => item.id === edge.id); assert.equal(edge.state, 'HANDOFF'); assert.ok(edge.lastHandoffId); await page.locator(`.react-flow__edge[data-id="${edge.id}"] .semantic-edge--handoff`).waitFor()
  const lastHandoffId = edge.lastHandoffId
  checks.push('routing and eligibility saved; connection Ctrl+I; real Handoff Preview/Edit Context/explicit local confirmation updates the live edge')
  await close(); await app.close(); app = null; await launch()
  const restarted = await snapshot(); edge = restarted.connections.find(item => item.id === edge.id); assert.equal(edge.contextPolicy.routing, 'STEP'); assert.equal(edge.contextPolicy.eligibleContextTypes.includes('FILE'), false); assert.equal(edge.state, 'HANDOFF'); assert.equal(edge.lastHandoffId, lastHandoffId); assert.equal(restarted.connections.length, count)
  checks.push('restart restores exact route, policy, Handoff linkage/state and all created connections')
  assert.deepEqual(errors, []); await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'PASS', fixture, checks, errors }, null, 2)); process.stdout.write(JSON.stringify({ status: 'PASS', evidence, checks }) + '\n')
} catch (error) { if (page && app) await capture('failure').catch(() => undefined); await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'FAIL', fixture, checks, errors, error: String(error), stack: error.stack }, null, 2)); throw error }
finally { if (app) await app.close() }

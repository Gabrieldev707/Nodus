/* global Buffer, process, window, document, setTimeout */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'
const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev3-runtime-'))
const evidence = resolve(desktop, '../../docs/evidence/ev3', `runtime-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
const checks = []; const errors = []; let app; let page; let db
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const counts = () => page.evaluate(() => ({ surface: document.querySelector('.canvas-flow-surface')?.getAttribute('data-render-count'), nodes: [...document.querySelectorAll('.canvas-node')].map(node => [node.getAttribute('aria-label'), node.getAttribute('data-render-count')]), edges: [...document.querySelectorAll('.semantic-edge')].map(node => node.getAttribute('data-render-count')) }))
const saved = async () => { await page.keyboard.press('Control+s'); await page.waitForFunction(() => document.querySelector('.canvas-save-status')?.textContent === 'Saved locally'); assert.equal(await page.locator('.canvas-error').count(), 0) }
try {
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: fixture, env: { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_EV3_PTY_NODE: process.execPath, NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }, timeout: 60000 })
  page = await app.firstWindow(); page.on('pageerror', error => errors.push(error.message))
  await page.getByRole('article', { name: 'Terminal node', exact: true }).waitFor()
  db = new DatabaseSync(join(fixture, 'nodus.sqlite'), { readOnly: true })
  const terminal = db.prepare('SELECT * FROM terminal_sessions WHERE node_id IS NOT NULL ORDER BY created_at DESC LIMIT 1').get()
  assert.ok(terminal?.process_id); assert.ok(terminal.log_path)
  const runtime = () => page.evaluate(async projectId => window.nodus.canvasStructure.runtime(projectId), terminal.project_id)
  const documentSnapshot = () => page.evaluate(async projectId => window.nodus.canvasStructure.snapshot(projectId), terminal.project_id)
  await page.waitForFunction(() => document.querySelector('[aria-label="Terminal node"] footer')?.textContent.includes('active'))
  await sleep(1100)
  const before = await counts(); const outputBefore = await readFile(terminal.log_path, 'utf8')
  await sleep(2200)
  const after = await counts(); const outputAfter = await readFile(terminal.log_path, 'utf8')
  assert.ok(outputAfter.length > outputBefore.length); assert.ok(outputAfter.includes('NODUS_EV3_PTY_TICK'))
  assert.deepEqual(after, before)
  checks.push({ name: 'real local PTY output does not rerender Canvas, unrelated nodes or edges', before, after, syntheticBytesAdded: outputAfter.length - outputBefore.length, pid: terminal.process_id })
  await page.getByRole('button', { name: 'Usage', exact: true }).click()
  const sample = page.locator('.usage-footnote').filter({ hasText: /^Sampled / }); await sample.waitFor()
  const firstSample = await sample.textContent(); const usageBefore = await counts()
  await page.waitForFunction(previous => [...document.querySelectorAll('.usage-footnote')].some(el => el.textContent.startsWith('Sampled ') && el.textContent !== previous), firstSample, { timeout: 15000 })
  const usageAfter = await counts(); assert.deepEqual(usageAfter, usageBefore)
  checks.push({ name: 'real Usage refresh leaves mounted hidden Canvas unchanged', before: usageBefore, after: usageAfter, firstSample, nextSample: await sample.textContent() })
  await page.getByRole('button', { name: 'Back to Canvas', exact: true }).click()
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  const selectTerminal = async () => { await page.getByRole('article', { name: 'Terminal node', exact: true }).click(); await page.getByRole('button', { name: 'Remove selected visual items', exact: true }).click(); await page.getByRole('dialog', { name: 'Remove nodes with active processes', exact: true }).waitFor() }
  await selectTerminal(); await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  assert.ok((await documentSnapshot()).structure.nodes.some(node => node.id === terminal.node_id)); assert.ok((await runtime()).some(item => item.nodeId === terminal.node_id && item.status === 'ACTIVE'))
  await selectTerminal(); await page.getByRole('button', { name: 'Keep process running', exact: true }).click(); await saved()
  assert.equal((await documentSnapshot()).structure.nodes.some(node => node.id === terminal.node_id), false)
  assert.ok((await runtime()).some(item => item.nodeId === terminal.node_id && item.status === 'ACTIVE'))
  const hiddenOutput = await readFile(terminal.log_path, 'utf8'); await sleep(500); assert.ok((await readFile(terminal.log_path, 'utf8')).length > hiddenOutput.length)
  await page.getByRole('button', { name: 'Undo structure', exact: true }).click(); await saved()
  assert.ok((await documentSnapshot()).structure.nodes.some(node => node.id === terminal.node_id))
  assert.equal(db.prepare('SELECT count(*) as count FROM terminal_sessions').get().count, 1)
  assert.equal(db.prepare('SELECT process_id FROM terminal_sessions WHERE id = ?').get(terminal.id).process_id, terminal.process_id)
  await selectTerminal(); await page.getByRole('button', { name: 'Stop process and remove', exact: true }).click()
  await page.getByRole('dialog', { name: 'Remove nodes with active processes', exact: true }).waitFor({ state: 'detached' }); await saved()
  assert.equal((await documentSnapshot()).structure.nodes.some(node => node.id === terminal.node_id), false)
  assert.ok((await runtime()).some(item => item.nodeId === terminal.node_id && item.status === 'STOPPED'))
  await page.getByRole('button', { name: 'Undo structure', exact: true }).click(); await saved()
  assert.ok((await documentSnapshot()).structure.nodes.some(node => node.id === terminal.node_id))
  assert.equal(db.prepare('SELECT count(*) as count FROM terminal_sessions').get().count, 1)
  assert.ok((await runtime()).some(item => item.nodeId === terminal.node_id && item.status === 'STOPPED'))
  checks.push({ name: 'Cancel retains; Keep removes visual only while same PID outputs; Undo never respawns; explicit Stop exits then removes; Undo restores STOPPED', terminalId: terminal.id, nodeId: terminal.node_id })
  const win = await app.browserWindow(page); await writeFile(join(evidence, 'stopped-restored.png'), Buffer.from(await win.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64')), 'base64'))
  assert.deepEqual(errors, [])
  await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'PASS', fixture, checks, errors }, null, 2)); process.stdout.write(JSON.stringify({ status: 'PASS', evidence, checks }) + '\n')
} catch (error) {
  await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'FAIL', fixture, checks, errors, error: String(error), stack: error.stack }, null, 2)); throw error
} finally { db?.close(); if (app) await app.close() }

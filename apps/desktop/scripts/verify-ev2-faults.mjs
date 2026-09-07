/* global process, window, document, setTimeout */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = await mkdtemp(join(tmpdir(), 'nodus-ev2-faults-'))
const evidence = resolve(desktop, '../../docs/evidence/ev2', `faults-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
const launch = () => electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(root, 'profile')}`], cwd: root, env: { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(root, 'state.sqlite') } })
let app = await launch(); let db
const checks = []
try {
  let page = await app.firstWindow(); await page.locator('.react-flow__node').first().waitFor()
  const state = await page.evaluate(() => window.nodus.navigation.snapshot())
  const sessionId = state.preferences.activeSessionId
  const projectId = state.projects[0].id
  const canvas = await page.evaluate(id => window.nodus.canvas.snapshot(id), projectId)
  const note = canvas.nodes.find(n => n.type === 'NOTE'); const diagram = canvas.nodes.find(n => n.type === 'DIAGRAM')
  const now = new Date().toISOString()
  // Simulated delayed provider-independent IPC result; tests renderer coordination,
  // not canonical Note storage (covered separately by Core tests).
  await app.evaluate(({ ipcMain }, base) => {
    ipcMain.removeHandler('nodus:context:save-note')
    ipcMain.handle('nodus:context:save-note', async (_event, input) => { await new Promise(done => setTimeout(done, 800)); return { ...base, markdown: input.markdown, version: 1 } })
  }, { id: randomUUID(), projectId, nodeId: note.id, markdown: '', version: 1, createdAt: now, updatedAt: now })
  await page.locator('.react-flow__node').filter({ has: page.getByText('Note', { exact: true }) }).click()
  await page.locator('.note-editor').fill('Submitted draft')
  await page.getByRole('button', { name: 'Save note', exact: true }).click()
  await page.locator('.note-editor').fill('Edit during delayed save')
  await page.getByRole('button', { name: 'New work session', exact: true }).click()
  await page.waitForFunction(() => document.querySelector('.navigation-content')?.inert === false)
  assert.notEqual((await page.evaluate(() => window.nodus.navigation.snapshot())).preferences.activeSessionId, sessionId)
  db = new DatabaseSync(join(root, 'state.sqlite'))
  const get = id => JSON.parse(db.prepare('SELECT visual FROM work_sessions WHERE id = ?').get(id).visual)
  assert.equal(get(sessionId).noteDrafts[note.id].markdown, 'Edit during delayed save')
  assert.equal(get(sessionId).noteDrafts[note.id].baseVersion, 1)
  const second = (await page.evaluate(() => window.nodus.navigation.snapshot())).preferences.activeSessionId
  assert.deepEqual(get(second).noteDrafts, {})
  checks.push('delayed Save Note response drained before switch; latest edit retained in origin; new Session uncontaminated')
  await app.close(); app = await launch(); page = await app.firstWindow(); await page.locator('.react-flow__node').first().waitFor()
  await page.evaluate(({ projectId, nodeId }) => window.nodus.context.saveDiagram({ projectId, nodeId, title: 'Canonical diagram', elements: [], edges: [], expectedVersion: null }), { projectId, nodeId: diagram.id })
  await app.evaluate(({ ipcMain }) => { ipcMain.removeHandler('nodus:context:get-diagram'); ipcMain.handle('nodus:context:get-diagram', () => { throw new Error('EV2 simulated read failure') }) })
  for (const priorDraft of [false, true]) {
    const visual = { viewport: null, selectedNodeId: diagram.id, noteDrafts: {}, diagramDrafts: priorDraft ? { [diagram.id]: { title: 'Preserved draft', elements: [], edges: [], baseVersion: 0 } } : {} }
    db.prepare('UPDATE work_sessions SET visual = ?, version = version + 1 WHERE id = ?').run(JSON.stringify(visual), second)
    await page.reload(); await page.getByText('Stored drafts are preserved.', { exact: false }).waitFor()
    assert.equal(await page.getByRole('button', { name: 'Save diagram', exact: true }).count(), 0)
    assert.equal(await page.locator('.context-inspector input').count(), 0)
    await page.keyboard.press('Control+s')
    assert.deepEqual(get(second).diagramDrafts, visual.diagramDrafts)
  }
  checks.push('failed Diagram read neither poisons canonical content nor overwrites existing draft; editor unavailable until successful read')
  await app.evaluate(({ ipcMain }) => { ipcMain.removeHandler('nodus:navigation'); ipcMain.handle('nodus:navigation', () => { throw new Error('EV2 simulated initialization failure') }) })
  await page.reload(); await page.getByRole('alert').filter({ hasText: 'Navigation could not be loaded' }).waitFor()
  const closing = Date.now(); await app.close(); app = null
  assert.ok(Date.now() - closing < 10000)
  checks.push('failed initial navigation without local drafts still permits normal close')
  await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'PASS', root, checks, boundary: 'Real Electron and SQLite; explicit synthetic IPC latency/read/init failures; no external requests.' }, null, 2))
  process.stdout.write(JSON.stringify({ status: 'PASS', evidence, checks }) + '\n')
} catch (error) {
  await writeFile(join(evidence, 'failure.json'), JSON.stringify({ status: 'FAIL', root, checks, error: String(error) }, null, 2)); throw error
} finally { db?.close(); await app?.close() }

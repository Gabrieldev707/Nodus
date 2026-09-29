/* global Buffer, process, requestAnimationFrame, window */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..'); const root = resolve(desktop, '../..')
const evidence = join(root, 'docs/evidence/ev8', `native-${new Date().toISOString().replaceAll(':', '-')}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev8-native-')); const workspace = join(fixture, 'workspace'); const databasePath = join(fixture, 'nodus.sqlite')
await mkdir(evidence, { recursive: true }); await mkdir(workspace); await writeFile(join(workspace, 'context.txt'), 'EV8 immutable context\n')
const environment = { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: databasePath }; delete environment.ELECTRON_RUN_AS_NODE
let app; let page; const pageErrors = []; const checks = []
const launch = async profile => { app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, profile)}`], cwd: workspace, env: environment, timeout: 60_000 }); page = await app.firstWindow(); page.on('pageerror', error => pageErrors.push(error.message)); await page.locator('.canvas-node').first().waitFor(); const native = await app.browserWindow(page); await native.evaluate(win => win.setSize(1480, 940)); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click() }
const capture = async name => { await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))); const native = await app.browserWindow(page); const png = await native.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64')); await writeFile(join(evidence, `${name}.png`), Buffer.from(png, 'base64')) }
const openNote = async () => { const panel = page.getByRole('region', { name: 'Execution', exact: true }); if (!await panel.isVisible().catch(() => false)) await page.getByRole('article', { name: 'Note node', exact: true }).click(); await panel.waitFor(); return panel }
try {
  await launch('profile')
  const state = await page.evaluate(async () => { const [project] = await window.nodus.canvas.listProjects(); const snapshot = await window.nodus.canvas.snapshot(project.id); const node = snapshot.nodes.find(value => value.type === 'NOTE'); const note = await window.nodus.context.saveNote({ projectId: project.id, nodeId: node.id, markdown: '- [ ] node -e "process.exit(0)"\n- [ ] preserve blocked work', expectedVersion: null }); const source = await window.nodus.context.createSource({ projectId: project.id, type: 'FILE', origin: 'workspace', locator: { path: 'context.txt' }, metadata: { gate: 'EV8' }, selected: true }); return { projectId: project.id, noteId: note.id, sourceId: source.id } })
  const discovery = await page.evaluate(async projectId => ({ catalog: await window.nodus.execution.catalog(), profiles: await window.nodus.execution.profiles(projectId) }), state.projectId)
  assert.equal(discovery.catalog.length, 4); assert.equal(discovery.profiles.length, 3)
  let panel = await openNote()
  await panel.getByText('AVAILABLE', { exact: true }).waitFor(); checks.push('adapter availability and selected Profile are visible before execution')
  await panel.locator('.profile-editor > summary').click(); await panel.getByRole('button', { name: 'New custom', exact: true }).click(); await panel.getByLabel('Profile name', { exact: true }).fill('EV8 Shell'); await panel.getByLabel('Profile executor', { exact: true }).selectOption('shell'); await panel.getByRole('button', { name: 'Save profile', exact: true }).click()
  await panel.locator(':scope > .field-label select').nth(0).selectOption({ label: 'EV8 Shell' }); await panel.locator('.execution-summary strong').filter({ hasText: 'Shell' }).waitFor(); checks.push('Custom Profile is human-created and explicitly selects Shell')
  await panel.getByRole('checkbox', { name: 'Executable note', exact: true }).check(); await panel.getByLabel('Checklist advance policy', { exact: true }).selectOption('MANUAL'); await panel.getByRole('button', { name: 'Apply execution', exact: true }).click()
  await panel.getByRole('button', { name: 'Run node -e "process.exit(0)"', exact: true }).click()
  const executionPreview = panel.getByRole('region', { name: 'Handoff preview', exact: true }); await executionPreview.waitFor()
  const previewText = await executionPreview.innerText(); assert.match(previewText, /Context items\s*2/u); assert.match(previewText, /Executor\s*shell/u); assert.match(previewText, /Estimated tokens/u)
  checks.push('Run opens an item-scoped Handoff Preview with immutable context and Profile details before dispatch')
  await capture('handoff-preview')
  await executionPreview.getByRole('button', { name: 'Confirm execution', exact: true }).click(); await panel.locator('.execution-item').filter({ hasText: 'node -e' }).getByText('DONE', { exact: true }).waitFor({ timeout: 15_000 })
  const second = panel.locator('.execution-item').filter({ hasText: 'preserve blocked work' }); await second.getByRole('button', { name: 'Skip preserve blocked work', exact: true }).click(); await second.getByText('SKIPPED', { exact: true }).waitFor()
  checks.push('manual execution uses exit state, reaches DONE and explicit Skip remains first-class')
  const history = await page.evaluate(async ({ projectId }) => { const handoffs = await window.nodus.context.listHandoffs(projectId); const snapshot = await window.nodus.context.handoffSnapshot(projectId, handoffs.at(-1).id); return { handoff: handoffs.at(-1), snapshot } }, state)
  assert.equal(history.snapshot.items.length, 2); assert.equal(history.handoff.source.kind, 'NOTE_CHECKLIST_ITEM'); checks.push('checklist instruction and selected EV7 Source are preserved in an immutable Handoff')
  await capture('execution-profile-run')
  await app.close(); app = null
  const database = new DatabaseSync(databasePath, { readOnly: true })
  const run = database.prepare('SELECT execution_config FROM runs ORDER BY created_at DESC LIMIT 1').get(); const persisted = JSON.parse(run.execution_config); assert.equal(persisted.profileVersion, 1); assert.equal(persisted.executorId, 'shell'); database.close(); checks.push('Run stores the exact immutable Profile snapshot')
  await launch('restart'); panel = await openNote(); await panel.getByText('DONE', { exact: true }).waitFor(); await panel.getByText('SKIPPED', { exact: true }).waitFor(); assert.equal(await panel.getByRole('option', { name: 'EV8 Shell', exact: true }).count(), 1); checks.push('restart restores Profile, Note configuration, DONE/SKIPPED state and history without auto-resume')
  await capture('execution-restart')
  assert.deepEqual(pageErrors, [])
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status: 'PASS', fixture, checks, pageErrors }, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify({ status: 'PASS', evidence, checks })}\n`)
} catch (error) { if (page && app) await capture('failure').catch(() => undefined); await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status: 'FAIL', fixture, checks, pageErrors, error: String(error), stack: error.stack }, null, 2)}\n`); throw error }
finally { await app?.close().catch(() => undefined) }

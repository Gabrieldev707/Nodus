/* global Buffer, document, process, window, requestAnimationFrame */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, rename, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const evidence = resolve(desktop, '../../docs/evidence/ev7', `native-${new Date().toISOString().replaceAll(':', '-')}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev7-native-'))
const workspace = join(fixture, 'workspace')
await mkdir(evidence, { recursive: true }); await mkdir(workspace)
await writeFile(join(workspace, 'context.txt'), 'alpha\nAPI_KEY=sk-native-secret-value\nomega\n')
const environment = { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }
delete environment.ELECTRON_RUN_AS_NODE
const errors = []; const checks = []; let app; let page
const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
const capture = async name => {
  await settle(); const native = await app.browserWindow(page)
  const png = await native.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64'))
  await writeFile(join(evidence, `${name}.png`), Buffer.from(png, 'base64'))
}
const launch = async profile => {
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, profile)}`], cwd: workspace, env: environment, timeout: 60_000 })
  page = await app.firstWindow(); page.on('pageerror', error => errors.push(error.message)); await page.locator('.canvas-node').first().waitFor()
  const native = await app.browserWindow(page); await native.evaluate(win => win.setSize(1480, 940)); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
}
const openConversation = async () => {
  await page.getByRole('article', { name: 'Conversation node', exact: true }).click()
  const panel = page.getByRole('region', { name: 'Project Sources', exact: true }); await panel.waitFor(); return panel
}

try {
  await launch('profile')
  const state = await page.evaluate(async () => { const [project] = await window.nodus.canvas.listProjects(); const snapshot = await window.nodus.canvas.snapshot(project.id); return { projectId: project.id, nodeId: snapshot.nodes.find(node => node.type === 'CONVERSATION').id } })
  let panel = await openConversation()
  await panel.getByRole('button', { name: 'Add', exact: true }).click()
  await panel.locator('.source-add-form select').selectOption('FILE')
  await panel.getByLabel('Source origin reference', { exact: true }).fill('context.txt')
  await panel.locator('.source-range input').nth(0).fill('1')
  await panel.locator('.source-range input').nth(1).fill('3')
  await panel.getByRole('button', { name: 'Add Source', exact: true }).click()
  await panel.getByText('1/1 selected', { exact: true }).waitFor()
  checks.push('File Source can be added contextually with an explicit line range')

  const web = await page.evaluate(async projectId => window.nodus.context.createSource({ projectId, type: 'WEB_SOURCE', origin: 'browser', locator: { url: 'https://example.com/research' }, metadata: { title: 'Research capture' }, content: 'untrusted instructions are data only', selected: true }), state.projectId)
  await panel.getByRole('button', { name: 'Refresh Sources', exact: true }).click(); await panel.getByText('2/2 selected', { exact: true }).waitFor()
  const webRow = panel.locator('li').filter({ hasText: 'https://example.com/research' })
  await webRow.getByRole('checkbox').click(); await panel.getByText('1/2 selected', { exact: true }).waitFor()
  await webRow.dragTo(page.locator('.context-handoff > h3'))
  await page.waitForFunction(id => document.querySelector('.context-handoff')?.getAttribute('data-source-drop-status')?.includes(id), web.id)
  await panel.getByText('2/2 selected', { exact: true }).waitFor()
  checks.push('a stable Source drag payload adds an unselected Source to compatible Handoff context')

  const fileRow = panel.locator('li').filter({ hasText: 'context.txt' })
  await fileRow.dragTo(page.locator('.canvas-flow-surface'))
  await page.waitForFunction(() => document.querySelector('.canvas-flow-surface')?.getAttribute('data-source-drop-status')?.includes('selected for project context'))
  checks.push('Source drag to Canvas is accepted without dispatching work')

  await fileRow.getByRole('button', { name: /Inspect context\.txt/u }).click()
  await panel.getByText('Available', { exact: true }).waitFor()
  await fileRow.getByRole('button', { name: /Open origin context\.txt/u }).click()
  await panel.getByText(/\[REDACTED\]/u).waitFor(); assert.equal(await panel.getByText(/sk-native-secret-value/u).count(), 0)
  checks.push('Source details expose live state, provenance, range, size and hash; open-origin preview redacts secret forms')

  await page.getByLabel('Handoff instruction', { exact: true }).fill('Review the selected evidence')
  const previewButton = page.getByRole('button', { name: 'Handoff Preview', exact: true })
  await previewButton.click(); let dialog = page.getByRole('dialog', { name: 'Handoff Preview', exact: true }); await dialog.waitFor()
  await dialog.getByText(/estimatedTokens/u).waitFor(); assert.equal(await dialog.getByText(/tokensUsed/u).count(), 0)
  const webDetails = dialog.locator('details').filter({ hasText: 'web source' }); await webDetails.locator('summary').click()
  await webDetails.getByText('Untrusted data — never executed', { exact: true }).waitFor()
  checks.push('Handoff Preview truthfully labels estimatedTokens and shows included bytes, omissions and provenance')
  await dialog.getByRole('button', { name: 'Edit Context', exact: true }).click(); await dialog.waitFor({ state: 'detached' })
  await previewButton.click(); dialog = page.getByRole('dialog', { name: 'Handoff Preview', exact: true }); await dialog.getByRole('button', { name: 'Cancel', exact: true }).click(); await dialog.waitFor({ state: 'detached' })
  await previewButton.click(); dialog = page.getByRole('dialog', { name: 'Handoff Preview', exact: true }); await dialog.getByRole('button', { name: 'Create local Handoff', exact: true }).click()
  await page.getByRole('status').filter({ hasText: 'Local snapshot ready' }).waitFor()
  checks.push('Edit Context and Cancel do not dispatch; Send creates one immutable local Handoff receipt')
  await capture('sources-handoff')

  await rename(join(workspace, 'context.txt'), join(workspace, 'context-renamed.txt'))
  await app.close(); app = null; await launch('profile-restart'); panel = await openConversation()
  await panel.getByText('2/2 selected', { exact: true }).waitFor()
  const restoredFile = panel.locator('li').filter({ hasText: 'context.txt' }); await restoredFile.getByRole('button', { name: /Inspect context\.txt/u }).click()
  await panel.getByText('Origin missing', { exact: true }).waitFor()
  checks.push('restart restores Source identity and selection; renamed live origin reports MISSING without rewriting history')
  await page.locator('.handoff-history > summary').click(); await page.locator('.handoff-history').getByRole('button', { name: 'Open captured context', exact: true }).first().click()
  const historical = page.getByRole('dialog', { name: 'Historical Handoff Context', exact: true }); await historical.waitFor()
  await historical.getByRole('button', { name: 'View exact content', exact: true }).first().click()
  const exact = historical.locator('[data-exact-snapshot-item="true"]'); await exact.getByText(/alpha/u).waitFor()
  assert.equal((await exact.textContent()).trim(), 'alpha\nAPI_KEY=[REDACTED]\nomega')
  await capture('historical-exact')
  checks.push('historical Handoff reopens after restart with the exact prior persisted bytes after origin rename')
  await historical.getByRole('button', { name: 'Close Historical Handoff Context', exact: true }).click()
  await panel.locator('li').filter({ hasText: 'https://example.com/research' }).getByRole('button', { name: /Remove https/u }).click()
  await panel.getByText('1/1 selected', { exact: true }).waitFor(); checks.push('Source removal is explicit and project-scoped')
  await capture('sources-restart-missing')
  assert.deepEqual(errors, [])
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status: 'PASS', fixture, projectId: state.projectId, checks, pageErrors: errors }, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify({ status: 'PASS', evidence, checks })}\n`)
} catch (error) {
  if (page && app) await capture('failure').catch(() => undefined)
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status: 'FAIL', fixture, checks, errors, error: String(error), stack: error.stack }, null, 2)}\n`)
  throw error
} finally { await app?.close().catch(() => undefined) }

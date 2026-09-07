/* global Buffer, document, process, window */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { _electron as electron } from 'playwright'

const appDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const evidence = resolve(appDirectory, '../../docs/evidence')
const temporary = await mkdtemp(join(tmpdir(), 'nodus-gate7-ui-'))
const workspace = join(temporary, 'workspace')
await mkdir(workspace)
await mkdir(evidence, { recursive: true })
await writeFile(join(workspace, 'context.txt'), 'Nodus Gate 7 selected file\n')
execFileSync('git', ['init'], { cwd: workspace, stdio: 'ignore', windowsHide: true })
const launch = () => electron.launch({
  executablePath: join(appDirectory, 'node_modules/electron/dist/electron.exe'),
  args: [appDirectory, `--user-data-dir=${join(temporary, 'profile')}`], cwd: workspace,
  env: { ...process.env, NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(temporary, 'nodus.sqlite') },
  timeout: 60_000,
})
let application = await launch()
const errors = []
async function firstPage() {
  const page = await application.firstWindow()
  page.on('pageerror', (error) => errors.push(error.message))
  await page.locator('.react-flow__node').first().waitFor()
  await page.waitForFunction(() => document.querySelector('.react-flow__viewport')?.getAttribute('style')?.includes('scale('))
  return page
}
async function capture(page, filename) {
  await page.locator('.context-inspector').evaluate((element) => { element.scrollTop = 0 })
  await page.evaluate(() => new Promise((done) => window.requestAnimationFrame(() => window.requestAnimationFrame(done))))
  const data = await application.evaluate(async ({ BrowserWindow }) => (await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG().toString('base64'))
  await writeFile(join(evidence, filename), Buffer.from(data, 'base64'))
}
async function openInspector(page, id, type) {
  const close = page.getByRole('button', { name: 'Close inspector' })
  if (await close.count()) await close.click()
  await page.locator(`.react-flow__node[data-id="${id}"] .canvas-node__header`).click()
  return page.getByRole('complementary', { name: `${type} inspector` })
}
async function localHandoff(inspector, content) {
  await inspector.getByLabel('Handoff instruction').fill('Inspect this saved synthetic context')
  await inspector.getByRole('button', { name: 'Create local Handoff' }).click()
  await inspector.getByText('Local snapshot ready · 1 items').waitFor()
  await inspector.getByText('Inspect captured context').click()
  assert.ok((await inspector.locator('.handoff-receipt pre').innerText()).includes(content))
}
try {
  let page = await firstPage()
  const fixture = await page.evaluate(async () => {
    const [project] = await window.nodus.canvas.listProjects()
    const snapshot = await window.nodus.canvas.snapshot(project.id)
    const ids = Object.fromEntries(snapshot.nodes.map((node) => [node.type, node.id]))
    for (const type of ['FILES', 'NOTE', 'DIAGRAM']) {
      await window.nodus.canvas.createConnection({ projectId: project.id, sourceNodeId: ids[type], targetNodeId: ids.TERMINAL })
    }
    return { projectId: project.id, ids }
  })
  await page.reload()
  await page.locator('.react-flow__node').first().waitFor()
  const note = await openInspector(page, fixture.ids.NOTE, 'note')
  await note.getByLabel('Note Markdown').fill('# Delivery\n- [ ] Verify context\n- [ ] Review result')
  await note.getByRole('button', { name: 'Save note', exact: true }).click()
  await note.getByText('v1', { exact: true }).waitFor()
  await note.getByRole('button', { name: 'Verify context', exact: true }).click()
  await note.getByText('v2', { exact: true }).waitFor()
  assert.ok((await note.getByLabel('Note Markdown').inputValue()).includes('- [x] Verify context'))
  await localHandoff(note, '- [x] Verify context')
  await capture(page, 'gate7-note-dark.png')
  // An unsaved draft must not be overwritten by toggling the persisted checklist.
  await note.getByLabel('Note Markdown').fill('# Unsaved\n- [ ] Verify context')
  assert.equal(await note.getByRole('button', { name: 'Verify context', exact: true }).isDisabled(), true)

  const files = await openInspector(page, fixture.ids.FILES, 'files')
  // Selection is controlled by the persisted Core reply, not the native click state.
  await files.getByRole('checkbox').click()
  await files.getByText('1 selected', { exact: true }).waitFor()
  await files.getByText('untracked', { exact: true }).waitFor()
  await localHandoff(files, 'Nodus Gate 7 selected file')
  await capture(page, 'gate7-files-dark.png')

  const diagram = await openInspector(page, fixture.ids.DIAGRAM, 'diagram')
  await diagram.getByLabel('Title', { exact: true }).fill('Context to execution')
  await diagram.locator('.diagram-section').filter({ has: page.getByRole('heading', { name: 'Elements', exact: true }) }).getByRole('button', { name: 'Add', exact: true }).click({ clickCount: 1 })
  await diagram.getByLabel('n1 label', { exact: true }).waitFor()
  await diagram.locator('.diagram-section').filter({ has: page.getByRole('heading', { name: 'Elements', exact: true }) }).getByRole('button', { name: 'Add', exact: true }).click()
  await diagram.getByLabel('n2 label', { exact: true }).waitFor()
  await diagram.getByLabel('n1 label', { exact: true }).fill('Selected context')
  await diagram.getByLabel('n2 label', { exact: true }).fill('Local execution')
  await diagram.getByLabel('n2 kind', { exact: true }).selectOption('PROCESS')
  await diagram.locator('.diagram-section').filter({ has: page.getByRole('heading', { name: 'Connections', exact: true }) }).getByRole('button', { name: 'Add', exact: true }).click()
  await diagram.getByRole('button', { name: 'Save diagram', exact: true }).click()
  await diagram.getByText('v1', { exact: true }).waitFor()
  assert.ok((await diagram.locator('.diagram-export').innerText()).includes('edge e1 n1 -> n2'))
  await localHandoff(diagram, 'Selected context')
  await capture(page, 'gate7-diagram-dark.png')
  await page.getByTitle('Switch to Pure Light').click()
  await capture(page, 'gate7-diagram-light.png')
  await application.close()
  application = await launch()
  page = await firstPage()
  const restored = await page.evaluate(async ({ projectId, ids }) => ({
    note: await window.nodus.context.getNote(projectId, ids.NOTE),
    files: await window.nodus.context.filesSnapshot(projectId, ids.FILES),
    diagram: await window.nodus.context.getDiagram(projectId, ids.DIAGRAM),
  }), fixture)
  assert.equal(restored.note.version, 2)
  assert.ok(restored.note.markdown.includes('- [x] Verify context'))
  assert.equal(restored.files.find((file) => file.path === 'context.txt').selected, true)
  assert.equal(restored.diagram.edges.length, 1)
  assert.deepEqual(errors, [])
  const result = { status: 'PASS', localHandoffs: 3, externalDispatches: 0, restart: true, checklistDraftProtected: true, pageErrors: errors }
  await writeFile(join(evidence, 'gate7-ui-roundtrip.json'), `${JSON.stringify(result, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify(result)}\n`)
} catch (error) {
  const page = await application.firstWindow()
  process.stdout.write(`Inspector at failure: ${await page.locator('.context-inspector').innerText().catch(() => 'unavailable')}\n`)
  await capture(page, 'gate7-failure.png').catch(() => undefined)
  throw error
} finally {
  await application.close()
  // Keep this isolated synthetic fixture for inspectable evidence; never touch a user profile.
  process.stdout.write(`Synthetic fixture retained: ${temporary}\n`)
}

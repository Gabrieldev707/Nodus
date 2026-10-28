/* global window, process */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { _electron as electron } from 'playwright'

const desktop = resolve(import.meta.dirname, '..')
const repository = resolve(desktop, '../..')
const [argument] = process.argv.slice(2)
assert.match(argument ?? '', /^--run-id=ev14-c-native-[a-z0-9-]+$/)
assert.equal(process.argv.length, 3)
const runId = argument.slice('--run-id='.length)
const parent = join(repository, 'docs/evidence/ev14/c/native')
const output = join(parent, runId)
await mkdir(parent, { recursive: true })
await mkdir(output) // Reject duplicate identity and preserve all older evidence.
const fixture = join(output, 'fixture')
const workspace = join(fixture, 'workspace')
const databasePath = join(fixture, 'nodus.sqlite')
await mkdir(workspace, { recursive: true })
const original = 'EV14-C selected native Source.\n'
await writeFile(join(workspace, 'context.txt'), original)
const git = (...args) => execFileSync('git', args, { cwd: workspace, encoding: 'utf8' }).trim()
git('init')
git('config', 'user.email', 'ev14-c@example.invalid')
git('config', 'user.name', 'EV14-C fixture')
git('add', 'context.txt')
git('commit', '-m', 'isolated C10 input')
const baseline = git('rev-parse', 'HEAD')
const sourceCommit = execFileSync('git', ['rev-parse', 'HEAD'], {
  cwd: repository,
  encoding: 'utf8',
}).trim()
const sha256 = (data) => createHash('sha256').update(data).digest('hex')
const environment = {
  ...process.env,
  VITE_DEV_SERVER_URL: '',
  NODUS_SMOKE_TEST: '',
  NODUS_CANVAS_FIXTURE: '1',
  NODUS_DATA_PATH: databasePath,
}
delete environment.ELECTRON_RUN_AS_NODE
let app
let page
const checks = []
const pageErrors = []
const record = (name, actual) => checks.push({ name, status: 'PASS', actual })
try {
  app = await electron.launch({
    executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'),
    args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`],
    cwd: workspace,
    env: environment,
    timeout: 60_000,
  })
  page = await app.firstWindow()
  page.setDefaultTimeout(15_000)
  page.on('pageerror', (error) => pageErrors.push(error.message))
  await page.locator('.canvas-node').first().waitFor()
  const nativeWindow = await app.browserWindow(page)
  await nativeWindow.evaluate((win) => win.setSize(1480, 940))
  record('Actual Electron local fixture launch', { databasePath, workspace, sourceCommit })

  const setup = await page.evaluate(async () => {
    const [project] = await window.nodus.canvas.listProjects()
    const canvas = await window.nodus.canvas.snapshot(project.id)
    const node = canvas.nodes.find((item) => item.type === 'NOTE')
    const note = await window.nodus.context.saveNote({
      projectId: project.id,
      nodeId: node.id,
      markdown:
        "- [ ] node -e \"require('fs').writeFileSync('artifact.txt','EV14_C_OBSERVED_ARTIFACT\\n')\"",
      expectedVersion: null,
    })
    const source = await window.nodus.context.createSource({
      projectId: project.id,
      type: 'FILE',
      origin: 'workspace',
      locator: { path: 'context.txt' },
      metadata: { purpose: 'EV14_C_C10_NATIVE' },
      selected: true,
    })
    return { projectId: project.id, noteId: note.id, nodeId: node.id, sourceId: source.id }
  })
  record('Selected real workspace Source and saved Note', setup)

  await page.getByRole('article', { name: 'Note node', exact: true }).click()
  const panel = page.getByRole('region', { name: 'Execution', exact: true })
  await panel.waitFor()
  await panel.locator('.profile-editor > summary').click()
  await panel.getByRole('button', { name: 'New custom', exact: true }).click()
  await panel.getByLabel('Profile name', { exact: true }).fill('EV14-C Local Shell')
  await panel.getByLabel('Profile executor', { exact: true }).selectOption('shell')
  await panel.getByRole('button', { name: 'Save profile', exact: true }).click()
  await panel
    .locator(':scope > .field-label select')
    .nth(0)
    .selectOption({ label: 'EV14-C Local Shell' })
  await panel.getByRole('checkbox', { name: 'Executable note', exact: true }).check()
  await panel.getByLabel('Checklist advance policy', { exact: true }).selectOption('MANUAL')
  await panel.getByRole('button', { name: 'Apply execution', exact: true }).click()
  await panel.getByRole('button', { name: /Run node -e/ }).click()
  const preview = panel.getByRole('region', { name: 'Handoff preview', exact: true })
  await preview.waitFor()
  assert.match(await preview.innerText(), /Context items\s+2/u)
  assert.match(await preview.innerText(), /Executor\s+shell/u)
  assert.equal(git('status', '--porcelain'), '', 'No artifact before explicit confirmation')
  record('Source compilation and human Handoff preview before dispatch', {
    preview: await preview.innerText(),
  })
  await preview.getByRole('button', { name: 'Confirm execution', exact: true }).click()
  await panel
    .locator('.execution-item')
    .getByText('DONE', { exact: true })
    .waitFor({ timeout: 25_000 })
  const artifact = await readFile(join(workspace, 'artifact.txt'), 'utf8')
  assert.equal(artifact, 'EV14_C_OBSERVED_ARTIFACT\n')
  const status = git('status', '--porcelain', '--', 'artifact.txt')
  assert.match(status, /^\?\? artifact\.txt$/)
  record('Actual local-shell dispatch and observed Git artifact', {
    status,
    sha256: sha256(artifact),
  })

  const history = await page.evaluate(async ({ projectId }) => {
    const handoffs = await window.nodus.context.listHandoffs(projectId)
    const handoff = handoffs.at(-1)
    return { handoff, snapshot: await window.nodus.context.handoffSnapshot(projectId, handoff.id) }
  }, setup)
  assert(history.snapshot.items.some((item) => item.content === original))
  assert(history.handoff.id)
  record('Immutable native Handoff retains selected Source bytes', {
    handoffId: history.handoff.id,
    snapshotHash: history.snapshot.manifest?.serializationSha256,
    sourceSha256: sha256(original),
  })

  const result = await page.evaluate(async ({ projectId, noteId }) => {
    const item = (await window.nodus.execution.note(projectId, noteId)).items[0]
    return { item, detail: await window.nodus.execution.runDetail(projectId, item.runId) }
  }, setup)
  assert(result.item.runId)
  assert.equal(result.detail?.result?.status, 'COMPLETED')
  assert.equal(result.detail?.result?.exitCode, 0)
  record('Run Result from real shell exit', {
    runId: result.item.runId,
    exitCode: result.detail.result.exitCode,
  })

  const reuse = await page.evaluate(async ({ projectId }) => {
    const source = await window.nodus.context.createSource({
      projectId,
      type: 'FILE',
      origin: 'workspace',
      locator: { path: 'artifact.txt' },
      metadata: { purpose: 'EV14_C_REUSABLE_OUTPUT' },
      selected: true,
    })
    const compiled = await window.nodus.context.compileSources(projectId, [source.id])
    return { source, compiled }
  }, setup)
  assert(reuse.compiled.selections.some((item) => item.content === artifact))
  record('Observed output reused as real selected Source', {
    sourceId: reuse.source.id,
    artifactSha256: sha256(artifact),
  })
  assert.deepEqual(pageErrors, [])
  await writeFile(
    join(output, 'result.json'),
    `${JSON.stringify(
      {
        evidenceLane: 'NATIVE',
        evidencePurpose: 'EV14_C_C10_BOUNDED_LOCAL_SHELL',
        runId,
        sourceCommit,
        fixtureGitBaseline: baseline,
        status: 'PASS',
        checks,
        pageErrors,
      },
      null,
      2,
    )}\n`,
  )
  process.stdout.write(`${checks.length} native C10 checks PASS, 0 page errors\n`)
} catch (error) {
  await writeFile(
    join(output, 'result.json'),
    `${JSON.stringify(
      {
        evidenceLane: 'NATIVE',
        evidencePurpose: 'EV14_C_C10_BOUNDED_LOCAL_SHELL',
        runId,
        sourceCommit,
        fixtureGitBaseline: baseline,
        status: 'BLOCKED',
        checks,
        pageErrors,
        error: String(error),
        stack: error.stack,
      },
      null,
      2,
    )}\n`,
  )
  throw error
} finally {
  await app?.close().catch(() => undefined)
}

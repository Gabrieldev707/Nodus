/* global Buffer, performance, process, requestAnimationFrame, TextEncoder, window */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'
import { createWindowValidityObserver } from './benchmark-window-observer.mjs'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..'); const root = resolve(desktop, '../..')
const evidence = join(root, 'docs/evidence/ev7', `benchmark-${new Date().toISOString().replaceAll(':', '-')}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev7-perf-')); const workspace = join(fixture, 'workspace')
await mkdir(evidence, { recursive: true }); await mkdir(workspace); await mkdir(join(workspace, 'perf'))
for (let index = 0; index < 47; index++) await writeFile(join(workspace, 'perf', `small-${String(index).padStart(2, '0')}.txt`), `Selection ${index}: ${'context '.repeat(24)}`)
await writeFile(join(workspace, 'perf', 'large-context.txt'), 'L'.repeat(1_100_000))
const sha = value => createHash('sha256').update(value).digest('hex')
const sourceFiles = ['packages/domain/src/entities.ts','packages/domain/src/schemas.ts','packages/persistence/src/schema.ts','packages/orchestration/src/source-service.ts','packages/orchestration/src/handoff-service.ts','apps/desktop/src/context/SourcePanel.tsx','apps/desktop/src/context/ContextHandoff.tsx']
const sourceFingerprint = sha(Buffer.concat(await Promise.all(sourceFiles.map(file => readFile(join(root, file))))))
const rendererBundle = (await readdir(join(desktop, 'dist/assets'))).find(name => /^index-.*\.js$/u.test(name))
const preregistration = {
  seriesId: `EV7-CONTEXT-PERF-V1-${new Date().toISOString()}`, sourceFingerprint,
  buildFingerprint: rendererBundle ? sha(await readFile(join(desktop, 'dist/assets', rendererBundle))) : null,
  harnessVersion: 'EV7-CONTEXT-HARNESS-V1', validityContract: 'WINDOW_VALIDITY_CONTRACT_V2',
  workload: { sources: 48, fileSources: 48, smallFileSources: 47, largeFileSources: 1, fileCorpusBytesAtLeast: 1_100_000, snapshotArtifactBackedRequired: true },
  sequence: ['list','compile','edit','confirm','history'], runs: 1, automaticRetry: false,
  thresholds: { listMs: 1000, compileMs: 2000, editMs: 1500, confirmMs: 2000, historyMs: 1500, maximumEventLoopStallMs: 250, maximumCanvasRendersAdded: 1 },
  classification: { invalid: 'any Window Validity Contract failure invalidates the series', fail: 'any valid threshold miss', pass: 'all five segments valid and within frozen thresholds' },
}
await writeFile(join(evidence, 'preregistration.json'), `${JSON.stringify(preregistration, null, 2)}\n`)

const environment = { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }; delete environment.ELECTRON_RUN_AS_NODE
let app; let page; let observer; const pageErrors = []; const segments = []
const startFrames = () => page.evaluate(() => new Promise(done => { const state = { active: true, deltas: [], last: performance.now(), started: performance.now() }; window.__ev7Frames = state; const tick = now => { if (!state.active) return; state.deltas.push(now - state.last); state.last = now; requestAnimationFrame(tick) }; requestAnimationFrame(tick); requestAnimationFrame(done) }))
const stopFrames = () => page.evaluate(() => { const state = window.__ev7Frames; state.active = false; const deltas = state.deltas.slice(2); const durationMs = performance.now() - state.started; return { durationMs, frames: deltas.length, fps: deltas.length * 1000 / durationMs, maximumFrameMs: Math.max(0, ...deltas) } })
const renderCount = () => page.locator('.canvas-flow-surface').getAttribute('data-render-count').then(Number)
const measure = async (name, limitMs, action) => {
  const token = await observer.begin(name); const canvasBefore = await renderCount(); await startFrames(); const detail = await action(); const frame = await stopFrames(); const canvasAfter = await renderCount(); const validity = await observer.finish(token, frame.fps)
  const thresholdMet = validity.valid ? frame.durationMs <= limitMs && frame.maximumFrameMs <= preregistration.thresholds.maximumEventLoopStallMs && canvasAfter - canvasBefore <= preregistration.thresholds.maximumCanvasRendersAdded : null
  const segment = { name, detail, frame, canvasBefore, canvasAfter, canvasRendersAdded: canvasAfter - canvasBefore, validity, thresholdMet }; segments.push(segment)
  await writeFile(join(evidence, `${name}.json`), `${JSON.stringify(segment, null, 2)}\n`); return segment
}

try {
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: workspace, env: environment, timeout: 60_000 })
  page = await app.firstWindow(); page.on('pageerror', error => pageErrors.push(error.message)); await page.locator('.canvas-node').first().waitFor()
  const native = await app.browserWindow(page); await native.evaluate(win => win.setSize(1480, 940)); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  const state = await page.evaluate(async () => { const [project] = await window.nodus.canvas.listProjects(); const snapshot = await window.nodus.canvas.snapshot(project.id); return { projectId: project.id, conversationId: snapshot.nodes.find(node => node.type === 'CONVERSATION').id } })
  const sources = await page.evaluate(async projectId => {
    const created = []
    for (let index = 0; index < 47; index++) created.push(await window.nodus.context.createSource({ projectId, type: 'FILE', origin: 'workspace', locator: { path: `perf/small-${String(index).padStart(2, '0')}.txt` }, metadata: { index }, selected: true }))
    created.push(await window.nodus.context.createSource({ projectId, type: 'FILE', origin: 'workspace', locator: { path: 'perf/large-context.txt' }, metadata: { representative: true }, selected: true }))
    return created
  }, state.projectId)
  assert.equal(sources.length, 48); assert.equal(sources.at(-1).baselineBytes, 1_100_000)
  const ids = sources.map(source => source.id)
  observer = await createWindowValidityObserver({ native, page, desktop, evidence, scenario: 'ev7-context', surfaceSelector: '.canvas-flow-surface', sampleIntervalMs: 100 })

  await measure('list', preregistration.thresholds.listMs, async () => { await page.getByRole('article', { name: 'Conversation node', exact: true }).click(); const panel = page.getByRole('region', { name: 'Project Sources', exact: true }); await panel.locator('li').nth(47).waitFor(); return { renderedSources: await panel.locator('li').count() } })
  await measure('compile', preregistration.thresholds.compileMs, async () => { const compiled = await page.evaluate(({ projectId, ids }) => window.nodus.context.compileSources(projectId, ids), { projectId: state.projectId, ids }); return { items: compiled.selections.length, excluded: compiled.excluded.length, bytes: compiled.selections.reduce((sum, item) => sum + new TextEncoder().encode(item.content).byteLength, 0) } })
  const panel = page.getByRole('region', { name: 'Project Sources', exact: true }); const first = panel.locator('li').first().getByRole('checkbox')
  await measure('edit', preregistration.thresholds.editMs, async () => { await first.click(); await panel.getByText('47/48 selected', { exact: true }).waitFor(); await panel.locator('li').first().getByRole('checkbox').click(); await panel.getByText('48/48 selected', { exact: true }).waitFor(); return { membershipRoundtrip: true } })
  await page.getByLabel('Handoff instruction', { exact: true }).fill('EV7 representative context certification')
  await measure('confirm', preregistration.thresholds.confirmMs, async () => { await page.getByRole('button', { name: 'Handoff Preview', exact: true }).click(); const dialog = page.getByRole('dialog', { name: 'Handoff Preview', exact: true }); await dialog.waitFor(); await dialog.getByRole('button', { name: 'Create local Handoff', exact: true }).click(); await page.getByText(/Local snapshot ready · 48 items/u).waitFor(); return { confirmedItems: 48 } })
  await measure('history', preregistration.thresholds.historyMs, async () => { await page.locator('.handoff-history > summary').click(); await page.locator('.handoff-history').getByRole('button', { name: 'Open captured context', exact: true }).first().click(); const dialog = page.getByRole('dialog', { name: 'Historical Handoff Context', exact: true }); await dialog.waitFor(); await dialog.getByText(/48 items/u).waitFor(); return { historicalItems: await dialog.locator('.handoff-history-items li').count(), exactContentMaterialized: await dialog.locator('[data-exact-snapshot-item="true"]').count() } })
  const artifactBacked = await page.evaluate(async projectId => { const [handoff] = await window.nodus.context.listHandoffs(projectId); const snapshot = await window.nodus.context.handoffSnapshot(projectId, handoff.id); return snapshot.manifest.items.filter(item => item.snapshotArtifact !== null).map(item => item.snapshotArtifact) }, state.projectId)
  assert.equal(artifactBacked.length, 1)
  await observer.stop(); observer = null
  const invalid = segments.some(segment => !segment.validity.valid); const failed = !invalid && segments.some(segment => segment.thresholdMet === false); const status = invalid ? 'BENCHMARK_INVALID' : failed ? 'PERFORMANCE_FAIL' : 'PASS'
  const result = { status, preregistration, fixture, pageErrors, artifactBacked, segments }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify({ status, evidence, segments: segments.map(segment => ({ name: segment.name, valid: segment.validity.valid, durationMs: segment.frame.durationMs, maximumFrameMs: segment.frame.maximumFrameMs, canvasRendersAdded: segment.canvasRendersAdded, thresholdMet: segment.thresholdMet })) })}\n`)
  assert.equal(status, 'PASS'); assert.deepEqual(pageErrors, [])
} catch (error) {
  if (observer) await observer.stop().catch(() => undefined)
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status: 'HARNESS_OR_PRODUCT_FAILURE', preregistration, fixture, pageErrors, segments, error: String(error), stack: error.stack }, null, 2)}\n`)
  throw error
} finally { await app?.close().catch(() => undefined) }

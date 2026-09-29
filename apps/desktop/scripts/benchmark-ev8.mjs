/* global Buffer, performance, process, requestAnimationFrame, window */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'
import { createWindowValidityObserver } from './benchmark-window-observer.mjs'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..'); const root = resolve(desktop, '../..')
const evidence = join(root, 'docs/evidence/ev8', `benchmark-${new Date().toISOString().replaceAll(':', '-')}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev8-perf-')); const workspace = join(fixture, 'workspace')
await mkdir(evidence, { recursive: true }); await mkdir(workspace); await mkdir(join(workspace, 'context'))
for (let index = 0; index < 47; index++) await writeFile(join(workspace, 'context', `small-${String(index).padStart(2, '0')}.txt`), `EV8 ${index} ${'context '.repeat(24)}`)
await writeFile(join(workspace, 'context', 'large.txt'), 'L'.repeat(1_100_000))
const checklist = Array.from({ length: 400 }, (_, index) => index < 160 ? `- [ ] ${index === 0 ? 'node -e "process.exit(0)"' : `item ${index}`}` : `Normal Markdown line ${index}`).join('\n')
const sha = value => createHash('sha256').update(value).digest('hex')
const sourceFiles = ['packages/domain/src/execution.ts','packages/domain/src/entities.ts','packages/terminal-runtime/src/execution-adapter.ts','packages/orchestration/src/execution-profile-service.ts','packages/orchestration/src/executable-note-service.ts','packages/core/src/application.ts','apps/desktop/src/context/ContextInspector.tsx']
const sourceFingerprint = sha(Buffer.concat(await Promise.all(sourceFiles.map(file => readFile(join(root, file))))))
const rendererBundle = (await readdir(join(desktop, 'dist/assets'))).find(name => /^index-.*\.js$/u.test(name))
const preregistration = {
  seriesId: `EV8-EXECUTION-PERF-V1-${new Date().toISOString()}`, sourceFingerprint,
  buildFingerprint: rendererBundle ? sha(await readFile(join(desktop, 'dist/assets', rendererBundle))) : null,
  harnessVersion: 'EV8-EXECUTION-HARNESS-V1', validityContract: 'WINDOW_VALIDITY_CONTRACT_V2',
  workload: { adapters: 4, profiles: 40, markdownLines: 400, checklistItems: 160, sources: 48, largeSourceBytes: 1_100_000, shellRuns: 1 },
  sequence: ['capabilities','profiles','parse-reconcile','context-preview','shell-run','history'], runs: 1, automaticRetry: false,
  thresholds: { capabilitiesMs: 1000, profilesMs: 1000, parseReconcileMs: 1500, contextPreviewMs: 2000, shellRunMs: 3000, historyMs: 1500, maximumEventLoopStallMs: 250, maximumCanvasRendersAdded: 1 },
  classification: { invalid: 'any Window Validity Contract failure invalidates the series', fail: 'any valid threshold miss', pass: 'all six segments valid and within frozen thresholds' },
}
await writeFile(join(evidence, 'preregistration.json'), `${JSON.stringify(preregistration, null, 2)}\n`)
const environment = { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }; delete environment.ELECTRON_RUN_AS_NODE
let app; let page; let observer; const pageErrors = []; const segments = []
const startFrames = () => page.evaluate(() => new Promise(done => { const state = { active: true, deltas: [], last: performance.now(), started: performance.now() }; window.__ev8Frames = state; const tick = now => { if (!state.active) return; state.deltas.push(now - state.last); state.last = now; requestAnimationFrame(tick) }; requestAnimationFrame(tick); requestAnimationFrame(done) }))
const stopFrames = () => page.evaluate(() => { const state = window.__ev8Frames; state.active = false; const deltas = state.deltas.slice(2); const durationMs = performance.now() - state.started; return { durationMs, frames: deltas.length, fps: deltas.length * 1000 / durationMs, maximumFrameMs: Math.max(0, ...deltas) } })
const renderCount = () => page.locator('.canvas-flow-surface').getAttribute('data-render-count').then(Number)
const measure = async (name, limitMs, action) => {
  const token = await observer.begin(name); const before = await renderCount(); await startFrames(); const detail = await action(); const frame = await stopFrames(); const after = await renderCount(); const validity = await observer.finish(token, frame.fps)
  const thresholdMet = validity.valid ? frame.durationMs <= limitMs && frame.maximumFrameMs <= preregistration.thresholds.maximumEventLoopStallMs && after - before <= preregistration.thresholds.maximumCanvasRendersAdded : null
  const segment = { name, detail, frame, canvasBefore: before, canvasAfter: after, canvasRendersAdded: after - before, validity, thresholdMet }; segments.push(segment); await writeFile(join(evidence, `${name}.json`), `${JSON.stringify(segment, null, 2)}\n`)
}
try {
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: workspace, env: environment, timeout: 60_000 })
  page = await app.firstWindow(); page.on('pageerror', error => pageErrors.push(error.message)); await page.locator('.canvas-node').first().waitFor()
  const native = await app.browserWindow(page); await native.evaluate(win => win.setSize(1480, 940)); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  const state = await page.evaluate(async markdown => { const [project] = await window.nodus.canvas.listProjects(); const snapshot = await window.nodus.canvas.snapshot(project.id); const noteNode = snapshot.nodes.find(node => node.type === 'NOTE'); const note = await window.nodus.context.saveNote({ projectId: project.id, nodeId: noteNode.id, markdown, expectedVersion: null }); return { projectId: project.id, noteId: note.id, noteNodeId: noteNode.id, conversationId: snapshot.nodes.find(node => node.type === 'CONVERSATION').id, terminalId: snapshot.nodes.find(node => node.type === 'TERMINAL').id } }, checklist)
  await page.evaluate(async projectId => { for (let index = 0; index < 48; index++) await window.nodus.context.createSource({ projectId, type: 'FILE', origin: 'workspace', locator: { path: index === 47 ? 'context/large.txt' : `context/small-${String(index).padStart(2, '0')}.txt` }, metadata: { benchmark: 'EV8' }, selected: true }) }, state.projectId)
  await page.evaluate(async projectId => { for (let index = 0; index < 37; index++) await window.nodus.execution.saveProfile({ projectId, id: null, name: `Custom ${String(index).padStart(2, '0')}`, kind: 'CUSTOM', executorId: 'shell', model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: false, expectedVersion: null }) }, state.projectId)
  await page.getByRole('article', { name: 'Note node', exact: true }).click(); await page.getByRole('region', { name: 'Execution', exact: true }).waitFor()
  assert.equal((await page.evaluate(() => window.nodus.execution.catalog())).length, 4)
  const profiles = await page.evaluate(projectId => window.nodus.execution.profiles(projectId), state.projectId); const quick = profiles.find(profile => profile.name === 'Quick'); assert.equal(profiles.length, 40); assert.ok(quick)
  await page.evaluate(({ projectId, noteId, profileId }) => window.nodus.execution.configureNote({ projectId, noteId, enabled: true, profileId, advancePolicy: 'MANUAL' }), { ...state, profileId: quick.id })
  observer = await createWindowValidityObserver({ native, page, desktop, evidence, scenario: 'ev8-execution', surfaceSelector: '.canvas-flow-surface', sampleIntervalMs: 100 })
  await measure('capabilities', preregistration.thresholds.capabilitiesMs, async () => { const value = await page.evaluate(() => window.nodus.execution.catalog()); return { adapters: value.length, statuses: value.map(entry => entry.availability?.status) } })
  await measure('profiles', preregistration.thresholds.profilesMs, async () => ({ profiles: (await page.evaluate(projectId => window.nodus.execution.profiles(projectId), state.projectId)).length }))
  let noteState
  await measure('parse-reconcile', preregistration.thresholds.parseReconcileMs, async () => { noteState = await page.evaluate(({ projectId, noteId }) => window.nodus.execution.note(projectId, noteId), state); return { items: noteState.items.length } })
  await measure('context-preview', preregistration.thresholds.contextPreviewMs, async () => { const preview = await page.evaluate(async value => { const sources = await window.nodus.context.listSources(value.projectId); return window.nodus.context.previewHandoff({ projectId: value.projectId, nodeId: value.conversationId, destinationNodeId: value.terminalId, instruction: 'EV8 performance preview', sourceIds: sources.map(source => source.id) }) }, state); return { compiledSources: preview.snapshot.items.length, excluded: preview.excluded.length } })
  await measure('shell-run', preregistration.thresholds.shellRunMs, async () => { const value = await page.evaluate(async ({ projectId, noteId, itemId }) => { const preview = await window.nodus.execution.previewItem(projectId, noteId, itemId); const result = await window.nodus.execution.executeItem(projectId, noteId, itemId, preview.previewId); return { preview, result } }, { ...state, itemId: noteState.items[0].id }); return { previewItems: value.preview.snapshot.metrics.itemCount, previewBytes: value.preview.snapshot.metrics.bytes, status: value.result[0].status, runId: value.result[0].runId, handoffId: value.result[0].handoffId } })
  await measure('history', preregistration.thresholds.historyMs, async () => { const handoffs = await page.evaluate(projectId => window.nodus.context.listHandoffs(projectId), state.projectId); const snapshot = await page.evaluate(({ projectId, handoffId }) => window.nodus.context.handoffSnapshot(projectId, handoffId), { projectId: state.projectId, handoffId: handoffs.at(-1).id }); return { handoffs: handoffs.length, items: snapshot.items.length, serializationHashPresent: Boolean(handoffs.at(-1).metadata.serializationSha256) } })
  await observer.stop(); observer = null
  const invalid = segments.some(segment => !segment.validity.valid); const failed = !invalid && segments.some(segment => segment.thresholdMet === false); const status = invalid ? 'BENCHMARK_INVALID' : failed ? 'PERFORMANCE_FAIL' : 'PASS'
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status, preregistration, fixture, pageErrors, segments }, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify({ status, evidence, segments: segments.map(segment => ({ name: segment.name, valid: segment.validity.valid, durationMs: segment.frame.durationMs, maximumFrameMs: segment.frame.maximumFrameMs, canvasRendersAdded: segment.canvasRendersAdded, thresholdMet: segment.thresholdMet })) })}\n`)
  assert.equal(status, 'PASS'); assert.deepEqual(pageErrors, [])
} catch (error) { if (observer) await observer.stop().catch(() => undefined); await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status: 'HARNESS_OR_PRODUCT_FAILURE', preregistration, fixture, pageErrors, segments, error: String(error), stack: error.stack }, null, 2)}\n`); throw error }
finally { await app?.close().catch(() => undefined) }

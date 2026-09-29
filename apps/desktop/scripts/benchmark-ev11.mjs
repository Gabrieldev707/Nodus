/* global Buffer, performance, process, requestAnimationFrame, window */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'
import { createWindowValidityObserver } from './benchmark-window-observer.mjs'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const seriesId = `EV11-SPATIAL-PERF-V1-${new Date().toISOString()}`
const evidence = join(root, 'docs/evidence/ev11', `performance-${seriesId.replaceAll(':', '-')}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev11-performance-'))
await mkdir(evidence, { recursive: true })
const sha = value => createHash('sha256').update(value).digest('hex')
const sourceFiles = ['packages/domain/src/spatial-navigation.ts', 'packages/domain/src/work-session.ts', 'apps/desktop/src/spatial/SpatialNavigation.tsx', 'apps/desktop/src/spatial/FocusMode.tsx', 'apps/desktop/src/spatial/QuickLook.tsx', 'apps/desktop/src/spatial/LayoutsDialog.tsx']
const rendererBundle = (await readdir(join(desktop, 'dist/assets'))).find(name => /^index-.*\.js$/u.test(name))
const sequence = ['palette-1', 'palette-2', 'palette-3', 'quick-look-1', 'quick-look-2', 'quick-look-3', 'focus-1', 'focus-2', 'focus-3', 'layouts-1', 'layouts-2', 'layouts-3']
const preregistration = {
  seriesId, createdAt: new Date().toISOString(), sourceFingerprint: sha(Buffer.concat(await Promise.all(sourceFiles.map(file => readFile(join(root, file)))))),
  buildFingerprint: rendererBundle ? sha(await readFile(join(desktop, 'dist/assets', rendererBundle))) : null,
  harnessVersion: 'EV11-SPATIAL-HARNESS-V1', validityContract: 'WINDOW_VALIDITY_CONTRACT_V2', sequence, runsPerScenario: 3, automaticRetry: false, experimentalFlags: [],
  workload: { fixtureNodes: 6, fixtureConnections: 5, selectedNodeType: 'NOTE', measurementWindowMs: 350 },
  thresholds: { paletteOpenMs: 100, quickLookOpenMs: 100, focusOpenMs: 250, layoutsOpenMs: 100, minimumFps: 30, maximumCanvasRendersAdded: 0 },
  classification: { invalid: 'any invalid segment makes the integral series BENCHMARK_INVALID', fail: 'any valid latency, FPS, page-error or Canvas isolation miss makes PERFORMANCE_FAIL', pass: 'all 12 preregistered segments are valid and pass; no segment is replaced or discarded' },
}
await writeFile(join(evidence, 'preregistration.json'), `${JSON.stringify(preregistration, null, 2)}\n`)

const environment = { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }
delete environment.ELECTRON_RUN_AS_NODE
let app; let page; let observer; const segments = []; const pageErrors = []
const startFrames = () => page.evaluate(() => { window.__ev11Frames = { active: true, started: performance.now(), last: performance.now(), deltas: [] }; const tick = now => { if (!window.__ev11Frames.active) return; window.__ev11Frames.deltas.push(now - window.__ev11Frames.last); window.__ev11Frames.last = now; requestAnimationFrame(tick) }; requestAnimationFrame(tick) })
const finishFrames = () => page.evaluate(() => { const state = window.__ev11Frames; state.active = false; const durationMs = performance.now() - state.started; const deltas = state.deltas.slice(2); return { durationMs, frames: deltas.length, fps: deltas.length * 1000 / durationMs, maximumFrameMs: Math.max(0, ...deltas) } })

try {
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: fixture, env: environment, timeout: 60_000 })
  page = await app.firstWindow(); page.on('pageerror', error => pageErrors.push(error.message)); await page.locator('.canvas-node').first().waitFor()
  const native = await app.browserWindow(page); await native.evaluate(win => win.setSize(1480, 940)); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  const note = page.getByRole('article', { name: 'Note node', exact: true }); await note.click(); await note.getByText('Selected', { exact: true }).waitFor(); const closeInspector = page.getByRole('button', { name: 'Close inspector', exact: true }); if (await closeInspector.isVisible()) await closeInspector.click()
  observer = await createWindowValidityObserver({ native, page, desktop, evidence, scenario: 'ev11-spatial', surfaceSelector: '.workspace-shell', sampleIntervalMs: 80 })

  const measure = async (name, thresholdMs, open, opened, close) => {
    const token = await observer.begin(name); const canvasBefore = Number(await page.locator('.canvas-flow-surface').getAttribute('data-render-count'))
    await startFrames(); const started = performance.now(); await open(); await opened.waitFor(); const latencyMs = performance.now() - started
    await page.waitForTimeout(preregistration.workload.measurementWindowMs); const frame = await finishFrames(); const canvasAfter = Number(await page.locator('.canvas-flow-surface').getAttribute('data-render-count')); const validity = await observer.finish(token, frame.fps)
    const segment = { name, latencyMs, thresholdMs, frame, canvasBefore, canvasAfter, canvasRendersAdded: canvasAfter - canvasBefore, validity, thresholdMet: validity.valid ? latencyMs <= thresholdMs && frame.fps >= preregistration.thresholds.minimumFps && canvasAfter - canvasBefore <= preregistration.thresholds.maximumCanvasRendersAdded : null }
    segments.push(segment); await writeFile(join(evidence, `${name}.json`), `${JSON.stringify(segment, null, 2)}\n`); await close(); await opened.waitFor({ state: 'detached' }); return segment
  }
  for (const name of sequence) {
    if (name.startsWith('palette')) await measure(name, preregistration.thresholds.paletteOpenMs, () => page.keyboard.press('Control+k'), page.getByRole('dialog', { name: 'Commands', exact: true }), () => page.keyboard.press('Escape'))
    else if (name.startsWith('quick-look')) await measure(name, preregistration.thresholds.quickLookOpenMs, () => page.keyboard.press('Space'), page.getByRole('dialog', { name: /Quick Look: Note/u }), () => page.keyboard.press('Space'))
    else if (name.startsWith('focus')) await measure(name, preregistration.thresholds.focusOpenMs, () => page.keyboard.press('Control+Enter'), page.getByRole('dialog', { name: /Note Focus Mode$/u }), () => page.keyboard.press('Escape'))
    else await measure(name, preregistration.thresholds.layoutsOpenMs, () => page.getByRole('button', { name: 'Layouts', exact: true }).click(), page.getByRole('dialog', { name: 'Workspace layouts', exact: true }), () => page.keyboard.press('Escape'))
  }
  await observer.stop(); observer = null
} finally { if (observer) await observer.stop().catch(() => undefined); await app?.close().catch(() => undefined) }

const invalid = segments.length !== sequence.length || segments.some(segment => !segment.validity.valid)
const failed = !invalid && (segments.some(segment => segment.thresholdMet === false) || pageErrors.length > 0)
const status = invalid ? 'BENCHMARK_INVALID' : failed ? 'PERFORMANCE_FAIL' : 'PASS'
const result = { status, evidence, preregistration, segments, invalidRuns: segments.filter(segment => !segment.validity.valid).map(segment => segment.name), failedRuns: segments.filter(segment => segment.validity.valid && !segment.thresholdMet).map(segment => segment.name), pageErrors }
await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`); process.stdout.write(`${JSON.stringify({ status, evidence, seriesId, segments: segments.map(({ name, latencyMs, frame, validity, thresholdMet }) => ({ name, latencyMs, fps: frame.fps, valid: validity.valid, reasonCodes: validity.reasonCodes, thresholdMet })), pageErrors })}\n`)
assert.equal(status, 'PASS')

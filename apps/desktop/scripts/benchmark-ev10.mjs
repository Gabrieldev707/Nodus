/* global Buffer, performance, process, requestAnimationFrame, window */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createCoreApplication } from '@nodus/core'
import { _electron as electron } from 'playwright'
import { createWindowValidityObserver } from './benchmark-window-observer.mjs'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const root = resolve(desktop, '../..')
const seriesId = `EV10-NOTIFICATIONS-PERF-V1-${new Date().toISOString()}`
const evidence = join(root, 'docs/evidence/ev10', `performance-${seriesId.replaceAll(':', '-')}`)
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev10-performance-'))
const databasePath = join(fixture, 'nodus.sqlite')
await mkdir(evidence, { recursive: true })

const sha = value => createHash('sha256').update(value).digest('hex')
const sourceFiles = [
  'packages/domain/src/notification.ts', 'packages/persistence/src/repositories.ts',
  'packages/orchestration/src/notification-service.ts', 'packages/core/src/application.ts',
  'apps/desktop/electron/main/notification-ipc.ts', 'apps/desktop/electron/main/notification-native.ts',
  'apps/desktop/src/notifications/NotificationCenter.tsx', 'apps/desktop/src/notifications/useNotifications.ts',
]
const sourceFingerprint = sha(Buffer.concat(await Promise.all(sourceFiles.map(file => readFile(join(root, file))))))
const rendererBundle = (await readdir(join(desktop, 'dist/assets'))).find(name => /^index-.*\.js$/u.test(name))
const ev9BaselinePath = join(root, 'docs/evidence/ev9/benchmark-2026-09-11T16-35-34.629Z/result.json')
const ev9Baseline = JSON.parse(await readFile(ev9BaselinePath, 'utf8'))
const ev9Log = ev9Baseline.segments.find(segment => segment.name === 'log')
const preregistration = {
  seriesId, sourceFingerprint,
  buildFingerprint: rendererBundle ? sha(await readFile(join(desktop, 'dist/assets', rendererBundle))) : null,
  harnessVersion: 'EV10-NOTIFICATIONS-HARNESS-V1', validityContract: 'WINDOW_VALIDITY_CONTRACT_V2',
  workload: { ignoredRunOutputEvents: 800, groupedWaitingEvents: 200, totalEvents: 1000, centerRecords: 1 },
  sequence: ['burst-1', 'center-open', 'ev9-managed-log-baseline'], runs: 1, automaticRetry: false, experimentalFlags: [],
  thresholds: { burstTotalMs: 1500, burstP95EventMs: 20, centerOpenMs: 750, maximumEventLoopStallMs: 250, maximumCanvasRendersAdded: 0, maximumPresentations: 1, ev9ManagedLogMs: 500 },
  classification: {
    invalid: 'any Window Validity Contract failure invalidates the center-open segment and series',
    fail: 'any valid threshold, storm bound, grouping, ignored-output or Canvas-render miss',
    pass: 'all preregistered checks pass with no discarded measurements',
  }, createdAt: new Date().toISOString(),
}
await writeFile(join(evidence, 'preregistration.json'), `${JSON.stringify(preregistration, null, 2)}\n`)

let toastCallbacks = 0; let nativeCallbacks = 0; let changedCallbacks = 0
const core = createCoreApplication({
  databasePath,
  notificationCapabilities: { nativeSupported: true, soundSupported: true, osDndObservable: false, conversationResponseSupported: false, localOnly: true },
  notificationPresentation: { changed: () => { changedCallbacks += 1 }, toast: () => { toastCallbacks += 1 }, native: () => { nativeCallbacks += 1 } },
})
const samples = []; let burst
core.start()
try {
  const project = await core.projectService.create({ name: 'EV10 Performance', workspacePath: fixture })
  const started = performance.now()
  for (let index = 0; index < preregistration.workload.ignoredRunOutputEvents; index += 1) {
    const sampleStarted = performance.now()
    await core.events.publish({ type: 'RUN_OUTPUT', occurredAt: new Date(Date.parse('2026-09-11T12:00:00.000Z') + index).toISOString(), payload: { projectId: project.id, runId: '10000000-0000-4000-8000-000000000001', byteLength: 256 } })
    samples.push(performance.now() - sampleStarted)
  }
  for (let index = 0; index < preregistration.workload.groupedWaitingEvents; index += 1) {
    const sampleStarted = performance.now()
    await core.events.publish({ type: 'RUN_WAITING', occurredAt: new Date(Date.parse('2026-09-11T13:00:00.000Z') + index).toISOString(), payload: { projectId: project.id, runId: '10000000-0000-4000-8000-000000000001' } })
    samples.push(performance.now() - sampleStarted)
  }
  const totalMs = performance.now() - started
  const sorted = [...samples].sort((a, b) => a - b)
  const p95EventMs = sorted[Math.ceil(sorted.length * 0.95) - 1] ?? 0
  const snapshot = core.notificationService.snapshot(project.id)
  burst = {
    totalMs, averageEventMs: totalMs / samples.length, p95EventMs, records: snapshot.notifications.length,
    groupedCount: snapshot.notifications[0]?.groupCount ?? 0, changedCallbacks, toastCallbacks, nativeCallbacks,
    checks: {
      totalProjection: totalMs <= preregistration.thresholds.burstTotalMs,
      p95Event: p95EventMs <= preregistration.thresholds.burstP95EventMs,
      centerRecords: snapshot.notifications.length === preregistration.workload.centerRecords,
      groupedSources: snapshot.notifications[0]?.groupCount === preregistration.workload.groupedWaitingEvents,
      presentationBounded: toastCallbacks <= preregistration.thresholds.maximumPresentations && nativeCallbacks <= preregistration.thresholds.maximumPresentations,
      outputIgnored: changedCallbacks === preregistration.workload.groupedWaitingEvents,
    },
  }
} finally { await core.stop() }
await writeFile(join(evidence, 'burst-1.json'), `${JSON.stringify(burst, null, 2)}\n`)

const environment = { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: databasePath }
delete environment.ELECTRON_RUN_AS_NODE
let electronApp; let page; let observer; let centerOpen; const pageErrors = []
try {
  electronApp = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: fixture, env: environment, timeout: 60_000 })
  page = await electronApp.firstWindow(); page.on('pageerror', error => pageErrors.push(error.message)); await page.locator('.canvas-node').first().waitFor()
  const native = await electronApp.browserWindow(page); await native.evaluate(win => win.setSize(1480, 940)); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  observer = await createWindowValidityObserver({ native, page, desktop, evidence, scenario: 'ev10-notification-center', surfaceSelector: '.project-space', sampleIntervalMs: 100 })
  const token = await observer.begin('center-open'); const canvasBefore = Number(await page.locator('.canvas-flow-surface').getAttribute('data-render-count'))
  await page.evaluate(() => new Promise(done => { const state = { active: true, deltas: [], last: performance.now(), started: performance.now() }; window.__ev10Frames = state; const tick = now => { if (!state.active) return; state.deltas.push(now - state.last); state.last = now; requestAnimationFrame(tick) }; requestAnimationFrame(tick); requestAnimationFrame(done) }))
  await page.getByRole('button', { name: /unread notifications/u }).click(); const dialog = page.getByRole('dialog', { name: 'Notifications', exact: true }); await dialog.locator('.notification-list li').first().waitFor()
  const frame = await page.evaluate(() => { const state = window.__ev10Frames; state.active = false; const deltas = state.deltas.slice(2); const durationMs = performance.now() - state.started; return { durationMs, frames: deltas.length, fps: deltas.length * 1000 / durationMs, maximumFrameMs: Math.max(0, ...deltas) } })
  const canvasAfter = Number(await page.locator('.canvas-flow-surface').getAttribute('data-render-count')); const validity = await observer.finish(token, frame.fps)
  centerOpen = { frame, canvasBefore, canvasAfter, canvasRendersAdded: canvasAfter - canvasBefore, visibleRecords: await dialog.locator('.notification-list li').count(), validity, thresholdMet: validity.valid ? frame.durationMs <= preregistration.thresholds.centerOpenMs && frame.maximumFrameMs <= preregistration.thresholds.maximumEventLoopStallMs && canvasAfter - canvasBefore <= preregistration.thresholds.maximumCanvasRendersAdded : null }
  await writeFile(join(evidence, 'center-open.json'), `${JSON.stringify(centerOpen, null, 2)}\n`); await observer.stop(); observer = null
} finally { if (observer) await observer.stop().catch(() => undefined); await electronApp?.close().catch(() => undefined) }

const ev9ManagedLogBaseline = { evidence: ev9BaselinePath, seriesStatus: ev9Baseline.status, durationMs: ev9Log?.frame?.durationMs ?? null, valid: ev9Log?.validity?.valid ?? false, thresholdMs: preregistration.thresholds.ev9ManagedLogMs, thresholdMet: Boolean(ev9Log?.validity?.valid) && ev9Log.frame.durationMs <= preregistration.thresholds.ev9ManagedLogMs, role: 'frozen prior valid baseline preserved as regression evidence; not reclassified or rerun' }
await writeFile(join(evidence, 'ev9-managed-log-baseline.json'), `${JSON.stringify(ev9ManagedLogBaseline, null, 2)}\n`)
const invalid = !centerOpen.validity.valid
const failed = !invalid && (!Object.values(burst.checks).every(Boolean) || centerOpen.thresholdMet === false || !ev9ManagedLogBaseline.thresholdMet || pageErrors.length > 0)
const status = invalid ? 'BENCHMARK_INVALID' : failed ? 'PERFORMANCE_FAIL' : 'PASS'
const result = { status, preregistration, fixture, burst, centerOpen, ev9ManagedLogBaseline, pageErrors }
await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`)
process.stdout.write(`${JSON.stringify({ status, evidence, seriesId, burst, centerOpen, ev9ManagedLogBaseline, pageErrors })}\n`)
assert.equal(status, 'PASS')

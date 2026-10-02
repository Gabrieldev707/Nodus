/* global console, process, window, document, location, performance, requestAnimationFrame */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, open, readFile } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { performance as clock } from 'node:perf_hooks'

// This entry point has exactly one permitted runtime cell and no retry path.
if (process.argv.length !== 3 || process.argv[2] !== '--non-acceptance-one-palette') {
  console.log('EV14_A_PALETTE_ONE_NON_ACCEPTANCE_ONLY')
  process.exitCode = 2
} else await main()

async function main() {
  const { seedRuntimeFixture } = await import('./ev14-runtime-fixture.mjs')
  const { launchEv12ViaCdp } = await import('./ev12-cdp-launch.mjs')
  const { assertExecutionGate, makeRuntimeRecord, clockMapping, mappedLatency } = await import('./ev14-runtime-policy.ts')
  const { observePaletteDocument, paletteNativeBoundary, classifyPaletteDelivery } = await import('./ev14-palette-policy.ts')
  const { cellDeadline, cellIdentity, reserveCell, closeOwnedOnce, CELL_DEADLINE_MS } = await import('./ev14-reset-policy.ts')
  const repo = resolve(import.meta.dirname, '../../..'), desktop = join(repo, 'apps/desktop')
  const runId = `palette-sanity-${new Date().toISOString().replaceAll(/[:.]/g, '-')}`
  const root = join(repo, 'docs/evidence/ev14/a/runtime'), output = join(root, runId)
  await mkdir(root, { recursive: true }); await mkdir(output)
  const local = await mkdtemp(join(repo, '.tmp', 'ev14-a-palette-'))
  const workload = { nodes: 100, edges: 200 }, identity = cellIdentity(runId, workload, 'command-palette')
  const { fixtureDir, evidenceDir } = await reserveCell(local, identity, output)
  const gate = { provenance: 'SYNTHETIC', samples: [{ at: 0, totalCpu: 21, freeMiB: 2048, singleCpu: 5, combinedCpu: 15, gpuMax: null }] }
  assertExecutionGate('DRY_RUN', gate)
  const sha = bytes => createHash('sha256').update(bytes).digest('hex')
  const sourceFiles = ['qualify-ev14-a-palette.mjs', 'ev14-palette-policy.ts', 'ev14-reset-policy.ts', 'ev14-runtime-policy.ts', 'ev14-runtime-fixture.mjs']
  const metadata = { EVIDENCE_PURPOSE: 'NON_ACCEPTANCE', CLASSIFICATION: 'HARNESS_SANITY_ONLY', acceptanceEligible: false,
    RUN_ID: runId, CELL_ID: identity.CELL_ID, FIXTURE_ID: identity.FIXTURE_ID, EVIDENCE_DIR: relative(repo, evidenceDir).replaceAll('\\', '/'),
    CELL_DEADLINE_MS, head: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim(),
    productBuildIndexSha256: sha(await readFile(join(desktop, 'dist/index.html'))),
    sourceHashes: Object.fromEntries(await Promise.all(sourceFiles.map(async name => [name, sha(await readFile(join(import.meta.dirname, name)))]))) }
  const write = async (path, value) => { const file = await open(path, 'wx'); try { await file.writeFile(JSON.stringify(value, null, 2)); await file.sync() } finally { await file.close() } }
  await write(join(output, 'metadata.json'), metadata)
  let recordNumber = 0, app = null, page = null, closePromise = null, appShutdown = 'NOT_STARTED', fixtureCleanup = 'RETAINED_FOR_EVIDENCE'
  let stage = 'FIXTURE_SETUP', nativeObserved = false, blocked = false, measurement = {}, delivered = false
  const deadline = cellDeadline()
  const emit = async (name, validity, payload) => {
    if (validity.status === 'CAPTURED' || validity.status === 'VALID_SANITY') deadline.assertActive()
    const path = join(evidenceDir, `${String(++recordNumber).padStart(2, '0')}-${name}.json`)
    const record = makeRuntimeRecord({ testId: `EV14-A-PALETTE-${recordNumber}`, contractId: 'PERF-01', origin: nativeObserved ? 'NATIVE_RUNTIME' : 'STATIC_INSPECTION',
      nativeObservationBegan: nativeObserved, workload, interaction: name, validity, measurement: payload, runId, cellId: identity.CELL_ID, fixtureId: identity.FIXTURE_ID,
      cleanupStatus: appShutdown, timestamp: new Date().toISOString(), output: relative(repo, path).replaceAll('\\', '/') }, gate)
    record.APP_SHUTDOWN_STATUS = appShutdown
    record.FIXTURE_CLEANUP_STATUS = fixtureCleanup
    await write(path, record)
  }
  const closeApp = () => {
    if (!app) return Promise.resolve({ status: 'NOT_STARTED' })
    if (!closePromise) closePromise = closeOwnedOnce(() => app.close(), 15000)
    return closePromise
  }
  const check = signal => { if (signal.aborted) throw new Error('CELL_DEADLINE_EXPIRED'); deadline.assertActive() }
  const calibrate = async () => { const samples = []; for (let i = 0; i < 3; i++) { const before = clock.now(); const renderer = await page.evaluate(() => performance.now()); samples.push({ before, renderer, after: clock.now() }) } return samples }
  try {
    await deadline.run(async signal => {
      const fixture = await seedRuntimeFixture(fixtureDir, workload.nodes, workload.edges); check(signal)
      measurement.fixture = { fixtureSha256: fixture.fixtureSha256, persistedNodes: fixture.persistedNodes, persistedEdges: fixture.persistedEdges }
      stage = 'NATIVE_LAUNCH'
      const env = { ...process.env, NODUS_DATA_PATH: join(fixtureDir, 'nodus.sqlite') }
      for (const key of Object.keys(env)) if (/^NODUS_(EV\d|CANVAS_FIXTURE|SMOKE_TEST)|^VITE_DEV_SERVER_URL$|^ELECTRON_RUN_AS_NODE$/.test(key)) delete env[key]
      app = await launchEv12ViaCdp({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixtureDir, 'profile')}`], cwd: repo, env }, 30000)
      if (signal.aborted) { await closeApp(); check(signal) }
      page = await app.firstWindow(); page.setDefaultTimeout(15000); check(signal)
      await page.waitForSelector('.canvas-flow-surface'); await page.bringToFront(); check(signal)
      stage = 'TARGET_AND_PRECONDITIONS'
      const targets = page.context().pages().length
      const pre = await page.evaluate(() => ({ url: location.href, hasFocus: document.hasFocus(), visibility: document.visibilityState,
        openDialogs: Array.from(document.querySelectorAll('dialog[open]')).map(node => node.getAttribute('aria-label')),
        rootInert: document.documentElement.inert, canvasMounted: Boolean(document.querySelector('.canvas-flow-surface')),
        nodusPreload: Boolean(window.nodus), activeTag: document.activeElement?.tagName }))
      measurement.target = { cdpEndpoint: app.endpoint, processId: app.process.pid, pageUrl: page.url(), pageCount: targets, pre }
      assert(pre.canvasMounted && pre.nodusPreload && pre.hasFocus && pre.visibility === 'visible' && !pre.rootInert && pre.openDialogs.length === 0, 'PALETTE_INPUT_PRECONDITIONS_BLOCKED')
      assert(page.url().startsWith('file:') && page.url().includes('/dist/index.html'), 'WRONG_WEBCONTENTS_TARGET')
      const rendered = await page.evaluate(() => ({ nodes: document.querySelectorAll('.react-flow__node-nodus').length, edges: document.querySelectorAll('.semantic-edge').length }))
      assert.deepEqual(rendered, workload)
      const calibration = await calibrate(), mapping = clockMapping(calibration); check(signal)
      measurement.clockCalibration = calibration; measurement.clockMapping = mapping
      stage = 'INPUT_PREPARED'
      await page.evaluate(() => {
        const observe = doc => {
          const dialog = doc.querySelector('dialog[aria-label="Commands"]')
          const input = dialog?.querySelector('[role="combobox"]')
          const box = dialog?.getBoundingClientRect(), inputBox = input?.getBoundingClientRect()
          const opened = Boolean(dialog?.open)
          const visible = opened && Boolean(box && box.width > 0 && box.height > 0 && inputBox && inputBox.width > 0 && inputBox.height > 0 && doc.visibilityState === 'visible')
          return { dialogFound: Boolean(dialog), opened, visible, focused: Boolean(input && doc.activeElement === input && doc.hasFocus()),
            optionCount: dialog?.querySelectorAll('[role="option"]').length ?? 0, dialogLabel: dialog?.getAttribute('aria-label') ?? null }
        }
        const state = { inputDelivered: false, trustedKey: null, openAt: null, visibleAt: null, visibleState: null, lastState: null, stopped: false }
        state.onKey = event => {
          if (event.isTrusted && event.type === 'keydown' && event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)) {
            state.inputDelivered = true
            state.trustedKey = { key: event.key, ctrlKey: event.ctrlKey, metaKey: event.metaKey, targetTag: event.target?.tagName, at: performance.now() }
          }
        }
        document.addEventListener('keydown', state.onKey, true)
        state.stop = () => { state.stopped = true; document.removeEventListener('keydown', state.onKey, true) }
        const scan = () => {
          if (state.stopped) return
          requestAnimationFrame(() => requestAnimationFrame(() => {
            if (state.stopped) return
            const seen = observe(document)
            state.lastState = seen
            if (seen.opened && state.openAt === null) state.openAt = performance.now()
            if (seen.visible && state.visibleAt === null) { state.visibleAt = performance.now(); state.visibleState = seen }
            else if (state.visibleAt === null) scan()
          }))
        }
        window.__ev14Palette = state; scan()
      })
      check(signal)
      stage = 'INPUT_DISPATCHED'
      measurement.preState = pre
      await emit('input-prepared', { status: 'CAPTURED', reasons: [] }, { ...measurement, delivery: { INPUT_PREPARED: true, INPUT_DISPATCHED: false, INPUT_DELIVERED_TO_TARGET: false, PRODUCT_INTERACTION_OBSERVED: false, PALETTE_VISIBLE: false } })
      const dispatch = clock.now()
      measurement.inputDispatchMonotonic = dispatch
      await page.keyboard.press('Control+k'); check(signal)
      const receipt = await page.evaluate(() => ({ delivered: window.__ev14Palette?.inputDelivered === true, trustedKey: window.__ev14Palette?.trustedKey ?? null,
        openAt: window.__ev14Palette?.openAt ?? null, visibleAt: window.__ev14Palette?.visibleAt ?? null }))
      const classified = classifyPaletteDelivery({ dispatched: true, trustedKey: receipt.trustedKey })
      delivered = classified.INPUT_DELIVERED_TO_TARGET && receipt.delivered
      measurement.delivery = { ...classified, INPUT_DELIVERED_TO_TARGET: delivered,
        PRODUCT_INTERACTION_OBSERVED: receipt.openAt !== null, PALETTE_VISIBLE: receipt.visibleAt !== null }
      measurement.receipt = receipt
      await emit('input-delivery-captured', { status: 'CAPTURED', reasons: [] }, { ...measurement, qualificationComplete: false })
      stage = 'INPUT_DELIVERY_AND_VISIBLE_WAIT'
      try { await page.waitForFunction(() => typeof window.__ev14Palette?.visibleAt === 'number', null, { timeout: Math.min(15000, deadline.remainingMs) }) }
      catch (error) {
        measurement.waitError = { name: error.name, message: error.message }
        throw error
      }
      check(signal)
      const observed = await page.evaluate(() => { const state = window.__ev14Palette; return { inputDelivered: state.inputDelivered, trustedKey: state.trustedKey,
        openAt: state.openAt, visibleAt: state.visibleAt, visibleState: state.visibleState, lastState: state.lastState } })
      delivered = classifyPaletteDelivery({ dispatched: true, trustedKey: observed.trustedKey }).INPUT_DELIVERED_TO_TARGET && observed.inputDelivered
      nativeObserved = paletteNativeBoundary({ productInteractionObserved: observed.openAt !== null, paletteVisible: observed.visibleAt !== null })
      measurement.delivery = { INPUT_PREPARED: true, INPUT_DISPATCHED: true, INPUT_DELIVERED_TO_TARGET: delivered,
        PRODUCT_INTERACTION_OBSERVED: observed.openAt !== null, PALETTE_VISIBLE: observed.visibleAt !== null }
      measurement.observed = observed
      stage = 'CAPTURED'
      await emit('command-palette-captured', { status: 'CAPTURED', reasons: [] }, { ...measurement, qualificationComplete: false })
      assert(delivered && nativeObserved && observed.visibleState?.visible, 'PALETTE_DELIVERY_OR_VISIBILITY_UNPROVEN')
      // Playwright serializes this self-contained function into the renderer.
      const validatedVisible = await page.evaluate(observePaletteDocument)
      assert(validatedVisible.opened && validatedVisible.visible && validatedVisible.dialogLabel === 'Commands', 'PALETTE_VISIBLE_VALIDATION_BLOCKED')
      measurement.validatedVisible = validatedVisible
      const afterCalibration = await calibrate(); clockMapping([...calibration, ...afterCalibration])
      measurement.afterCalibration = afterCalibration
      measurement.informationalLatency = { ...mappedLatency(mapping, dispatch, observed.visibleAt), classification: 'INFORMATIONAL_NON_ACCEPTANCE' }
      stage = 'VALIDATED'
      await emit('command-palette-validated', { status: 'VALID_SANITY', reasons: [] }, measurement)
      stage = 'PALETTE_RESET'
      await page.evaluate(() => window.__ev14Palette.stop())
      await page.keyboard.press('Escape')
      await page.waitForFunction(() => !document.querySelector('dialog[aria-label="Commands"][open]'))
      const restored = await page.evaluate(() => ({ hasFocus: document.hasFocus(), openDialogs: document.querySelectorAll('dialog[open]').length }))
      assert(restored.hasFocus && restored.openDialogs === 0, 'PALETTE_RESET_BLOCKED')
      measurement.reset = restored
      stage = 'APP_SHUTDOWN'
      appShutdown = 'IN_PROGRESS'
      const close = await closeApp(); appShutdown = close.status
      if (close.status !== 'COMPLETE') throw new Error('APP_SHUTDOWN_UNQUALIFIED')
      await emit('cleanup', { status: 'VALID_SANITY', reasons: [] }, { APP_SHUTDOWN_STATUS: appShutdown, FIXTURE_CLEANUP_STATUS: fixtureCleanup })
    }, async () => { appShutdown = 'IN_PROGRESS'; const result = await closeApp(); appShutdown = result.status })
  } catch (error) {
    blocked = true
    const timedOut = deadline.expired
    // Preserve the actual renderer state before teardown when the page is still alive.
    if (page && !page.isClosed()) {
      try {
        const observed = await page.evaluate(() => { const state = window.__ev14Palette; return state ? { inputDelivered: state.inputDelivered, trustedKey: state.trustedKey,
          openAt: state.openAt, visibleAt: state.visibleAt, visibleState: state.visibleState, lastState: state.lastState } : null })
        measurement.observedOnFailure = observed; delivered = observed?.inputDelivered === true
        nativeObserved = paletteNativeBoundary({ productInteractionObserved: observed?.openAt !== null && observed?.openAt !== undefined,
          paletteVisible: observed?.visibleAt !== null && observed?.visibleAt !== undefined })
      } catch { measurement.observedOnFailure = 'RENDERER_UNAVAILABLE' }
    }
    measurement.failure = { stage, type: error.name, message: error.message, CELL_STATUS: timedOut ? 'BLOCKED / TIMED_OUT' : 'BLOCKED',
      inputDelivered: delivered, NATIVE_OBSERVATION_BEGAN: nativeObserved }
    await emit('blocked', { status: 'BLOCKED', reasons: [timedOut ? 'CELL_DEADLINE_EXPIRED' : `${stage}_FAILED`] }, measurement)
    if (!closePromise) { appShutdown = 'IN_PROGRESS'; const close = await closeApp(); appShutdown = close.status }
    else { const close = await closePromise; appShutdown = close.status }
    await emit('cleanup-after-block', { status: 'BLOCKED', reasons: ['INTERACTION_BLOCKED'] }, { APP_SHUTDOWN_STATUS: appShutdown, FIXTURE_CLEANUP_STATUS: fixtureCleanup })
  }
  await write(join(output, 'summary.json'), { EVIDENCE_PURPOSE: 'NON_ACCEPTANCE', CLASSIFICATION: 'HARNESS_SANITY_ONLY', acceptanceEligible: false,
    status: blocked ? 'BLOCKED' : 'QUALIFIED_SANITY', RUN_ID: runId, records: recordNumber, APP_SHUTDOWN_STATUS: appShutdown, FIXTURE_CLEANUP_STATUS: fixtureCleanup })
  console.log(JSON.stringify({ status: blocked ? 'BLOCKED' : 'QUALIFIED_SANITY', output: relative(repo, output).replaceAll('\\', '/'), records: recordNumber }))
  if (blocked) process.exitCode = 2
}

/* global console, process, window, document, performance, requestAnimationFrame, devicePixelRatio, structuredClone, innerWidth, innerHeight */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, open } from 'node:fs/promises'
import { resolve, join, relative } from 'node:path'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { performance as clock } from 'node:perf_hooks'
import { setTimeout as delay } from 'node:timers/promises'

// Authorize before importing Core, constructing any fixture or launching anything.
if (process.argv.slice(2).length !== 1 || process.argv[2] !== '--dry-run') {
  console.log('EV14_A_DRY_RUN_ONLY')
  process.exitCode = 2
} else {
  await main()
}

async function main() {
  const { seedRuntimeFixture } = await import('./ev14-runtime-fixture.mjs')
  const { launchEv12ViaCdp } = await import('./ev12-cdp-launch.mjs')
  const { assertExecutionGate, makeRuntimeRecord, frameMeasurement, clockMapping, mappedLatency } = await import('./ev14-runtime-policy.ts')
  const { assertReset, cellIdentity, reserveCell, cellDeadline, closeOwnedOnce, CELL_DEADLINE_MS } = await import('./ev14-reset-policy.ts')
  const repo = resolve(import.meta.dirname, '../../..'), desktop = join(repo, 'apps/desktop')
  const runId = `native-sanity-${new Date().toISOString().replaceAll(/[:.]/g, '-')}`
  const output = join(repo, 'docs/evidence/ev14/a/runtime', runId)
  await mkdir(join(repo, 'docs/evidence/ev14/a/runtime'), { recursive: true })
  await mkdir(output, { recursive: false })
  const local = await mkdtemp(join(repo, '.tmp', 'ev14-a-native-'))
  const gate = { provenance: 'SYNTHETIC', samples: [{ at: 0, totalCpu: 21, freeMiB: 2048, singleCpu: 5, combinedCpu: 15, gpuMax: null }] }
  assertExecutionGate('DRY_RUN', gate)
  const plan = [
    { nodes: 100, edges: 200, paths: ['pan', 'pinch-wheel-zoom', 'frame-drag-with-children', 'connection-preview'] },
    { nodes: 320, edges: 640, paths: ['pan', 'pinch-wheel-zoom', 'frame-drag-with-children'] },
  ]
  const sha = bytes => createHash('sha256').update(bytes).digest('hex')
  const metadata = { EVIDENCE_PURPOSE: 'NON_ACCEPTANCE', CLASSIFICATION: 'HARNESS_SANITY_ONLY', runId, plan, HOST_GATE: gate, CELL_DEADLINE_MS,
    head: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo, encoding: 'utf8' }).trim(),
    productBuildIndexSha256: sha(await readFile(join(desktop, 'dist/index.html'))),
    sourceHashes: Object.fromEntries(await Promise.all(['qualify-ev14-a-runtime.mjs', 'ev14-runtime-policy.ts', 'ev14-reset-policy.ts', 'ev14-runtime-fixture.mjs', 'ev13-e-fixture.mjs'].map(async file => [file, sha(await readFile(join(import.meta.dirname, file)))]))),
    nativeWindowValidityV2: 'NOT_QUALIFIED_BY_THIS_SANITY', acceptanceEligible: false }
  const metadataFile = await open(join(output, 'metadata.json'), 'wx')
  try { await metadataFile.writeFile(JSON.stringify(metadata, null, 2)); await metadataFile.sync() } finally { await metadataFile.close() }
  let sequence = 0, blocked = false, identity, evidenceDir, activeDeadline
  const emit = async (workload, interaction, validity, measurement, nativeObserved = false, cleanupStatus = 'NOT_STARTED') => {
    if (validity.status === 'CAPTURED' || validity.status === 'VALID_SANITY') activeDeadline.assertActive()
    const destination = join(evidenceDir, `${String(++sequence).padStart(2, '0')}-${interaction}.json`)
    const record = makeRuntimeRecord({ testId: `EV14-A-ACTUAL-${sequence}`, contractId: interaction.startsWith('command-palette') ? 'PERF-01' : 'EV4', origin: nativeObserved ? 'NATIVE_RUNTIME' : 'STATIC_INSPECTION', nativeObservationBegan: nativeObserved,
      workload: { nodes: workload.nodes, edges: workload.edges }, interaction, validity, measurement, runId, cellId: identity.CELL_ID, fixtureId: identity.FIXTURE_ID, cleanupStatus, timestamp: new Date().toISOString(), output: relative(repo, destination).replaceAll('\\', '/') }, gate)
    record.APP_SHUTDOWN_STATUS = cleanupStatus
    record.FIXTURE_CLEANUP_STATUS = 'RETAINED_FOR_EVIDENCE'
    const handle = await open(destination, 'wx')
    try { await handle.writeFile(JSON.stringify(record, null, 2)); await handle.sync() } finally { await handle.close() }
  }
  for (const workload of plan) {
    if (blocked) break
    evidenceDir = null
    let app = null, stage = 'FIXTURE_SETUP', measurement = {}, interaction = workload.paths[0], nativeObserved = false, closeAttempted = false, closeOutcome = null, closePromise = null
    const deadline = cellDeadline()
    activeDeadline = deadline
    const closeApp = () => {
      if (!app) return Promise.resolve({ status: 'NOT_STARTED' })
      if (!closePromise) {
        closeAttempted = true
        closePromise = closeOwnedOnce(() => app.close(), Math.max(1, Math.min(15000, deadline.remainingMs || 15000)))
      }
      return closePromise
    }
    const check = signal => { if (signal.aborted) throw new Error('CELL_DEADLINE_EXPIRED'); deadline.assertActive() }
    identity = cellIdentity(runId, workload, interaction === 'command-palette' ? 'command-palette' : 'canvas')
    try {
      const reserved = await reserveCell(local, identity, output)
      evidenceDir = reserved.evidenceDir
      await deadline.run(async signal => {
      const data = reserved.fixtureDir
      const graph = await seedRuntimeFixture(data, workload.nodes, workload.edges)
      check(signal)
      measurement.fixture = { fixtureSha256: graph.fixtureSha256, persistedNodes: graph.persistedNodes, persistedEdges: graph.persistedEdges, types: graph.types, frameChildren: graph.frameChildren }
      stage = 'NATIVE_LAUNCH'
      const env = { ...process.env, NODUS_DATA_PATH: join(data, 'nodus.sqlite') }
      for (const key of Object.keys(env)) if (/^NODUS_(EV\d|CANVAS_FIXTURE|SMOKE_TEST)|^VITE_DEV_SERVER_URL$|^ELECTRON_RUN_AS_NODE$/.test(key)) delete env[key]
      app = await launchEv12ViaCdp({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(data, 'profile')}`], cwd: repo, env }, 30000)
      if (signal.aborted) { await closeApp(); check(signal) }
      stage = 'RUNTIME_READY'
      const page = await app.firstWindow(); page.setDefaultTimeout(15000)
      const errors = []; page.on('pageerror', () => errors.push('RENDERER_PAGE_ERROR')); page.on('crash', () => errors.push('RENDERER_CRASH'))
      await page.waitForSelector('.canvas-flow-surface')
      await page.bringToFront()
      check(signal)
      const checkpoint = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
      const snapshot = () => page.evaluate(async projectId => ({ canvas: await window.nodus.canvas.snapshot(projectId), structure: await window.nodus.canvasStructure.snapshot(projectId),
        renderedNodes: document.querySelectorAll('.react-flow__node-nodus').length, renderedEdges: document.querySelectorAll('.semantic-edge').length }), graph.projectId)
      const resetState = async () => {
        const persisted = await snapshot()
        const visible = await page.evaluate(() => ({
          geometry: Array.from(document.querySelectorAll('.react-flow__node')).map(node => ({ id: node.getAttribute('data-id'), style: node.getAttribute('style') })).sort((a, b) => a.id.localeCompare(b.id)),
          selection: Array.from(document.querySelectorAll('.react-flow__node.selected')).map(node => node.getAttribute('data-id')).sort(),
          viewport: document.querySelector('.react-flow__viewport')?.getAttribute('style'), mode: document.querySelector('.canvas-flow-surface')?.getAttribute('data-mode'),
          connection: Boolean(document.querySelector('.canvas-connect-line')), dialog: Boolean(document.querySelector('dialog[open]')),
          dragging: Boolean(document.querySelector('.react-flow__pane.dragging, .react-flow__node.dragging')),
          saveStatus: document.querySelector('.canvas-save-status')?.textContent, saveError: Boolean(document.querySelector('.canvas-error')),
          canUndo: !(document.querySelector('[aria-label="Undo Canvas change"]')?.disabled ?? true), canRedo: !(document.querySelector('[aria-label="Redo Canvas change"]')?.disabled ?? true),
          collectorActive: Boolean(window.__ev14Sanity) }))
        return { identity: { project: graph.projectId, sqlite: join(data, 'nodus.sqlite') }, structure: persisted.structure.structure,
          edges: persisted.canvas.connections, count: { nodes: persisted.canvas.nodes.length, edges: persisted.canvas.connections.length }, visible }
      }
      stage = 'FIXTURE_RUNTIME'
      await page.waitForFunction(count => document.querySelectorAll('.react-flow__node-nodus').length === count, workload.nodes)
      const rendered = await snapshot()
      assert.equal(rendered.canvas.nodes.length, workload.nodes); assert.equal(rendered.canvas.connections.length, workload.edges)
      assert.equal(rendered.renderedNodes, workload.nodes); assert.equal(rendered.renderedEdges, workload.edges)
      assert.equal(rendered.structure.structure.nodes.filter(node => node.frameId === graph.frameId).length, 6)
      measurement.fixture.renderedNodes = rendered.renderedNodes; measurement.fixture.renderedEdges = rendered.renderedEdges
      const baseFixture = structuredClone(measurement.fixture)
      for (interaction of workload.paths) {
        check(signal)
        nativeObserved = false
        measurement = { fixture: baseFixture }
        stage = 'PREPARATION'
        await page.keyboard.press('Escape')
        await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
        await checkpoint(); await delay(500); await checkpoint()
        const before = await snapshot()
        const surface = await page.locator('.canvas-flow-surface').boundingBox(); assert(surface)
        const frameLocator = page.locator('.canvas-frame__title')
        let target = { x: surface.x + surface.width / 2, y: surface.y + surface.height / 2 }
        if (['frame-drag-with-children', 'connection-preview'].includes(interaction)) {
          const edit = page.getByRole('button', { name: 'Edit', exact: true }); if (await edit.getAttribute('aria-pressed') !== 'true') await edit.click()
        }
        const expectedReset = await resetState()
        assert.equal(expectedReset.visible.saveStatus, 'Saved locally')
        if (interaction === 'frame-drag-with-children') { const box = await frameLocator.boundingBox(); assert(box); target = { x: box.x + box.width / 2, y: box.y + box.height / 2 } }
        if (interaction === 'connection-preview') {
          await page.locator(`.react-flow__node-nodus[data-id="${graph.nodes[0].id}"]`).click({ button: 'right' })
          await page.getByRole('button', { name: 'Connect from this node', exact: true }).click()
          const box = await page.locator(`.react-flow__node-nodus[data-id="${graph.nodes[6].id}"]`).boundingBox(); assert(box); target = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
        }
        await page.mouse.move(target.x, target.y); await checkpoint()
        const calibrate = async () => { const samples = []; for (let i = 0; i < 3; i++) { const before = clock.now(); const renderer = await page.evaluate(() => performance.now()); samples.push({ before, renderer, after: clock.now() }) } return samples }
        const calibration = await calibrate(), mapping = clockMapping(calibration)
        await page.evaluate(interaction => {
          const palette = interaction === 'command-palette'
          window.__ev14Sanity = { active: !palette, intervals: [], last: performance.now(), trusted: 0, pointerHeld: false, interruptions: [], start: performance.now(), end: null, visible: null,
            viewport: document.querySelector('.react-flow__viewport')?.getAttribute('style'), focus: document.activeElement, width: innerWidth, height: innerHeight, dpr: devicePixelRatio }
          const state = window.__ev14Sanity
          const tick = now => {
            if (state.active) { state.intervals.push(now - state.last); state.last = now; requestAnimationFrame(tick) }
          }
          if (!palette) requestAnimationFrame(tick)
          state.input = event => {
            if (!event.isTrusted) return
            if (event.type === 'pointerdown') state.pointerHeld = true
            if (event.type === 'pointerup' || event.type === 'pointercancel') state.pointerHeld = false
            const relevant = interaction === 'command-palette' ? event.type === 'keydown' && event.key.toLowerCase() === 'k' && event.ctrlKey
              : interaction === 'pinch-wheel-zoom' ? event.type === 'wheel' && event.ctrlKey
                : interaction === 'frame-drag-with-children' ? event.type === 'pointerdown' && event.target?.closest?.('.canvas-frame__title')
                  : interaction === 'connection-preview' ? event.type === 'pointermove' && event.target?.closest?.('.canvas-flow-surface')
                    : event.type === 'pointerdown' && event.button === 1 && event.target?.closest?.('.canvas-flow-surface')
            if (relevant) state.trusted++
          }
          state.blur = () => state.interruptions.push('FOCUS_LOST')
          state.visibility = () => { if (document.visibilityState !== 'visible') state.interruptions.push('VISIBILITY_LOST') }
          for (const name of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'keydown']) document.addEventListener(name, state.input, true)
          window.addEventListener('blur', state.blur); document.addEventListener('visibilitychange', state.visibility)
          if (palette) {
            const observe = () => {
              const dialog = document.querySelector('dialog[open]'), input = dialog?.querySelector('[role="combobox"]'), box = dialog?.getBoundingClientRect()
              if (input && box.width > 0 && box.height > 0 && document.activeElement === input && dialog.querySelector('[role="option"]:not([disabled])')) state.visible = performance.now()
              else if (!state.cancelled) requestAnimationFrame(() => requestAnimationFrame(observe))
            }
            state.cancelled = false
            const scan = () => { if (!state.cancelled && state.visible === null) { observe() } }
            requestAnimationFrame(() => requestAnimationFrame(scan))
          }
        }, interaction)
        stage = 'INTERACTION'
        const dispatch = clock.now()
        if (interaction === 'command-palette') {
          await page.keyboard.press('Control+k')
          await page.waitForFunction(() => window.__ev14Sanity.visible !== null)
        } else if (interaction === 'pinch-wheel-zoom') {
          await page.keyboard.down('Control'); for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, -4); await delay(16) } await page.keyboard.up('Control')
        } else if (interaction === 'connection-preview') {
          for (let i = 0; i < 12; i++) { await page.mouse.move(target.x + i, target.y); await delay(16) }
        } else {
          await page.mouse.down({ button: interaction === 'pan' ? 'middle' : 'left' })
          for (let i = 1; i <= 12; i++) { await page.mouse.move(target.x + i * 3, target.y + i); await delay(16) }
          await page.mouse.up({ button: interaction === 'pan' ? 'middle' : 'left' })
        }
        await checkpoint() // Include the first visible response checkpoint before ending capture.
        // End follows the completed input path; visible response is checked outside the FPS region.
        const observed = await page.evaluate(() => {
          const state = window.__ev14Sanity; state.active = false; state.end = performance.now(); state.cancelled = true
          return { start: state.start, end: state.end, visible: state.visible, intervals: state.intervals, trusted: state.trusted, interruptions: state.interruptions,
            beforeViewport: state.viewport, afterViewport: document.querySelector('.react-flow__viewport')?.getAttribute('style'), focused: document.hasFocus(), visiblePage: document.visibilityState === 'visible',
            geometryStable: state.width === innerWidth && state.height === innerHeight && state.dpr === devicePixelRatio, pointerHeld: state.pointerHeld,
            connection: document.querySelector('.canvas-connect-line')?.getAttribute('data-acquired') }
        })
        // A trusted event observed by the mounted runtime collector is the boundary.
        // Preparing input and requesting Playwright dispatch are not observations.
        nativeObserved = observed.trusted > 0
        measurement.dispatchMonotonic = dispatch; measurement.observation = observed; measurement.clockCalibration = calibration; measurement.clockMapping = mapping
        await emit(workload, `${interaction}-captured`, { status: 'CAPTURED', reasons: [] }, { ...measurement, capturePurpose: 'RAW_INTERACTION_BEFORE_VALIDATION_OR_RESET', qualificationComplete: false }, nativeObserved)
        assert(observed.trusted > 0); assert(observed.focused && observed.visiblePage && observed.geometryStable && !observed.pointerHeld && !observed.interruptions.length && !errors.length)
        if (interaction === 'command-palette') {
          measurement.latency = mappedLatency(mapping, dispatch, observed.visible)
          const afterCalibration = await calibrate(); clockMapping([...calibration, ...afterCalibration]); measurement.afterCalibration = afterCalibration
          await page.keyboard.press('Escape'); await checkpoint()
          assert(await page.evaluate(() => document.activeElement === window.__ev14Sanity.focus), 'Palette focus restoration failed')
        } else {
          measurement.frames = frameMeasurement(observed.intervals)
          await checkpoint()
          if (['pan', 'pinch-wheel-zoom'].includes(interaction)) assert.notEqual(observed.afterViewport, observed.beforeViewport)
          if (interaction === 'connection-preview') { assert.equal(observed.connection, 'true'); await page.keyboard.press('Escape'); assert.equal(await page.locator('.canvas-connect-line').count(), 0) }
          if (interaction === 'frame-drag-with-children') {
            await page.keyboard.press('Control+s'); await page.waitForFunction(() => document.querySelector('.canvas-save-status')?.textContent === 'Saved locally')
            const after = await snapshot(), frameBefore = before.structure.structure.frames.find(frame => frame.id === graph.frameId), frameAfter = after.structure.structure.frames.find(frame => frame.id === graph.frameId)
            const dx = frameAfter.position.x - frameBefore.position.x, dy = frameAfter.position.y - frameBefore.position.y; assert(dx !== 0 || dy !== 0)
            for (const id of graph.frameChildren) { const a = before.structure.structure.nodes.find(node => node.id === id), b = after.structure.structure.nodes.find(node => node.id === id); assert(Math.abs(b.position.x - a.position.x - dx) < .01 && Math.abs(b.position.y - a.position.y - dy) < .01) }
            measurement.frameDelta = { dx, dy, children: 6 }
            stage = 'UNDO_STATE_RESTORE'
            await page.getByRole('button', { name: 'Undo Canvas change', exact: true }).click()
            stage = 'SAVE_PERSIST'
            await page.keyboard.press('Control+s'); await page.waitForFunction(() => document.querySelector('.canvas-save-status')?.textContent === 'Saved locally')
            const reset = await snapshot()
            measurement.undoState = { expected: before.structure.structure, actual: reset.structure.structure }
            assertReset(before.structure.structure, reset.structure.structure)
          }
        }
        stage = 'RESET'
        await page.evaluate(() => { const state = window.__ev14Sanity; for (const name of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'keydown']) document.removeEventListener(name, state.input, true); window.removeEventListener('blur', state.blur); document.removeEventListener('visibilitychange', state.visibility); delete window.__ev14Sanity })
        await page.keyboard.press('Escape')
        await page.locator('.react-flow__pane').click({ position: { x: 3, y: 3 } })
        await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
        await page.keyboard.press('Control+s')
        await page.waitForFunction(() => document.querySelector('.canvas-save-status')?.textContent === 'Saved locally')
        await checkpoint(); assert.equal(errors.length, 0)
        if (interaction === 'frame-drag-with-children') expectedReset.visible.canRedo = true
        const actualReset = await resetState()
        measurement.reset = { expected: expectedReset, actual: actualReset }
        assertReset(expectedReset, actualReset)
        await checkpoint(); assertReset(actualReset, await resetState())
        await emit(workload, interaction, { status: 'VALID_SANITY', reasons: [] }, measurement, nativeObserved)
      }
      stage = 'OWNED_CLEANUP'
      closeOutcome = await closeApp()
      if (closeOutcome.status !== 'COMPLETE') throw Object.assign(new Error('Owned shutdown unqualified'), { cleanup: closeOutcome })
      await emit(workload, 'owned-cleanup', { status: 'VALID_SANITY', reasons: [] }, { cleanShutdownProven: true }, nativeObserved, 'COMPLETE')
      }, async () => { closeOutcome = await closeApp() })
    } catch (error) {
      blocked = true
      const outcome = { stage, errorType: error.name, reason: error.message, CELL_STATUS: deadline.expired ? 'BLOCKED / TIMED_OUT' : 'BLOCKED', EXPECTED_STATE: error.EXPECTED_STATE ?? null, ACTUAL_STATE: error.ACTUAL_STATE ?? null, FIELD_DIFF: error.FIELD_DIFF ?? null, exitCode: error.launchProcess?.exitCode ?? null, forcedTermination: error.launchLifecycle?.forcedTermination ?? error.cleanup?.forcedTermination ?? null }
      // The failure record is durable before owned teardown; teardown never changes it.
      if (evidenceDir) await emit(workload, interaction, { status: 'BLOCKED', reasons: [deadline.expired ? 'CELL_DEADLINE_EXPIRED' : `${stage}_FAILED`] }, { ...measurement, failure: outcome }, nativeObserved, closeOutcome?.status ?? (app ? 'IN_PROGRESS' : 'NOT_STARTED'))
      if (app && !closeAttempted) closeOutcome = await closeApp()
      const cleanupStatus = closeOutcome?.status ?? (deadline.expired ? 'TIMED_OUT' : 'NOT_STARTED')
      if (evidenceDir) await emit(workload, 'failure-cleanup', { status: 'BLOCKED', reasons: [cleanupStatus === 'COMPLETE' ? 'INTERACTION_BLOCKED' : 'CLEANUP_NOT_COMPLETE'] }, { failureStage: stage, deadlineExpired: deadline.expired, APP_SHUTDOWN_STATUS: cleanupStatus, FIXTURE_CLEANUP_STATUS: 'RETAINED_FOR_EVIDENCE' }, nativeObserved, cleanupStatus)
    }
  }
  const summaryFile = await open(join(output, 'summary.json'), 'wx')
  try { await summaryFile.writeFile(JSON.stringify({ EVIDENCE_PURPOSE: 'NON_ACCEPTANCE', CLASSIFICATION: 'HARNESS_SANITY_ONLY', status: blocked ? 'BLOCKED' : 'QUALIFIED_SANITY', records: sequence, runId, acceptanceEligible: false }, null, 2)); await summaryFile.sync() } finally { await summaryFile.close() }
  console.log(JSON.stringify({ status: blocked ? 'BLOCKED' : 'QUALIFIED_SANITY', output: relative(repo, output).replaceAll('\\', '/'), records: sequence }))
  if (blocked) process.exitCode = 2
}

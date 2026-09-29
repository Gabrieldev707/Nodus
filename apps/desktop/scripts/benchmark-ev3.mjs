/* global Buffer, process, window, document, performance, requestAnimationFrame, navigator, setTimeout */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { cpus, totalmem, tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'
import { createWindowValidityObserver } from './benchmark-window-observer.mjs'
import { seedBenchmark } from './ev3-fixture.mjs'
const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const evidenceGate = process.env.NODUS_BENCHMARK_EVIDENCE_GATE ?? 'ev3'
const evidence = resolve(desktop, `../../docs/evidence/${evidenceGate}`, `benchmark-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
const electronEnvironment = { ...process.env }
delete electronEnvironment.ELECTRON_RUN_AS_NODE
const results = []; const failures = []
const exploratory = ['NODUS_EV3_COMPOSITING_PROBE', 'NODUS_EV3_EDGE_HITTEST_PROBE', 'NODUS_EV3_PAN_HITTEST_PROBE', 'NODUS_EV3_EDGE_LAYER_PROBE', 'NODUS_EV3_DETAIL_PROBE', 'NODUS_EV3_SVG_BOUNDS_PROBE', 'NODUS_EV3_BACKGROUND_PROBE', 'NODUS_EV3_PROFILE', 'NODUS_EV3_TRACE', 'NODUS_EV3_LAYERS'].some(key => process.env[key] === '1')
const panHitTestProbe = process.env.NODUS_EV3_PAN_HITTEST_PROBE === '1'
const sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))
const hardware = { cpu: cpus()[0]?.model, logicalCpus: cpus().length, memoryGiB: totalmem() / 1024 ** 3, platform: process.platform, node: process.version, compositingProbe: process.env.NODUS_EV3_COMPOSITING_PROBE === '1', edgeHitTestProbe: process.env.NODUS_EV3_EDGE_HITTEST_PROBE === '1', edgeLayerProbe: process.env.NODUS_EV3_EDGE_LAYER_PROBE === '1', profiled: process.env.NODUS_EV3_PROFILE === '1' }
hardware.exploratory = exploratory
hardware.panHitTestProbe = panHitTestProbe
hardware.layersDiagnostic = process.env.NODUS_EV3_LAYERS === '1'
hardware.fixtureOrdering = 'Fixed synthetic IDs; row-major nodes and source-order edges. Original random-ID runs retained.'
hardware.windowPolicy = 'One explicit recovery occurs before each measurement. Native Electron, renderer and Win32 foreground state are then observed without mid-measurement recovery; any invalid state produces BENCHMARK_INVALID and withholds FPS from performance evaluation. Product backgroundThrottling is unchanged.'

async function beginLayerDiagnostics(cdp) {
  const currentLayers = new Map(); const observed = new Map(); const errors = []
  let measuring = false; let treeEvents = 0; let paintEvents = 0; let handlerMs = 0; let peakLayers = 0
  const remember = layer => {
    let record = observed.get(layer.layerId)
    if (!record) {
      record = { layerId: layer.layerId, initialPaintCount: layer.paintCount ?? null, latestPaintCount: layer.paintCount ?? null, maxPaintCount: layer.paintCount ?? null, paintedEvents: 0, paintedClipArea: 0, maximumPaintClipArea: 0, maxWidth: layer.width ?? 0, maxHeight: layer.height ?? 0, presentBeforeMeasurement: false, latest: layer }
      observed.set(layer.layerId, record)
    }
    if (layer.paintCount !== undefined) { record.latestPaintCount = layer.paintCount; record.maxPaintCount = Math.max(record.maxPaintCount ?? 0, layer.paintCount) }
    record.maxWidth = Math.max(record.maxWidth, layer.width ?? 0); record.maxHeight = Math.max(record.maxHeight, layer.height ?? 0)
    record.latest = { ...record.latest, ...layer }; return record
  }
  const onTree = event => {
    const start = performance.now(); currentLayers.clear()
    for (const layer of event.layers ?? []) { currentLayers.set(layer.layerId, layer); if (measuring) remember(layer) }
    if (measuring) { treeEvents++; peakLayers = Math.max(peakLayers, currentLayers.size); handlerMs += performance.now() - start }
  }
  const onPaint = event => {
    if (!measuring) return
    const start = performance.now(); const record = remember(currentLayers.get(event.layerId) ?? { layerId: event.layerId })
    const area = Math.max(0, event.clip.width) * Math.max(0, event.clip.height)
    record.paintedEvents++; record.paintedClipArea += area; record.maximumPaintClipArea = Math.max(record.maximumPaintClipArea, area)
    paintEvents++; handlerMs += performance.now() - start
  }
  cdp.on('LayerTree.layerTreeDidChange', onTree); cdp.on('LayerTree.layerPainted', onPaint)
  const enableStart = performance.now(); let enabled = false
  try { await cdp.send('LayerTree.enable'); enabled = true } catch (cause) { errors.push({ operation: 'LayerTree.enable', error: String(cause) }) }
  const enableMs = performance.now() - enableStart
  return {
    start() {
      for (const layer of currentLayers.values()) remember(layer).presentBeforeMeasurement = true
      peakLayers = currentLayers.size; measuring = enabled
    },
    stop() { measuring = false },
    async report() {
      const resolutionStart = performance.now()
      const entries = [...observed.values()].map(record => ({ ...record, paintCountDelta: record.initialPaintCount === null || record.maxPaintCount === null ? null : record.maxPaintCount - record.initialPaintCount, maximumBoundsArea: record.maxWidth * record.maxHeight }))
      const byPaintArea = [...entries].sort((a, b) => b.paintedClipArea - a.paintedClipArea || (b.paintCountDelta ?? 0) - (a.paintCountDelta ?? 0))
      const byBounds = [...entries].sort((a, b) => b.maximumBoundsArea - a.maximumBoundsArea)
      const selected = [...new Map([...byPaintArea.slice(0, 12), ...byBounds.slice(0, 8)].map(record => [record.layerId, record])).values()]
      const topLayers = await Promise.all(selected.map(async record => {
        const layer = record.latest; const queryStarted = performance.now()
        const details = await Promise.allSettled([
          cdp.send('LayerTree.compositingReasons', { layerId: record.layerId }),
          layer.backendNodeId ? cdp.send('DOM.describeNode', { backendNodeId: layer.backendNodeId, depth: 0, pierce: false }) : Promise.resolve(null),
        ])
        const reasons = details[0]; const description = details[1]
        const node = description.status === 'fulfilled' ? description.value?.node : null
        const attributes = new Map(); for (let index = 0; index < (node?.attributes?.length ?? 0); index += 2) attributes.set(node.attributes[index], node.attributes[index + 1])
        return { layerId: record.layerId, parentLayerId: layer.parentLayerId ?? null, backendNodeId: layer.backendNodeId ?? null, node: node ? { nodeName: node.nodeName, localName: node.localName, id: attributes.get('id') ?? null, className: attributes.get('class') ?? null } : null,
          width: layer.width ?? null, height: layer.height ?? null, maxWidth: record.maxWidth, maxHeight: record.maxHeight, maximumBoundsArea: record.maximumBoundsArea, drawsContent: layer.drawsContent ?? null, invisible: layer.invisible ?? null,
          presentBeforeMeasurement: record.presentBeforeMeasurement, initialPaintCount: record.initialPaintCount, latestPaintCount: record.latestPaintCount, paintCountDelta: record.paintCountDelta, paintedEvents: record.paintedEvents, paintedClipArea: record.paintedClipArea, maximumPaintClipArea: record.maximumPaintClipArea,
          compositingReasons: reasons.status === 'fulfilled' ? reasons.value.compositingReasons : null, compositingReasonIds: reasons.status === 'fulfilled' ? reasons.value.compositingReasonIds : null,
          queryElapsedMs: performance.now() - queryStarted, queryErrors: details.flatMap((result, index) => result.status === 'rejected' ? [{ operation: index === 0 ? 'LayerTree.compositingReasons' : 'DOM.describeNode', error: String(result.reason) }] : []) }
      }))
      cdp.off('LayerTree.layerTreeDidChange', onTree); cdp.off('LayerTree.layerPainted', onPaint)
      if (enabled) { try { await cdp.send('LayerTree.disable') } catch (cause) { errors.push({ operation: 'LayerTree.disable', error: String(cause) }) } }
      return { status: !enabled ? 'UNAVAILABLE' : entries.length ? 'CAPTURED' : 'NO_LAYER_EVENTS', exploratory: true, scope: 'Native pan only; observation does not change product content or style.',
        methodology: 'LayerTree events during measured pan; DOM.describeNode and compositing reasons resolved afterward. At most 20 layers: 12 largest cumulative paint clips plus 8 largest bounds. Paint-count deltas start at first observed count; newly observed layers have no pre-measurement baseline. Clip areas are summed in layer coordinates, can overlap and do not represent GPU time or unique screen pixels. LayerTree does not supply per-paint durations; correlate TRACE for pipeline timings.',
        costs: { enableMs, eventHandlerMs: handlerMs, postMeasurementResolutionMs: performance.now() - resolutionStart, protocolAndBrowserOverheadMs: null, perLayerPaintDurationMs: null },
        totals: { treeEvents, paintEvents, peakConcurrentLayers: peakLayers, observedLayers: entries.length, reportedLayers: topLayers.length, paintedClipArea: entries.reduce((sum, record) => sum + record.paintedClipArea, 0), paintCountDelta: entries.reduce((sum, record) => sum + (record.paintCountDelta ?? 0), 0) }, topLayers, errors }
    },
  }
}

for (const [count, edgeCount, label] of [[24, 48, 'normal'], [100, 200, 'reference'], [320, 640, 'stress']]) {
  if (process.env.NODUS_EV3_BENCH_SCENARIO && process.env.NODUS_EV3_BENCH_SCENARIO !== label) continue
  const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev3-bench-')); const graph = await seedBenchmark(fixture, count, edgeCount)
  let app
  let windowObserver
  const lifecycleEvents = []
  const panHitTestEvidence = panHitTestProbe ? { exploratory: true, change: 'Suspend viewport descendant hit-testing only during native pane pan; identical visible nodes, edges and content.', selector: '.react-flow__pane.dragging .react-flow__viewport, .react-flow__pane.dragging .react-flow__viewport *', measurementNote: 'Probe-only native class/style/count assertions add one inspection during pan. Standard measurements are unchanged.', before: null, during: null, after: null } : null
  try {
    const started = performance.now()
    app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: fixture, env: { ...electronEnvironment, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }, timeout: 60000 })
    const page = await app.firstWindow(); const pageErrors = []; page.on('pageerror', error => pageErrors.push(error.message))
    page.on('crash', () => lifecycleEvents.push({ event: 'page-crash', at: Date.now() }))
    page.on('close', () => lifecycleEvents.push({ event: 'page-close', at: Date.now() }))
    app.on('close', () => lifecycleEvents.push({ event: 'app-close', at: Date.now() }))
    const benchmarkWindow = await app.browserWindow(page)
    hardware.gpu = await app.evaluate(async ({ app }) => ({ features: app.getGPUFeatureStatus(), info: await app.getGPUInfo('basic') }))
    await page.locator('.canvas-node').first().waitFor(); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
    if (hardware.layersDiagnostic) {
      hardware.gpuAfterReady = await app.evaluate(async ({ app }) => {
        try { return { features: app.getGPUFeatureStatus(), info: await app.getGPUInfo('complete') } }
        catch (error) { return { error: String(error) } }
      })
    }
    if (process.env.NODUS_EV3_COMPOSITING_PROBE === '1') await page.locator('.react-flow__viewport').evaluate(el => { el.style.willChange = 'transform' })
    if (process.env.NODUS_EV3_EDGE_HITTEST_PROBE === '1') await page.locator('.react-flow__edges, .react-flow__edges *').evaluateAll(elements => { for (const element of elements) element.style.pointerEvents = 'none' })
    if (process.env.NODUS_EV3_EDGE_LAYER_PROBE === '1') await page.locator('.react-flow__edges').evaluate(el => { el.style.transform = 'translateZ(0)' })
    if (process.env.NODUS_EV3_DETAIL_PROBE === '1') {
      await page.locator('.canvas-node > p, .canvas-node__type, .canvas-node footer').evaluateAll(elements => { for (const element of elements) element.style.visibility = 'hidden' })
      await writeFile(join(evidence, 'detail-probe.json'), JSON.stringify({ exploratory: true, change: 'Hide secondary card content at overview; original graph retained' }))
    }
    if (process.env.NODUS_EV3_SVG_BOUNDS_PROBE === '1') { await page.locator('.react-flow__edges > svg').evaluateAll(elements => { for (const element of elements) { element.style.width = '1px'; element.style.height = '1px' } }); await writeFile(join(evidence, 'svg-bounds-probe.json'), JSON.stringify({ exploratory: true, change: '1px outer SVG viewports, overflow and paths retained' })) }
    if (process.env.NODUS_EV3_BACKGROUND_PROBE === '1') { await page.getByRole('button', { name: 'Canvas settings', exact: true }).click(); await page.getByRole('button', { name: 'Plain', exact: true }).click(); await page.keyboard.press('Escape'); await page.keyboard.press('Control+s'); await writeFile(join(evidence, 'background-probe.json'), JSON.stringify({ exploratory: true, change: 'Plain background only; identical 320 nodes/640 edges' })) }
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const readyMs = performance.now() - started
    const viewport = await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight, dpr: window.devicePixelRatio, concurrency: navigator.hardwareConcurrency }))
    const surface = page.locator('.canvas-flow-surface'); const box = await surface.boundingBox()
    windowObserver = await createWindowValidityObserver({ native: benchmarkWindow, page, desktop, evidence, scenario: label })
    const counts = () => page.evaluate(() => ({ surface: Number(document.querySelector('.canvas-flow-surface')?.getAttribute('data-render-count')), nodeRenders: [...document.querySelectorAll('.canvas-node')].reduce((sum, node) => sum + Number(node.getAttribute('data-render-count')), 0), mountedNodes: document.querySelectorAll('.canvas-node').length, mountedEdges: document.querySelectorAll('.semantic-edge').length }))
    const readPanHitTestState = () => page.evaluate(() => {
      const viewport = document.querySelector('.react-flow__viewport')
      const nodes = [...document.querySelectorAll('.react-flow__node-nodus')]
      const edges = [...document.querySelectorAll('.semantic-edge')]
      const labels = [...document.querySelectorAll('.semantic-edge__label')]
      const pointerEvents = elements => [...new Set(elements.map(element => window.getComputedStyle(element).pointerEvents))]
      return { nativePaneDragging: Boolean(viewport?.closest('.react-flow__pane.dragging')), viewportWithinPane: Boolean(viewport?.closest('.react-flow__pane')), mountedNodes: nodes.length, mountedEdges: edges.length, nodePointerEvents: pointerEvents(nodes), edgePointerEvents: pointerEvents(edges), labelPointerEvents: pointerEvents(labels) }
    })
    const assertPanHitTestState = (state, dragging) => {
      assert.equal(state.viewportWithinPane, true, 'Probe selector must match the native pane/viewport hierarchy')
      assert.equal(state.nativePaneDragging, dragging, 'Native pane dragging class must match the real pan gesture')
      assert.equal(state.mountedNodes, count, 'Pan hit-test probe must retain every workload node')
      assert.equal(state.mountedEdges, edgeCount, 'Pan hit-test probe must retain every workload edge')
      for (const values of [state.nodePointerEvents, state.edgePointerEvents, state.labelPointerEvents]) {
        if (dragging) { if (values.length) assert.deepEqual(values, ['none'], 'Hit-testing must be suspended during native pan') }
        else assert.ok(values.every(value => value !== 'none'), 'Hit-testing must be available outside native pan')
      }
    }
    const segments = []
    const measure = async (name, action) => {
      const renderBefore = await counts()
      const windowToken = await windowObserver.begin(name)
      if (!windowToken.precondition.valid) {
        const windowContract = await windowObserver.finish(windowToken, null)
        const result = { name, actionExecuted: false, elapsedMs: 0, timing: null, measurementValidity: 'BENCHMARK_INVALID', reasonCodes: windowContract.reasonCodes, fps: null, rawFps: null, before: renderBefore, after: await counts(), windowContract }
        failures.push({ label, name, error: 'BENCHMARK_INVALID before measurement', reasonCodes: windowContract.reasonCodes })
        segments.push(result)
        return result
      }
      const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable')
      const memoryBefore = await cdp.send('Performance.getMetrics')
      const trace = []; const tracing = process.env.NODUS_EV3_TRACE === '1' && name === 'pan'
      if (tracing) { cdp.on('Tracing.dataCollected', event => trace.push(...event.value)); await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink,cc', options: 'record-as-much-as-possible' }) }
      if (process.env.NODUS_EV3_PROFILE === '1') { await cdp.send('Profiler.enable'); await cdp.send('Profiler.start') }
      const layerDiagnostics = hardware.layersDiagnostic && name === 'pan' ? await beginLayerDiagnostics(cdp) : null
      await page.evaluate(() => { window.__ev3Frames = []; window.__ev3Transforms = new Set(); window.__ev3Measure = true; let previous = performance.now(); const tick = now => { if (!window.__ev3Measure) return; window.__ev3Frames.push(now - previous); window.__ev3Transforms.add(document.querySelector('.react-flow__viewport')?.getAttribute('style')); previous = now; requestAnimationFrame(tick) }; requestAnimationFrame(tick) })
      layerDiagnostics?.start()
      const start = performance.now(); await action(); const elapsedMs = performance.now() - start
      const frames = await page.evaluate(() => { window.__ev3Measure = false; return window.__ev3Frames.slice(1) })
      layerDiagnostics?.stop()
      const rawTotal = frames.reduce((sum, frame) => sum + frame, 0)
      const rawFps = frames.length ? frames.length * 1000 / rawTotal : null
      const windowContract = await windowObserver.finish(windowToken, rawFps)
      const measurementValidity = windowContract.status
      if (!windowContract.valid) failures.push({ label, name, error: 'BENCHMARK_INVALID during measurement', reasonCodes: windowContract.reasonCodes, windowStateBefore: windowContract.before, windowStateAfter: windowContract.after })
      const viewportTransforms = await page.evaluate(() => window.__ev3Transforms.size)
      if (name === 'pan' || name === 'pinch-wheel-zoom') assert.ok(viewportTransforms > 1, `${name} did not change the actual viewport`)
      const memoryAfter = await cdp.send('Performance.getMetrics')
      if (tracing) { const complete = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve)); await cdp.send('Tracing.end'); await complete; await writeFile(join(evidence, `${label}-${name}.trace.json`), JSON.stringify({ traceEvents: trace })); const totals = new Map(); for (const event of trace.filter(event => event.ph === 'X')) { const prior = totals.get(event.name) ?? { name: event.name, count: 0, totalMs: 0 }; prior.count++; prior.totalMs += (event.dur ?? 0) / 1000; totals.set(event.name, prior) } await writeFile(join(evidence, 'trace-summary.json'), JSON.stringify([...totals.values()].sort((a,b) => b.totalMs-a.totalMs), null, 2)) }
      if (process.env.NODUS_EV3_PROFILE === '1') await writeFile(join(evidence, `${label}-${name}.cpuprofile`), JSON.stringify((await cdp.send('Profiler.stop')).profile))
      if (layerDiagnostics) await writeFile(join(evidence, `${label}-${name}-layers.json`), JSON.stringify(await layerDiagnostics.report(), null, 2))
      await cdp.detach()
      const sorted = [...frames].sort((a, b) => a - b)
      const metric = metrics => metrics.metrics.find(metric => metric.name === 'JSHeapUsedSize')?.value ?? null
      const timing = Object.fromEntries(['TaskDuration', 'ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration'].map(key => [key, (memoryAfter.metrics.find(item => item.name === key)?.value ?? 0) - (memoryBefore.metrics.find(item => item.name === key)?.value ?? 0)]))
      const result = { name, actionExecuted: true, elapsedMs, timing, measurementValidity, reasonCodes: windowContract.reasonCodes, viewportTransforms, frames: frames.length, fps: windowContract.fps, rawFps, medianFrameMs: windowContract.valid ? sorted[Math.floor(sorted.length / 2)] ?? null : null, rawMedianFrameMs: sorted[Math.floor(sorted.length / 2)] ?? null, p95FrameMs: windowContract.valid ? sorted[Math.floor(sorted.length * .95)] ?? null : null, rawP95FrameMs: sorted[Math.floor(sorted.length * .95)] ?? null, framesOver33ms: windowContract.valid ? frames.filter(value => value > 33.34).length : null, rawFramesOver33ms: frames.filter(value => value > 33.34).length, heapBefore: metric(memoryBefore), heapAfter: metric(memoryAfter), before: renderBefore, after: await counts(), windowContract }
      segments.push(result); return result
    }
    const panHitTestStyle = panHitTestEvidence ? await page.addStyleTag({ content: `${panHitTestEvidence.selector} { pointer-events: none !important; }` }) : null
    if (panHitTestEvidence) { panHitTestEvidence.before = await readPanHitTestState(); assertPanHitTestState(panHitTestEvidence.before, false) }
    await measure('pan', async () => {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down({ button: 'middle' })
      for (let step = 0; step < 90; step++) {
        await page.mouse.move(box.x + box.width / 2 + Math.sin(step / 12) * 110, box.y + box.height / 2 + Math.cos(step / 12) * 60); await sleep(16)
        if (panHitTestEvidence && step === 0) {
          await page.waitForFunction(() => Boolean(document.querySelector('.react-flow__pane.dragging .react-flow__viewport')), undefined, { timeout: 5000 })
          panHitTestEvidence.during = await readPanHitTestState(); assertPanHitTestState(panHitTestEvidence.during, true)
        }
      }
      await page.mouse.up({ button: 'middle' })
    })
    if (panHitTestEvidence) {
      await page.waitForFunction(() => !document.querySelector('.react-flow__pane.dragging'), undefined, { timeout: 5000 })
      panHitTestEvidence.after = await readPanHitTestState(); assertPanHitTestState(panHitTestEvidence.after, false)
      await panHitTestStyle.evaluate(element => element.remove())
      await writeFile(join(evidence, `${label}-pan-hittest-probe.json`), JSON.stringify(panHitTestEvidence, null, 2))
    }
    await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
    await measure('pinch-wheel-zoom', async () => { await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.keyboard.down('Control'); for (let step = 0; step < 60; step++) { await page.mouse.wheel(0, step < 30 ? -4 : 4); await sleep(16) } await page.keyboard.up('Control') })
    await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click(); await page.getByRole('button', { name: 'Edit', exact: true }).click()
    const frameBefore = await page.locator('.react-flow__node-frame').getAttribute('style')
    const frameBox = await page.locator('.canvas-frame__title').boundingBox()
    const frameHit = await page.evaluate(({x,y}) => document.elementFromPoint(x,y)?.outerHTML, {x: frameBox.x + frameBox.width / 2, y: frameBox.y + frameBox.height / 2})
    const debugWin = await app.browserWindow(page); await writeFile(join(evidence, `${label}-before-frame.png`), Buffer.from(await debugWin.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64')), 'base64'))
    await writeFile(join(evidence, `${label}-frame-target.json`), JSON.stringify({frameBox,frameHit,segments},null,2))
    const frameSegment = await measure('frame-drag-with-children', async () => { const title = await page.locator('.canvas-frame__title').boundingBox(); await page.mouse.move(title.x + title.width / 2, title.y + title.height / 2); await page.mouse.down(); for (let step = 1; step <= 60; step++) { await page.mouse.move(title.x + title.width / 2 + step, title.y + title.height / 2 + step / 2); await sleep(16) } await page.mouse.up() })
    if (frameSegment.actionExecuted) {
      assert.notEqual(await page.locator('.react-flow__node-frame').getAttribute('style'), frameBefore, 'Frame drag must actually move its geometry')
      // Restore the moved children before measuring selection: a 60px overview drag
      // spans several world-space rows and can legitimately overlap other cards.
      await page.getByRole('button', { name: 'Undo structure', exact: true }).click()
    }
    const operations = {}
    let operationStart = performance.now(); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click(); await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))); operations.fitMs = performance.now() - operationStart
    operationStart = performance.now(); await page.locator(`.react-flow__node-nodus[data-id="${graph.nodeIds[0]}"]`).click(); await page.locator(`.react-flow__node-nodus[data-id="${graph.nodeIds[1]}"]`).click({ modifiers: ['Shift'] }); operations.multiSelectMs = performance.now() - operationStart
    operationStart = performance.now(); await page.getByRole('button', { name: 'Add note node', exact: true }).click(); await page.getByRole('button', { name: 'Undo structure', exact: true }).click(); operations.createRemoveMs = performance.now() - operationStart
    await page.keyboard.press('Control+s'); await page.waitForFunction(() => document.querySelector('.canvas-save-status')?.textContent === 'Saved locally')
    const win = await app.browserWindow(page); await writeFile(join(evidence, `${label}.png`), Buffer.from(await win.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64')), 'base64'))
    const final = await page.evaluate(async projectId => window.nodus.canvasStructure.snapshot(projectId), graph.projectId)
    assert.equal(final.structure.nodes.length, count); assert.deepEqual(pageErrors, [])
    const result = { label, count, edgeCount, readyMs, viewport, complexity: 'Shipped six-type Nodus custom cards: SVG icon, title, type, description, runtime footer, ports, selection/resizer; semantic bezier edges with representative state labels/motion. Not 100 embedded terminal/editor instances.', segments, operations, rendered: await counts(), appMetrics: await app.evaluate(({ app }) => app.getAppMetrics()), pageErrors, lifecycleEvents, windowValidity: { initialValidity: windowObserver.initialValidity, initialRecovery: windowObserver.initialRecovery, expected: windowObserver.expected } }
    results.push(result); await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'IN_PROGRESS', hardware, results, failures }, null, 2))
  } catch (error) { failures.push({ label, error: String(error), stack: error.stack, lifecycleEvents }); if (panHitTestEvidence) await writeFile(join(evidence, `${label}-pan-hittest-probe.json`), JSON.stringify(panHitTestEvidence, null, 2)); await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'FAIL', hardware, results, failures }, null, 2)); throw error }
  finally {
    if (windowObserver) {
      try { await windowObserver.stop() } catch (error) { failures.push({ label, error: `Window observer cleanup failed: ${String(error)}` }) }
    }
    if (app) await app.close()
  }
}
const targets = results.map(result => {
  const invalid = result.segments.some(segment => segment.measurementValidity !== 'PERFORMANCE_VALID')
  return { label: result.label, minimumInteractionFps: invalid ? null : Math.min(...result.segments.map(segment => segment.fps)), referenceFps: result.label === 'stress' ? 30 : 60, performanceEvaluated: !invalid }
})
const benchmarkInvalid = targets.some(target => !target.performanceEvaluated)
const targetMet = targets.length > 0 && !benchmarkInvalid && targets.every(target => target.minimumInteractionFps >= (target.referenceFps === 60 ? 57 : 30))
const status = benchmarkInvalid ? 'BENCHMARK_INVALID' : !targetMet ? 'PERFORMANCE_FAIL' : exploratory ? 'PROBE_TARGET_MET' : results.length === 3 ? 'PASS' : 'SCOPED_TARGET_MET'
await writeFile(join(evidence, 'result.json'), JSON.stringify({ status, methodology: 'Native Electron production build, real mouse/wheel input and RAF frame intervals. Approximate 60fps accepts 57fps (5% scheduler tolerance); stress floor 30fps. One explicit recovery is permitted before measurement; no recovery occurs during measurement. Native Electron, renderer and Win32 foreground state are observed. Invalid measurements retain raw timing but expose no FPS for performance evaluation.', hardware, results, targets, failures }, null, 2))
process.stdout.write(JSON.stringify({ status, evidence, targets }) + '\n')
if (status === 'BENCHMARK_INVALID') process.exitCode = 2
else if (!targetMet) process.exitCode = 1

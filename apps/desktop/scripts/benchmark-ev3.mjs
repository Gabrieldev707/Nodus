/* global Buffer, process, window, document, performance, requestAnimationFrame, navigator, setTimeout */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { cpus, totalmem, tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'
import { seedBenchmark } from './ev3-fixture.mjs'
const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const evidence = resolve(desktop, '../../docs/evidence/ev3', `benchmark-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
const results = []; const failures = []
const exploratory = ['NODUS_EV3_COMPOSITING_PROBE', 'NODUS_EV3_EDGE_HITTEST_PROBE', 'NODUS_EV3_EDGE_LAYER_PROBE', 'NODUS_EV3_DETAIL_PROBE', 'NODUS_EV3_SVG_BOUNDS_PROBE', 'NODUS_EV3_BACKGROUND_PROBE', 'NODUS_EV3_PROFILE', 'NODUS_EV3_TRACE'].some(key => process.env[key] === '1')
const sleep = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds))
const hardware = { cpu: cpus()[0]?.model, logicalCpus: cpus().length, memoryGiB: totalmem() / 1024 ** 3, platform: process.platform, node: process.version, compositingProbe: process.env.NODUS_EV3_COMPOSITING_PROBE === '1', edgeHitTestProbe: process.env.NODUS_EV3_EDGE_HITTEST_PROBE === '1', edgeLayerProbe: process.env.NODUS_EV3_EDGE_LAYER_PROBE === '1', profiled: process.env.NODUS_EV3_PROFILE === '1' }
hardware.exploratory = exploratory
hardware.fixtureOrdering = 'Fixed synthetic IDs; row-major nodes and source-order edges. Original random-ID runs retained.'
for (const [count, edgeCount, label] of [[24, 48, 'normal'], [100, 200, 'reference'], [320, 640, 'stress']]) {
  if (process.env.NODUS_EV3_BENCH_SCENARIO && process.env.NODUS_EV3_BENCH_SCENARIO !== label) continue
  const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev3-bench-')); const graph = await seedBenchmark(fixture, count, edgeCount)
  let app
  try {
    const started = performance.now()
    app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: fixture, env: { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }, timeout: 60000 })
    const page = await app.firstWindow(); const pageErrors = []; page.on('pageerror', error => pageErrors.push(error.message))
    hardware.gpu = await app.evaluate(async ({ app }) => ({ features: app.getGPUFeatureStatus(), info: await app.getGPUInfo('basic') }))
    await page.locator('.canvas-node').first().waitFor(); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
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
    const counts = () => page.evaluate(() => ({ surface: Number(document.querySelector('.canvas-flow-surface')?.getAttribute('data-render-count')), nodeRenders: [...document.querySelectorAll('.canvas-node')].reduce((sum, node) => sum + Number(node.getAttribute('data-render-count')), 0), mountedNodes: document.querySelectorAll('.canvas-node').length, mountedEdges: document.querySelectorAll('.semantic-edge').length }))
    const segments = []
    const measure = async (name, action) => {
      const before = await counts(); const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable')
      const memoryBefore = await cdp.send('Performance.getMetrics')
      const trace = []; const tracing = process.env.NODUS_EV3_TRACE === '1' && name === 'pan'
      if (tracing) { cdp.on('Tracing.dataCollected', event => trace.push(...event.value)); await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink,cc', options: 'record-as-much-as-possible' }) }
      if (process.env.NODUS_EV3_PROFILE === '1') { await cdp.send('Profiler.enable'); await cdp.send('Profiler.start') }
      await page.evaluate(() => { window.__ev3Frames = []; window.__ev3Transforms = new Set(); window.__ev3Measure = true; let previous = performance.now(); const tick = now => { if (!window.__ev3Measure) return; window.__ev3Frames.push(now - previous); window.__ev3Transforms.add(document.querySelector('.react-flow__viewport')?.getAttribute('style')); previous = now; requestAnimationFrame(tick) }; requestAnimationFrame(tick) })
      const start = performance.now(); await action(); const elapsedMs = performance.now() - start
      const frames = await page.evaluate(() => { window.__ev3Measure = false; return window.__ev3Frames.slice(1) })
      const viewportTransforms = await page.evaluate(() => window.__ev3Transforms.size)
      if (name === 'pan' || name === 'pinch-wheel-zoom') assert.ok(viewportTransforms > 1, `${name} did not change the actual viewport`)
      const memoryAfter = await cdp.send('Performance.getMetrics')
      if (tracing) { const complete = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve)); await cdp.send('Tracing.end'); await complete; await writeFile(join(evidence, `${label}-${name}.trace.json`), JSON.stringify({ traceEvents: trace })); const totals = new Map(); for (const event of trace.filter(event => event.ph === 'X')) { const prior = totals.get(event.name) ?? { name: event.name, count: 0, totalMs: 0 }; prior.count++; prior.totalMs += (event.dur ?? 0) / 1000; totals.set(event.name, prior) } await writeFile(join(evidence, 'trace-summary.json'), JSON.stringify([...totals.values()].sort((a,b) => b.totalMs-a.totalMs), null, 2)) }
      if (process.env.NODUS_EV3_PROFILE === '1') await writeFile(join(evidence, `${label}-${name}.cpuprofile`), JSON.stringify((await cdp.send('Profiler.stop')).profile))
      await cdp.detach()
      const sorted = [...frames].sort((a, b) => a - b); const total = frames.reduce((a, b) => a + b, 0)
      const metric = metrics => metrics.metrics.find(metric => metric.name === 'JSHeapUsedSize')?.value ?? null
      const timing = Object.fromEntries(['TaskDuration', 'ScriptDuration', 'LayoutDuration', 'RecalcStyleDuration'].map(key => [key, (memoryAfter.metrics.find(item => item.name === key)?.value ?? 0) - (memoryBefore.metrics.find(item => item.name === key)?.value ?? 0)]))
      const result = { name, elapsedMs, timing, viewportTransforms, frames: frames.length, fps: frames.length ? frames.length * 1000 / total : null, medianFrameMs: sorted[Math.floor(sorted.length / 2)] ?? null, p95FrameMs: sorted[Math.floor(sorted.length * .95)] ?? null, framesOver33ms: frames.filter(value => value > 33.34).length, heapBefore: metric(memoryBefore), heapAfter: metric(memoryAfter), before, after: await counts() }
      segments.push(result); return result
    }
    await measure('pan', async () => { await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down({ button: 'middle' }); for (let step = 0; step < 90; step++) { await page.mouse.move(box.x + box.width / 2 + Math.sin(step / 12) * 110, box.y + box.height / 2 + Math.cos(step / 12) * 60); await sleep(16) } await page.mouse.up({ button: 'middle' }) })
    await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
    await measure('pinch-wheel-zoom', async () => { await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.keyboard.down('Control'); for (let step = 0; step < 60; step++) { await page.mouse.wheel(0, step < 30 ? -4 : 4); await sleep(16) } await page.keyboard.up('Control') })
    await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click(); await page.getByRole('button', { name: 'Edit', exact: true }).click()
    const frameBefore = await page.locator('.react-flow__node-frame').getAttribute('style')
    const frameBox = await page.locator('.canvas-frame__title').boundingBox()
    const frameHit = await page.evaluate(({x,y}) => document.elementFromPoint(x,y)?.outerHTML, {x: frameBox.x + frameBox.width / 2, y: frameBox.y + frameBox.height / 2})
    const debugWin = await app.browserWindow(page); await writeFile(join(evidence, `${label}-before-frame.png`), Buffer.from(await debugWin.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64')), 'base64'))
    await writeFile(join(evidence, `${label}-frame-target.json`), JSON.stringify({frameBox,frameHit,segments},null,2))
    await measure('frame-drag-with-children', async () => { const title = await page.locator('.canvas-frame__title').boundingBox(); await page.mouse.move(title.x + title.width / 2, title.y + title.height / 2); await page.mouse.down(); for (let step = 1; step <= 60; step++) { await page.mouse.move(title.x + title.width / 2 + step, title.y + title.height / 2 + step / 2); await sleep(16) } await page.mouse.up() })
    assert.notEqual(await page.locator('.react-flow__node-frame').getAttribute('style'), frameBefore, 'Frame drag must actually move its geometry')
    // Restore the moved children before measuring selection: a 60px overview drag
    // spans several world-space rows and can legitimately overlap other cards.
    await page.getByRole('button', { name: 'Undo structure', exact: true }).click()
    const operations = {}
    let operationStart = performance.now(); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click(); await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))); operations.fitMs = performance.now() - operationStart
    operationStart = performance.now(); await page.locator(`.react-flow__node-nodus[data-id="${graph.nodeIds[0]}"]`).click(); await page.locator(`.react-flow__node-nodus[data-id="${graph.nodeIds[1]}"]`).click({ modifiers: ['Shift'] }); operations.multiSelectMs = performance.now() - operationStart
    operationStart = performance.now(); await page.getByRole('button', { name: 'Add note node', exact: true }).click(); await page.getByRole('button', { name: 'Undo structure', exact: true }).click(); operations.createRemoveMs = performance.now() - operationStart
    await page.keyboard.press('Control+s'); await page.waitForFunction(() => document.querySelector('.canvas-save-status')?.textContent === 'Saved locally')
    const win = await app.browserWindow(page); await writeFile(join(evidence, `${label}.png`), Buffer.from(await win.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64')), 'base64'))
    const final = await page.evaluate(async projectId => window.nodus.canvasStructure.snapshot(projectId), graph.projectId)
    assert.equal(final.structure.nodes.length, count); assert.deepEqual(pageErrors, [])
    const result = { label, count, edgeCount, readyMs, viewport, complexity: 'Shipped six-type Nodus custom cards: SVG icon, title, type, description, runtime footer, ports, selection/resizer; semantic bezier edges with representative state labels/motion. Not 100 embedded terminal/editor instances.', segments, operations, rendered: await counts(), appMetrics: await app.evaluate(({ app }) => app.getAppMetrics()), pageErrors }
    results.push(result); await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'IN_PROGRESS', hardware, results, failures }, null, 2))
  } catch (error) { failures.push({ label, error: String(error), stack: error.stack }); await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'FAIL', hardware, results, failures }, null, 2)); throw error }
  finally { if (app) await app.close() }
}
const targets = results.map(result => ({ label: result.label, minimumInteractionFps: Math.min(...result.segments.map(segment => segment.fps ?? 0)), referenceFps: result.label === 'stress' ? 30 : 60 }))
const targetMet = targets.length > 0 && targets.every(target => target.minimumInteractionFps >= (target.referenceFps === 60 ? 57 : 30))
const status = !targetMet ? 'BELOW_TARGET' : exploratory ? 'PROBE_TARGET_MET' : results.length === 3 ? 'PASS' : 'SCOPED_TARGET_MET'
await writeFile(join(evidence, 'result.json'), JSON.stringify({ status, methodology: 'Native Electron production build, real mouse/wheel input and RAF frame intervals. Approximate 60fps accepts 57fps (5% scheduler tolerance); stress floor 30fps. Latencies include automation overhead. No FPS inferred from unit-test timing.', hardware, results, targets, failures }, null, 2))
process.stdout.write(JSON.stringify({ status, evidence, targets }) + '\n')
if (!targetMet) process.exitCode = 1

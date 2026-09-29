/* global Buffer, process, window, document, performance, requestAnimationFrame, setTimeout */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'
import { seedBenchmark } from './ev3-fixture.mjs'

// Diagnostic only: injected instrumentation/omissions never establish acceptance.
const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const evidence = resolve(desktop, '../../docs/evidence/ev3', `profile-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev3-profile-'))
await seedBenchmark(fixture, 320, 640)
const results = []; let app
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
try {
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: fixture, env: { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }, timeout: 60000 })
  const page = await app.firstWindow(); page.setDefaultTimeout(15000)
  const win = await app.browserWindow(page)
  await win.evaluate(win => { win.show(); win.setAlwaysOnTop(true); win.focus() })
  // Installed before reload so React's production renderer reports real commits.
  await page.context().addInitScript(() => {
    window.__reactProfile = { active: false, commits: [], overheadMs: 0, injected: false }
    window.__REACT_DEVTOOLS_GLOBAL_HOOK__ = {
      supportsFiber: true, renderers: new Map(), inject(renderer) { this.renderers.set(1, renderer); window.__reactProfile.injected = true; return 1 },
      onCommitFiberUnmount() {}, onPostCommitFiberRoot() {},
      onCommitFiberRoot(_id, root) {
        window.__ev3Root = root
        const record = window.__reactProfile; if (!record.active) return
        const started = performance.now(); const work = {}; let visited = 0
        // Bailouts retain old child fibers and their PerformedWork flags. Exclude
        // those identities, otherwise unchanged descendants appear to render.
        const old = new Set(); const remember = fiber => { if (!fiber) return; old.add(fiber); remember(fiber.child); remember(fiber.sibling) }; remember(root.current.alternate)
        const visit = fiber => {
          if (!fiber) return; visited++
          if (!old.has(fiber) && (fiber.flags & 1) && typeof fiber.type !== 'string') {
            const type = fiber.type; let label = type?.displayName ?? type?.name ?? type?.render?.name ?? `tag:${fiber.tag}`
            let child = fiber.child; let depth = 0
            while (child && depth++ < 8 && typeof child.type !== 'string') child = child.child
            const cls = child?.memoizedProps?.className
            if (typeof cls === 'string') label += ` [${cls.split(' ').slice(0, 2).join(' ')}]`
            work[label] = (work[label] ?? 0) + 1
          }
          visit(fiber.child); visit(fiber.sibling)
        }
        visit(root.current); record.commits.push({ at: performance.now(), visited, work }); record.overheadMs += performance.now() - started
      },
    }
  })
  await page.reload(); await page.locator('.canvas-node').first().waitFor()
  await win.evaluate(win => { win.show(); win.setAlwaysOnTop(true); win.focus() })
  const box = await page.locator('.canvas-flow-surface').boundingBox()
  const hardware = await app.evaluate(async ({ app }) => ({ gpu: await app.getGPUInfo('complete'), features: app.getGPUFeatureStatus(), versions: process.versions }))
  const conditions = process.env.NODUS_EV3_PROFILE_SET === 'EXECUTION' ? [
    ['normal-1', '.react-flow__edges { will-change: auto; }'],
    ['minimap-off-1', '.react-flow__edges { will-change: auto; }'],
    ['normal-2', '.react-flow__edges { will-change: auto; }'],
    ['background-off', '.react-flow__edges { will-change: auto; }'],
    ['normal-3', '.react-flow__edges { will-change: auto; }'],
    ['minimap-off-2', '.react-flow__edges { will-change: auto; }'],
    ['normal-4', '.react-flow__edges { will-change: auto; }'],
  ] : process.env.NODUS_EV3_PROFILE_SET === 'CACHE' ? [
    ['normal-1', '.react-flow__edges { will-change: auto; }'],
    ['viewport-cache-1', '.react-flow__edges { will-change: auto; } .react-flow__viewport { will-change: transform; }'],
    ['normal-2', '.react-flow__edges { will-change: auto; }'],
    ['viewport-cache-2', '.react-flow__edges { will-change: auto; } .react-flow__viewport { will-change: transform; }'],
    ['normal-3', '.react-flow__edges { will-change: auto; }'],
    ['no-edge-hit-paths', '.react-flow__edges { will-change: auto; } .react-flow__edge-interaction { display: none !important; }'],
    ['normal-4', '.react-flow__edges { will-change: auto; }'],
    ['no-markers', '.react-flow__edges { will-change: auto; } .react-flow__edge-path { marker-end: none !important; }'],
    ['normal-5', '.react-flow__edges { will-change: auto; }'],
    ['secondary-detail-lod', '.react-flow__edges { will-change: auto; } .canvas-node > p, .canvas-node__type, .canvas-node__icon { visibility: hidden !important; } .semantic-edge__label { visibility: hidden !important; }'],
    ['normal-6', '.react-flow__edges { will-change: auto; }'],
  ] : process.env.NODUS_EV3_PROFILE_SET === 'STORES' ? [['profile-normal', '']] : process.env.NODUS_EV3_PROFILE_SET === 'EDGES' ? [
    ['normal-1', ''],
    ['edge-layer-1', '.react-flow__edges { will-change: transform; }'],
    ['normal-2', ''],
    ['edge-layer-2', '.react-flow__edges { will-change: transform; }'],
    ['normal-3', ''],
    ['svg-bounds-1', '.react-flow__edges > svg { width: 1px !important; height: 1px !important; }'],
    ['normal-4', ''],
    ['svg-bounds-2', '.react-flow__edges > svg { width: 1px !important; height: 1px !important; }'],
    ['normal-5', ''],
    ['profile-normal', ''],
  ] : [
    ['normal-before', ''],
    ['no-connection-animation', '.semantic-edge__pulse { visibility: hidden !important; }'],
    ['no-edge-labels', '.semantic-edge__label { visibility: hidden !important; }'],
    ['no-minimap-drawing', '.canvas-minimap-region { visibility: hidden !important; }'],
    ['no-background-drawing', '.react-flow__background { visibility: hidden !important; }'],
    ['no-css-effects', '.canvas-flow-surface * { box-shadow: none !important; filter: none !important; backdrop-filter: none !important; text-shadow: none !important; animation: none !important; }'],
    ['no-edge-drawing', '.react-flow__edges, .react-flow__edges *, .semantic-edge__label { visibility: hidden !important; }'],
    ['no-secondary-node-detail', '.canvas-node > p, .canvas-node__type { visibility: hidden !important; }'],
    ['normal-after', ''],
    ['profile-normal', ''],
  ]
  for (const [condition, css] of conditions) {
    await win.evaluate(win => { win.show(); win.focus() })
    if (process.env.NODUS_EV3_PROFILE_SET === 'EXECUTION') {
      await page.getByRole('button', { name: 'Canvas settings', exact: true }).click()
      await page.getByLabel('Show minimap', { exact: true }).setChecked(!condition.startsWith('minimap-off'))
      await page.getByRole('button', { name: condition === 'background-off' ? 'Plain' : 'Dots', exact: true }).click()
      await page.keyboard.press('Escape'); await page.keyboard.press('Control+s'); await page.waitForFunction(() => document.querySelector('.canvas-save-status')?.textContent === 'Saved locally')
    }
    await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click(); await sleep(350)
    const style = css ? await page.addStyleTag({ content: css }) : null
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const snapshot = () => page.evaluate(() => ({ surface: document.querySelector('.canvas-flow-surface').getAttribute('data-render-count'), nodes: [...document.querySelectorAll('.canvas-node')].map(el => el.getAttribute('data-render-count')), edges: [...document.querySelectorAll('.semantic-edge')].map(el => el.getAttribute('data-render-count')), viewport: document.querySelector('.react-flow__viewport').getAttribute('style'), selected: document.querySelectorAll('.react-flow__node.selected').length, animations: document.querySelectorAll('animateMotion').length, labels: document.querySelectorAll('.semantic-edge__label').length }))
    const before = await snapshot(); assert.equal(before.nodes.length, 320); assert.equal(before.edges.length, 640)
    const profiled = condition === 'profile-normal'; const cdp = await page.context().newCDPSession(page)
    await cdp.send('Performance.enable'); const metricsBefore = await cdp.send('Performance.getMetrics')
    const appBefore = await app.evaluate(({ app }) => app.getAppMetrics())
    const trace = []; const paints = {}; const layers = new Map()
    if (profiled) {
      cdp.on('Tracing.dataCollected', event => trace.push(...event.value))
      cdp.on('LayerTree.layerTreeDidChange', event => { for (const layer of event.layers ?? []) layers.set(layer.layerId, layer) })
      cdp.on('LayerTree.layerPainted', event => { paints[event.layerId] = (paints[event.layerId] ?? 0) + 1 })
      await cdp.send('LayerTree.enable'); await cdp.send('Profiler.enable'); await cdp.send('Profiler.start')
      await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,v8,blink,cc', options: 'record-as-much-as-possible' })
    }
    await page.evaluate(profiled => {
      window.__reactProfile.active = profiled
      window.__pan = { active: true, frames: [], transforms: new Set(), events: 0, mutations: {}, start: performance.now() }
      if (profiled) {
        const stores = new Map(); const find = fiber => { if (!fiber) return; const value = fiber.memoizedProps?.value; if (value?.getState && value?.subscribe && value.getState().transform) stores.set('xyflow', value); if (value?.store?.getState && value?.runtime) stores.set('editor', value.store); find(fiber.child); find(fiber.sibling) }; find(window.__ev3Root?.current)
        window.__pan.stores = {}; window.__pan.unsubscribers = []
        for (const [name, store] of stores) {
          const stats = { updates: 0, nodesChanged: 0, edgesChanged: 0, transformChanged: 0, selectionChanged: 0, structureRevisionChanged: 0, savingChanged: 0 }; window.__pan.stores[name] = stats
          window.__pan.unsubscribers.push(store.subscribe((state, previous) => { stats.updates++; for (const [field, metric] of [['nodes', 'nodesChanged'], ['edges', 'edgesChanged'], ['transform', 'transformChanged'], ['selectedIds', 'selectionChanged'], ['structureRevision', 'structureRevisionChanged'], ['saving', 'savingChanged']]) if (state[field] !== previous[field]) stats[metric]++ }))
        }
        window.__pan.listener = () => window.__pan.events++
        document.addEventListener('mousemove', window.__pan.listener)
        window.__pan.observer = new window.MutationObserver(records => { for (const record of records) { const el = record.target; const key = `${el.nodeName}.${typeof el.className === 'string' ? el.className.split(' ').slice(0, 2).join('.') : el.getAttribute?.('class') ?? ''}:${record.attributeName ?? record.type}`; window.__pan.mutations[key] = (window.__pan.mutations[key] ?? 0) + 1 } })
        window.__pan.observer.observe(document.querySelector('.canvas-workspace'), { attributes: true, subtree: true, childList: true, characterData: true })
      }
      let last = performance.now(); const tick = now => { if (!window.__pan.active) return; window.__pan.frames.push(now - last); window.__pan.transforms.add(document.querySelector('.react-flow__viewport').getAttribute('style')); last = now; requestAnimationFrame(tick) }; requestAnimationFrame(tick)
    }, profiled)
    const started = performance.now()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down({ button: 'middle' })
    for (let step = 0; step < 90; step++) { await page.mouse.move(box.x + box.width / 2 + Math.sin(step / 12) * 110, box.y + box.height / 2 + Math.cos(step / 12) * 60); await sleep(16) }
    await page.mouse.up({ button: 'middle' })
    const elapsedMs = performance.now() - started
    const observation = await page.evaluate(() => { const pan = window.__pan; pan.active = false; pan.observer?.disconnect(); for (const unsubscribe of pan.unsubscribers ?? []) unsubscribe(); if (pan.listener) document.removeEventListener('mousemove', pan.listener); window.__reactProfile.active = false; return { frames: pan.frames.slice(1), viewportTransforms: pan.transforms.size, events: pan.events, mutations: pan.mutations, stores: pan.stores, react: window.__reactProfile } })
    const after = await snapshot(); assert.equal(after.nodes.length, 320); assert.equal(after.edges.length, 640); assert.ok(observation.viewportTransforms > 1)
    const metricsAfter = await cdp.send('Performance.getMetrics'); const appAfter = await app.evaluate(({ app }) => app.getAppMetrics())
    if (profiled) {
      await writeFile(join(evidence, 'renderer.cpuprofile'), JSON.stringify((await cdp.send('Profiler.stop')).profile))
      const complete = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve)); await cdp.send('Tracing.end'); await complete
      await writeFile(join(evidence, 'renderer.trace.json'), JSON.stringify({ traceEvents: trace }))
      const totals = new Map(); for (const event of trace.filter(event => event.ph === 'X')) { const key = `${event.pid}/${event.tid}/${event.name}`; const item = totals.get(key) ?? { name: event.name, pid: event.pid, tid: event.tid, count: 0, totalMs: 0 }; item.count++; item.totalMs += (event.dur ?? 0) / 1000; totals.set(key, item) }
      await writeFile(join(evidence, 'trace-summary.json'), JSON.stringify([...totals.values()].sort((a, b) => b.totalMs - a.totalMs), null, 2))
      const layerDetails = []
      for (const [id, painted] of Object.entries(paints)) { const layer = layers.get(id); let node = null; try { if (layer?.backendNodeId) node = (await cdp.send('DOM.describeNode', { backendNodeId: layer.backendNodeId })).node } catch { /* removed layer */ } layerDetails.push({ painted, layer, node }) }
      await writeFile(join(evidence, 'layers.json'), JSON.stringify(layerDetails, null, 2))
    }
    await cdp.detach()
    const frames = observation.frames; const sorted = [...frames].sort((a, b) => a - b)
    const result = { condition, css, profiled, elapsedMs, fps: frames.length * 1000 / frames.reduce((a, b) => a + b, 0), p95FrameMs: sorted[Math.floor(sorted.length * .95)], windowState: await win.evaluate(win => ({ visible: win.isVisible(), focused: win.isFocused(), minimized: win.isMinimized() })), before, after, observation, metricsBefore, metricsAfter, appBefore, appAfter }
    results.push(result); process.stdout.write(JSON.stringify({ condition, fps: result.fps, p95FrameMs: result.p95FrameMs, commits: observation.react.commits.length }) + '\n')
    if (style) await style.evaluate(el => el.remove())
    await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'DIAGNOSTIC_NOT_ACCEPTANCE', hardware, fixture, results }, null, 2))
  }
  await writeFile(join(evidence, 'restored.png'), Buffer.from(await win.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64')), 'base64'))
  process.stdout.write(JSON.stringify({ evidence }) + '\n')
} catch (error) { await writeFile(join(evidence, 'failure.json'), JSON.stringify({ error: String(error), stack: error.stack, completedConditions: results.length }, null, 2)); throw error }
finally { if (app) await app.close() }

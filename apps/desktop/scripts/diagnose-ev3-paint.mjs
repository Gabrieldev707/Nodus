/* global Buffer, process, window, document, performance, requestAnimationFrame, setTimeout */
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'
import { seedBenchmark } from './ev3-fixture.mjs'

// Causal diagnostic only. Hidden drawing conditions can never establish acceptance.
const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev3-paint-'))
const evidence = resolve(desktop, '../../docs/evidence/ev3', `paint-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true })
await seedBenchmark(fixture, 320, 640)
const results = []; let app
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
try {
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: fixture, env: { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }, timeout: 60000 })
  const page = await app.firstWindow(); page.setDefaultTimeout(10000)
  const win = await app.browserWindow(page)
  await win.evaluate(win => { win.show(); win.setAlwaysOnTop(true); win.focus() })
  await page.locator('.canvas-node').first().waitFor()
  const box = await page.locator('.canvas-flow-surface').boundingBox()
  const conditions = process.env.NODUS_EV3_PAINT_FOCUS === 'COMPOSITION' ? [
    ['all-before', ''],
    ['complete-nodes-first-pan', '.react-flow__node-nodus { will-change: transform; }'],
    ['complete-nodes-second-pan', '.react-flow__node-nodus { will-change: transform; }'],
    ['all-after', ''],
  ] : [
    ['all-before', ''],
    ['without-edge-paint', '.react-flow__edges, .react-flow__edges *, .react-flow__edgelabel-renderer, .react-flow__edgelabel-renderer * { visibility: hidden !important; }'],
    ['without-node-paint', '.canvas-node, .canvas-node * { visibility: hidden !important; }'],
    ['composited-node-cards', '.canvas-node { will-change: transform; }'],
    ['composited-complete-nodes', '.react-flow__node-nodus { will-change: transform; }'],
    ['without-card-content', '.canvas-node > header, .canvas-node > p, .canvas-node > footer { visibility: hidden !important; }'],
    ['without-card-surfaces', '.canvas-node, .canvas-node__icon { background: transparent !important; border-color: transparent !important; border-radius: 0 !important; }'],
    ['all-after', ''],
  ]
  for (const [condition, css] of conditions) {
    await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
    const style = css ? await page.addStyleTag({ content: css }) : null
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const before = await page.evaluate(() => ({ nodes: document.querySelectorAll('.canvas-node').length, edges: document.querySelectorAll('.semantic-edge').length, renders: document.querySelector('.canvas-flow-surface').getAttribute('data-render-count') }))
    assert.equal(before.nodes, 320); assert.equal(before.edges, 640)
    await page.evaluate(() => { window.__paintFrames = []; window.__paintActive = true; let last = performance.now(); const frame = now => { if (!window.__paintActive) return; window.__paintFrames.push(now - last); last = now; requestAnimationFrame(frame) }; requestAnimationFrame(frame) })
    const started = performance.now()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down({ button: 'middle' })
    for (let step = 0; step < 60; step++) {
      await page.mouse.move(box.x + box.width / 2 + Math.sin(step / 12) * 110, box.y + box.height / 2 + Math.cos(step / 12) * 60)
      await sleep(16)
    }
    await page.mouse.up({ button: 'middle' })
    const frames = await page.evaluate(() => { window.__paintActive = false; return window.__paintFrames.slice(1) })
    const sum = frames.reduce((a, b) => a + b, 0); const sorted = [...frames].sort((a, b) => a - b)
    const result = { condition, css, elapsedMs: performance.now() - started, fps: frames.length * 1000 / sum, p95FrameMs: sorted[Math.floor(sorted.length * .95)], before, windowState: await win.evaluate(win => ({ focused: win.isFocused(), visible: win.isVisible(), minimized: win.isMinimized() })) }
    results.push(result); process.stdout.write(JSON.stringify(result) + '\n')
    if (style) await style.evaluate(el => el.remove())
    await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'DIAGNOSTIC_IN_PROGRESS', fixture, results }, null, 2))
  }
  await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  await writeFile(join(evidence, 'restored.png'), Buffer.from(await win.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64')), 'base64'))
  await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'DIAGNOSTIC_COMPLETE_NOT_ACCEPTANCE', methodology: 'Same synthetic graph/window, paired before/after full drawing around isolated drawing omissions. No hidden-drawing condition is a performance PASS. No product modifications.', fixture, results }, null, 2))
  process.stdout.write(JSON.stringify({ evidence }) + '\n')
} catch (error) {
  await writeFile(join(evidence, 'result.json'), JSON.stringify({ status: 'DIAGNOSTIC_FAILED', fixture, results, error: String(error) }, null, 2)); throw error
} finally { if (app) await app.close() }

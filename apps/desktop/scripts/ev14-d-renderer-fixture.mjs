/* global window, document */
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { Script } from 'node:vm'
import { URL } from 'node:url'
import { chromium } from 'playwright'
import { buildCanvasFixture } from './ev13-e-fixture.mjs'
import { waitForD02Ready } from './ev14-d-d02-ready.mjs'

const repo = resolve(import.meta.dirname, '../../..')
const desktop = resolve(repo, 'apps/desktop')
const browserPath = 'C:/Program Files/Google/Chrome/Application/chrome.exe'
// Numeric representation tolerance only: 1e-6 rejects every material scale change.
export const DPR_EQUIVALENCE_EPSILON = 1e-6
export const isUnitDpr = value => Number.isFinite(value) && Math.abs(value - 1) < DPR_EQUIVALENCE_EPSILON

export function assertRendererPresentation(state, cell) {
  assert.equal(state.nodes, cell.workload.nodes)
  assert.equal(state.edges, cell.workload.edges)
  assert.equal(state.focus, true)
  assert.equal(state.visible, true)
  assert.ok(isUnitDpr(state.dpr), 'D02_DPR_UNQUALIFIED')
  assert.equal(state.width, 1440)
  assert.equal(state.height, 900)
  assert.ok(state.gpu && !/SwiftShader|software/i.test(state.gpu), 'D02_HARDWARE_GPU_UNQUALIFIED')
  return true
}

function sliceBetween(source, start, end, label) {
  const from = source.lastIndexOf(start)
  const to = source.indexOf(end, from + start.length)
  if (from < 0 || to < 0) throw new Error(`D02_FIXTURE_SOURCE_BOUNDARY_MISSING:${label}`)
  return source.slice(from, to)
}

export async function rendererFixtureScripts(graph) {
  const accepted = (await readFile(resolve(desktop, 'scripts/capture-pre-ev13-execution-connections.mjs'), 'utf8')).replaceAll('\r\n', '\n')
  const foundation = (await readFile(resolve(desktop, 'scripts/acceptance-ev13-a.mjs'), 'utf8')).replaceAll('\r\n', '\n')
  const visual = (await readFile(resolve(desktop, 'scripts/acceptance-ev13-d.mjs'), 'utf8')).replaceAll('\r\n', '\n')
  const benchmark = (await readFile(resolve(desktop, 'scripts/benchmark-ev13-e.mjs'), 'utf8')).replaceAll('\r\n', '\n')
  const init = [accepted, foundation, visual].map((source, index) => {
    const body = sliceBetween(source, 'await context.addInitScript(() => {', '\n})', `preload-${index}`)
    return `(() => {${body.slice('await context.addInitScript(() => {'.length)}\n})()`
  })
  const fixtureFunction = sliceBetween(benchmark, 'function installFixture(graph) {', '\nconst server = createServer', 'ev13-e-install-fixture')
  const script = [...init, `${fixtureFunction}\ninstallFixture(${JSON.stringify(graph)});`].join(';\n')
  new Script(script)
  return script
}

export async function launchD02RendererCell(cell, signal, { onReadinessObservation = async () => {} } = {}) {
  if (signal?.aborted) throw new Error('FORMAL_CANCELLED')
  const graph = buildCanvasFixture(cell.workload.nodes, cell.workload.edges)
  const source = await rendererFixtureScripts(graph)
  const base = resolve(desktop, 'dist')
  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, 'http://127.0.0.1')
      const path = resolve(base, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
      if (!(path.startsWith(base + '/') || path.startsWith(base + '\\'))) throw new Error('D02_RESOURCE_PATH_INVALID')
      response.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' })[extname(path)] ?? 'application/octet-stream')
      response.end(await readFile(path))
    } catch { response.statusCode = 404; response.end('Not found') }
  })
  let browser, context
  const closeServer = () => new Promise(resolveClose => server.close(resolveClose))
  try {
    await new Promise((resolveListen, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolveListen) })
    browser = await chromium.launch({ headless: false, executablePath: browserPath })
    context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: 'dark' })
    await context.addInitScript({ content: source })
    const page = await context.newPage()
    const pageErrors = []
    page.on('pageerror', error => pageErrors.push(error.message))
    page.on('crash', () => pageErrors.push('PAGE_CRASH'))
    page.setDefaultTimeout(15000)
    await page.goto(`http://127.0.0.1:${server.address().port}/?ev14-d-d02`, { waitUntil: 'networkidle' })
    const readiness = await waitForD02Ready(() => page.evaluate(async projectId => ({
      renderedNodes: document.querySelectorAll('.react-flow__node-nodus').length,
      renderedEdges: document.querySelectorAll('.semantic-edge').length,
      canvas: await window.nodus.canvas.snapshot(projectId),
      structure: await window.nodus.canvasStructure.snapshot(projectId),
    }), graph.projectId), graph, { signal, onObservation: onReadinessObservation })
    // Exact fixture READY precedes presentation/DPR qualification and input setup.
    await page.bringToFront()
    const state = await page.evaluate(() => ({ nodes: document.querySelectorAll('.react-flow__node-nodus').length, edges: document.querySelectorAll('.semantic-edge').length,
      focus: document.hasFocus(), visible: document.visibilityState === 'visible', dpr: window.devicePixelRatio, width: window.innerWidth, height: window.innerHeight,
      gpu: (() => { const gl = document.createElement('canvas').getContext('webgl'); const ext = gl?.getExtension('WEBGL_debug_renderer_info'); return gl && ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : null })() }))
    assertRendererPresentation(state, cell)
    assert.equal(pageErrors.length, 0, 'D02_FIXTURE_PAGE_ERRORS')
    return { page, graph, rendererState: state, readiness, async close() { await context.close(); await browser.close(); await closeServer() } }
  } catch (error) {
    if (context) await context.close().catch(() => {})
    if (browser) await browser.close().catch(() => {})
    if (server.listening) await closeServer().catch(() => {})
    throw error
  }
}

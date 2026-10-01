/* global window, document, devicePixelRatio, process, requestAnimationFrame, getComputedStyle, performance, setTimeout, PerformanceObserver, MutationObserver, console, Buffer */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { cpus, release, totalmem } from 'node:os'
import { readFile, writeFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { URL } from 'node:url'
import { Script } from 'node:vm'
import { chromium } from 'playwright'
import { buildCanvasFixture } from './ev13-e-fixture.mjs'
import { classifyFrames, classifyLatency, isolationDelta, summarize } from './ev13-e-metrics.mjs'

const root = resolve(import.meta.dirname, '..')
const repository = resolve(root, '../..')
const mode = process.argv.includes('--controlled-final-two') ? 'controlled-final-two' : process.argv.includes('--controlled-pan') ? 'controlled-pan' : process.argv.includes('--controlled-move') ? 'controlled-move' : process.argv.includes('--react-move') ? 'diagnostic-react-move' : process.argv.includes('--coverage-large') ? 'diagnostic-large-coverage' : process.argv.includes('--move-ab') ? 'diagnostic-move-ab' : process.argv.includes('--move-trace') ? 'diagnostic-move-trace' : process.argv.includes('--move-profile') ? 'diagnostic-move-profile' : process.argv.includes('--move-dom') ? 'diagnostic-dom-move' : process.argv.includes('--menu-actions') ? 'menu-actions' : process.argv.includes('--menu-isolation') ? 'menu-isolation' : process.argv.includes('--menu-cpu') ? 'diagnostic-menu-cpu' : process.argv.includes('--menu-trace') ? 'diagnostic-menu-trace' : process.argv.includes('--dom-pan') ? 'diagnostic-dom-pan' : process.argv.includes('--react-pan') ? 'diagnostic-react-pan' : process.argv.includes('--usage-table-interaction') ? 'continuation-usage-table' : process.argv.includes('--local-updates') ? 'continuation-local-updates' : process.argv.includes('--layer-regression-ab') ? 'diagnostic-layer-regression-ab' : process.argv.includes('--selection-trace') ? 'diagnostic-selection-trace' : process.argv.includes('--pan-ab') ? 'diagnostic-pan-ab' : process.argv.includes('--trace-pan') ? 'diagnostic-pan-trace' : process.argv.includes('--smoke') ? 'smoke' : process.argv.includes('--profile-pan') ? 'diagnostic-pan' : process.argv.includes('--connection') ? 'connection' : process.argv.includes('--resize') ? 'resize' : process.argv.includes('--lifecycle') ? 'lifecycle' : process.argv.includes('--post-surfaces') ? 'post-surfaces' : process.argv.includes('--post') ? 'post' : process.argv.includes('--isolation-only') ? 'baseline-isolation' : process.argv.includes('--profile-move') ? 'baseline-profile' : process.argv.includes('--baseline-surfaces') ? 'baseline-surfaces' : 'baseline'
const baselineCommit = '8e3c0cb1bcf2072e05a65f8dbfafb7e2c9566828'
const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repository, encoding: 'utf8' }).trim()
if (mode.startsWith('baseline')) {
  assert.equal(head, baselineCommit, 'Pre-optimization baseline must start from exact EV13-D commit')
  const productDiff = execFileSync('git', ['diff', '--name-only', '--', 'apps/desktop/src', 'apps/desktop/electron', 'packages'], { cwd: repository, encoding: 'utf8' }).trim()
  assert.equal(productDiff, '', 'Production source must be unchanged before EV13-E baseline')
}
const hash = value => createHash('sha256').update(value).digest('hex')
const buildHash = hash(await readFile(join(root, 'dist/index.html')))
const initializer = (source, start, end) => {
  assert(source.includes(start) && source.includes(end), 'Accepted fixture boundary missing')
  const from = source.lastIndexOf(start) + start.length
  return `(() => {${source.slice(from, source.indexOf(end, from))}\n})()`
}
const accepted = (await readFile(join(root, 'scripts/capture-pre-ev13-execution-connections.mjs'), 'utf8')).replaceAll('\r\n', '\n')
const foundation = (await readFile(join(root, 'scripts/acceptance-ev13-a.mjs'), 'utf8')).replaceAll('\r\n', '\n')
const visual = (await readFile(join(root, 'scripts/acceptance-ev13-d.mjs'), 'utf8')).replaceAll('\r\n', '\n')
const initializers = [
  initializer(accepted, 'await context.addInitScript(() => {', '\n})\n\nconst page'),
  initializer(foundation, 'await context.addInitScript(() => {', '\n})\nconst page'),
  initializer(visual, 'await context.addInitScript(() => {', '\n})\nconst page'),
]
for (const script of initializers) new Script(script)
const fixtureHash = hash(initializers.join('\n') + (await readFile(new URL('./ev13-e-fixture.mjs', import.meta.url))))

function installFixture(graph) {
  const api = window.nodus
  if (window.location.search.includes('files-1000')) {
    api.context.filesSnapshot = async () => Array.from({ length: 10 }, (_, directory) => ({ name: `group-${directory}`, path: `group-${directory}`, kind: 'DIRECTORY', size: null, gitStatus: 'CLEAN', selected: false, children: Array.from({ length: 100 }, (_, index) => { const name = `file-${String(directory * 100 + index).padStart(4, '0')}.ts`; return { name, path: `group-${directory}/${name}`, kind: 'FILE', size: 4200, gitStatus: index % 10 ? 'CLEAN' : 'MODIFIED', selected: directory === 0 && index === 0, children: [] } }) }))
  }
  if (window.location.search.includes('sources-200')) {
    let sources = Array.from({ length: 200 }, (_, index) => ({ id: `source-${index}`, projectId: graph.projectId, type: 'FILE', origin: 'workspace', locator: { path: `group/file-${String(index).padStart(4, '0')}.ts` }, metadata: { nodeId: graph.nodes[3].id }, selected: index < 10, trust: 'TRUSTED_LOCAL_DATA', referenceMode: 'LIVE_REFERENCE', baselineBytes: 4200, baselineSha256: null, createdAt: graph.nodes[0].createdAt }))
    api.context.listSources = async () => sources
    api.context.setSourceSelected = async (_projectId, sourceId, selected) => { sources = sources.map(source => source.id === sourceId ? { ...source, selected } : source); return sources.find(source => source.id === sourceId) }
  }
  if (window.location.search.includes('menu-actions')) {
    const baseSnapshot = api.navigation.snapshot
    const baseCommand = api.navigation.command
    let preferencePatch = {}
    api.navigation.snapshot = async () => {
      const snapshot = await baseSnapshot()
      return { ...snapshot, preferences: { ...snapshot.preferences, ...preferencePatch } }
    }
    api.navigation.command = async input => {
      if (input.type !== 'PREFERENCES') return baseCommand(input)
      preferencePatch = { ...preferencePatch, ...input.patch }
      return api.navigation.snapshot()
    }
  }
  if (window.location.search.includes('react-pan') || window.location.search.includes('react-move')) {
    const diagnostic = { active: false, commits: 0, renderedFamilies: {}, mutationFamilies: {}, fiberVisits: 0, injected: 0,
      begin() { this.active = true; this.commits = 0; this.renderedFamilies = {}; this.mutationFamilies = {}; this.fiberVisits = 0 },
      finish() { this.active = false; return { commits: this.commits, renderedFamilies: this.renderedFamilies, mutationFamilies: this.mutationFamilies, fiberVisits: this.fiberVisits, injected: this.injected } },
    }
    Object.defineProperty(window, '__ev13React', { value: diagnostic })
    Object.defineProperty(window, '__REACT_DEVTOOLS_GLOBAL_HOOK__', { value: {
      supportsFiber: true,
      inject() { diagnostic.injected++; return diagnostic.injected },
      onCommitFiberRoot(_id, root) {
        if (!diagnostic.active) return
        diagnostic.commits++
        const stack = [root.current]
        while (stack.length) {
          const fiber = stack.pop()
          if (!fiber) continue
          diagnostic.fiberVisits++
          const type = fiber.elementType?.type ?? fiber.elementType ?? fiber.type
          const name = type?.displayName ?? type?.name ?? (typeof type === 'string' ? type : null)
          if (name && fiber.flags & 1) diagnostic.renderedFamilies[name] = (diagnostic.renderedFamilies[name] ?? 0) + 1
          if (name && fiber.flags & 4) diagnostic.mutationFamilies[name] = (diagnostic.mutationFamilies[name] ?? 0) + 1
          if (fiber.sibling) stack.push(fiber.sibling)
          if (fiber.child) stack.push(fiber.child)
        }
      },
    } })
  }
  let structure = graph.structure
  api.canvas.snapshot = async () => ({ projectId: graph.projectId, nodes: graph.nodes, connections: graph.connections, runtime: [] })
  api.canvasStructure.snapshot = async () => ({ projectId: graph.projectId, version: 1, updatedAt: graph.nodes[0].updatedAt, structure })
  api.canvasStructure.commit = async input => {
    structure = input.structure
    return { projectId: graph.projectId, version: 2, updatedAt: graph.nodes[0].updatedAt, structure }
  }
  const notificationChanged = new Set()
  const notificationToasts = new Set()
  const terminalOutputs = new Set()
  const baseNotifications = api.notifications.snapshot
  const baseEnvironment = api.environment.snapshot
  const baseUsage = api.usage.snapshot
  const baseTerminal = api.terminal.snapshot
  const operations = { terminalAttach: 0, terminalDetach: 0, browserCreate: 0, browserNavigate: 0, browserReload: 0, usageSnapshot: 0 }
  for (const [method, counter] of [['attach', 'terminalAttach'], ['detach', 'terminalDetach']]) {
    const original = api.terminal[method]
    api.terminal[method] = (...args) => { operations[counter]++; return original(...args) }
  }
  for (const [method, counter] of [['create', 'browserCreate'], ['navigate', 'browserNavigate'], ['reload', 'browserReload']]) {
    const original = api.browser[method]
    api.browser[method] = (...args) => { operations[counter]++; return original(...args) }
  }
  let notifications = []
  let activity = null
  let processes = null
  let usageRows = null
  api.notifications.onChanged = listener => { notificationChanged.add(listener); return () => notificationChanged.delete(listener) }
  api.notifications.onToast = listener => { notificationToasts.add(listener); return () => notificationToasts.delete(listener) }
  api.notifications.snapshot = async (...args) => {
    const value = await baseNotifications(...args)
    return { ...value, notifications, unreadCount: notifications.filter(item => !item.readAt).length }
  }
  api.environment.snapshot = async (...args) => {
    const value = await baseEnvironment(...args)
    return { ...value, ...(activity ? { activity } : {}), ...(processes ? { processes } : {}) }
  }
  api.usage.snapshot = async (...args) => {
    operations.usageSnapshot++
    const value = await baseUsage(...args)
    return usageRows ? { ...value, sessions: usageRows } : value
  }
  api.terminal.snapshot = async (...args) => {
    if (!window.location.search.includes('pty') || args[1] !== graph.nodes[1].id) return baseTerminal(...args)
    return { session: { id: '70000000-0000-4000-8000-000000000099', projectId: graph.projectId, nodeId: graph.nodes[1].id, status: 'ACTIVE', cwd: 'C:/Dev/Nodus', processId: 4812, logPath: null, createdAt: graph.nodes[0].createdAt, updatedAt: graph.nodes[0].updatedAt }, scrollback: '' }
  }
  api.terminal.onOutput = listener => { terminalOutputs.add(listener); return () => terminalOutputs.delete(listener) }
  const deepLink = { projectId: graph.projectId, workSessionId: null, nodeId: null, runId: null, terminalSessionId: null, handoffId: null, noteId: null, checklistItemId: null, permissionRequestId: null, activityEventId: null, fallback: 'HISTORICAL' }
  Object.defineProperty(window, '__ev13Bench', { value: {
    subscriptions() { return { notificationChanged: notificationChanged.size, notificationToasts: notificationToasts.size, terminalOutputs: terminalOutputs.size, operations: { ...operations } } },
    emitOutput(count) {
      for (let index = 0; index < count; index++) for (const listener of terminalOutputs) listener({ sessionId: '70000000-0000-4000-8000-000000000099', sequence: index + 1, data: `line ${index + 1}\r\n`, occurredAt: graph.nodes[0].updatedAt })
      return terminalOutputs.size
    },
    emitNotifications(count, revision = 0, withToast = true) {
      notifications = Array.from({ length: count }, (_, index) => ({ id: `n-${index}`, projectId: graph.projectId, severity: index % 10 ? 'informational' : 'warning', title: `Local event ${index + 1}${revision ? ` revision ${revision}` : ''}`, body: 'Deterministic offline notification', readAt: null, groupKey: `event-${index}`, groupCount: 1, deepLink, sourceEventType: 'BENCHMARK_EVENT', sourceEventFingerprint: `fixture-${index}`, sourceEventAvailable: true, occurredAt: graph.nodes[0].updatedAt, updatedAt: graph.nodes[0].updatedAt, presentedAt: graph.nodes[0].updatedAt }))
      for (const listener of notificationChanged) listener()
      if (notifications.length && withToast) for (const listener of notificationToasts) listener({ notificationId: notifications[0].id, title: notifications[0].title, body: notifications[0].body, severity: notifications[0].severity, deepLink, silent: true })
      return { changedListeners: notificationChanged.size, toastListeners: notificationToasts.size }
    },
    setProcesses(count, revision = 0) {
      processes = Array.from({ length: count }, (_, index) => ({ projectId: graph.projectId, sessionId: `local-process-${index}`, nodeId: null, kind: index % 2 ? 'BROWSER' : 'TERMINAL', state: 'RUNNING', processId: 1000 + index + revision, runtimeMs: 1000 + index, ramBytes: 50_000_000 + index, peakRamBytes: 60_000_000 + index, cpuPercent: 1.5, createdAt: graph.nodes[0].createdAt, updatedAt: graph.nodes[0].updatedAt, canOpenTerminal: false, canInterrupt: false, canStop: false, logAvailable: false, runIds: [] }))
    },
    setActivity(count) {
      activity = Array.from({ length: count }, (_, index) => ({ id: `activity-${index}`, projectId: graph.projectId, type: 'RUN_COMPLETED', summary: `Local event ${index + 1}`, entityType: 'RUN', entityId: `run-${index}`, occurredAt: graph.nodes[0].updatedAt, category: 'RUN', targetNodeId: null }))
    },
    setUsage(count) {
      usageRows = Array.from({ length: count }, (_, index) => ({ sessionId: `session-${index}`, projectId: graph.projectId, projectName: 'Nodus benchmark', kind: index % 2 ? 'BROWSER' : 'TERMINAL', state: 'RUNNING', processId: index + 1000, runtimeMs: 1000 + index, ramBytes: 50_000_000 + index, peakRamBytes: 60_000_000 + index, cpuPercent: 1.5 }))
    },
  } })
  const fixture = { nodes: graph.nodes.length, edges: graph.connections.length, focusInterruptions: 0, visibilityInterruptions: 0 }
  window.addEventListener('blur', () => { fixture.focusInterruptions++ })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') fixture.visibilityInterruptions++ })
  Object.defineProperty(window, '__ev13Fixture', { value: fixture })
}

const server = createServer(async (request, response) => {
  try {
    const base = resolve(root, 'dist')
    const url = new URL(request.url, 'http://127.0.0.1')
    const path = resolve(base, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
    assert(path.startsWith(base + '/') || path.startsWith(base + '\\'))
    response.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' })[extname(path)] ?? 'application/octet-stream')
    response.end(await readFile(path))
  } catch { response.statusCode = 404; response.end('Not found') }
})
await new Promise(done => server.listen(0, '127.0.0.1', done))
const browser = await chromium.launch({ headless: false, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const output = mode === 'smoke' ? null : resolve(repository, 'docs/evidence/ev13/e', `${mode}-${new Date().toISOString().replaceAll(':', '-')}.json`)
const results = {
  evidenceClass: 'headed Chromium production renderer with offline IPC fixture; not native Electron or historical EV4/EV12 certification',
  mode, baselineCommit, sourceHead: head, buildIndexSha256: buildHash, fixtureSha256: fixtureHash, harnessSha256: hash(await readFile(import.meta.filename)),
  browserVersion: browser.version(), host: { platform: process.platform, osVersion: `Windows NT ${release()}`, node: process.version, cpu: cpus()[0]?.model, logicalCpus: cpus().length, ramGiB: totalmem() / 1024 ** 3, displayHz: 60, gpuRenderer: null },
  presentation: { viewport: [1440, 900], deviceScaleFactor: 1, theme: 'graphite', density: 'comfortable' },
  status: 'IN_PROGRESS', workloads: [], failures: [],
}
if (output) await writeFile(output, JSON.stringify(results, null, 2), { flag: 'wx' })
const persist = async () => { if (output) await writeFile(output, JSON.stringify(results, null, 2)) }
const hostHealth = () => {
  try {
    const command = '$ErrorActionPreference="Stop"; $os=Get-CimInstance Win32_OperatingSystem; $cpu=(Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average; $gpu=Get-Counter "\\GPU Engine(*)\\Utilization Percentage" -ErrorAction SilentlyContinue; [pscustomobject]@{time=(Get-Date).ToString("o");cpuPercent=$cpu;freeMemoryMiB=[math]::Round($os.FreePhysicalMemory/1024,1);gpuEngineMaximumPercent=if($gpu){[math]::Round(($gpu.CounterSamples | Measure-Object CookedValue -Maximum).Maximum,1)}else{$null}} | ConvertTo-Json -Compress'
    return JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-Command', command], { encoding: 'utf8', timeout: 20000, stdio: ['ignore', 'pipe', 'pipe'] }))
  } catch (error) {
    return { status: 'UNAVAILABLE', reason: error.message }
  }
}

const readState = async ({ page, pageErrors }) => {
  const value = await page.evaluate(async () => {
    const canvas = await window.nodus.canvas.snapshot()
    const structure = await window.nodus.canvasStructure.snapshot()
    return {
      visible: document.visibilityState === 'visible', focused: document.hasFocus(), dpr: devicePixelRatio,
      fixtureNodes: canvas.nodes.length, fixtureEdges: canvas.connections.length,
      structureNodes: structure.structure.nodes.length,
      mountedNodes: document.querySelectorAll('.canvas-node').length,
      mountedEdges: document.querySelectorAll('.semantic-edge').length,
      fixtureInstalled: Boolean(window.__ev13Fixture),
      focusInterruptions: window.__ev13Fixture?.focusInterruptions ?? null,
      visibilityInterruptions: window.__ev13Fixture?.visibilityInterruptions ?? null,
    }
  })
  return { ...value, pageErrors: pageErrors.length, crashed: pageErrors.includes('PAGE_CRASH') }
}

const load = async (nodeCount, edgeCount, scenario = '') => {
  const graph = buildCanvasFixture(nodeCount, edgeCount)
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, colorScheme: 'dark' })
  const source = [...initializers, `(${installFixture.toString()})(${JSON.stringify(graph)})`].join(';\n')
  new Script(source)
  await context.addInitScript({ content: source })
  const page = await context.newPage()
  const pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.message))
  page.on('crash', () => pageErrors.push('PAGE_CRASH'))
  page.setDefaultTimeout(12000)
  await page.goto(`http://127.0.0.1:${server.address().port}/?${scenario}`, { waitUntil: 'networkidle' })
  await page.locator('.canvas-flow-surface').waitFor()
  await page.locator('.canvas-node').first().waitFor()
  await page.bringToFront()
  await page.evaluate(() => document.fonts.ready)
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  const gpuRenderer = await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl')
    const debug = gl?.getExtension('WEBGL_debug_renderer_info')
    return gl && debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : null
  })
  results.host.gpuRenderer ??= gpuRenderer
  assert.ok(gpuRenderer && !/SwiftShader|software/i.test(gpuRenderer), 'GPU renderer unavailable or software-backed')
  const state = await readState({ page, pageErrors })
  if (mode === 'smoke') process.stdout.write(`${JSON.stringify({ diagnostic: 'fixture-install', state, pageErrors })}\n`)
  assert.equal(state.fixtureNodes, nodeCount)
  assert.equal(state.fixtureEdges, edgeCount)
  assert.equal(state.structureNodes, nodeCount)
  assert.ok(state.mountedNodes > 0 && state.mountedEdges > 0)
  return { graph, context, page, pageErrors, state }
}

const readRenders = page => page.evaluate(() => {
  const nodes = Object.fromEntries([...document.querySelectorAll('.canvas-node')].map(element => [element.closest('.react-flow__node')?.getAttribute('data-id'), Number(element.getAttribute('data-render-count'))]).filter(([id]) => id))
  const edges = Object.fromEntries([...document.querySelectorAll('.semantic-edge')].map(element => [element.closest('.react-flow__edge')?.getAttribute('data-id'), Number(element.getAttribute('data-render-count'))]).filter(([id]) => id))
  return { surface: Number(document.querySelector('.canvas-flow-surface')?.getAttribute('data-render-count')), nodes, edges }
})
const readEdgeGeometry = page => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.semantic-edge')].map(element => [element.closest('.react-flow__edge')?.getAttribute('data-id'), { path: element.querySelector('.react-flow__edge-path')?.getAttribute('d'), renders: Number(element.getAttribute('data-render-count')) }]).filter(([id]) => id)))

const sleep = milliseconds => new Promise(done => setTimeout(done, milliseconds))
const frameStart = page => page.evaluate(() => {
  window.__ev13Frames = { active: true, stamps: [], transforms: [], nodeTransforms: [], previewPaths: [] }
  window.__ev13LongTasks = []
  if (PerformanceObserver.supportedEntryTypes.includes('longtask')) {
    window.__ev13LongTaskObserver = new PerformanceObserver(list => { window.__ev13LongTasks.push(...list.getEntries().map(entry => entry.duration)) })
    window.__ev13LongTaskObserver.observe({ entryTypes: ['longtask'] })
  }
  const tick = now => {
    if (!window.__ev13Frames.active) return
    window.__ev13Frames.stamps.push(now)
    window.__ev13Frames.transforms.push(document.querySelector('.react-flow__viewport')?.getAttribute('style'))
    if (!window.__ev13LightFrames) {
      window.__ev13Frames.nodeTransforms.push(document.querySelector('.react-flow__node-nodus')?.getAttribute('style'))
      window.__ev13Frames.previewPaths.push(document.querySelector('.canvas-connect-line path[mask]')?.getAttribute('d'))
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
})
const frameStop = page => page.evaluate(() => {
  const sample = window.__ev13Frames
  sample.active = false
  window.__ev13LongTaskObserver?.disconnect()
  return { frames: sample.stamps, transforms: new Set(sample.transforms).size, nodeTransforms: new Set(sample.nodeTransforms).size, previewPaths: new Set(sample.previewPaths).size, longTasksMs: window.__ev13LongTasks }
})

async function idleSequence(loaded) {
  await sleep(2000)
  const before = await readState(loaded)
  await frameStart(loaded.page)
  await sleep(1500)
  const sample = await frameStop(loaded.page)
  const after = await readState(loaded)
  return { evidenceClass: 'idle RAF delivery only; not interaction FPS', before, after, longTasksMs: sample.longTasksMs, ...classifyFrames({ frames: sample.frames, before, after, expected: { nodes: loaded.graph.nodes.length, edges: loaded.graph.connections.length }, transitionObserved: true }) }
}

async function canvasSequence(loaded, name) {
  const { page } = loaded
  await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  if (name === 'move' && await page.getByRole('button', { name: 'Edit', exact: true }).count()) await page.getByRole('button', { name: 'Edit', exact: true }).click()
  else if (await page.getByRole('button', { name: 'View', exact: true }).count()) await page.getByRole('button', { name: 'View', exact: true }).click()
  await sleep(2000)
  let point
  let affectedNodeId = null
  if (name === 'move') {
    const target = page.locator('.react-flow__node-nodus').first()
    affectedNodeId = await target.getAttribute('data-id')
    const box = await target.locator('.canvas-node__header').boundingBox()
    point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  } else {
    const box = await page.locator('.canvas-flow-surface').boundingBox()
    point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  }
  await page.mouse.move(point.x, point.y)
  if (name === 'zoom') await page.keyboard.down('Control')
  const before = await readState(loaded)
  const renderBefore = await readRenders(page)
  if (mode === 'diagnostic-react-pan' || mode === 'diagnostic-react-move') await page.evaluate(() => window.__ev13React.begin())
  if (mode === 'diagnostic-dom-pan' || mode === 'diagnostic-dom-move') await page.evaluate(() => {
    const counts = { viewportStyle: 0, nodeStyle: 0, nodeClass: 0, edgePath: 0, edgeClass: 0, edgeLabelStyle: 0, other: 0 }
    const observer = new MutationObserver(mutations => {
      for (const mutation of mutations) {
        const target = mutation.target
        if (target.matches?.('.react-flow__viewport') && mutation.attributeName === 'style') counts.viewportStyle++
        else if (target.matches?.('.react-flow__node') && mutation.attributeName === 'style') counts.nodeStyle++
        else if (target.matches?.('.react-flow__node') && mutation.attributeName === 'class') counts.nodeClass++
        else if (target.matches?.('.react-flow__edge-path') && mutation.attributeName === 'd') counts.edgePath++
        else if (target.matches?.('.react-flow__edge') && mutation.attributeName === 'class') counts.edgeClass++
        else if (target.matches?.('.semantic-edge__label') && mutation.attributeName === 'style') counts.edgeLabelStyle++
        else counts.other++
      }
    })
    observer.observe(document.querySelector('.react-flow__viewport'), { attributes: true, subtree: true, attributeFilter: ['style', 'class', 'd'] })
    window.__ev13DomPan = { counts, observer }
  })
  const edgeGeometryBefore = mode === 'diagnostic-dom-move' ? await readEdgeGeometry(page) : null
  await frameStart(page)
  if (mode === 'diagnostic-pan-trace' || mode === 'diagnostic-move-trace') await page.evaluate(label => console.timeStamp(label), mode === 'diagnostic-move-trace' ? 'EV13_MOVE_BEGIN' : 'EV13_PAN_BEGIN')
  try {
    if (name === 'zoom') {
      for (let step = 0; step < 90; step++) {
        await page.mouse.wheel(0, step < 45 ? -4 : 4)
        await sleep(16)
      }
    } else {
      await page.mouse.down({ button: name === 'pan' ? 'middle' : 'left' })
      for (let step = 0; step < 90; step++) {
        const x = name === 'pan' ? point.x + Math.sin(step / 12) * 110 : point.x + step
        const y = name === 'pan' ? point.y + Math.cos(step / 12) * 60 : point.y + step / 2
        await page.mouse.move(x, y)
        await sleep(16)
      }
    }
  } finally {
    if (name === 'zoom') await page.keyboard.up('Control')
    else await page.mouse.up({ button: name === 'pan' ? 'middle' : 'left' })
  }
  if (mode === 'diagnostic-pan-trace' || mode === 'diagnostic-move-trace') await page.evaluate(label => console.timeStamp(label), mode === 'diagnostic-move-trace' ? 'EV13_MOVE_END' : 'EV13_PAN_END')
  const sample = await frameStop(page)
  const reactTrace = mode === 'diagnostic-react-pan' || mode === 'diagnostic-react-move' ? await page.evaluate(() => window.__ev13React.finish()) : null
  const domTrace = mode === 'diagnostic-dom-pan' || mode === 'diagnostic-dom-move' ? await page.evaluate(() => { window.__ev13DomPan.observer.disconnect(); return window.__ev13DomPan.counts }) : null
  const edgeGeometryAfter = mode === 'diagnostic-dom-move' ? await readEdgeGeometry(page) : null
  const after = await readState(loaded)
  const renderAfter = await readRenders(page)
  const transitionObserved = name === 'move' ? sample.nodeTransforms > 1 : sample.transforms > 1
  return { name, before, after, transforms: sample.transforms, nodeTransforms: sample.nodeTransforms, longTasksMs: sample.longTasksMs, ...(reactTrace ? { reactTrace } : {}), ...(domTrace ? { domTrace } : {}), ...(edgeGeometryBefore && edgeGeometryAfter ? { edgeGeometry: { before: edgeGeometryBefore, after: edgeGeometryAfter } } : {}), renderIsolation: isolationDelta(renderBefore, renderAfter, { affectedNodeIds: affectedNodeId ? [affectedNodeId] : [] }), ...classifyFrames({ frames: sample.frames, before, after, expected: { nodes: loaded.graph.nodes.length, edges: loaded.graph.connections.length }, transitionObserved }) }
}

const latencyScenarios = [
  { name: 'command-palette', selector: 'dialog.navigation-dialog[open][aria-label="Commands"]', event: 'keydown', key: 'k', prepare: async () => undefined, action: page => page.keyboard.press('Control+k') },
  { name: 'node-menu', selector: 'dialog.navigation-dialog[open][aria-label="Node actions"]', event: 'pointerdown', prepare: async () => undefined, action: page => page.locator('.react-flow__node-nodus').first().click({ button: 'right' }) },
  { name: 'node-selection', selector: '.react-flow__node-nodus.selected', event: 'pointerdown', prepare: async () => undefined, action: page => page.locator('.react-flow__node-nodus').first().click() },
  { name: 'inspector-open', selector: '.canvas-inspector', event: 'pointerdown', prepare: async page => {
    await page.locator('.react-flow__node-nodus').first().click()
    await page.locator('.canvas-inspector').waitFor()
    await page.getByRole('button', { name: 'Inspector', exact: true }).click()
    await page.locator('.canvas-inspector').waitFor({ state: 'hidden' })
  }, action: page => page.getByRole('button', { name: 'Inspector', exact: true }).click() },
  { name: 'inspector-disclosure', selector: '.inspector-technical[open]', event: 'pointerdown', prepare: async page => {
    await page.locator('.react-flow__node-nodus').first().click()
    await page.locator('.canvas-inspector').waitFor()
  }, action: page => page.locator('.inspector-technical summary').click() },
  { name: 'quick-look', selector: '.quick-look[role="dialog"]', event: 'pointerdown', prepare: async page => {
    await page.locator('.react-flow__node-nodus').first().click()
    await page.getByRole('button', { name: 'Quick Look', exact: true }).waitFor()
  }, action: page => page.getByRole('button', { name: 'Quick Look', exact: true }).click() },
  { name: 'notification-center', selector: 'dialog.navigation-dialog[open][aria-label="Notifications"]', event: 'pointerdown', prepare: async () => undefined, action: page => page.getByRole('complementary', { name: 'Workspace navigation' }).getByRole('button', { name: /^Notifications/ }).click() },
]

async function armLatency(page, scenario) {
  await page.evaluate(({ selector, event, key }) => {
    const sample = { inputAt: null, visibleAt: null, done: false, trusted: false }
    window.__ev13Latency = sample
    const handler = input => {
      if (key && (input.key?.toLowerCase() !== key || !input.ctrlKey)) return
      if (!input.isTrusted) return
      sample.inputAt = input.timeStamp
      sample.trusted = true
      document.removeEventListener(event, handler, true)
    }
    document.addEventListener(event, handler, true)
    const tick = () => {
      if (sample.done) return
      const element = document.querySelector(selector)
      if (sample.inputAt !== null && element && element.getClientRects().length && Number(getComputedStyle(element).opacity) > .01) {
        requestAnimationFrame(() => {
          sample.visibleAt = performance.now()
          sample.done = true
        })
      } else requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, { selector: scenario.selector, event: scenario.event, key: scenario.key ?? null })
}

async function latencyAttempt(scenario, repetition, diagnosticCss = '') {
  const loaded = await load(100, 200)
  try {
    const { page } = loaded
    if (diagnosticCss) await page.addStyleTag({ content: diagnosticCss })
    await scenario.prepare(page)
    await page.bringToFront()
    await sleep(2000)
    const before = await readState(loaded)
    await armLatency(page, scenario)
    let actionError = null
    try {
      await scenario.action(page)
      await page.waitForFunction(() => window.__ev13Latency?.done === true, undefined, { timeout: 12000 })
    } catch (error) { actionError = String(error) }
    const stamp = await page.evaluate(() => window.__ev13Latency ?? { inputAt: null, visibleAt: null })
    const after = await readState(loaded)
    const classified = classifyLatency({ inputAt: stamp.inputAt, visibleAt: stamp.visibleAt, before, after, expected: { nodes: 100, edges: 200 } })
    if (actionError) { classified.status = 'INVALID'; classified.latencyMs = null; classified.reasonCodes.push('ACTION_OR_HARNESS_FAILURE') }
    return { repetition, name: scenario.name, before, after, trustedInput: stamp.trusted ?? false, actionError, ...classified }
  } finally {
    await loaded.context.close()
  }
}

async function isolationScenario(name) {
  const loaded = await load(100, 200, name === 'pty-output' ? 'pty' : '')
  try {
    const { page } = loaded
    if (name === 'activity') await page.evaluate(() => window.__ev13Bench.setActivity(1000))
    if (name === 'pty-output') {
      await page.locator(`.react-flow__node-nodus[data-id="${loaded.graph.nodes[1].id}"]`).click()
      await page.locator(`.react-flow__node-nodus[data-id="${loaded.graph.nodes[1].id}"] .xterm`).waitFor({ timeout: 15000 })
    }
    await sleep(2000)
    const beforeState = await readState(loaded)
    const before = await readRenders(page)
    let observed = false
    if (name === 'notification') {
      const listeners = await page.evaluate(() => window.__ev13Bench.emitNotifications(500))
      await page.locator('.notification-toasts article').first().waitFor()
      observed = listeners.changedListeners > 0 && listeners.toastListeners > 0
    } else if (name === 'pty-output') {
      const listeners = await page.evaluate(() => window.__ev13Bench.emitOutput(100))
      observed = listeners > 0
    } else if (name === 'activity') {
      await page.getByRole('button', { name: 'Project environment', exact: true }).click()
      await page.getByRole('tab', { name: 'Activity' }).click()
      await page.getByText('Showing 100 of 1000 events.').waitFor()
      observed = true
    }
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
    const after = await readRenders(page)
    const afterState = await readState(loaded)
    const delta = isolationDelta(before, after)
    const valid = observed && beforeState.visible && afterState.visible && beforeState.focused && afterState.focused && afterState.pageErrors === 0 && beforeState.focusInterruptions === afterState.focusInterruptions && beforeState.visibilityInterruptions === afterState.visibilityInterruptions && afterState.pageErrors === 0
    return { name, evidenceClass: name === 'pty-output' ? 'offline terminal output surrogate; not native PTY' : 'offline renderer fixture', observed, beforeState, afterState, before, after, delta, status: valid ? 'VALID' : 'INVALID', noGlobalNodeRerender: valid ? delta.unrelatedNodes.length === 0 : null }
  } finally {
    await loaded.context.close()
  }
}

async function largeSurfaceScenario(name, repetition) {
  const loaded = await load(100, 200)
  try {
    const { page } = loaded
    let selector
    let action
    let countSelector
    let expectedCount
    if (name === 'usage-500') {
      await page.evaluate(() => window.__ev13Bench.setUsage(500))
      selector = '.usage-table tr[data-session-id="session-499"]'
      countSelector = '.usage-table tr[data-session-id]'
      expectedCount = 500
      action = () => page.getByRole('complementary', { name: 'Workspace navigation' }).getByRole('button', { name: 'Usage', exact: true }).click()
    } else if (name === 'activity-1000') {
      await page.evaluate(() => window.__ev13Bench.setActivity(1000))
      await page.getByRole('button', { name: 'Project environment', exact: true }).click()
      selector = '.environment-activity-footer [role="status"]'
      countSelector = '.environment-activity ol li'
      expectedCount = 100
      action = () => page.getByRole('tab', { name: 'Activity' }).click()
    } else {
      await page.evaluate(() => window.__ev13Bench.emitNotifications(500))
      selector = '.notification-list li:last-child'
      countSelector = '.notification-list li'
      expectedCount = 500
      action = () => page.getByRole('complementary', { name: 'Workspace navigation' }).getByRole('button', { name: /^Notifications/ }).click()
    }
    await sleep(2000)
    const before = await readState(loaded)
    await armLatency(page, { selector, event: 'pointerdown' })
    let actionError = null
    try {
      await action()
      await page.waitForFunction(() => window.__ev13Latency?.done === true, undefined, { timeout: 15000 })
    } catch (error) { actionError = String(error) }
    const stamp = await page.evaluate(() => window.__ev13Latency ?? { inputAt: null, visibleAt: null })
    const count = await page.locator(countSelector).count()
    const after = await readState(loaded)
    const classified = classifyLatency({ inputAt: stamp.inputAt, visibleAt: stamp.visibleAt, before, after, expected: { nodes: 100, edges: 200 } })
    if (actionError || count !== expectedCount) { classified.status = 'INVALID'; classified.latencyMs = null; classified.reasonCodes.push(actionError ? 'ACTION_OR_HARNESS_FAILURE' : 'SURFACE_COUNT_MISMATCH') }
    return { name, repetition, expectedCount, renderedCount: count, actionError, trustedInput: stamp.trusted ?? false, before, after, ...classified }
  } finally { await loaded.context.close() }
}

async function inspectorSelectionIsolation() {
  const loaded = await load(100, 200)
  try {
    const { page, graph } = loaded
    const first = page.locator(`.react-flow__node-nodus[data-id="${graph.nodes[0].id}"]`)
    const second = page.locator(`.react-flow__node-nodus[data-id="${graph.nodes[1].id}"]`)
    await first.click()
    await page.locator('.canvas-inspector').waitFor()
    await sleep(2000)
    const beforeState = await readState(loaded)
    const before = await readRenders(page)
    await second.click()
    await page.locator('.canvas-inspector').waitFor()
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
    const after = await readRenders(page)
    const afterState = await readState(loaded)
    const delta = isolationDelta(before, after, { affectedNodeIds: [graph.nodes[0].id, graph.nodes[1].id] })
    return { name: 'inspector-selection', beforeState, afterState, before, after, delta, status: beforeState.focused && afterState.focused && afterState.pageErrors === 0 ? 'VALID' : 'INVALID' }
  } finally { await loaded.context.close() }
}

async function localUpdateScenario(name, repetition) {
  const loaded = await load(100, 200)
  try {
    const { page } = loaded
    if (name === 'usage-poll') {
      await page.evaluate(() => window.__ev13Bench.setUsage(500))
      await page.getByRole('complementary', { name: 'Workspace navigation' }).getByRole('button', { name: 'Usage', exact: true }).click()
      await page.locator('.usage-table tr[data-session-id="session-499"]').waitFor()
    } else if (name === 'process-refresh') {
      await page.evaluate(() => window.__ev13Bench.setProcesses(200))
      await page.getByRole('button', { name: 'Project environment', exact: true }).click()
      await page.getByRole('tab', { name: 'Processes' }).click()
      await page.waitForFunction(() => document.querySelectorAll('.environment-process-list article').length === 200)
    } else if (name === 'inspector-disclosure') {
      await page.locator('.react-flow__node-nodus').first().click()
      await page.locator('.canvas-inspector').waitFor()
    } else {
      await page.evaluate(() => window.__ev13Bench.emitNotifications(500, 0, false))
      await page.getByRole('complementary', { name: 'Workspace navigation' }).getByRole('button', { name: /^Notifications/ }).click()
      await page.waitForFunction(() => document.querySelectorAll('.notification-list li').length === 500)
    }
    await sleep(2000)
    const beforeState = await readState(loaded)
    const before = await readRenders(page)
    const beforeViewport = await page.locator('.react-flow__viewport').getAttribute('style')
    let updateLatencyMs = null
    let observed = false
    if (name === 'usage-poll') {
      const beforeCalls = await page.evaluate(() => window.__ev13Bench.subscriptions().operations.usageSnapshot)
      await page.waitForFunction(count => window.__ev13Bench.subscriptions().operations.usageSnapshot > count, beforeCalls, { timeout: 9000 })
      observed = await page.evaluate(() => document.querySelector('.navigation-canvas')?.hasAttribute('hidden') && document.querySelectorAll('.canvas-node').length > 0 && document.querySelectorAll('.usage-table tr[data-session-id]').length === 500)
    } else if (name === 'process-refresh') {
      await page.evaluate(() => window.__ev13Bench.setProcesses(200, 1))
      await page.getByRole('button', { name: 'Refresh', exact: true }).click()
      await page.waitForFunction(() => document.querySelector('.environment-process-list article dd')?.textContent === '1001')
      observed = await page.locator('.environment-process-list article').count() === 200
    } else if (name === 'inspector-disclosure') {
      await page.locator('.inspector-technical summary').click()
      await page.locator('.inspector-technical[open]').waitFor()
      observed = true
    } else {
      const start = await page.evaluate(() => { const start = performance.now(); window.__ev13Bench.emitNotifications(500, 1, false); return start })
      await page.waitForFunction(() => document.querySelector('.notification-list li strong')?.textContent?.includes('revision 1'))
      const end = await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done(performance.now())))))
      updateLatencyMs = end - start
      observed = await page.locator('.notification-list li').count() === 500
    }
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
    const after = await readRenders(page)
    const afterState = await readState(loaded)
    const afterViewport = await page.locator('.react-flow__viewport').getAttribute('style')
    const delta = isolationDelta(before, after)
    const valid = observed && beforeState.focused && afterState.focused && beforeState.visible && afterState.visible && afterState.pageErrors === 0 && beforeState.focusInterruptions === afterState.focusInterruptions && beforeState.visibilityInterruptions === afterState.visibilityInterruptions
    return { name, repetition, status: valid ? 'VALID' : 'INVALID', observed, beforeState, afterState, beforeViewport, afterViewport, delta, updateLatencyMs }
  } finally { await loaded.context.close() }
}

async function lifecycleSanity() {
  const loaded = await load(100, 200, 'pty')
  try {
    const { page, graph } = loaded
    const client = await loaded.context.newCDPSession(page)
    const heap = async () => (await client.send('Runtime.getHeapUsage')).usedSize
    const subscriptions = () => page.evaluate(() => window.__ev13Bench.subscriptions())
    await client.send('HeapProfiler.collectGarbage')
    const start = { state: await readState(loaded), heapBytes: await heap(), subscriptions: await subscriptions() }
    const cases = []
    const first = page.locator(`.react-flow__node-nodus[data-id="${graph.nodes[0].id}"]`)
    for (const [name, nodeIndex] of [['conversation-focus', 0], ['browser-focus', 5], ['terminal-focus', 1]]) {
      const target = page.locator(`.react-flow__node-nodus[data-id="${graph.nodes[nodeIndex].id}"]`)
      const baseline = await subscriptions()
      let observedTerminalListeners = 0
      for (let repetition = 1; repetition <= 5; repetition++) {
        process.stdout.write(`lifecycle/${name} ${repetition}/5 begin\n`)
        await target.click({ button: 'right' })
        await page.locator('dialog.navigation-dialog[open][aria-label="Node actions"]').getByRole('button', { name: 'Enter Focus Mode' }).click()
        await page.locator('.focus-mode').waitFor()
        if (name === 'terminal-focus') {
          await page.locator('.focus-mode .xterm').waitFor()
          observedTerminalListeners = Math.max(observedTerminalListeners, (await subscriptions()).terminalOutputs)
        }
        await page.getByRole('button', { name: 'Back to Canvas' }).click()
        await page.locator('.focus-mode').waitFor({ state: 'hidden' })
        process.stdout.write(`lifecycle/${name} ${repetition}/5 closed\n`)
      }
      const after = await subscriptions()
      cases.push({ name, cycles: 5, before: baseline, after, observedTerminalListeners, terminalListenersAccumulated: after.terminalOutputs > baseline.terminalOutputs, browserProcessCalls: after.operations.browserCreate + after.operations.browserNavigate + after.operations.browserReload - baseline.operations.browserCreate - baseline.operations.browserNavigate - baseline.operations.browserReload })
    }
    for (let repetition = 1; repetition <= 5; repetition++) {
      await first.click()
      if (!await page.locator('.canvas-inspector').isVisible()) await page.getByRole('button', { name: 'Inspector', exact: true }).click()
      await page.locator('.canvas-inspector').waitFor()
      await page.getByRole('button', { name: 'Close inspector' }).click()
      await page.locator('.canvas-inspector').waitFor({ state: 'hidden' })
    }
    cases.push({ name: 'inspector', cycles: 5 })
    await first.click()
    for (let repetition = 1; repetition <= 5; repetition++) {
      await page.getByRole('button', { name: 'Quick Look', exact: true }).click()
      await page.locator('.quick-look').waitFor()
      await page.getByRole('button', { name: 'Close Quick Look' }).click()
      await page.locator('.quick-look').waitFor({ state: 'hidden' })
    }
    cases.push({ name: 'quick-look', cycles: 5 })
    for (let repetition = 1; repetition <= 5; repetition++) {
      await first.click({ button: 'right' })
      await page.locator('dialog.navigation-dialog[open][aria-label="Node actions"]').waitFor()
      await page.keyboard.press('Escape')
      await page.locator('dialog.navigation-dialog[open][aria-label="Node actions"]').waitFor({ state: 'hidden' })
    }
    cases.push({ name: 'node-menu', cycles: 5 })
    await client.send('HeapProfiler.collectGarbage')
    const end = { state: await readState(loaded), heapBytes: await heap(), subscriptions: await subscriptions() }
    return { cases, start, end, heapDeltaBytesAfterGc: end.heapBytes - start.heapBytes, status: end.state.pageErrors === 0 && end.state.focused && end.state.focusInterruptions === start.state.focusInterruptions && !cases.some(item => item.terminalListenersAccumulated || item.browserProcessCalls > 0) && cases.find(item => item.name === 'terminal-focus')?.observedTerminalListeners > 0 ? 'VALID_BOUNDED_SANITY' : 'INVALID', claim: 'Five cycles per supported surface; no leak-free inference from bounded heap observation' }
  } finally { await loaded.context.close() }
}

async function resizeAttempt(repetition) {
  const loaded = await load(100, 200)
  try {
    const { page } = loaded
    await page.locator('.react-flow__node-nodus').first().click()
    await page.locator('.canvas-inspector').waitFor()
    const handle = page.getByRole('separator', { name: 'Resize Inspector' })
    const box = await handle.boundingBox()
    assert.ok(box, 'Inspector resize handle unavailable')
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
    await page.mouse.move(point.x, point.y)
    await sleep(2000)
    const beforeState = await readState(loaded)
    const before = await readRenders(page)
    const initial = await page.evaluate(() => ({ width: document.querySelector('.canvas-inspector')?.getBoundingClientRect().width, viewport: document.querySelector('.react-flow__viewport')?.getAttribute('style') }))
    await frameStart(page)
    await page.mouse.down()
    for (let step = 0; step < 90; step++) {
      await page.mouse.move(point.x - step, point.y)
      await sleep(16)
    }
    await page.mouse.up()
    const sample = await frameStop(page)
    const final = await page.evaluate(() => ({ width: document.querySelector('.canvas-inspector')?.getBoundingClientRect().width, viewport: document.querySelector('.react-flow__viewport')?.getAttribute('style') }))
    const after = await readRenders(page)
    const afterState = await readState(loaded)
    return { repetition, initial, final, beforeState, afterState, renderDelta: isolationDelta(before, after), longTasksMs: sample.longTasksMs, viewportDrift: initial.viewport !== final.viewport, ...classifyFrames({ frames: sample.frames, before: beforeState, after: afterState, expected: { nodes: 100, edges: 200 }, transitionObserved: Number.isFinite(initial.width) && Number.isFinite(final.width) && Math.abs(final.width - initial.width) >= 60 }) }
  } finally { await loaded.context.close() }
}

async function connectionAttempt(nodes, edges, repetition) {
  const loaded = await load(nodes, edges)
  try {
    const { page, graph } = loaded
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.locator(`.react-flow__node-nodus[data-id="${graph.nodes[0].id}"]`).click({ button: 'right' })
    await page.getByRole('button', { name: 'Connect from this node', exact: true }).click()
    await page.locator('.canvas-connect-line').waitFor()
    const sourceBox = await page.locator(`.react-flow__node-nodus[data-id="${graph.nodes[0].id}"]`).boundingBox()
    const targetBox = await page.locator(`.react-flow__node-nodus[data-id="${graph.nodes[6].id}"]`).boundingBox()
    assert.ok(sourceBox && targetBox, 'Connection endpoints unavailable')
    const from = { x: sourceBox.x + sourceBox.width / 2, y: sourceBox.y + sourceBox.height / 2 }
    const to = { x: targetBox.x + targetBox.width / 2, y: targetBox.y + targetBox.height / 2 }
    await page.mouse.move(from.x, from.y)
    await sleep(2000)
    const beforeState = await readState(loaded)
    const before = await readRenders(page)
    await frameStart(page)
    for (let step = 0; step < 90; step++) {
      const ratio = step / 89
      await page.mouse.move(from.x + (to.x - from.x) * ratio, from.y + (to.y - from.y) * ratio)
      await sleep(16)
    }
    const sample = await frameStop(page)
    const presentation = await page.evaluate(() => ({ acquired: document.querySelector('.canvas-connect-line')?.getAttribute('data-acquired'), path: document.querySelector('.canvas-connect-line path[mask]')?.getAttribute('d'), occlusions: document.querySelectorAll('#connection-preview-mask rect').length - 1 }))
    const after = await readRenders(page)
    const afterState = await readState(loaded)
    await page.keyboard.press('Escape')
    const canceled = await page.locator('.canvas-connect-line').count() === 0
    return { repetition, fixture: { nodes, edges }, beforeState, afterState, before, after, renderDelta: isolationDelta(before, after), longTasksMs: sample.longTasksMs, previewPaths: sample.previewPaths, presentation, canceled, ...classifyFrames({ frames: sample.frames, before: beforeState, after: afterState, expected: { nodes, edges }, transitionObserved: sample.previewPaths > 1 && Boolean(presentation.path) }) }
  } finally { await loaded.context.close() }
}

try {
  if (mode === 'controlled-final-two') {
    const gateSamples = process.env.EV13_E_HOST_GATE_SAMPLES ? JSON.parse(process.env.EV13_E_HOST_GATE_SAMPLES) : null
    assert.ok(gateSamples?.sample1 && gateSamples?.sample2, 'Controlled series requires recorded passing host-gate samples')
    results.controlledFinalTwo = {
      hostGate: { status: 'PASS', sample1: gateSamples.sample1, sample2: gateSamples.sample2 },
      referenceMove: { fixture: { nodes: 100, edges: 200 }, targetAttempts: 5, attempts: [] },
      commandPalette: { fixture: { nodes: 100, edges: 200 }, targetAttempts: 5, attempts: [] },
      instrumentation: 'canonical frameStart and trusted-input-to-double-rAF latency only; no profiler, tracing, or diagnostic CSS',
    }
    await persist()
    const loaded = await load(100, 200)
    try {
      for (let repetition = 1; repetition <= 5; repetition++) {
        const healthBefore = hostHealth()
        let result
        try { result = await canvasSequence(loaded, 'move') }
        catch (error) { result = { status: 'INVALID', reasonCodes: ['HARNESS_OR_PAGE_ERROR'], error: error.message, fps: null } }
        const healthAfter = hostHealth()
        const reasonCodes = [...(result.reasonCodes ?? [])]
        if (Math.abs(result.before?.dpr - 1) > 0.00001 || Math.abs(result.after?.dpr - 1) > 0.00001) reasonCodes.push('SCALE_MISMATCH')
        const status = reasonCodes.length ? 'INVALID' : result.status
        const attempt = { runId: `controlled-reference-move-${String(repetition).padStart(2, '0')}`, repetition, healthBefore, healthAfter, ...result, status, reasonCodes, fps: status === 'VALID' ? result.fps : null }
        results.controlledFinalTwo.referenceMove.attempts.push(attempt)
        await persist()
        process.stdout.write(`${attempt.runId} ${status}${status === 'VALID' ? ` ${attempt.fps.toFixed(3)} fps` : ` ${reasonCodes.join(',')}`} evidence=${output}\n`)
      }
    } finally { await loaded.context.close() }
    const scenario = latencyScenarios.find(item => item.name === 'command-palette')
    for (let repetition = 1; repetition <= 5; repetition++) {
      const healthBefore = hostHealth()
      let result
      try { result = await latencyAttempt(scenario, repetition) }
      catch (error) { result = { status: 'INVALID', reasonCodes: ['HARNESS_OR_PAGE_ERROR'], error: error.message, latencyMs: null } }
      const healthAfter = hostHealth()
      const reasonCodes = [...(result.reasonCodes ?? [])]
      if (Math.abs(result.before?.dpr - 1) > 0.00001 || Math.abs(result.after?.dpr - 1) > 0.00001) reasonCodes.push('SCALE_MISMATCH')
      const status = reasonCodes.length ? 'INVALID' : result.status
      const attempt = { runId: `controlled-command-palette-${String(repetition).padStart(2, '0')}`, repetition, healthBefore, healthAfter, ...result, status, reasonCodes, latencyMs: status === 'VALID' ? result.latencyMs : null }
      results.controlledFinalTwo.commandPalette.attempts.push(attempt)
      await persist()
      process.stdout.write(`${attempt.runId} ${status}${status === 'VALID' ? ` ${attempt.latencyMs.toFixed(3)} ms` : ` ${reasonCodes.join(',')}`} evidence=${output}\n`)
    }
    results.controlledFinalTwo.referenceMove.summary = summarize(results.controlledFinalTwo.referenceMove.attempts, 'fps')
    results.controlledFinalTwo.commandPalette.summary = summarize(results.controlledFinalTwo.commandPalette.attempts, 'latencyMs')
    results.status = results.controlledFinalTwo.referenceMove.summary.validRuns === 5 && results.controlledFinalTwo.commandPalette.summary.validRuns === 5 ? 'MEASURED_VALID' : 'MEASURED_WITH_INVALID_ATTEMPTS'
    await persist()
    process.stdout.write(`${JSON.stringify({ status: results.status, referenceMove: results.controlledFinalTwo.referenceMove.summary, commandPalette: results.controlledFinalTwo.commandPalette.summary, evidence: output })}\n`)
  } else if (mode === 'controlled-move' || mode === 'controlled-pan') {
    const interaction = mode === 'controlled-pan' ? 'pan' : 'move'
    const controlledKey = interaction === 'pan' ? 'controlledPan' : 'controlledMove'
    const gateSamples = process.env.EV13_E_HOST_GATE_SAMPLES ? JSON.parse(process.env.EV13_E_HOST_GATE_SAMPLES) : null
    assert.ok(gateSamples?.sample1 && gateSamples?.sample2, 'Controlled series requires recorded passing host-gate samples')
    const loaded = await load(320, 640)
    results[controlledKey] = {
      fixture: { nodes: 320, edges: 640 }, targetValidRuns: 10, maximumAttempts: 20,
      hostGate: {
        status: 'PASS',
        sample1: gateSamples.sample1,
        sample2: gateSamples.sample2,
      },
      instrumentation: 'normal frameStart requestAnimationFrame/longtask only; no CDP tracing, React profiler, DOM observer, or diagnostic CSS',
      attempts: [],
    }
    await persist()
    try {
      for (let repetition = 1; repetition <= 20 && results[controlledKey].attempts.filter(attempt => attempt.status === 'VALID').length < 10; repetition++) {
        const healthBefore = hostHealth()
        let result
        try { result = await canvasSequence(loaded, interaction) }
        catch (error) { result = { status: 'INVALID', reasonCodes: ['HARNESS_OR_PAGE_ERROR'], error: error.message, fps: null } }
        const healthAfter = hostHealth()
        const reasonCodes = [...(result.reasonCodes ?? [])]
        if (Math.abs(result.before?.dpr - 1) > 0.00001 || Math.abs(result.after?.dpr - 1) > 0.00001) reasonCodes.push('SCALE_MISMATCH')
        const status = reasonCodes.length ? 'INVALID' : result.status
        const attempt = { runId: `controlled-${interaction}-${String(repetition).padStart(2, '0')}`, repetition, healthBefore, healthAfter, knownBenchmarkOwnedCompetingProcesses: 0, ...result, status, reasonCodes, fps: status === 'VALID' ? result.fps : null }
        results[controlledKey].attempts.push(attempt)
        await persist()
        process.stdout.write(`${attempt.runId} ${status}${status === 'VALID' ? ` ${attempt.fps.toFixed(3)} fps` : ` ${reasonCodes.join(',')}`} evidence=${output}\n`)
        if (result.error) break
      }
      const attempts = results[controlledKey].attempts
      const valid = attempts.filter(attempt => attempt.status === 'VALID')
      const sorted = valid.map(attempt => attempt.fps).sort((a, b) => a - b)
      results[controlledKey].summary = {
        ...summarize(attempts, 'fps'),
        iqr: sorted.length === 10 ? sorted[7] - sorted[2] : null,
        runsAtOrAbove30: valid.filter(attempt => attempt.fps >= 30).length,
        runsBelow30: valid.filter(attempt => attempt.fps < 30).length,
        p95FrameMs: summarize(valid, 'p95FrameMs'),
      }
      results.status = valid.length === 10 ? (attempts.length === 10 ? 'MEASURED_VALID' : 'MEASURED_WITH_INVALID_ATTEMPTS') : 'CONTROLLED_SERIES_INCOMPLETE'
      await persist()
      process.stdout.write(`${JSON.stringify({ status: results.status, summary: results[controlledKey].summary, evidence: output })}\n`)
    } finally { await loaded.context.close() }
  } else if (mode === 'smoke') {
    const stress = process.argv.includes('--stress')
    const pty = process.argv.includes('--pty')
    const loaded = await load(stress ? 320 : 100, stress ? 640 : 200, pty ? 'pty' : '')
    const controls = { edit: await loaded.page.getByRole('button', { name: 'Edit', exact: true }).count(), view: await loaded.page.getByRole('button', { name: 'View', exact: true }).count(), fit: await loaded.page.getByRole('button', { name: 'Fit Canvas', exact: true }).count() }
    const terminal = pty ? await loaded.page.evaluate(async nodeId => {
      const result = await window.nodus.terminal.snapshot('10000000-0000-4000-8000-000000000001', nodeId)
      return { status: result.session?.status ?? null, xtermCount: document.querySelectorAll('.xterm').length, terminalNodes: document.querySelectorAll('.node-terminal').length }
    }, loaded.graph.nodes[1].id) : null
    if (pty) {
      await loaded.page.locator(`.react-flow__node-nodus[data-id="${loaded.graph.nodes[1].id}"]`).click()
      await loaded.page.locator(`.react-flow__node-nodus[data-id="${loaded.graph.nodes[1].id}"] .xterm`).waitFor({ timeout: 15000 })
    }
    process.stdout.write(`${JSON.stringify({ mode, buildHash, browser: results.browserVersion, state: loaded.state, controls, terminal, selectedTerminalXtermCount: pty ? await loaded.page.locator(`.react-flow__node-nodus[data-id="${loaded.graph.nodes[1].id}"] .xterm`).count() : null, pageErrors: loaded.pageErrors })}\n`)
    await loaded.context.close()
    if (process.argv.includes('--interactions')) for (const scenario of latencyScenarios) {
      const probe = await load(100, 200)
      try {
        await scenario.prepare(probe.page)
        await scenario.action(probe.page)
        await probe.page.locator(scenario.selector).waitFor()
        process.stdout.write(`interaction/${scenario.name} visible\n`)
      } finally { await probe.context.close() }
    }
  } else if (mode === 'menu-actions') {
    results.menuActions = []
    for (const name of ['quick-look', 'favorite', 'inspect']) {
      const loaded = await load(100, 200, 'menu-actions')
      try {
        const { page } = loaded
        const node = page.locator('.react-flow__node-nodus').first()
        await node.click({ button: 'right' })
        const dialog = page.locator('dialog.navigation-dialog[open][aria-label="Node actions"]')
        await dialog.waitFor()
        let observed = false
        if (name === 'quick-look') {
          await dialog.getByRole('button', { name: 'Quick Look', exact: true }).click()
          observed = await page.locator('.quick-look[role="dialog"]').isVisible()
        } else if (name === 'favorite') {
          await dialog.getByRole('button', { name: 'Add to Favorites', exact: true }).click()
          await node.click({ button: 'right' })
          await dialog.getByRole('button', { name: 'Remove from Favorites', exact: true }).waitFor()
          observed = true
        } else {
          await dialog.getByRole('button', { name: 'Inspect node', exact: true }).click()
          observed = await page.locator('.canvas-inspector').isVisible()
        }
        const state = await readState(loaded)
        const item = { name, observed, state, status: observed && state.pageErrors === 0 && state.fixtureNodes === 100 && state.fixtureEdges === 200 ? 'PASS' : 'FAIL' }
        results.menuActions.push(item)
        await persist()
        process.stdout.write(`menu-action/${name} ${item.status}\n`)
      } finally { await loaded.context.close() }
    }
    results.status = results.menuActions.every(item => item.status === 'PASS') ? 'PASS' : 'FAIL'
    await persist()
    process.stdout.write(`${JSON.stringify({ status: results.status, actions: results.menuActions.map(item => ({ name: item.name, status: item.status })), evidence: output })}\n`)
    if (results.status !== 'PASS') process.exitCode = 1
  } else if (mode === 'menu-isolation') {
    const loaded = await load(100, 200)
    try {
      const { page } = loaded
      const node = page.locator('.react-flow__node-nodus').first()
      await node.focus()
      await sleep(2000)
      const beforeState = await readState(loaded)
      const before = await readRenders(page)
      const originFocused = await node.evaluate(element => element === document.activeElement)
      await node.click({ button: 'right' })
      const dialog = page.locator('dialog.navigation-dialog[open][aria-label="Node actions"]')
      await dialog.waitFor()
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
      const opened = await readRenders(page)
      const modal = await dialog.evaluate(element => element.matches(':modal'))
      const focusContained = await dialog.evaluate(element => element.contains(document.activeElement))
      const buttons = await dialog.locator('button').evaluateAll(elements => elements.map(element => element.getAttribute('aria-label') ?? element.textContent.trim()))
      await page.keyboard.press('Escape')
      await dialog.waitFor({ state: 'detached' })
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
      const closed = await readRenders(page)
      const afterState = await readState(loaded)
      const focusRestored = await node.evaluate(element => element === document.activeElement)
      const openDelta = isolationDelta(before, opened)
      const closeDelta = isolationDelta(opened, closed)
      const expectedButtons = ['Close Node actions', 'Enter Focus Mode', 'Quick Look', 'Add to Favorites', 'Inspect node', 'Connect from this node']
      results.menuIsolation = { fixture: { nodes: 100, edges: 200 }, beforeState, afterState, originFocused, modal, focusContained, focusRestored, buttons, expectedButtons, openDelta, closeDelta }
      const validEnvironment = beforeState.focused && afterState.focused && beforeState.visible && afterState.visible && beforeState.pageErrors === 0 && afterState.pageErrors === 0 && beforeState.focusInterruptions === afterState.focusInterruptions && beforeState.visibilityInterruptions === afterState.visibilityInterruptions
      const isolated = [openDelta, closeDelta].every(delta => delta.surfaceRenders === 0 && delta.changedNodes.length === 0 && delta.changedEdges.length === 0)
      results.status = validEnvironment && originFocused && modal && focusContained && focusRestored && JSON.stringify(buttons) === JSON.stringify(expectedButtons) && isolated ? 'PASS' : 'FAIL'
      await persist()
      process.stdout.write(`${JSON.stringify({ status: results.status, originFocused, modal, focusContained, focusRestored, buttons, openDelta, closeDelta, evidence: output })}\n`)
      if (results.status !== 'PASS') process.exitCode = 1
    } finally { await loaded.context.close() }
  } else if (mode === 'connection') {
    results.connection = {}
    for (const [label, nodes, edges] of [['reference', 100, 200], ['stress', 320, 640]]) {
      const attempts = []
      for (let repetition = 1; repetition <= 5; repetition++) {
        const attempt = await connectionAttempt(nodes, edges, repetition)
        attempts.push(attempt)
        results.connection[label] = { attempts, summary: summarize(attempts, 'fps') }
        await persist()
        process.stdout.write(`connection/${label} ${repetition}/5 ${attempt.status} ${attempt.fps ?? attempt.reasonCodes.join(',')} acquired=${attempt.presentation.acquired} occlusions=${attempt.presentation.occlusions}\n`)
      }
    }
    results.status = Object.values(results.connection).every(series => series.summary.validRuns === 5 && series.attempts.every(item => item.presentation.acquired === 'true' && item.canceled)) ? 'MEASURED_VALID' : 'MEASURED_WITH_FINDINGS'
    await persist()
    process.stdout.write(`${JSON.stringify({ status: results.status, reference: results.connection.reference.summary, stress: results.connection.stress.summary, evidence: output })}\n`)
  } else if (mode === 'resize') {
    results.resize = { attempts: [] }
    for (let repetition = 1; repetition <= 5; repetition++) {
      const attempt = await resizeAttempt(repetition)
      results.resize.attempts.push(attempt)
      results.resize.summary = summarize(results.resize.attempts, 'fps')
      await persist()
      process.stdout.write(`resize ${repetition}/5 ${attempt.status} ${attempt.fps ?? attempt.reasonCodes.join(',')} drift=${attempt.viewportDrift} unrelated=${attempt.renderDelta.unrelatedNodes.length}\n`)
    }
    results.status = results.resize.summary.validRuns === 5 && results.resize.attempts.every(item => !item.viewportDrift && item.renderDelta.unrelatedNodes.length === 0) ? 'MEASURED_VALID' : 'MEASURED_WITH_FINDINGS'
    await persist()
    process.stdout.write(`${JSON.stringify({ status: results.status, summary: results.resize.summary, evidence: output })}\n`)
  } else if (mode === 'lifecycle') {
    results.lifecycle = await lifecycleSanity()
    results.status = results.lifecycle.status
    await persist()
    process.stdout.write(`${JSON.stringify({ status: results.status, cycles: results.lifecycle.cases, heapDeltaBytesAfterGc: results.lifecycle.heapDeltaBytesAfterGc, evidence: output })}\n`)
  } else if (mode.endsWith('surfaces')) {
    results.surfaces = {}
    for (const name of ['usage-500', 'activity-1000', 'notifications-500']) {
      const attempts = []
      for (let repetition = 1; repetition <= 5; repetition++) {
        const attempt = await largeSurfaceScenario(name, repetition)
        attempts.push(attempt)
        results.surfaces[name] = { attempts, summary: summarize(attempts, 'latencyMs') }
        await persist()
        process.stdout.write(`surface/${name} ${repetition}/5 ${attempt.status} ${attempt.latencyMs ?? attempt.reasonCodes.join(',')} count=${attempt.renderedCount}\n`)
      }
    }
    results.inspectorSelection = await inspectorSelectionIsolation()
    results.status = Object.values(results.surfaces).every(series => series.summary.validRuns === 5) && results.inspectorSelection.status === 'VALID' ? 'MEASURED_VALID' : 'MEASURED_WITH_INVALID_ATTEMPTS'
    await persist()
    process.stdout.write(`${JSON.stringify({ status: results.status, inspector: { unrelated: results.inspectorSelection.delta.unrelatedNodes.length, edges: results.inspectorSelection.delta.changedEdges.length }, evidence: output })}\n`)
  } else if (mode === 'diagnostic-dom-pan' || mode === 'diagnostic-dom-move') {
    const loaded = await load(320, 640)
    try {
      const attempt = await canvasSequence(loaded, mode === 'diagnostic-dom-move' ? 'move' : 'pan')
      const moved = loaded.graph.nodes[0].id
      const directEdges = loaded.graph.connections.filter(edge => edge.sourceNodeId === moved || edge.targetNodeId === moved).map(edge => edge.id)
      const directNodes = [...new Set(loaded.graph.connections.filter(edge => directEdges.includes(edge.id)).map(edge => edge.sourceNodeId === moved ? edge.targetNodeId : edge.sourceNodeId))]
      const geometry = attempt.edgeGeometry
      const edgeMapping = geometry ? [...new Set([...Object.keys(geometry.before), ...Object.keys(geometry.after)])].map(id => ({ id, directlyConnected: directEdges.includes(id), mountedBefore: Boolean(geometry.before[id]), mountedAfter: Boolean(geometry.after[id]), pathChanged: geometry.before[id]?.path !== geometry.after[id]?.path, renderDelta: geometry.before[id] && geometry.after[id] ? geometry.after[id].renders - geometry.before[id].renders : null })) : null
      results.domInteraction = { attempt: { ...attempt, edgeGeometry: undefined }, trace: attempt.domTrace, moved, directEdges, directNodes, edgeMapping }
      results.status = attempt.domTrace && attempt.status === 'VALID' ? 'DIAGNOSTIC_OBSERVED' : 'DIAGNOSTIC_INVALID'
      await persist()
      process.stdout.write(`${JSON.stringify({ status: results.status, fps: attempt.fps, reasonCodes: attempt.reasonCodes, moved, directEdges, directNodes, renders: attempt.renderIsolation, trace: attempt.domTrace, edgeSummary: edgeMapping ? { mountedBefore: Object.keys(geometry.before).length, mountedAfter: Object.keys(geometry.after).length, changedPaths: edgeMapping.filter(edge => edge.pathChanged).length, unrelatedChangedPaths: edgeMapping.filter(edge => edge.pathChanged && !edge.directlyConnected).length } : null, evidence: output })}\n`)
    } finally { await loaded.context.close() }
  } else if (mode === 'diagnostic-react-pan' || mode === 'diagnostic-react-move') {
    const loaded = await load(320, 640, mode === 'diagnostic-react-move' ? 'react-move' : 'react-pan')
    try {
      const attempt = await canvasSequence(loaded, mode === 'diagnostic-react-move' ? 'move' : 'pan')
      results.reactInteraction = { attempt, trace: attempt.reactTrace }
      results.status = attempt.reactTrace?.injected > 0 ? 'DIAGNOSTIC_OBSERVED' : 'DIAGNOSTIC_INVALID'
      await persist()
      process.stdout.write(`${JSON.stringify({ status: results.status, fps: attempt.fps, reasonCodes: attempt.reasonCodes, renders: attempt.renderIsolation, trace: attempt.reactTrace, evidence: output })}\n`)
    } finally { await loaded.context.close() }
  } else if (mode === 'continuation-usage-table') {
    results.usageTable = []
    for (let repetition = 1; repetition <= 5; repetition++) {
      const loaded = await load(100, 200)
      try {
        const { page } = loaded
        await page.evaluate(() => window.__ev13Bench.setUsage(500))
        await page.getByRole('complementary', { name: 'Workspace navigation' }).getByRole('button', { name: 'Usage', exact: true }).click()
        await page.waitForFunction(() => document.querySelectorAll('.usage-table tr[data-session-id]').length === 500)
        const scope = page.locator('.usage-toolbar select')
        await scope.selectOption('ALL')
        await scope.focus()
        await sleep(2000)
        await page.evaluate(projectId => {
          const sample = { inputAt: null, visibleAt: null, trusted: false }
          window.__ev13UsageInteraction = sample
          const handler = event => {
            if (event.key !== 'ArrowDown' || !event.isTrusted) return
            sample.inputAt = event.timeStamp
            sample.trusted = true
            document.removeEventListener('keydown', handler, true)
            const tick = () => {
              if (document.querySelector('.usage-toolbar select')?.value === projectId && document.querySelectorAll('.usage-table tr[data-session-id]').length === 500) {
                requestAnimationFrame(() => { sample.visibleAt = performance.now() })
              } else requestAnimationFrame(tick)
            }
            requestAnimationFrame(tick)
          }
          document.addEventListener('keydown', handler, true)
        }, loaded.graph.projectId)
        const beforeState = await readState(loaded)
        const before = await readRenders(page)
        await page.keyboard.press('ArrowDown')
        await page.waitForFunction(() => Number.isFinite(window.__ev13UsageInteraction?.visibleAt))
        const stamp = await page.evaluate(() => window.__ev13UsageInteraction)
        const after = await readRenders(page)
        const afterState = await readState(loaded)
        const classified = classifyLatency({ inputAt: stamp.inputAt, visibleAt: stamp.visibleAt, before: beforeState, after: afterState, expected: { nodes: 100, edges: 200 } })
        const item = { repetition, trustedInput: stamp.trusted, scopeValue: await scope.inputValue(), renderedRows: await page.locator('.usage-table tr[data-session-id]').count(), delta: isolationDelta(before, after), ...classified }
        results.usageTable.push(item)
        await persist()
        process.stdout.write(`usage-table ${repetition}/5 ${item.status} ${item.latencyMs?.toFixed(1)}ms rows=${item.renderedRows}\n`)
      } finally { await loaded.context.close() }
    }
    results.usageTableSummary = summarize(results.usageTable, 'latencyMs')
    results.status = results.usageTableSummary.validRuns === 5 ? 'MEASURED_VALID' : 'MEASURED_WITH_INVALID_ATTEMPTS'
    await persist()
    process.stdout.write(`${JSON.stringify({ status: results.status, summary: results.usageTableSummary, evidence: output })}\n`)
  } else if (mode === 'continuation-local-updates') {
    results.localUpdates = {}
    for (const name of ['usage-poll', 'process-refresh', 'inspector-disclosure', 'notification-refresh']) {
      const attempts = []
      for (let repetition = 1; repetition <= 5; repetition++) {
        const attempt = await localUpdateScenario(name, repetition)
        attempts.push(attempt)
        results.localUpdates[name] = { attempts, summary: name === 'notification-refresh' ? summarize(attempts, 'updateLatencyMs') : null }
        await persist()
        process.stdout.write(`local-update/${name} ${repetition}/5 ${attempt.status} unrelated=${attempt.delta.unrelatedNodes.length} edges=${attempt.delta.changedEdges.length}${attempt.updateLatencyMs === null ? '' : ` latency=${attempt.updateLatencyMs.toFixed(1)}ms`}\n`)
      }
    }
    results.status = Object.values(results.localUpdates).every(series => series.attempts.every(attempt => attempt.status === 'VALID')) ? 'MEASURED_VALID' : 'MEASURED_WITH_INVALID_ATTEMPTS'
    await persist()
    process.stdout.write(`${JSON.stringify({ status: results.status, evidence: output, notificationRefresh: results.localUpdates['notification-refresh'].summary })}\n`)
  } else if (mode === 'diagnostic-layer-regression-ab') {
    results.diagnosticOnly = true
    results.variants = { layerOn: { move: [], latencies: {} }, layerOff: { move: [], latencies: {} } }
    const offCss = '.canvas-flow-surface .react-flow__viewport { will-change: auto !important }'
    for (let repetition = 1; repetition <= 3; repetition++) {
      for (const label of repetition % 2 ? ['layerOn', 'layerOff'] : ['layerOff', 'layerOn']) {
        const css = label === 'layerOff' ? offCss : ''
        const loaded = await load(320, 640)
        try {
          if (css) await loaded.page.addStyleTag({ content: css })
          const attempt = await canvasSequence(loaded, 'move')
          results.variants[label].move.push({ repetition, status: attempt.status, reasonCodes: attempt.reasonCodes, fps: attempt.fps, p95FrameMs: attempt.p95FrameMs, longTasks: attempt.longTasksMs.length })
          process.stdout.write(`diagnostic-only/${label}/move ${repetition}/3 ${attempt.status} ${attempt.fps?.toFixed(1)} fps\n`)
        } finally { await loaded.context.close() }
      }
    }
    for (const scenario of latencyScenarios.filter(item => ['command-palette', 'node-menu', 'node-selection'].includes(item.name))) {
      for (let repetition = 1; repetition <= 3; repetition++) {
        for (const label of repetition % 2 ? ['layerOn', 'layerOff'] : ['layerOff', 'layerOn']) {
          const attempt = await latencyAttempt(scenario, repetition, label === 'layerOff' ? offCss : '')
          const series = results.variants[label].latencies[scenario.name] ??= []
          series.push({ repetition, status: attempt.status, reasonCodes: attempt.reasonCodes, latencyMs: attempt.latencyMs })
          process.stdout.write(`diagnostic-only/${label}/${scenario.name} ${repetition}/3 ${attempt.status} ${attempt.latencyMs?.toFixed(1)} ms\n`)
        }
      }
    }
    results.status = 'DIAGNOSTIC_ONLY_NOT_ACCEPTANCE'
    await persist()
    process.stdout.write(`${JSON.stringify({ status: results.status, variants: Object.fromEntries(Object.entries(results.variants).map(([label, value]) => [label, { move: summarize(value.move, 'fps'), latencies: Object.fromEntries(Object.entries(value.latencies).map(([name, attempts]) => [name, summarize(attempts, 'latencyMs')])) }])) , evidence: output })}\n`)
  } else if (mode === 'diagnostic-menu-cpu') {
    const loaded = await load(100, 200)
    try {
      const { page } = loaded
      await page.bringToFront()
      await sleep(2000)
      const client = await page.context().newCDPSession(page)
      await client.send('Profiler.enable')
      await client.send('Profiler.start')
      await page.locator('.react-flow__node-nodus').first().click({ button: 'right' })
      await page.locator('dialog.navigation-dialog[open][aria-label="Node actions"]').waitFor()
      const { profile } = await client.send('Profiler.stop')
      const nodes = new Map(profile.nodes.map(node => [node.id, node]))
      const self = new Map()
      for (const id of profile.samples ?? []) {
        const frame = nodes.get(id)?.callFrame
        if (!frame) continue
        const key = `${frame.functionName || '(anonymous)'} @ ${frame.url}:${frame.lineNumber + 1}:${frame.columnNumber + 1}`
        self.set(key, (self.get(key) ?? 0) + 1)
      }
      results.cpu = { sampleCount: profile.samples?.length ?? 0, topSelfSamples: [...self].sort((a, b) => b[1] - a[1]).slice(0, 40).map(([frame, samples]) => ({ frame, samples })) }
      results.status = 'DIAGNOSTIC_ONLY_NOT_ACCEPTANCE'
      await persist()
      process.stdout.write(`${JSON.stringify({ status: results.status, cpu: results.cpu, evidence: output })}\n`)
    } finally { await loaded.context.close() }
  } else if (mode === 'diagnostic-menu-trace') {
    results.menu = []
    for (let repetition = 1; repetition <= 5; repetition++) {
      const loaded = await load(100, 200)
      try {
        const { page } = loaded
        await page.bringToFront()
        await sleep(2000)
        const before = await readState(loaded)
        const rendersBefore = await readRenders(page)
        await page.evaluate(() => {
          const probe = { pointerdownAt: null, pointerupAt: null, contextmenuAt: null, showModalStartAt: null, showModalEndAt: null, dialogInsertedAt: null, dialogOpenAt: null, firstFrameAt: null, secondFrameAt: null, longTasks: [], trusted: {}, done: false }
          window.__ev13MenuProbe = probe
          const showModal = window.HTMLDialogElement.prototype.showModal
          window.HTMLDialogElement.prototype.showModal = function () {
            probe.showModalStartAt = performance.now()
            try { return showModal.call(this) } finally { probe.showModalEndAt = performance.now(); window.HTMLDialogElement.prototype.showModal = showModal }
          }
          const target = document.querySelector('.react-flow__node-nodus')
          for (const name of ['pointerdown', 'pointerup', 'contextmenu']) document.addEventListener(name, event => {
            if (!target?.contains(event.target)) return
            probe[`${name}At`] = event.timeStamp
            probe.trusted[name] = event.isTrusted
          }, { capture: true, once: true })
          const observer = new MutationObserver(() => {
            const dialog = document.querySelector('dialog.navigation-dialog[aria-label="Node actions"]')
            if (!dialog) return
            probe.dialogInsertedAt ??= performance.now()
            if (dialog.open && probe.dialogOpenAt === null) {
              probe.dialogOpenAt = performance.now()
              requestAnimationFrame(() => { probe.firstFrameAt = performance.now(); requestAnimationFrame(() => { probe.secondFrameAt = performance.now(); probe.done = true }) })
            }
          })
          observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] })
          window.__ev13MenuObserver = observer
          const tasks = new PerformanceObserver(list => { for (const entry of list.getEntries()) probe.longTasks.push({ start: entry.startTime, duration: entry.duration }) })
          tasks.observe({ type: 'longtask', buffered: false })
          window.__ev13MenuTasks = tasks
        })
        let actionError = null
        try {
          await page.locator('.react-flow__node-nodus').first().click({ button: 'right' })
          await page.waitForFunction(() => window.__ev13MenuProbe?.done === true, undefined, { timeout: 12000 })
        } catch (error) { actionError = String(error) }
        const probe = await page.evaluate(() => { window.__ev13MenuObserver?.disconnect(); window.__ev13MenuTasks?.disconnect(); return window.__ev13MenuProbe })
        const after = await readState(loaded)
        const rendersAfter = await readRenders(page)
        const classified = classifyLatency({ inputAt: probe.pointerdownAt, visibleAt: probe.secondFrameAt, before, after, expected: { nodes: 100, edges: 200 } })
        if (actionError || !probe.trusted.pointerdown || !probe.trusted.contextmenu || !probe.dialogOpenAt) { classified.status = 'INVALID'; classified.latencyMs = null; classified.reasonCodes.push('ACTION_OR_EVENT_OBSERVATION_FAILURE') }
        const item = { repetition, status: classified.status, reasonCodes: classified.reasonCodes, latencyMs: classified.latencyMs, probe, actionError, before, after, renderIsolation: isolationDelta(rendersBefore, rendersAfter) }
        results.menu.push(item)
        await persist()
        process.stdout.write(`diagnostic/menu ${repetition}/5 ${item.status} ${item.latencyMs?.toFixed(1) ?? item.reasonCodes.join(',')}ms\n`)
      } finally { await loaded.context.close() }
    }
    results.menuSummary = summarize(results.menu, 'latencyMs')
    results.status = 'DIAGNOSTIC_ONLY_NOT_ACCEPTANCE'
    await persist()
    process.stdout.write(`${JSON.stringify({ status: results.status, summary: results.menuSummary, evidence: output })}\n`)
  } else if (mode === 'diagnostic-selection-trace') {
    const loaded = await load(100, 200)
    try {
      const { page, graph } = loaded
      const first = page.locator(`.react-flow__node-nodus[data-id="${graph.nodes[0].id}"]`)
      const second = page.locator(`.react-flow__node-nodus[data-id="${graph.nodes[1].id}"]`)
      const dom = () => page.evaluate(() => ({
        viewport: document.querySelector('.react-flow__viewport')?.getAttribute('style'),
        edges: Object.fromEntries([...document.querySelectorAll('.semantic-edge')].map(element => {
          const id = element.closest('.react-flow__edge')?.getAttribute('data-id')
          return [id, { renders: Number(element.getAttribute('data-render-count')), path: element.querySelector('.react-flow__edge-path')?.getAttribute('d'), className: element.getAttribute('class') }]
        }).filter(([id]) => id)),
        inspectorTitle: document.querySelector('.canvas-inspector__header strong')?.textContent,
      }))
      await first.click()
      await page.locator('.canvas-inspector').waitFor()
      await sleep(2000)
      const before = await dom()
      await page.evaluate(targetId => {
        const target = document.querySelector(`.react-flow__node[data-id="${targetId}"]`)
        const viewport = document.querySelector('.react-flow__viewport')
        const inspector = document.querySelector('.canvas-inspector__header')
        const probe = { inputAt: null, selectedDomAt: null, selectedFrameAt: null, selectedSecondFrameAt: null, inspectorDomAt: null, viewportAt: null, viewportMutations: 0, trusted: false }
        window.__ev13SelectionProbe = probe
        const handler = event => {
          if (!event.isTrusted || !target?.contains(event.target)) return
          probe.inputAt = event.timeStamp
          probe.trusted = true
          document.removeEventListener('pointerdown', handler, true)
        }
        document.addEventListener('pointerdown', handler, true)
        const observe = (element, options, callback) => {
          if (!element) return
          const watcher = new MutationObserver(callback)
          watcher.observe(element, options)
          window.__ev13SelectionWatchers ??= []
          window.__ev13SelectionWatchers.push(watcher)
        }
        observe(target, { attributes: true, attributeFilter: ['class'] }, () => {
          if (probe.selectedDomAt !== null || !target.classList.contains('selected')) return
          probe.selectedDomAt = performance.now()
          requestAnimationFrame(() => { probe.selectedFrameAt = performance.now(); requestAnimationFrame(() => { probe.selectedSecondFrameAt = performance.now() }) })
        })
        observe(viewport, { attributes: true, attributeFilter: ['style'] }, () => { probe.viewportAt ??= performance.now(); probe.viewportMutations++ })
        observe(inspector, { childList: true, subtree: true, characterData: true }, () => { probe.inspectorDomAt ??= performance.now() })
      }, graph.nodes[1].id)
      await second.click()
      await page.waitForFunction(() => window.__ev13SelectionProbe?.selectedSecondFrameAt !== null && window.__ev13SelectionProbe?.inspectorDomAt !== null)
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
      const probe = await page.evaluate(() => { window.__ev13SelectionWatchers?.forEach(watcher => watcher.disconnect()); return window.__ev13SelectionProbe })
      const after = await dom()
      const incidentIds = new Set(graph.connections.filter(edge => [graph.nodes[0].id, graph.nodes[1].id].includes(edge.sourceNodeId) || [graph.nodes[0].id, graph.nodes[1].id].includes(edge.targetNodeId)).map(edge => edge.id))
      const edgeIds = new Set([...Object.keys(before.edges), ...Object.keys(after.edges)])
      const edgeMapping = [...edgeIds].map(id => ({ id, incident: incidentIds.has(id), beforeMounted: Boolean(before.edges[id]), afterMounted: Boolean(after.edges[id]), renderIncrement: before.edges[id] && after.edges[id] ? after.edges[id].renders - before.edges[id].renders : null, pathChanged: before.edges[id] && after.edges[id] ? before.edges[id].path !== after.edges[id].path : null, classChanged: before.edges[id] && after.edges[id] ? before.edges[id].className !== after.edges[id].className : null }))
      const pathSamples = edgeMapping.filter(item => item.pathChanged).slice(0, 8).map(item => ({ id: item.id, before: before.edges[item.id].path, after: after.edges[item.id].path }))
      results.selection = { before: { viewport: before.viewport, mountedEdges: Object.keys(before.edges).length, inspectorTitle: before.inspectorTitle }, after: { viewport: after.viewport, mountedEdges: Object.keys(after.edges).length, inspectorTitle: after.inspectorTitle }, selectedNodes: [graph.nodes[0].id, graph.nodes[1].id], directIncidentEdgeIds: [...incidentIds], probe, edgeMapping, pathSamples, summary: { existingRerendered: edgeMapping.filter(item => item.renderIncrement > 0).length, unrelatedRerendered: edgeMapping.filter(item => item.renderIncrement > 0 && !item.incident).length, existingPathChanged: edgeMapping.filter(item => item.pathChanged).length, newlyMounted: edgeMapping.filter(item => !item.beforeMounted && item.afterMounted).length, unmounted: edgeMapping.filter(item => item.beforeMounted && !item.afterMounted).length } }
      results.status = probe.trusted && probe.selectedDomAt !== null ? 'DIAGNOSTIC_OBSERVED' : 'DIAGNOSTIC_INVALID'
      await persist()
      process.stdout.write(`${JSON.stringify({ status: results.status, selectedNodes: results.selection.selectedNodes, directIncidentEdges: incidentIds.size, before: results.selection.before, after: results.selection.after, probe, summary: results.selection.summary, evidence: output })}\n`)
    } finally { await loaded.context.close() }
  } else if (mode === 'diagnostic-large-coverage') {
    results.largeCoverage = {}
    for (const name of process.argv.includes('--settings-only') ? ['settings-actual'] : ['files-1000', 'sources-200', 'settings-actual']) {
      const attempts = []
      for (let repetition = 1; repetition <= (process.argv.includes('--once') ? 1 : 5); repetition++) {
        const loaded = await load(100, 200, name)
        try {
          const { page } = loaded
          let selector
          let countSelector
          let expectedCount
          let action
          if (name === 'files-1000' || name === 'sources-200') {
            await page.getByRole('button', { name: 'Edit', exact: true }).click()
            await page.locator('.react-flow__node-nodus').nth(name === 'files-1000' ? 4 : 0).click()
            await page.getByRole('button', { name: 'Close inspector', exact: true }).click()
            if (name === 'files-1000') {
              selector = '.files-focus__file[title="group-0/file-0000.ts"]'
              countSelector = '.files-focus__row'
              expectedCount = 1000
              action = () => page.getByRole('button', { name: 'Focus', exact: true }).click()
            } else {
              await page.getByRole('button', { name: 'Focus', exact: true }).click()
              await page.locator('.focus-mode').waitFor()
              selector = '.focus-mode .conversation-focus__secondary:not([hidden]) .source-list li:last-child'
              countSelector = '.focus-mode .conversation-focus__secondary:not([hidden]) .source-list li'
              expectedCount = 200
              action = () => page.locator('.focus-mode').getByRole('tab', { name: 'Sources', exact: true }).click()
            }
          } else {
            await page.keyboard.press('Control+,')
            await page.getByRole('button', { name: 'Search settings', exact: true }).waitFor()
            selector = 'dialog.navigation-dialog[open][aria-label="Search settings"]'
            countSelector = '#command-results [role="option"]'
            expectedCount = 6
            action = () => page.getByRole('button', { name: 'Search settings', exact: true }).click()
          }
          await sleep(1000)
          const before = await readState(loaded)
          await armLatency(page, { selector, event: 'pointerdown' })
          await action()
          await page.waitForFunction(() => window.__ev13Latency?.done === true, undefined, { timeout: 8000 })
          const stamp = await page.evaluate(() => window.__ev13Latency)
          const count = await page.locator(countSelector).count()
          const after = await readState(loaded)
          const classified = classifyLatency({ inputAt: stamp.inputAt, visibleAt: stamp.visibleAt, before, after, expected: { nodes: 100, edges: 200 } })
          if (count !== expectedCount) { classified.status = 'INVALID'; classified.latencyMs = null; classified.reasonCodes.push('SURFACE_COUNT_MISMATCH') }
          const item = { repetition, name, count, expectedCount, trustedInput: stamp.trusted, ...classified }
          if (name === 'files-1000' && item.status === 'VALID') {
            const file = page.locator('.files-focus__file[title="group-0/file-0001.ts"]')
            await armLatency(page, { selector: '.files-focus__file[title="group-0/file-0001.ts"][aria-current="true"]', event: 'pointerdown' })
            await file.click()
            await page.waitForFunction(() => window.__ev13Latency?.done === true)
            const second = await page.evaluate(() => window.__ev13Latency)
            item.interactionMs = second.visibleAt - second.inputAt
            item.interactionTrusted = second.trusted
          }
          if (name === 'sources-200' && item.status === 'VALID') {
            const checkbox = page.locator('.focus-mode .conversation-focus__secondary:not([hidden]) .source-list li:last-child input[type="checkbox"]')
            await armLatency(page, { selector: '.focus-mode .conversation-focus__secondary:not([hidden]) .source-list li:last-child input:checked', event: 'pointerdown' })
            await checkbox.click()
            await page.waitForFunction(() => window.__ev13Latency?.done === true)
            const second = await page.evaluate(() => window.__ev13Latency)
            item.interactionMs = second.visibleAt - second.inputAt
            item.interactionTrusted = second.trusted
          }
          if (name === 'settings-actual' && item.status === 'VALID') {
            await page.evaluate(() => {
              const sample = { inputAt: null, visibleAt: null, trusted: false, done: false }
              window.__ev13SettingsQuery = sample
              document.addEventListener('keydown', event => {
                if (event.key !== 'r' || !event.isTrusted) return
                sample.inputAt = event.timeStamp
                sample.trusted = true
              }, { capture: true, once: true })
              const tick = () => {
                if (sample.done) return
                const input = document.querySelector('dialog[aria-label="Search settings"] input[role="combobox"]')
                const options = [...document.querySelectorAll('#command-results [role="option"]')]
                if (sample.inputAt !== null && input?.value === 'avatar' && options.length > 0 && options.some(option => option.textContent.includes('User profile'))) requestAnimationFrame(() => { sample.visibleAt = performance.now(); sample.done = true })
                else requestAnimationFrame(tick)
              }
              requestAnimationFrame(tick)
            })
            await page.getByRole('combobox', { name: 'Search settings' }).fill('avata')
            await page.keyboard.type('r')
            await page.waitForFunction(() => window.__ev13SettingsQuery?.done === true)
            const query = await page.evaluate(() => window.__ev13SettingsQuery)
            item.queryMs = query.visibleAt - query.inputAt
            item.queryTrusted = query.trusted
            item.queryResults = await page.locator('#command-results [role="option"]').count()
          }
          attempts.push(item)
        } catch (error) { attempts.push({ repetition, name, status: 'INVALID', reasonCodes: ['ACTION_OR_HARNESS_FAILURE'], error: String(error), diagnostic: await loaded.page.evaluate(() => ({ focus: document.querySelectorAll('.focus-mode').length, files: document.querySelectorAll('.files-focus__row').length, sources: document.querySelectorAll('.source-list li').length, settings: document.querySelectorAll('#command-results [role="option"]').length, latency: window.__ev13Latency })) }) }
        finally { await loaded.context.close() }
        results.largeCoverage[name] = { attempts, summary: summarize(attempts, 'latencyMs') }
        await persist()
        process.stdout.write(`coverage/${name} ${repetition}/5 ${attempts.at(-1).status} ${attempts.at(-1).latencyMs?.toFixed(1) ?? attempts.at(-1).error} ms ${JSON.stringify(attempts.at(-1).diagnostic ?? {})}\n`)
      }
    }
    results.status = Object.values(results.largeCoverage).every(value => value.summary.validRuns === 5) ? 'MEASURED_VALID_DIAGNOSTIC' : 'MEASURED_WITH_INVALID_ATTEMPTS'
    await persist()
    process.stdout.write(`${JSON.stringify({ status: results.status, summaries: Object.fromEntries(Object.entries(results.largeCoverage).map(([name, value]) => [name, value.summary])), evidence: output })}\n`)
  } else if (mode === 'diagnostic-move-ab') {
    results.diagnosticOnly = true
    results.variants = {}
    for (const [label, css, snapOff] of [
      ['control-a', '', false],
      ['snap-off', '', true],
      ['edges-hidden', '.react-flow__edges { visibility: hidden !important }', false],
      ['effects-off', '.canvas-flow-surface * { box-shadow: none !important; filter: none !important; backdrop-filter: none !important; animation: none !important }', false],
      ['control-b', '', false],
    ]) {
      const loaded = await load(320, 640)
      try {
        if (css) await loaded.page.addStyleTag({ content: css })
        if (snapOff) {
          await loaded.page.getByRole('button', { name: 'Canvas settings', exact: true }).click()
          await loaded.page.getByRole('checkbox', { name: 'Snap to guides' }).uncheck()
          await loaded.page.keyboard.press('Escape')
          await loaded.page.locator('dialog.navigation-dialog[open][aria-label="Canvas settings"]').waitFor({ state: 'hidden' })
        }
        const attempts = []
        for (let repetition = 1; repetition <= 3; repetition++) {
          const attempt = await canvasSequence(loaded, 'move')
          attempts.push({ repetition, status: attempt.status, reasonCodes: attempt.reasonCodes, fps: attempt.fps, longTasks: attempt.longTasksMs.length, renderIsolation: attempt.renderIsolation })
          process.stdout.write(`diagnostic-move/${label} ${repetition}/3 ${attempt.status} ${attempt.fps?.toFixed(1) ?? attempt.reasonCodes.join(',')} fps\n`)
        }
        results.variants[label] = { css, snapOff, attempts, summary: summarize(attempts, 'fps') }
        await persist()
      } finally { await loaded.context.close() }
    }
    results.status = 'DIAGNOSTIC_ONLY_NOT_ACCEPTANCE'
    await persist()
    process.stdout.write(`${JSON.stringify({ status: results.status, variants: Object.fromEntries(Object.entries(results.variants).map(([name, value]) => [name, value.summary])), evidence: output })}\n`)
  } else if (mode === 'diagnostic-pan-ab') {
    results.diagnosticOnly = true
    results.variants = {}
    const variants = process.argv.includes('--pan-ab-layer') ? [
      ['full', '', false],
      ['viewport-will-change', '.react-flow__viewport { will-change: transform !important }', false],
      ['edges-will-change', '.react-flow__edges { will-change: transform !important }', false],
      ['edges-translate-z', '.react-flow__edges { transform: translateZ(0) !important }', false],
      ['edge-optimize-speed', '.react-flow__edge-path { shape-rendering: optimizeSpeed !important }', false],
    ] : process.argv.includes('--pan-ab-edge') ? [
      ['full', '', false],
      ['edge-paths-hidden', '.react-flow__edge-path { visibility: hidden !important }', false],
      ['edge-interactions-hidden', '.react-flow__edge-interaction { visibility: hidden !important }', false],
      ['edge-interactions-no-hit', '.react-flow__edge-interaction { pointer-events: none !important }', false],
      ['edge-labels-hidden', '.semantic-edge__label { visibility: hidden !important }', false],
      ['edge-pulses-hidden', '.semantic-edge__pulse { visibility: hidden !important }', false],
      ['node-will-change-off', '.react-flow__node-nodus { will-change: auto !important }', false],
    ] : [
      ['full', '', false],
      ['edges-hidden', '.react-flow__edges { visibility: hidden !important }', false],
      ['nodes-hidden', '.react-flow__nodes { visibility: hidden !important }', false],
      ['node-hit-test-off', '.react-flow__node { pointer-events: none !important }', false],
      ['effects-off', '.canvas-flow-surface * { box-shadow: none !important; filter: none !important; backdrop-filter: none !important; animation: none !important }', false],
      ['light-frame-probe', '', true],
    ]
    for (const [label, css, lightFrames] of variants) {
      const loaded = await load(320, 640)
      try {
        if (css) await loaded.page.addStyleTag({ content: css })
        if (lightFrames) await loaded.page.evaluate(() => { window.__ev13LightFrames = true })
        const attempts = []
        for (let repetition = 1; repetition <= 3; repetition++) {
          const attempt = await canvasSequence(loaded, 'pan')
          attempts.push({ repetition, status: attempt.status, reasonCodes: attempt.reasonCodes, fps: attempt.fps, rawFps: attempt.rawFps, medianFrameMs: attempt.medianFrameMs, p95FrameMs: attempt.p95FrameMs, renderIsolation: attempt.renderIsolation, longTasks: attempt.longTasksMs.length })
          process.stdout.write(`diagnostic-only/${label} ${repetition}/3 ${attempt.status} ${attempt.fps?.toFixed(1)} fps\n`)
        }
        results.variants[label] = { css, lightFrames, attempts, summary: summarize(attempts, 'fps') }
        await persist()
      } finally { await loaded.context.close() }
    }
    results.status = 'DIAGNOSTIC_ONLY_NOT_ACCEPTANCE'
    await persist()
    process.stdout.write(`${JSON.stringify({ status: results.status, variants: Object.fromEntries(Object.entries(results.variants).map(([name, value]) => [name, value.summary])), evidence: output })}\n`)
  } else if (mode === 'diagnostic-pan-trace' || mode === 'diagnostic-move-trace') {
    const loaded = await load(320, 640)
    try {
      if (process.argv.includes('--diag-viewport-layer')) await loaded.page.addStyleTag({ content: '.react-flow__viewport { will-change: transform !important }' })
      const client = await loaded.context.newCDPSession(loaded.page)
      await client.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,blink,cc,gpu', options: 'record-as-much-as-possible', transferMode: 'ReturnAsStream' })
      const attempt = await canvasSequence(loaded, mode === 'diagnostic-move-trace' ? 'move' : 'pan')
      const complete = new Promise(resolve => client.once('Tracing.tracingComplete', resolve))
      await client.send('Tracing.end')
      const { stream } = await complete
      let raw = ''
      for (;;) {
        const chunk = await client.send('IO.read', { handle: stream })
        raw += chunk.base64Encoded ? Buffer.from(chunk.data, 'base64').toString('utf8') : chunk.data
        if (chunk.eof) break
      }
      await client.send('IO.close', { handle: stream })
      const events = JSON.parse(raw).traceEvents
      const marker = name => events.find(event => event.name === 'TimeStamp' && event.args?.data?.message === name)?.ts
      const start = marker(mode === 'diagnostic-move-trace' ? 'EV13_MOVE_BEGIN' : 'EV13_PAN_BEGIN')
      const end = marker(mode === 'diagnostic-move-trace' ? 'EV13_MOVE_END' : 'EV13_PAN_END')
      const within = events.filter(event => event.ts >= start && event.ts <= end)
      const meta = events.filter(event => event.ph === 'M' && event.name === 'thread_name').map(event => ({ pid: event.pid, tid: event.tid, name: event.args?.name }))
      const main = meta.find(item => item.name === 'CrRendererMain')
      const categories = {}
      for (const event of within) {
        if (event.ph !== 'X' || !Number.isFinite(event.dur)) continue
        const thread = meta.find(item => item.pid === event.pid && item.tid === event.tid)?.name ?? `${event.pid}:${event.tid}`
        const key = `${thread}/${event.name}`
        const item = categories[key] ??= { count: 0, totalMs: 0, maxMs: 0 }
        item.count++
        item.totalMs += event.dur / 1000
        item.maxMs = Math.max(item.maxMs, event.dur / 1000)
      }
      results.trace = { diagnosticViewportLayer: process.argv.includes('--diag-viewport-layer'), attempt, markerStart: start ?? null, markerEnd: end ?? null, eventCount: within.length, rawBytesParsed: raw.length, mainThread: main ?? null, categories: Object.fromEntries(Object.entries(categories).sort((a, b) => b[1].totalMs - a[1].totalMs).slice(0, 100)) }
      results.status = attempt.status === 'VALID' && start && end ? 'TRACE_OBSERVED' : 'TRACE_INVALID'
      await persist()
      process.stdout.write(`${JSON.stringify({ status: results.status, fps: attempt.fps, markers: [start, end], categories: Object.entries(results.trace.categories).slice(0, 30), evidence: output })}\n`)
    } finally { await loaded.context.close() }
  } else if (mode === 'diagnostic-pan' || mode === 'baseline-profile' || mode === 'diagnostic-move-profile') {
    const loaded = await load(320, 640)
    try {
      const client = await loaded.context.newCDPSession(loaded.page)
      await client.send('Profiler.enable')
      await client.send('Profiler.start')
      const attempt = await canvasSequence(loaded, mode === 'diagnostic-pan' ? 'pan' : 'move')
      const { profile } = await client.send('Profiler.stop')
      const nodes = new Map(profile.nodes.map(node => [node.id, node]))
      const counts = new Map()
      for (const id of profile.samples ?? []) {
        const frame = nodes.get(id)?.callFrame
        if (!frame) continue
        const label = `${frame.functionName || '(anonymous)'} @ ${frame.url.split('/').at(-1)}:${frame.lineNumber + 1}`
        counts.set(label, (counts.get(label) ?? 0) + 1)
      }
      results.profile = { attempt, sampleCount: profile.samples?.length ?? 0, topSelfSamples: [...counts].sort((a, b) => b[1] - a[1]).slice(0, 30) }
      results.status = attempt.status === 'VALID' ? 'PROFILE_OBSERVED' : 'PROFILE_INVALID'
      await persist()
      process.stdout.write(`${JSON.stringify({ status: results.status, fps: attempt.fps, longTasks: attempt.longTasksMs.length, topSelfSamples: results.profile.topSelfSamples.slice(0, 15), evidence: output })}\n`)
    } finally { await loaded.context.close() }
  } else if (mode === 'baseline-isolation') {
    results.isolation = {}
    for (const name of ['pty-output', 'activity', 'notification']) {
      const result = await isolationScenario(name)
      results.isolation[name] = result
      await persist()
      process.stdout.write(`isolation/${name} ${result.status} unrelated=${result.delta.unrelatedNodes.length} edges=${result.delta.changedEdges.length}\n`)
    }
    results.status = Object.values(results.isolation).every(result => result.status === 'VALID') ? 'MEASURED_VALID' : 'MEASURED_WITH_INVALID_ATTEMPTS'
    await persist()
    process.stdout.write(`${JSON.stringify({ status: results.status, evidence: output })}\n`)
  } else {
    for (const [label, nodes, edges] of [['normal', 24, 48], ['reference', 100, 200], ['stress', 320, 640]]) {
      const loaded = await load(nodes, edges)
      const workload = { label, fixture: { nodes, edges }, initial: loaded.state, canvas: {} }
      results.workloads.push(workload)
      await persist()
      try {
        workload.idleRaf = await idleSequence(loaded)
        await persist()
        for (const name of ['pan', 'zoom', 'move']) {
          const attempts = []
          for (let repetition = 1; repetition <= 5; repetition++) {
            const result = await canvasSequence(loaded, name)
            attempts.push({ repetition, ...result })
            workload.canvas[name] = { attempts, summary: summarize(attempts, 'fps') }
            await persist()
            process.stdout.write(`${label}/${name} ${repetition}/5 ${result.status}${result.fps === null ? ` ${result.reasonCodes.join(',')}` : ` ${result.fps.toFixed(1)} fps`}\n`)
          }
        }
      } finally {
        await loaded.context.close()
      }
    }
    results.latency = {}
    for (const scenario of latencyScenarios) {
      const attempts = []
      for (let repetition = 1; repetition <= 5; repetition++) {
        const result = await latencyAttempt(scenario, repetition)
        attempts.push(result)
        results.latency[scenario.name] = { attempts, summary: summarize(attempts, 'latencyMs') }
        await persist()
        process.stdout.write(`latency/${scenario.name} ${repetition}/5 ${result.status}${result.latencyMs === null ? ` ${result.reasonCodes.join(',')}` : ` ${result.latencyMs.toFixed(1)} ms`}\n`)
      }
    }
    results.isolation = {}
    for (const name of ['pty-output', 'activity', 'notification']) {
      const result = await isolationScenario(name)
      results.isolation[name] = result
      await persist()
      process.stdout.write(`isolation/${name} ${result.status} unrelated=${result.delta.unrelatedNodes.length} edges=${result.delta.changedEdges.length}\n`)
    }
    results.status = 'MEASURED_WITH_INVALID_ATTEMPTS'
    const canvasValid = results.workloads.every(workload => Object.values(workload.canvas).every(series => series.summary.validRuns === 5))
    const latencyValid = Object.values(results.latency).every(series => series.summary.validRuns === 5)
    const isolationValid = Object.values(results.isolation).every(result => result.status === 'VALID')
    if (canvasValid && latencyValid && isolationValid && results.failures.length === 0) results.status = 'MEASURED_VALID'
    await persist()
    process.stdout.write(`${JSON.stringify({ status: results.status, evidence: output })}\n`)
  }
} catch (error) {
  results.status = 'BENCHMARK_INVALID'
  results.failures.push({ kind: 'HARNESS_OR_PRODUCT_ERROR', error: String(error) })
  await persist()
  throw error
} finally {
  await browser.close()
  await new Promise(done => server.close(done))
}

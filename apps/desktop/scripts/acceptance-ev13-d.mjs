/* global window, document, innerWidth, requestAnimationFrame, getComputedStyle, process */
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { URL } from 'node:url'
import { Script } from 'node:vm'
import { chromium } from 'playwright'

const root = resolve(import.meta.dirname, '..')
const before = process.argv.includes('--before')
const output = resolve(root, '../..', `docs/evidence/ev13/d/${before ? 'before' : 'after'}`)
await mkdir(output, { recursive: true })
const accepted = (await readFile(join(root, 'scripts/capture-pre-ev13-execution-connections.mjs'), 'utf8')).replaceAll('\r\n', '\n')
const foundation = (await readFile(join(root, 'scripts/acceptance-ev13-a.mjs'), 'utf8')).replaceAll('\r\n', '\n')
const initializer = (source, start, end) => {
  assert(source.includes(start) && source.includes(end), 'Accepted fixture boundaries')
  const from = source.lastIndexOf(start) + start.length
  return `(() => {${source.slice(from, source.indexOf(end, from))}\n})()`
}
const initializers = [
  initializer(accepted, 'await context.addInitScript(() => {', '\n})\n\nconst page'),
  initializer(foundation, 'await context.addInitScript(() => {', '\n})\nconst page'),
]
for (const source of initializers) new Script(source)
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
const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' })
for (const source of initializers) await context.addInitScript({ content: source })
await context.addInitScript(() => {
  const api = window.nodus
  const projectId = '10000000-0000-4000-8000-000000000001'
  const now = '2026-09-29T12:00:00.000Z'
  const additions = [
    ['30000000-0000-4000-8000-000000000005', 'BROWSER', 'Browser', 860, 410],
    ['30000000-0000-4000-8000-000000000006', 'DIAGRAM', 'System Diagram', 80, 410],
  ]
  const canvasSnapshot = api.canvas.snapshot
  api.canvas.snapshot = async (...args) => {
    const value = await canvasSnapshot(...args)
    value.nodes.push(...additions.map(([id, type, title, x, y]) => ({ id, projectId, type, position: { x, y }, size: { width: 300, height: 210 }, configuration: { title }, visualState: { status: 'IDLE' }, createdAt: now, updatedAt: now })))
    if (window.location.search.includes('states')) value.nodes.forEach((node, index) => { node.visualState = { status: ['ACTIVE', 'STARTING', 'BLOCKED', 'FAILED', 'IDLE', 'IDLE'][index] } })
    return value
  }
  const structureSnapshot = api.canvasStructure.snapshot
  api.canvasStructure.snapshot = async (...args) => {
    const value = await structureSnapshot(...args)
    value.structure.nodes.push(...additions.map(([id, type, , x, y]) => ({ id, type, position: { x, y }, size: { width: 300, height: 210 }, frameId: null })))
    return value
  }
  const zero = { handoffs: 0, items: 0, files: 0, characters: 0, bytes: 0, estimatedTokens: 0 }
  api.usage.snapshot = async () => ({ sampledAt: now, metricsAvailable: true, sessions: [
    { sessionId: '70000000-0000-4000-8000-000000000001', projectId, projectName: 'Nodus', kind: 'TERMINAL', state: 'RUNNING', processId: 4812, runtimeMs: 184000, ramBytes: 94371840, peakRamBytes: 111149056, cpuPercent: 3.4 },
    { sessionId: '70000000-0000-4000-8000-000000000002', projectId, projectName: 'Nodus', kind: 'BROWSER', state: 'CLOSED', processId: null, runtimeMs: null, ramBytes: null, peakRamBytes: null, cpuPercent: null },
  ], runs: [{ projectId, projectName: 'Nodus', executors: ['codex'], total: 8, active: 1, completed: 5, failed: 1, interrupted: 1, durationMs: 420000 }], context: [{ projectId, projectName: 'Nodus', prepared: { ...zero, handoffs: 3, items: 7, files: 2, characters: 7200, bytes: 7310, estimatedTokens: 1800 }, transferred: { ...zero, handoffs: 2, items: 4, files: 1, characters: 4100, bytes: 4200, estimatedTokens: 1025 }, omittedEstimatedTokens: null }] })
  api.permissions.snapshot = async () => ({ pending: window.location.search.includes('populated') ? [{ id: '90000000-0000-4000-8000-000000000001', projectId, runId: '60000000-0000-4000-8000-000000000001', sessionId: null, workSessionId: null, nodeId: null, capability: 'NETWORK_ACCESS', resource: 'https://example.test', action: 'Access the project documentation origin', reason: 'A local Run requested network access.', intentKey: 'offline-fixture', status: 'PENDING', decisionScope: null, resolvedByRuleId: null, createdAt: now, resolvedAt: null }] : [], recent: [], rules: [] })
  const preferences = { deliveryMode: 'IN_APP', importance: 'NORMAL', sound: false, mutedUntil: null, categories: { runCompleted: true, runFailed: true, waitingActionRequired: true, permissionRequests: true, checklistBlocked: true } }
  const deepLink = { projectId, workSessionId: null, nodeId: null, runId: null, terminalSessionId: null, handoffId: null, noteId: null, checklistItemId: null, permissionRequestId: null, activityEventId: null, fallback: 'HISTORICAL' }
  api.notifications.snapshot = async () => ({ notifications: window.location.search.includes('populated') ? [
    { id: 'n-1', projectId, severity: 'error', title: 'Run failed', body: 'The local executor stopped before completion.', readAt: null, groupKey: 'run-failed', groupCount: 1, deepLink, sourceEventType: 'RUN_FAILED', sourceEventFingerprint: 'fixture-1', sourceEventAvailable: true, occurredAt: now, updatedAt: now, presentedAt: now },
    { id: 'n-2', projectId, severity: 'warning', title: 'Permission needs a decision', body: 'A local Run is waiting for network access.', readAt: null, groupKey: 'permission', groupCount: 1, deepLink, sourceEventType: 'PERMISSION_REQUESTED', sourceEventFingerprint: 'fixture-2', sourceEventAvailable: true, occurredAt: now, updatedAt: now, presentedAt: now },
    { id: 'n-3', projectId, severity: 'success', title: 'Run completed', body: 'The local Run finished successfully.', readAt: now, groupKey: 'run-completed', groupCount: 1, deepLink, sourceEventType: 'RUN_COMPLETED', sourceEventFingerprint: 'fixture-3', sourceEventAvailable: true, occurredAt: now, updatedAt: now, presentedAt: now },
  ] : [], unreadCount: window.location.search.includes('populated') ? 2 : 0, effective: { source: 'GLOBAL', preferences }, globalPreferences: preferences, projectOverride: null, capabilities: { nativeSupported: false, soundSupported: false, osDndObservable: false, conversationResponseSupported: false, localOnly: true } })
  api.environment.snapshot = async () => ({ sampledAt: now, project: { id: projectId, name: 'Nodus', workspacePath: 'C:/Dev/Nodus' }, platform: 'win32', shell: 'PowerShell', git: { available: true, root: 'C:/Dev/Nodus', branch: 'codex/ev13-accessibility-performance-polish', revision: '74951a6f9bccbfd540ca76dcc439ae08a43e3378', changedFiles: 0 }, adapters: [{ id: 'codex', label: 'Codex', version: 'local', state: 'AVAILABLE' }, { id: 'claude', label: 'Claude Code', version: 'local', state: 'DEGRADED', reason: 'CLI unavailable in fixture' }], profiles: [], processes: [{ projectId, sessionId: '70000000-0000-4000-8000-000000000001', nodeId: null, kind: 'TERMINAL', state: 'RUNNING', processId: 4812, runtimeMs: 184000, ramBytes: 94371840, peakRamBytes: 111149056, cpuPercent: 3.4, createdAt: now, updatedAt: now, canOpenTerminal: false, canInterrupt: true, canStop: true, logAvailable: true, runIds: ['60000000-0000-4000-8000-000000000001'] }], runs: [], activity: [{ id: 'a-1', projectId, type: 'RUN_COMPLETED', summary: 'Local run completed', entityType: 'RUN', entityId: '60000000-0000-4000-8000-000000000001', occurredAt: now, category: 'RUN', targetNodeId: null }], metricsAvailable: true })
})
const page = await context.newPage()
page.setDefaultTimeout(8000)
const results = [], screenshots = [], pageErrors = []
page.on('pageerror', error => pageErrors.push(error.message))
const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
const load = async (width, theme = 'Graphite', scenario = '') => {
  await page.setViewportSize({ width, height: 900 })
  await page.goto(`http://127.0.0.1:${server.address().port}/?${scenario}`, { waitUntil: 'networkidle' })
  await page.locator('.canvas-node').first().waitFor()
  const wanted = ({ Graphite: 'graphite', 'Pure Light': 'light', 'True Black': 'true-black' })[theme]
  if (await page.evaluate(() => document.documentElement.dataset.theme) !== wanted) {
    await page.keyboard.press('Control+,')
    const appearance = page.getByRole('dialog', { name: 'Appearance', exact: true })
    if (theme !== 'Pure Light') await appearance.getByRole('button', { name: 'Dark', exact: true }).click()
    await appearance.getByRole('button', { name: theme, exact: true }).click()
    await page.waitForFunction(expected => document.documentElement.dataset.theme === expected, wanted)
    await page.keyboard.press('Escape')
  }
  await settle()
}
const check = async (name, run) => { try { await run(); results.push({ name, status: 'PASS' }) } catch (error) { results.push({ name, status: 'FAIL', error: error.message }); process.stdout.write(`FAIL ${name}: ${error.message}\n`) } }
const capture = async name => { await page.screenshot({ path: join(output, `${name}.png`) }); screenshots.push(`${name}.png`) }
const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)
const sidebar = () => page.getByRole('complementary', { name: 'Workspace navigation' })
try {
  for (const width of [1440, 1280, 1024, 900, 720, 640]) await check(`Canvas and shell ${width}`, async () => {
    await load(width)
    assert.equal(await noOverflow(), true)
    assert.equal(await page.locator('.canvas-node').count(), 6)
    if ((before && [1440, 640].includes(width)) || (!before && [1440, 1024, 900, 640].includes(width))) await capture(`canvas-${width}-graphite`)
  })
  for (const width of [1280, 720]) await check(`Inspector ${width}`, async () => {
    await load(width)
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    await page.getByRole('article', { name: 'Implementation Brief node', exact: true }).click()
    const inspector = page.locator('.canvas-inspector'); await inspector.waitFor()
    assert.equal(await noOverflow(), true)
    if (!before) assert.equal(await inspector.getByText('Position', { exact: true }).isVisible(), false, 'Geometry is disclosed, not dominant')
    await capture(`inspector-${width}-graphite`)
    if (!before) {
      await inspector.getByText('Geometry', { exact: true }).click()
      assert.equal(await inspector.getByText('Position', { exact: true }).isVisible(), true, 'Position remains available on request')
    }
  })
  for (const width of [1280, 640]) await check(`Usage ${width}`, async () => {
    await load(width)
    await sidebar().getByRole('button', { name: 'Usage', exact: true }).click()
    const usage = page.getByRole('region', { name: 'Local Usage' }); await usage.waitFor()
    await usage.getByText('Managed processes', { exact: true }).waitFor()
    assert.equal(await noOverflow(), true)
    await capture(`usage-${width}-graphite`)
    if (!before) {
      await usage.getByText('Process measurement notes', { exact: true }).click()
      assert.equal(await usage.getByText(/CPU is normalized/).isVisible(), true, 'Accounting explanation remains available')
    }
  })
  for (const [name, action] of [
    ['settings', async () => sidebar().getByRole('button', { name: 'Settings', exact: true }).click()],
    ['permission', async () => sidebar().getByRole('button', { name: 'Permission Center', exact: true }).click()],
    ['notifications', async () => sidebar().getByRole('button', { name: /^Notifications/ }).click()],
    ['command', async () => page.keyboard.press('Control+k')],
  ]) await check(name, async () => {
    await load(1280); await action()
    if (name === 'settings') await page.getByRole('dialog', { name: 'Appearance', exact: true }).evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)))
    assert.equal(await noOverflow(), true); await capture(`${name}-1280-graphite`)
  })
  for (const tab of ['Overview', 'Processes', 'Activity']) await check(`Environment ${tab}`, async () => {
    await load(1280)
    await page.getByRole('button', { name: 'Project environment', exact: true }).click()
    await page.getByRole('tab', { name: new RegExp(tab) }).click()
    await page.getByRole('tab', { name: new RegExp(tab) }).evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)))
    assert.equal(await noOverflow(), true)
    if (!before && tab === 'Processes') assert.equal(await page.getByRole('region', { name: 'Background Processes' }).locator('.ui-status[data-tone="running"]').count(), 1, 'Process uses the shared visible status primitive')
    if (!before && tab === 'Activity') {
      const active = await page.getByRole('tab', { name: 'Activity' }).evaluate(el => getComputedStyle(el).borderBottomColor)
      const inactive = await page.getByRole('tab', { name: 'Overview' }).evaluate(el => getComputedStyle(el).borderBottomColor)
      assert.notEqual(active, inactive, 'Active Environment tab has a visible border treatment')
      const secondary = await page.evaluate(() => {
        const probe = document.createElement('span'); probe.style.color = 'var(--text-secondary)'; document.body.append(probe)
        const color = getComputedStyle(probe).color; probe.remove(); return color
      })
      assert.equal(active, secondary, 'Active tab follows the shared neutral accent')
    }
    if (tab !== 'Overview' || !before) await capture(`environment-${tab.toLowerCase()}-1280-graphite`)
  })
  if (!before) for (const [theme, width] of [['Pure Light', 1280], ['True Black', 720]]) await check(`${theme} shell`, async () => {
    await load(width, theme); assert.equal(await noOverflow(), true)
    await capture(`canvas-${width}-${theme.toLowerCase().replaceAll(' ', '-')}`)
  })
  if (!before) await check('Operational status labels and shapes', async () => {
    await load(1440, 'Graphite', 'states')
    const states = await page.locator('.canvas-node .ui-status').evaluateAll(elements => elements.map(el => ({ text: el.textContent.trim(), tone: el.dataset.tone, mark: Boolean(el.querySelector('.ui-status__mark')) })))
    for (const tone of ['running', 'waiting', 'blocked', 'failed']) assert(states.some(item => item.tone === tone && item.text && item.mark), `${tone} must include visible text and mark`)
    await capture('canvas-1440-operational-states')
  })
  if (!before) for (const theme of ['Graphite', 'Pure Light', 'True Black']) await check(`${theme} compact density`, async () => {
    await load(1024, theme)
    await page.keyboard.press('Control+,')
    await page.getByRole('dialog', { name: 'Appearance', exact: true }).getByRole('button', { name: 'Compact', exact: true }).click()
    await page.keyboard.press('Escape')
    assert.equal(await page.evaluate(() => document.documentElement.dataset.density), 'compact')
    assert.equal(await noOverflow(), true)
    await capture(`canvas-1024-${theme.toLowerCase().replaceAll(' ', '-')}-compact`)
  })
  if (!before) for (const [name, button] of [['permission', 'Permission Center'], ['notifications', 'Notifications']]) await check(`${name} populated state`, async () => {
    await load(1280, 'Graphite', 'populated')
    await sidebar().getByRole('button', { name: new RegExp(button) }).click()
    const dialog = page.getByRole('dialog', { name: button, exact: true })
    if (name === 'permission') {
      await dialog.getByRole('button', { name: 'Allow once', exact: true }).waitFor()
      assert.equal(await dialog.getByText('Project', { exact: true }).isVisible(), false, 'Request identifiers begin disclosed')
    }
    else await dialog.getByText('Run failed', { exact: true }).waitFor()
    assert.equal(await noOverflow(), true)
    await capture(`${name}-1280-populated`)
    if (name === 'permission') {
      await dialog.getByText('Request context', { exact: true }).click()
      assert.equal(await dialog.getByText('Project', { exact: true }).isVisible(), true, 'Request identifiers remain available')
    }
  })
} finally {
  const result = { baseline: '74951a6f9bccbfd540ca76dcc439ae08a43e3378', mode: before ? 'before' : 'after', fixture: 'offline PRE-EV13 and EV13-A initializers with six node types and local measurements', rendering: 'deterministic Chromium renderer, not native Electron certification', checks: results, screenshots, pageErrors }
  result.sha256 = createHash('sha256').update(JSON.stringify(result)).digest('hex')
  await writeFile(join(output, 'result.json'), JSON.stringify(result, null, 2))
  if (!before) {
    const prior = JSON.parse(await readFile(resolve(root, '../..', 'docs/evidence/ev13/d/before/result.json'), 'utf8'))
    const hashes = async (mode, names) => Object.fromEntries(await Promise.all(names.map(async name => [name, createHash('sha256').update(await readFile(resolve(root, '../..', `docs/evidence/ev13/d/${mode}/${name}`))).digest('hex')])))
    const manifest = {
      baselineCommit: result.baseline,
      beforeBuild: 'EV13-C baseline build from 74951a6; before/settings frame was captured during dialog entry and is excluded from visual comparison',
      afterIndexSha256: createHash('sha256').update(await readFile(join(root, 'dist/index.html'))).digest('hex'),
      fixtureInitializersSha256: createHash('sha256').update(initializers.join('\n')).digest('hex'),
      scriptSha256: createHash('sha256').update(await readFile(import.meta.filename)).digest('hex'),
      before: await hashes('before', prior.screenshots), after: await hashes('after', screenshots),
      evidenceClass: 'deterministic offline Chromium renderer; not native Electron/provider certification',
    }
    await writeFile(resolve(root, '../..', 'docs/evidence/ev13/d/manifest.json'), JSON.stringify(manifest, null, 2))
  }
  await browser.close(); await new Promise(done => server.close(done))
  process.stdout.write(`${result.mode}: ${results.filter(item => item.status === 'PASS').length}/${results.length} checks, ${screenshots.length} screenshots, ${pageErrors.length} page errors\n`)
  if (results.some(item => item.status === 'FAIL') || pageErrors.length) process.exitCode = 1
}

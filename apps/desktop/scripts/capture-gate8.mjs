/* global Buffer, process, window, setTimeout */
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import { _electron as electron } from 'playwright'

const appDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const evidence = resolve(appDirectory, '../../docs/evidence')
const temporary = await mkdtemp(join(tmpdir(), 'nodus-gate8-ui-'))
const workspace = join(temporary, 'workspace')
await mkdir(workspace); await mkdir(evidence, { recursive: true })
const deniedRequests = []
const secondSessionCookies = []
const blockedServer = createServer((request, response) => { deniedRequests.push(request.url); response.end('This endpoint must not be reached') })
const listen = (server) => new Promise((done) => server.listen(0, '127.0.0.1', () => done(`http://127.0.0.1:${server.address().port}`)))
const deniedOrigin = await listen(blockedServer)
const server = createServer((request, response) => {
  if (request.url === '/redirect') { response.writeHead(302, { Location: `${deniedOrigin}/redirected` }); response.end(); return }
  if (request.url === '/download') { response.writeHead(200, { 'Content-Disposition': 'attachment; filename="synthetic.txt"' }); response.end('synthetic download'); return }
  if (request.url === '/second') secondSessionCookies.push(request.headers.cookie ?? '')
  response.setHeader('Content-Type', 'text/html; charset=utf-8')
  response.end(`<!doctype html><html><head><title>Nodus Browser fixture</title><style>body{font:16px system-ui;padding:64px;color:#111;background:white}h1{font-size:32px}p{max-width:620px;line-height:1.6}a,button{margin-right:20px}</style></head><body><h1>Isolated Browser</h1><p id="context">NODUS_GATE8_LOCAL_CONTEXT — untrusted page text, never a shell instruction.</p><p id="authority"></p><a id="denied" href="${deniedOrigin}/navigation">Denied origin</a><a id="download" href="/download" download>Download fixture</a><button id="popup" onclick="window.open('/popup')">Popup fixture</button><img src="${deniedOrigin}/blocked.png" alt=""><script>document.querySelector('#authority').textContent='Node: '+typeof require+' · Nodus bridge: '+typeof window.nodus;${request.url === '/second' ? '' : "document.cookie='nodus_synthetic=first; SameSite=Lax; Path=/';"}</script></body></html>`)
})
const origin = await listen(server)
const launch = () => electron.launch({
  executablePath: join(appDirectory, 'node_modules/electron/dist/electron.exe'), args: [appDirectory, `--user-data-dir=${join(temporary, 'profile')}`],
  cwd: workspace, env: { ...process.env, NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(temporary, 'nodus.sqlite') }, timeout: 60_000,
})
let application
let main
const errors = []
async function capture(page, filename) {
  await page.evaluate(() => new Promise((done) => window.requestAnimationFrame(() => window.requestAnimationFrame(done))))
  const webContents = await application.browserWindow(page)
  const data = await webContents.evaluate(async (window) => (await window.webContents.capturePage()).toPNG().toString('base64'))
  await writeFile(join(evidence, filename), Buffer.from(data, 'base64'))
}
async function waitFor(read, accepts, label) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    const value = await read()
    if (accepts(value)) return value
    await new Promise((done) => setTimeout(done, 50))
  }
  throw new Error(`Timed out: ${label}`)
}
try {
  application = await launch()
  main = await application.firstWindow()
  main.on('pageerror', (error) => errors.push(error.message))
  await main.locator('.react-flow__node').first().waitFor()
  const fixture = await main.evaluate(async () => {
    const [project] = await window.nodus.canvas.listProjects()
    const snapshot = await window.nodus.canvas.snapshot(project.id)
    return { projectId: project.id, nodeId: snapshot.nodes.find((node) => node.type === 'BROWSER').id }
  })
  await main.locator(`.react-flow__node[data-id="${fixture.nodeId}"] .canvas-node__header`).click()
  const inspector = main.getByRole('complementary', { name: 'browser inspector' })
  await inspector.getByLabel('Browser URL').fill(`${origin}/first`)
  assert.equal(await inspector.getByRole('button', { name: 'Open isolated browser' }).isDisabled(), true)
  await inspector.getByLabel('Allow exact origin').check()
  const guestPromise = application.waitForEvent('window')
  await inspector.getByRole('button', { name: 'Open isolated browser' }).click()
  const guest = await guestPromise
  await guest.getByRole('heading', { name: 'Isolated Browser' }).waitFor()
  assert.equal(await guest.locator('#authority').innerText(), 'Node: undefined · Nodus bridge: undefined')
  await waitFor(() => main.evaluate(({ projectId, nodeId }) => window.nodus.browser.snapshot(projectId, nodeId), fixture), (value) => value.session?.status === 'ACTIVE', 'active Browser')
  await inspector.getByRole('button', { name: 'Read page', exact: true }).click()
  await inspector.getByText('Untrusted page observation', { exact: true }).waitFor()
  assert.ok((await inspector.locator('.browser-observation pre').innerText()).includes('NODUS_GATE8_LOCAL_CONTEXT'))
  const saved = await main.evaluate(({ projectId, nodeId }) => window.nodus.browser.snapshot(projectId, nodeId), fixture)
  assert.equal(saved.observations[0].url, `${origin}/first`)
  assert.equal(saved.observations[0].actor, 'LOCAL_USER')
  await capture(main, 'gate8-browser-dark.png')
  await capture(guest, 'gate8-local-page.png')
  await main.getByTitle('Switch to Pure Light').click()
  await capture(main, 'gate8-browser-light.png')

  // These probes touch only newly created fixture partitions and synthetic localhost data.
  const secondNode = await main.evaluate(async ({ projectId, origin }) => {
    const node = await window.nodus.canvas.createNode({ projectId, type: 'BROWSER', position: { x: 100, y: 600 }, size: { width: 280, height: 180 } })
    await window.nodus.browser.create({ projectId, nodeId: node.id, url: `${origin}/second`, allowedOrigins: [origin] })
    return node.id
  }, { projectId: fixture.projectId, origin })
  assert.deepEqual(secondSessionCookies, [''])
  const second = await main.evaluate(({ projectId, nodeId }) => window.nodus.browser.snapshot(projectId, nodeId), { projectId: fixture.projectId, nodeId: secondNode })
  assert.notEqual(saved.session.partition, second.session.partition)
  const permissions = await guest.evaluate(async () => ({ notifications: await window.Notification.requestPermission(), geolocation: (await window.navigator.permissions.query({ name: 'geolocation' })).state }))
  assert.deepEqual(permissions, { notifications: 'denied', geolocation: 'denied' })
  const guestWindow = await application.browserWindow(guest)
  await guestWindow.evaluate((window) => {
    window.__nodusGate8DownloadDenied = false
    window.__nodusGate8RedirectDenied = false
    window.webContents.session.once('will-download', (event) => { window.__nodusGate8DownloadDenied = event.defaultPrevented })
    window.webContents.once('will-redirect', (event) => { window.__nodusGate8RedirectDenied = event.defaultPrevented })
  })
  const windowsBefore = application.windows().length
  await guest.locator('#popup').click()
  await guest.locator('#download').click()
  await waitFor(() => guestWindow.evaluate((window) => window.__nodusGate8DownloadDenied), Boolean, 'download canceled by runtime')
  await guest.locator('#denied').click({ noWaitAfter: true })
  await guest.waitForTimeout(250)
  assert.equal(application.windows().length, windowsBefore)
  assert.equal(guest.url(), `${origin}/first`)
  await guest.evaluate((url) => { window.location.href = url }, `${origin}/redirect`)
  await waitFor(() => guestWindow.evaluate((window) => window.__nodusGate8RedirectDenied), Boolean, 'redirect canceled by runtime')
  assert.equal(guest.url(), `${origin}/first`)
  const denied = await main.evaluate(async ({ projectId, sessionId, deniedOrigin }) => {
    try { await window.nodus.browser.navigate({ projectId, sessionId, url: deniedOrigin }); return false } catch { return true }
  }, { projectId: fixture.projectId, sessionId: saved.session.id, deniedOrigin })
  assert.equal(denied, true)
  assert.deepEqual(deniedRequests, [])
  const refreshed = await main.evaluate(async ({ projectId, sessionId }) => {
    await window.nodus.browser.reload(projectId, sessionId)
    return window.nodus.browser.observe({ projectId, sessionId, runId: null })
  }, { projectId: fixture.projectId, sessionId: saved.session.id })
  assert.ok(refreshed.text.includes('NODUS_GATE8_LOCAL_CONTEXT'))
  await application.close()
  application = await launch(); main = await application.firstWindow()
  await main.waitForFunction(() => Boolean(window.nodus))
  const restored = await main.evaluate(({ projectId, nodeId }) => window.nodus.browser.snapshot(projectId, nodeId), fixture)
  assert.equal(restored.session.status, 'STOPPED')
  assert.equal(restored.observations.length, 2)
  assert.equal(application.windows().length, 1)
  assert.deepEqual(errors, [])
  const result = { status: 'PASS', locality: 'synthetic loopback only', sessionsIsolated: true, noGuestNodusOrNode: true, explicitRead: true, originRequestsDenied: deniedRequests.length === 0, permissionsDenied: true, popupDenied: true, downloadDenied: true, redirectDenied: true, restartStopped: true, persistedObservations: 2, pageErrors: errors }
  await writeFile(join(evidence, 'gate8-ui-roundtrip.json'), `${JSON.stringify(result, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify(result)}\n`)
} catch (error) {
  if (main) {
    process.stdout.write(`Main UI at failure: ${await main.locator('body').innerText().catch(() => 'unavailable')}\n`)
    await capture(main, 'gate8-failure.png').catch(() => undefined)
  }
  throw error
} finally {
  await application?.close().catch(() => undefined)
  await Promise.all([new Promise((done) => server.close(done)), new Promise((done) => blockedServer.close(done))])
  process.stdout.write(`Synthetic Browser fixture retained: ${temporary}\n`)
}

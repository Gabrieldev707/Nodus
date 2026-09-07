/* global Buffer, process, window */
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'

const appDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const evidence = resolve(appDirectory, '../../docs/evidence')
const temporary = await mkdtemp(join(tmpdir(), 'nodus-gate9-ui-'))
await mkdir(evidence, { recursive: true })
const server = createServer((_request, response) => { response.setHeader('Content-Type', 'text/html'); response.end('<!doctype html><title>Synthetic Usage</title><h1>Nodus local metrics fixture</h1>') })
await new Promise((done) => server.listen(0, '127.0.0.1', done))
const origin = `http://127.0.0.1:${server.address().port}`
let application
const errors = []
try {
  application = await electron.launch({ executablePath: join(appDirectory, 'node_modules/electron/dist/electron.exe'), args: [appDirectory, `--user-data-dir=${join(temporary, 'profile')}`], cwd: temporary,
    env: { ...process.env, NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(temporary, 'nodus.sqlite') }, timeout: 60000 })
  const main = await application.firstWindow()
  main.on('pageerror', (error) => errors.push(error.message))
  await main.locator('.react-flow__node').first().waitFor()
  assert.equal(await main.getByTitle('Usage', { exact: true }).isEnabled(), true)
  const fixture = await main.evaluate(async (origin) => {
    const [project] = await window.nodus.canvas.listProjects()
    const canvas = await window.nodus.canvas.snapshot(project.id)
    const node = canvas.nodes.find((node) => node.type === 'BROWSER')
    const browser = await window.nodus.browser.create({ projectId: project.id, nodeId: node.id, url: origin, allowedOrigins: [origin] })
    const note = canvas.nodes.find((node) => node.type === 'NOTE')
    const terminal = canvas.nodes.find((node) => node.type === 'TERMINAL')
    const existing = await window.nodus.context.getNote(project.id, note.id)
    await window.nodus.context.saveNote({ projectId: project.id, nodeId: note.id, markdown: 'ação', expectedVersion: existing?.version ?? null })
    await window.nodus.canvas.createConnection({ projectId: project.id, sourceNodeId: note.id, targetNodeId: terminal.id })
    await window.nodus.context.createHandoff({ projectId: project.id, nodeId: note.id, destinationNodeId: terminal.id, instruction: 'Local snapshot only' })
    return { projectId: project.id, sessionId: browser.id }
  }, origin)
  await main.getByTitle('Usage', { exact: true }).click()
  await main.getByRole('heading', { name: 'Managed processes', exact: true }).waitFor()
  await main.locator('[data-session-id]').first().waitFor()
  const first = await main.evaluate(() => window.nodus.usage.snapshot())
  const browserSample = first.sessions.find((row) => row.sessionId === fixture.sessionId)
  assert.ok(browserSample.processId > 0)
  assert.ok(browserSample.ramBytes > 0)
  assert.equal(browserSample.cpuPercent, null)
  assert.equal(first.context[0].prepared.handoffs, 1)
  assert.equal(first.context[0].transferred.handoffs, 0)
  await main.getByText('Estimated tokens', { exact: true }).first().waitFor()
  const capture = async (filename) => {
    await main.evaluate(() => new Promise((done) => window.requestAnimationFrame(() => window.requestAnimationFrame(done))))
    const windowHandle = await application.browserWindow(main)
    const data = await windowHandle.evaluate(async (window) => (await window.webContents.capturePage()).toPNG().toString('base64'))
    await writeFile(join(evidence, filename), Buffer.from(data, 'base64'))
  }
  await capture('gate9-usage-dark.png')
  await main.getByTitle('Switch to Pure Light').click()
  await capture('gate9-usage-light.png')
  let second
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await main.waitForTimeout(500)
    second = await main.evaluate(() => window.nodus.usage.snapshot())
    if (second.sessions.find((row) => row.sessionId === fixture.sessionId)?.cpuPercent !== null) break
  }
  const measured = second.sessions.find((row) => row.sessionId === fixture.sessionId)
  assert.equal(typeof measured.cpuPercent, 'number')
  assert.ok(measured.peakRamBytes >= measured.ramBytes)
  await main.getByRole('button', { name: 'Back to Canvas', exact: true }).click()
  await main.locator('.react-flow__node').first().waitFor()
  assert.deepEqual(errors, [])
  const result = { status: 'PASS', locality: 'synthetic loopback and owned renderer PID only', ramBytes: measured.ramBytes, peakRamBytes: measured.peakRamBytes, cpuPercent: measured.cpuPercent, processId: measured.processId, firstCpuUnavailable: true, preparedHandoffs: 1, transferredHandoffs: 0, pageErrors: errors }
  await writeFile(join(evidence, 'gate9-ui-roundtrip.json'), `${JSON.stringify(result, null, 2)}\n`)
  process.stdout.write(`${JSON.stringify(result)}\n`)
} finally {
  await application?.close().catch(() => undefined)
  await new Promise((done) => server.close(done))
  process.stdout.write(`Synthetic Usage fixture retained: ${temporary}\n`)
}

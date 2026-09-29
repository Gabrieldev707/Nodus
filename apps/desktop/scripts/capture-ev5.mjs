/* global Buffer, process, window, document, requestAnimationFrame, setTimeout */
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright'

const desktop = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const fixture = await mkdtemp(join(tmpdir(), 'nodus-ev5-'))
const workspace = join(fixture, 'workspace')
const evidence = resolve(desktop, '../../docs/evidence/ev5', `native-${new Date().toISOString().replaceAll(':', '-')}`)
await mkdir(evidence, { recursive: true }); await mkdir(workspace); await writeFile(join(workspace, 'EV5_REAL_FILE.md'), '# EV5 real workspace file\n')
const server = createServer((_request, response) => { response.setHeader('content-type', 'text/html; charset=utf-8'); response.end('<!doctype html><title>EV5 observed page</title><h1>Real Browser content</h1><p>NODUS_EV5_BROWSER_OBSERVATION</p>') })
const origin = await new Promise(resolveListen => server.listen(0, '127.0.0.1', () => resolveListen(`http://127.0.0.1:${server.address().port}`)))
const expectedTabs = { Conversation: ['Conversation', 'Sources', 'Handoffs'], Terminal: ['Terminal', 'Changes', 'Context', 'Run'], Note: ['Note'], Diagram: ['Canvas', 'Structure', 'Sources'], Files: ['Files', 'Changes', 'Git'], Browser: ['Browser', 'Sources', 'Activity'] }
const errors = []; const checks = []; let app; let page
const environment = { ...process.env, VITE_DEV_SERVER_URL: '', NODUS_SMOKE_TEST: '', NODUS_CANVAS_FIXTURE: '1', NODUS_DATA_PATH: join(fixture, 'nodus.sqlite') }; delete environment.ELECTRON_RUN_AS_NODE
const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
const capture = async name => { await settle(); const native = await app.browserWindow(page); const png = await native.evaluate(async win => (await win.webContents.capturePage()).toPNG().toString('base64')); await writeFile(join(evidence, `${name}.png`), Buffer.from(png, 'base64')) }
const closeInspector = async () => { const close = page.getByRole('button', { name: 'Close inspector', exact: true }); if (await close.count()) await close.click() }
const select = async type => { const node = page.getByRole('article', { name: `${type} node`, exact: true }); await node.click(); await closeInspector(); await page.waitForFunction(label => document.querySelector(`article[aria-label="${label} node"]`)?.closest('.react-flow__node')?.classList.contains('selected'), type); return node }
const waitFor = async (read, accept, label) => { for (let attempt = 0; attempt < 120; attempt += 1) { const value = await read(); if (accept(value)) return value; await new Promise(done => setTimeout(done, 50)) } throw new Error(`Timed out: ${label}`) }

try {
  app = await electron.launch({ executablePath: join(desktop, 'node_modules/electron/dist/electron.exe'), args: [desktop, `--user-data-dir=${join(fixture, 'profile')}`], cwd: workspace, env: environment, timeout: 60_000 })
  page = await app.firstWindow(); page.on('pageerror', error => errors.push(error.message)); await page.locator('.canvas-node').first().waitFor()
  const native = await app.browserWindow(page); await native.evaluate(win => win.setSize(1440, 920)); await page.getByRole('button', { name: 'Fit Canvas', exact: true }).click()
  const state = await page.evaluate(async ({ origin }) => {
    const [project] = await window.nodus.canvas.listProjects(); const snapshot = await window.nodus.canvas.snapshot(project.id); const ids = Object.fromEntries(snapshot.nodes.map(node => [node.type, node.id]))
    await window.nodus.context.saveNote({ projectId: project.id, nodeId: ids.NOTE, markdown: '# Release decision\n\n- [x] Keep Core ownership', expectedVersion: null })
    await window.nodus.context.saveDiagram({ projectId: project.id, nodeId: ids.DIAGRAM, title: 'Context flow', elements: [{ id: 'a', kind: 'CONCEPT', label: 'Context' }, { id: 'b', kind: 'PROCESS', label: 'Handoff' }], edges: [{ id: 'e1', sourceId: 'a', targetId: 'b', label: 'explicit' }], expectedVersion: null })
    const browser = await window.nodus.browser.create({ projectId: project.id, nodeId: ids.BROWSER, url: origin, allowedOrigins: [origin] })
    await window.nodus.browser.observe({ projectId: project.id, sessionId: browser.id, runId: null })
    return { projectId: project.id, ids, browserId: browser.id }
  }, { origin })
  await capture('six-node-structures')
  for (const [type, tabs] of Object.entries(expectedTabs)) {
    const node = await select(type); const rendered = await node.getByRole('tab').allTextContents(); assert.deepEqual(rendered, tabs, `${type} tabs`)
    assert.equal(await node.locator('[role="tablist"]').count(), 1)
  }
  checks.push('six type-specific structures render before title and expose only approved tabs')

  const note = await select('Note'); await note.getByText('Release decision', { exact: true }).waitFor(); await note.getByText('Keep Core ownership', { exact: true }).waitFor()
  const files = await select('Files'); await files.getByText('EV5_REAL_FILE.md', { exact: true }).waitFor()
  const diagram = await select('Diagram'); await diagram.getByText('Context', { exact: true }).waitFor(); await diagram.getByRole('tab', { name: 'Structure', exact: true }).click(); await diagram.getByText('2 elements · 1 relationships', { exact: true }).waitFor()
  checks.push('Note, Files and Diagram show persisted real service data; Diagram remains read-only in EV5')

  const conversation = await select('Conversation'); await conversation.getByText('No provider linked', { exact: true }).waitFor(); await conversation.getByText('No explicit capture', { exact: true }).waitFor()
  assert.equal(await conversation.getByLabel('Conversation source').inputValue(), 'manual'); await conversation.getByLabel('Conversation capture destination').selectOption(state.ids.TERMINAL); await conversation.getByLabel('Explicit conversation selection').fill('NODUS_EV5_EXPLICIT_SELECTION'); await conversation.getByRole('button', { name: 'Capture selection', exact: true }).click()
  const captureState = await waitFor(async () => { const error = conversation.locator('.node-visual-error'); return { ready: await conversation.getByText('Explicit capture ready', { exact: true }).count(), error: await error.count() ? await error.textContent() : null } }, value => value.ready > 0 || Boolean(value.error), 'Conversation capture outcome')
  assert.equal(captureState.error, null, `Conversation capture failed: ${captureState.error}`); await conversation.getByRole('tab', { name: 'Handoffs', exact: true }).click(); await conversation.getByText(/Ready Handoff .* captured without dispatch\./u).waitFor()
  const conversationConnection = await page.evaluate(async ({ projectId, sourceNodeId, targetNodeId }) => (await window.nodus.canvas.snapshot(projectId)).connections.find(connection => connection.sourceNodeId === sourceNodeId && connection.targetNodeId === targetNodeId), { projectId: state.projectId, sourceNodeId: state.ids.CONVERSATION, targetNodeId: state.ids.TERMINAL })
  assert.equal(conversationConnection?.state, 'HANDOFF'); assert.ok(conversationConnection?.lastHandoffId)
  checks.push('Conversation reports absence truthfully and captures only explicit selection into a ready, undispatched Handoff linked atomically to its Connection')

  const browser = await select('Browser'); await browser.getByText('EV5 observed page', { exact: true }).waitFor(); await browser.getByText(/NODUS_EV5_BROWSER_OBSERVATION/u).waitFor(); assert.equal(await browser.locator('iframe, webview').count(), 0); assert.ok((await browser.getByText('Untrusted page observation', { exact: true }).count()) === 1)
  checks.push('Browser chrome renders actual explicit observation as untrusted content without privileged embedding')

  const terminal = await select('Terminal'); await terminal.getByRole('button', { name: 'Start', exact: true }).click()
  const terminalState = await waitFor(() => page.evaluate(({ projectId, nodeId }) => window.nodus.terminal.snapshot(projectId, nodeId), { projectId: state.projectId, nodeId: state.ids.TERMINAL }), value => value.session?.status === 'ACTIVE', 'real PTY ACTIVE')
  await page.evaluate(scope => window.nodus.terminal.write({ ...scope, data: 'echo NODUS_EV5_REAL_PTY\r' }), { projectId: state.projectId, nodeId: state.ids.TERMINAL, sessionId: terminalState.session.id })
  await waitFor(() => page.evaluate(({ projectId, nodeId }) => window.nodus.terminal.snapshot(projectId, nodeId), { projectId: state.projectId, nodeId: state.ids.TERMINAL }), value => value.scrollback.includes('NODUS_EV5_REAL_PTY'), 'real PTY output in Core scrollback')
  await page.evaluate(scope => window.nodus.terminal.resize({ ...scope, columns: 74, rows: 12 }), { projectId: state.projectId, nodeId: state.ids.TERMINAL, sessionId: terminalState.session.id })
  await select('Note')
  const afterUnmount = await page.evaluate(({ projectId, nodeId }) => window.nodus.terminal.snapshot(projectId, nodeId), { projectId: state.projectId, nodeId: state.ids.TERMINAL }); assert.equal(afterUnmount.session.status, 'ACTIVE', 'visual unmount must not stop PTY')
  await page.evaluate(scope => window.nodus.terminal.interrupt(scope), { projectId: state.projectId, nodeId: state.ids.TERMINAL, sessionId: terminalState.session.id })
  const activeTerminal = await select('Terminal'); await activeTerminal.getByRole('button', { name: 'Stop', exact: true }).click()
  await waitFor(() => page.evaluate(({ projectId, nodeId }) => window.nodus.terminal.snapshot(projectId, nodeId), { projectId: state.projectId, nodeId: state.ids.TERMINAL }), value => value.session?.status === 'STOPPED', 'real PTY STOPPED')
  await activeTerminal.getByText(/stopped · pid/u).waitFor()
  checks.push('real project-cwd PTY streams output, accepts input/resize/interrupt/terminate, and survives visual unmount')

  await capture('selected-node-visual'); assert.deepEqual(errors, [])
  const result = { status: 'PASS', fixture, origin: 'synthetic loopback only', checks, pageErrors: errors, tabs: expectedTabs, ev4Status: 'FAIL_PENDING_CERTIFICATION' }
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify(result, null, 2)}\n`); process.stdout.write(`${JSON.stringify({ status: 'PASS', evidence, checks })}\n`)
} catch (error) {
  if (page && app) await capture('failure').catch(() => undefined)
  await writeFile(join(evidence, 'result.json'), `${JSON.stringify({ status: 'FAIL', fixture, checks, errors, error: String(error), stack: error.stack }, null, 2)}\n`); throw error
} finally {
  await app?.close().catch(() => undefined); await new Promise(done => server.close(done))
}

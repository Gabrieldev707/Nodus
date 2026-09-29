/* global window, crypto, process */
import { createServer } from 'node:http'
import { mkdir, readFile } from 'node:fs/promises'
import { extname, join, resolve } from 'node:path'
import { chromium } from 'playwright'

const root = resolve(import.meta.dirname, '..')
const dist = join(root, 'dist')
const finalPolish = process.argv.includes('--final-visual-micro-polish')
const output = resolve(root, '..', '..', 'screenshots', finalPolish ? 'pre-ev13-final-visual-micro-polish' : 'pre-ev13-ux-refinement-round-2')
await mkdir(output, { recursive: true })

const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' }
const server = createServer(async (request, response) => {
  try {
    const path = join(dist, request.url === '/' ? 'index.html' : request.url.split('?')[0])
    response.setHeader('Content-Type', types[extname(path)] ?? 'application/octet-stream')
    response.end(await readFile(path))
  } catch { response.statusCode = 404; response.end('Not found') }
})
await new Promise(resolvePromise => server.listen(0, '127.0.0.1', resolvePromise))
const port = server.address().port

const browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' })
const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 })
await context.addInitScript(() => {
  const now = '2026-09-28T12:00:00.000Z'
  const projectId = '10000000-0000-4000-8000-000000000001'
  const sessionId = '20000000-0000-4000-8000-000000000001'
  const ids = {
    conversation: '30000000-0000-4000-8000-000000000001', terminal: '30000000-0000-4000-8000-000000000002',
    note: '30000000-0000-4000-8000-000000000003', files: '30000000-0000-4000-8000-000000000004',
  }
  const geometry = [
    [ids.conversation, 'CONVERSATION', 'Conversation', 80, 90], [ids.terminal, 'TERMINAL', 'Project Shell', 470, 90],
    [ids.note, 'NOTE', 'Implementation Brief', 860, 90], [ids.files, 'FILES', 'Changed Files', 470, 410],
  ]
  const nodes = geometry.map(([id, type, title, x, y]) => ({ id, projectId, type, position: { x, y }, size: { width: 300, height: 210 }, configuration: { title, ...(type === 'CONVERSATION' ? { providerId: 'manual' } : {}) }, visualState: { status: 'IDLE' }, createdAt: now, updatedAt: now }))
  let connections = [{ id: '40000000-0000-4000-8000-000000000001', projectId, sourceNodeId: ids.conversation, targetNodeId: ids.terminal, direction: 'FORWARD', contextPolicy: { explicit: true }, capabilities: ['HANDOFF'], lastHandoffId: null, state: 'IDLE', createdAt: now, updatedAt: now }]
  let structure = { nodes: geometry.map(item => ({ id: item[0], type: item[1], position: { x: item[3], y: item[4] }, size: { width: 300, height: 210 }, frameId: null })), frames: [], preferences: { background: 'DOTS', intensity: .35, minimap: true, snap: true } }
  const project = { id: projectId, name: 'Nodus PRE-EV13', workspacePath: 'C:/Dev/Nodus', repository: null, createdAt: now, updatedAt: now }
  const visual = { viewport: null, selectedNodeId: null, selectedNodeIds: [], selectedFrameIds: [], noteDrafts: {}, diagramDrafts: {}, conversationDrafts: {} }
  const session = { id: sessionId, projectId, title: 'Execution and connections refresh', pinned: true, version: 1, visual, runIds: [], handoffIds: [], createdAt: now, updatedAt: now, lastOpenedAt: now }
  const navigationSnapshot = { projects: [project], sessions: [{ id: session.id, projectId, title: session.title, pinned: true, version: 1, createdAt: now, updatedAt: now, lastOpenedAt: now }], preferences: { collapsed: false, activeSessionId: sessionId, profile: { name: 'Gabriel', avatar: null }, layouts: [], favorites: [] } }
  const profiles = [
    ['50000000-0000-4000-8000-000000000001', 'codex', 'Codex Focus', 'gpt-5.3-codex'],
    ['50000000-0000-4000-8000-000000000002', 'claude', 'Claude Review', 'claude-sonnet-4.5'],
    ['50000000-0000-4000-8000-000000000003', 'gemini', 'Gemini Fast', 'gemini-2.5-pro'],
  ].map(([id, executorId, name, model], index) => ({ id, projectId, name, kind: index ? 'CUSTOM' : 'DEFAULT', executorId, model, reasoningMode: null, sandboxMode: 'WORKSPACE_WRITE', permissionMode: 'ASK', isDefault: index === 0, version: 1, createdAt: now, updatedAt: now }))
  const catalog = [['codex', 'Codex'], ['claude', 'Claude Code'], ['gemini', 'Gemini CLI']].map(([adapterId, label]) => ({ capabilities: { adapterId, label, adapterVersion: '1', models: [], reasoningOptions: [], sandboxModes: [], permissionModes: [], supportsResume: false, supportsInteractiveInput: false, supportsModelSelection: true }, availability: { available: true } }))
  const capture = { runStatus: 'RUNNING', runExecutor: 'Codex' }
  const handoff = { id: '80000000-0000-4000-8000-000000000001', projectId, source: { kind: 'NOTE', id: ids.note }, destination: { kind: 'TERMINAL', id: ids.terminal }, instruction: 'Review exact captured PRE-EV13 context', status: 'READY', createdAt: now, sentAt: null, metadata: {} }
  Object.defineProperty(window, '__captureState', { value: capture })
  const noop = async () => undefined
  window.nodus = {
    runtime: { appName: 'Nodus', platform: 'win32' },
    navigation: { snapshot: async () => navigationSnapshot, command: async input => input.type === 'RESTORE' ? { session, runtime: [], runs: [] } : input.type === 'SAVE' ? { ...session, visual: input.input.visual, version: session.version + 1 } : navigationSnapshot, onFlush: () => () => undefined },
    canvas: { listProjects: async () => [project], openProject: async () => project, snapshot: async () => ({ projectId, nodes, connections, runtime: [] }), createNode: noop, updateNodeGeometry: noop, createConnection: async input => { const connection = { id: crypto.randomUUID(), ...input, direction: 'FORWARD', contextPolicy: { explicit: true }, capabilities: ['HANDOFF'], lastHandoffId: null, state: 'IDLE', createdAt: now, updatedAt: now }; connections = [...connections, connection]; return connection }, deleteConnection: async input => { connections = connections.filter(item => item.id !== input.connectionId); return true }, updateConnection: noop },
    canvasStructure: { snapshot: async () => ({ projectId, version: 1, updatedAt: now, structure }), commit: async input => { structure = input.structure; return { projectId, version: 2, updatedAt: now, structure } }, runtime: async () => [], stopNode: noop },
    notifications: { snapshot: async () => null, markRead: noop, markAllRead: noop, saveGlobal: noop, saveProject: noop, useGlobal: noop, onChanged: () => () => undefined, onToast: () => () => undefined, onDeepLink: () => () => undefined },
    recovery: { snapshot: async () => null }, appearance: { apply: noop },
    terminal: { snapshot: async () => ({ session: null, scrollback: '' }), start: noop, write: noop, resize: noop, interrupt: noop, stop: noop, attach: noop, detach: noop, onOutput: () => () => undefined },
    browser: { snapshot: async () => ({ session: null, observations: [] }), create: noop, navigate: noop, reload: noop, observe: noop, close: noop },
    conversation: { capture: noop },
    context: { getNote: async () => ({ id: ids.note, projectId, nodeId: ids.note, markdown: '# PRE-EV13 brief\n- Preserve Terminal as shell\n- Make structured Runs visible\n- Improve connection acquisition', version: 2, createdAt: now, updatedAt: now }), filesSnapshot: async () => [{ path: 'apps/desktop/src/execution/RunWorkspace.tsx', kind: 'FILE', depth: 0, selected: true, gitStatus: 'MODIFIED' }], getDiagram: async () => null, listSources: async () => [], listHandoffs: async () => [handoff], createHandoff: noop, previewHandoff: noop, confirmHandoff: noop, setFileSelection: noop, saveNote: noop, toggleChecklistItem: noop, chooseDiagramImage: noop, diagramAssetData: noop, contextForNode: noop, createSource: noop, setSourceSelected: noop, removeSource: noop, inspectSource: noop, compileSources: noop, handoffSnapshot: noop },
    execution: {
      catalog: async () => catalog, profiles: async () => profiles, saveProfile: noop, deleteProfile: noop, note: async () => ({ config: null, items: [] }), configureNote: async () => ({ config: null, items: [] }), transitionItem: noop, previewItem: noop, executeItem: noop,
      previewRun: async input => ({ previewId: 'preview-1', projectId, source: input.source, executorId: 'codex', executorLabel: 'Codex', profileId: profiles[0].id, profileVersion: 1, profileName: 'Codex Focus', executionConfig: { profileId: profiles[0].id, profileVersion: 1, executorId: 'codex', model: 'gpt-5.3-codex', reasoningMode: null, sandboxMode: 'WORKSPACE_WRITE', permissionMode: 'ASK', adapterVersion: '1', capabilities: {}, capturedAt: now }, context: { itemCount: 4, characters: 2180, bytes: 2234, estimatedTokens: 560, sourceTypes: ['PROJECT', 'USER_INSTRUCTION', 'NOTE'] }, scope: { projectId, workspacePath: 'C:/Dev/Nodus' }, createdAt: now }),
      startRun: async () => ({ runId: '60000000-0000-4000-8000-000000000001', terminalSessionId: '70000000-0000-4000-8000-000000000001', status: 'RUNNING' }),
      runDetail: async () => { const status = capture.runStatus; const complete = status !== 'RUNNING'; const startedAt = new Date(Date.now() - 12_500).toISOString(); return { run: { id: '60000000-0000-4000-8000-000000000001', projectId, terminalSessionId: '70000000-0000-4000-8000-000000000001', handoffId: null, adapterId: capture.runExecutor === 'Claude Code' ? 'claude' : 'codex', status, startedAt, completedAt: complete ? new Date().toISOString() : null, exitCode: status === 'COMPLETED' ? 0 : status === 'FAILED' ? 1 : null, logPath: 'run.log', metadata: status === 'FAILED' ? { failureReason: 'Adapter process terminated unexpectedly' } : {}, executionConfig: { profileId: profiles[0].id, profileVersion: 1, executorId: 'codex', model: 'gpt-5.3-codex', reasoningMode: null, sandboxMode: 'WORKSPACE_WRITE', permissionMode: 'ASK', adapterVersion: '1', capabilities: {}, capturedAt: now }, createdAt: startedAt, updatedAt: now }, result: complete ? { id: 'result-1', runId: '60000000-0000-4000-8000-000000000001', status, changedFiles: ['apps/desktop/src/execution/RunWorkspace.tsx', 'apps/desktop/src/canvas/CanvasSurface.tsx'], diffArtifact: 'run.diff', testResults: { passed: 23, failed: status === 'FAILED' ? 1 : 0 }, durationMs: 8420, exitCode: status === 'COMPLETED' ? 0 : 1, sourcesConsulted: ['PROJECT', 'NOTE'], artifacts: ['run.log'], createdAt: now } : null, profileName: capture.runExecutor === 'Claude Code' ? 'Claude Review' : 'Codex Focus', executorLabel: capture.runExecutor, context: { itemCount: 4, characters: 2180, bytes: 2234, estimatedTokens: 560, sourceTypes: ['PROJECT', 'USER_INSTRUCTION', 'NOTE'] }, actions: { viewDiff: complete, viewLog: true, openTerminal: true, openFiles: complete, continueInConversation: complete } } },
      runDiff: async () => 'diff --git a/CanvasSurface.tsx b/CanvasSurface.tsx\n+ deterministic target acquisition', formatRunResult: async () => 'Run completed with deterministic result data.'
    },
    environment: { snapshot: async () => ({ sessions: [], summary: {} }), activity: async () => [], interrupt: noop, stop: async () => { capture.runStatus = 'INTERRUPTED' }, log: async () => ({ lines: [] }) },
    usage: { snapshot: async () => ({}) }, permissions: { snapshot: async () => null, resolve: noop, saveRule: noop, removeRule: noop }, bundle: { summary: noop, exportProject: noop, previewImport: noop, importProject: noop },
  }
})

const page = await context.newPage()
const captures = []
const capture = async name => { const path = join(output, `${name}.png`); await page.screenshot({ path, fullPage: true }); captures.push(path) }
try {
  await page.goto(`http://127.0.0.1:${port}`, { waitUntil: 'networkidle' })
  await page.locator('.project-header').getByRole('button', { name: 'Commands', exact: true }).click(); await page.getByPlaceholder(/search/i).fill('Execute with')
  await page.getByText('Execute with...', { exact: true }).click(); await page.getByLabel('Instruction').fill('Review the approved PRE-EV13 UX delta and produce deterministic implementation output.')
  await capture('01-execute-with-default')
  await page.getByRole('button', { name: /Codex OpenAI/ }).hover(); await capture('02-codex-card-hover-selected')
  await page.getByRole('button', { name: /Claude Code Anthropic/ }).click(); await capture('03-claude-code-selected')
  await page.getByRole('button', { name: /API Configure provider/ }).click(); await capture('04-api-unconfigured')
  await page.getByRole('button', { name: /Codex OpenAI/ }).click(); await page.getByRole('button', { name: 'Run with Codex' }).click(); await page.getByRole('complementary', { name: 'Run workspace' }).waitFor(); await page.waitForTimeout(150)
  if (!finalPolish) {
    await capture('05-codex-running')
    await page.evaluate(() => { window.__captureState.runExecutor = 'Claude Code' }); await page.waitForTimeout(1100); await capture('06-claude-code-running')
    await page.evaluate(() => { window.__captureState.runExecutor = 'Codex' })
    await page.evaluate(() => { window.__captureState.runStatus = 'COMPLETED' }); await page.waitForTimeout(1100)
    await capture('07-run-success')
  }
  await page.evaluate(() => { window.__captureState.runStatus = 'FAILED' }); await page.waitForTimeout(1100)
  await capture(finalPolish ? '05-run-failed' : '08-run-failed-reason')
  await page.getByText('Details', { exact: true }).click(); await capture(finalPolish ? '06-run-failed-details' : '09-run-failed-details')
  if (!finalPolish) { await page.evaluate(() => { window.__captureState.runStatus = 'COMPLETED' }); await page.waitForTimeout(1100); await capture('10-run-success-details') }
  await page.getByRole('button', { name: 'Close Run workspace' }).click()
  await page.getByRole('button', { name: 'Fit Canvas' }).click(); await page.waitForTimeout(250); if (!finalPolish) await capture('11-connection-idle')
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  const note = page.getByRole('article', { name: 'Implementation Brief node' }); await note.click(); await page.waitForTimeout(250)
  if (!finalPolish) await capture('16-inspector-density')
  await page.getByRole('button', { name: 'Close inspector' }).click().catch(() => undefined)
  const conversation = page.getByRole('article', { name: 'Conversation node' }); await conversation.click(); await page.waitForTimeout(150)
  if (!finalPolish) await capture('17-toolbar-icon-alignment')
  await page.getByRole('button', { name: 'Close inspector' }).click(); await page.getByRole('button', { name: 'Fit Canvas' }).click(); await page.waitForTimeout(200)
  const source = conversation.locator('.canvas-handle--source'); const target = page.getByRole('article', { name: 'Implementation Brief node' }).locator('.canvas-handle--target')
  const a = await source.boundingBox(); const b = await target.boundingBox()
  if (a && b) { await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down(); await page.mouse.move((a.x + b.x) / 2, b.y + b.height / 2, { steps: 7 }); await capture(finalPolish ? '07-connection-drag' : '12-connection-drag'); await page.mouse.move(b.x - 26, b.y + b.height / 2, { steps: 7 }); await capture(finalPolish ? '08-magnetic-target-acquisition' : '13-magnetic-compatible-target'); await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.up(); await page.waitForTimeout(300); await capture(finalPolish ? '09-completed-connection' : '14-completed-connection'); await page.getByRole('button', { name: 'Zoom in' }).click(); await page.waitForTimeout(200); await capture(finalPolish ? '10-realistic-canvas-overview' : '15-connection-adjacent-nodes') }
  if (!finalPolish) { await page.getByRole('button', { name: 'Collapse' }).click(); await page.waitForTimeout(150); await capture('18-sidebar-icon-alignment') }
} finally {
  await browser.close(); await new Promise(resolvePromise => server.close(resolvePromise))
}
process.stdout.write(JSON.stringify({ status: 'PASS', captures }, null, 2) + '\n')

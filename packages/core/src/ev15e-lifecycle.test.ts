import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { PermissionIntent, Run, RunResult } from '@nodus/domain'
import { createCoreApplication } from './application.js'

const roots: string[] = []
const applications: ReturnType<typeof createCoreApplication>[] = []
const create = (databasePath: string) => { const application = createCoreApplication({ databasePath }); applications.push(application); return application }
afterEach(async () => {
  for (const application of applications.splice(0)) { try { application.database.close() } catch { /* Already closed by the lifecycle test. */ } }
  await Promise.all(roots.splice(0).map(root => rm(root, { recursive: true, force: true })))
})
async function setup() {
  const root = await mkdtemp(join(tmpdir(), 'nodus-ev15e-')); roots.push(root)
  const databasePath = join(root, 'state.sqlite'), first = create(databasePath); first.start()
  const project = await first.projectService.create({ name: 'Lifecycle', workspacePath: root })
  const intent: PermissionIntent = { projectId: project.id, workSessionId: randomUUID(), nodeId: null, runId: null, terminalSessionId: null, capability: 'NETWORK_ACCESS', resource: 'https://example.com', action: 'Open external site', reason: 'Explicit test' }
  return { root, databasePath, first, project, intent }
}
describe('EV15-E runtime boundaries', () => {
  it('upgrades a populated pre-Library database without changing immutable History or Handoffs', async () => {
    const { first, project, databasePath } = await setup()
    const node = await first.canvasService.createNode({ projectId: project.id, type: 'CONVERSATION', position: { x: 0, y: 0 }, size: { width: 300, height: 200 } })
    const captured = first.archive.capture({ requestId: randomUUID(), projectId: project.id, title: 'Older immutable archive', sourceKind: 'NODUS_CONVERSATION', content: 'Archive retained through migration', captureMethod: 'EXPLICIT_USER_PASTE', originNodeId: node.id, decision: true })
    if (captured.status !== 'CAPTURED') throw new Error('Synthetic archive must be captured')
    const scope = { projectId: project.id, archiveId: captured.entry.id }, original = first.archive.read(scope)
    const { handoff, snapshot } = await first.handoffService.create({ projectId: project.id, source: { kind: 'PROJECT', id: project.id }, destination: { kind: 'LOCAL_SNAPSHOT', id: null }, instruction: 'Preserve migration provenance', context: [] })
    const builtInsBefore = first.library.catalog().blueprints.filter(item => item.builtIn).map(item => item.id)
    first.database.sqlite.exec("DROP TABLE library_drafts; DROP TABLE library_paths; DROP TABLE library_favorites; DROP TABLE library_blueprints; DROP TABLE purged_canvas_nodes; DELETE FROM schema_migrations WHERE id IN ('0012_post_ev15_c_library','0016_canvas_trash');")
    await first.stop(); const second = create(databasePath); second.start()
    expect(second.database.sqlite.prepare('SELECT id FROM schema_migrations').all()).toHaveLength(17)
    expect(second.library.catalog().blueprints.filter(item => item.builtIn).map(item => item.id)).toEqual(builtInsBefore)
    expect(second.archive.read(scope)).toEqual(original)
    expect(second.handoffService.snapshot(handoff.id).serialization).toBe(snapshot.serialization)
    expect(() => second.database.sqlite.prepare('UPDATE conversation_archive SET content=? WHERE id=?').run('replacement', captured.entry.id)).toThrow('immutable')
    await second.stop()
  })
  it('derives Run context after restart from its immutable project-scoped Handoff', async () => {
    const { first, project, databasePath } = await setup(), now = new Date().toISOString(), sessionId = randomUUID(), runId = randomUUID()
    const { handoff, snapshot } = await first.handoffService.create({ projectId: project.id, source: { kind: 'PROJECT', id: project.id }, destination: { kind: 'TERMINAL', id: null }, instruction: 'Explicit command', context: [{ id: randomUUID(), type: 'FILE', ordinal: 0, included: true, content: 'Immutable evidence', source: { path: 'owned.txt' } }] })
    first.repositories.terminals.insert({ id: sessionId, projectId: project.id, nodeId: null, status: 'STOPPED', cwd: project.workspacePath, processId: null, logPath: null, createdAt: now, updatedAt: now })
    first.repositories.runs.insert({ id: runId, projectId: project.id, terminalSessionId: sessionId, handoffId: handoff.id, adapterId: 'shell', status: 'COMPLETED', startedAt: now, completedAt: now, exitCode: 0, logPath: 'terminal.log', executionConfig: null, metadata: {}, createdAt: now, updatedAt: now })
    expect(first.execution.runDetail(project.id, runId)?.context?.itemCount).toBe(1)
    const before = first.execution.runDetail(project.id, runId)?.context; await first.stop()
    const second = create(databasePath); second.start()
    expect(second.execution.runDetail(project.id, runId)?.context).toEqual(before)
    expect(second.handoffService.snapshot(handoff.id).serialization).toBe(snapshot.serialization)
    expect(second.execution.runDetail(randomUUID(), runId)).toBeNull(); await second.stop()
  })
  it('retains a historical draft for a missing node without blocking unrelated session checkpoints', async () => {
    const { first, project } = await setup()
    const node = await first.canvasService.createNode({ projectId: project.id, type: 'NOTE', position: { x: 0, y: 0 }, size: { width: 300, height: 200 } })
    const session = first.workSessions.create(project.id)
    const saved = first.workSessions.save({ id: session.id, expectedVersion: session.version, visual: { ...session.visual, noteDrafts: { [node.id]: { markdown: 'Historical unsaved draft', baseVersion: null } } } })
    first.database.sqlite.prepare('DELETE FROM nodes WHERE id=?').run(node.id)
    const restored = first.workSessions.restore(saved.id).session
    expect(restored.visual.noteDrafts[node.id]?.markdown).toBe('Historical unsaved draft')
    const next = first.workSessions.save({ id: restored.id, expectedVersion: restored.version, visual: { ...restored.visual, viewport: { x: 20, y: 30, zoom: 1 } } })
    expect(next.visual.noteDrafts).toEqual(saved.visual.noteDrafts)
    expect(() => first.workSessions.save({ id: next.id, expectedVersion: next.version, visual: { ...next.visual, noteDrafts: { [node.id]: { markdown: 'Invented replacement', baseVersion: null } } } })).toThrow('Visual reference')
    await first.stop()
  })
  it.each(['clean', 'crash'] as const)('expires SESSION decisions on %s restart but preserves scoped persistent decisions', async mode => {
    const { first, databasePath, project, intent } = await setup()
    first.permissionService.saveRule({ capability: 'NETWORK_ACCESS', decision: 'ALLOW', scope: 'SESSION', scopeId: intent.workSessionId })
    first.permissionService.saveRule({ capability: 'GIT_WRITE', decision: 'DENY', scope: 'PROJECT', scopeId: project.id })
    expect(first.permissionService.evaluate(intent).decision).toBe('ALLOW')
    if (mode === 'clean') await first.stop(); else first.database.close()
    const second = create(databasePath); second.start()
    expect(second.permissionService.evaluate(intent).decision).toBe('ASK')
    expect(second.permissionService.snapshot().rules).toMatchObject([{ capability: 'GIT_WRITE', decision: 'DENY', scope: 'PROJECT' }])
    await second.stop()
  })
  it('terminates pending permission waiters on clean close and requires a new decision after restart', async () => {
    const { first, databasePath, intent } = await setup()
    const waiting = first.permissionService.authorize(intent).then(() => 'granted', () => 'expired')
    await vi.waitFor(() => expect(first.permissionService.snapshot().pending).toHaveLength(1))
    await first.stop()
    expect(await Promise.race([waiting, Promise.resolve('not-settled')])).toBe('expired')
    const second = create(databasePath); second.start()
    expect(second.permissionService.snapshot().pending).toEqual([])
    expect(second.permissionService.snapshot().recent[0]?.status).toBe('EXPIRED')
    expect(second.permissionService.evaluate(intent).decision).toBe('ASK'); await second.stop()
  })
  it('does not reuse an ALLOW_ONCE grant and revocation returns the relevant capability to ASK', async () => {
    const { first, databasePath, intent } = await setup()
    const operation = first.permissionService.authorize(intent)
    await vi.waitFor(() => expect(first.permissionService.snapshot().pending).toHaveLength(1))
    await first.permissionService.resolve({ requestId: first.permissionService.snapshot().pending[0]!.id, decision: 'ALLOW', persistScope: null }); await operation
    expect(first.permissionService.evaluate(intent).decision).toBe('ASK')
    const persistent = first.permissionService.saveRule({ capability: 'NETWORK_ACCESS', decision: 'ALLOW', scope: 'PROJECT', scopeId: intent.projectId })
    await first.stop(); const second = create(databasePath); second.start()
    expect(second.permissionService.evaluate(intent).decision).toBe('ALLOW')
    expect(second.permissionService.removeRule(persistent.id)).toBe(true)
    expect(second.permissionService.evaluate(intent).decision).toBe('ASK'); await second.stop()
  })
  it.each(['CREATED', 'STARTING', 'RUNNING', 'WAITING_FOR_INPUT'] as const)('recovers orphan %s without trusting its stale PID or inventing a resume', async status => {
    const { first, databasePath, project } = await setup(), now = new Date().toISOString(), sessionId = randomUUID()
    first.repositories.terminals.insert({ id: sessionId, projectId: project.id, nodeId: null, status: 'ACTIVE', cwd: project.workspacePath, processId: process.pid, logPath: null, createdAt: now, updatedAt: now })
    const run: Run = { id: randomUUID(), projectId: project.id, terminalSessionId: sessionId, handoffId: null, adapterId: 'codex', status, startedAt: status === 'CREATED' ? null : now, completedAt: null, exitCode: null, logPath: join(project.workspacePath, 'terminal.log'), executionConfig: null, metadata: { vendorSession: { vendor: 'codex', id: randomUUID(), origin: 'CLI_THREAD_STARTED', cwd: project.workspacePath } }, createdAt: now, updatedAt: now }
    first.repositories.runs.insert(run); first.database.close()
    const second = create(databasePath); second.start()
    expect(second.repositories.runs.get(run.id)?.status).toBe('INTERRUPTED')
    expect(second.repositories.results.getByRun(run.id)).toMatchObject({ status: 'INTERRUPTED', exitCode: null })
    expect(second.repositories.terminals.get(sessionId)).toMatchObject({ status: 'ORPHANED', processId: null })
    expect(second.terminals.listLive()).toEqual([])
    expect(second.repositories.runs.get(run.id)?.metadata).toEqual(run.metadata)
    expect(second.recoveryService.snapshot()?.summary?.runs).toBe(1); await second.stop()
  })
  it.each(['COMPLETED', 'FAILED'] as const)('retains durable %s Result when killed before Run lifecycle update', async status => {
    const { first, databasePath, project } = await setup(), now = new Date().toISOString(), sessionId = randomUUID(), runId = randomUUID()
    first.repositories.terminals.insert({ id: sessionId, projectId: project.id, nodeId: null, status: 'ACTIVE', cwd: project.workspacePath, processId: process.pid, logPath: null, createdAt: now, updatedAt: now })
    first.repositories.runs.insert({ id: runId, projectId: project.id, terminalSessionId: sessionId, handoffId: null, adapterId: 'shell', status: 'RUNNING', startedAt: now, completedAt: null, exitCode: null, logPath: join(project.workspacePath, 'terminal.log'), executionConfig: null, metadata: {}, createdAt: now, updatedAt: now })
    const result: RunResult = { id: randomUUID(), runId, status, changedFiles: ['owned.txt'], diffArtifact: null, testResults: null, durationMs: 10, exitCode: status === 'COMPLETED' ? 0 : 7, sourcesConsulted: [], artifacts: ['result.json'], createdAt: now }
    first.repositories.results.insert(result); first.database.close()
    const second = create(databasePath); second.start()
    expect(second.repositories.results.getByRun(runId)).toEqual({ ...result, agentResponseId: null })
    expect(second.repositories.runs.get(runId)).toMatchObject({ status, exitCode: result.exitCode, completedAt: result.createdAt })
    expect(second.repositories.activity.listByProject(project.id).some(item => item.type === 'RUN_INTERRUPTED')).toBe(false)
    await vi.waitFor(() => expect(second.notificationService.snapshot(project.id).notifications.some(item => item.sourceEventType === (status === 'COMPLETED' ? 'RUN_COMPLETED' : 'RUN_FAILED') && item.deepLink.runId === runId)).toBe(true))
    await second.stop()
  })
})

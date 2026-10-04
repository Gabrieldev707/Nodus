import { randomUUID } from 'node:crypto'
import { afterEach, describe, expect, it } from 'vitest'
import { createCoreApplication } from './application.js'

const cores: ReturnType<typeof createCoreApplication>[] = []
afterEach(async () => { for (const core of cores.splice(0)) await core.stop() })
async function fixture() {
  const core = createCoreApplication({ databasePath: ':memory:' }); core.start(); cores.push(core)
  const project = await core.projectService.create({ name: 'Explicit thinking loop', workspacePath: process.cwd() })
  const node = await core.canvasService.createNode({ projectId: project.id, type: 'CONVERSATION', position: { x: 0, y: 0 }, size: { width: 480, height: 380 } })
  return { core, project, node }
}
describe('Conversation Handoff and local Result return', () => {
  it('compiles only chosen Sources and the excerpt without requiring a connection or executing', async () => {
    const { core, project, node } = await fixture()
    const chosen = await core.sources.create({ projectId: project.id, type: 'WEB_SOURCE', origin: 'browser', locator: { url: 'https://example.com/bikes' }, metadata: {}, content: 'Bike reference', selected: false })
    await core.sources.create({ projectId: project.id, type: 'CONVERSATION_SELECTION', origin: 'conversation', locator: { reference: 'other-excerpt' }, metadata: {}, content: 'Private unchosen text', selected: true })
    const created = await core.conversationNodes.propose({ projectId: project.id, nodeId: node.id, providerId: 'chatgpt', instruction: 'Review the plan', selectedText: 'Explicit plan excerpt', sourceIds: [chosen.id] })
    expect(created.snapshot.items.map(item => item.content)).toEqual(['Explicit plan excerpt', 'Bike reference'])
    expect(created.snapshot.serialization.includes('Private unchosen text')).toBe(false)
    expect(created.handoff.source).toEqual({ kind: 'CONVERSATION', id: node.id }); expect(created.handoff.status).toBe('READY')
    expect(created.snapshot.items[0]?.source['remoteSessionId']).toBe(null)
    expect(core.terminals.listLive()).toHaveLength(0); expect(core.repositories.runs.listByProject(project.id)).toHaveLength(0)
  })
  it('returns an observed Result idempotently to one Conversation with executor provenance and no hidden inclusion', async () => {
    const { core, project, node } = await fixture(), now = new Date().toISOString(), sessionId = randomUUID(), runId = randomUUID()
    core.repositories.terminals.insert({ id: sessionId, projectId: project.id, nodeId: null, status: 'STOPPED', cwd: process.cwd(), processId: null, logPath: null, createdAt: now, updatedAt: now })
    core.repositories.runs.insert({ id: runId, projectId: project.id, terminalSessionId: sessionId, handoffId: null, adapterId: 'codex', status: 'COMPLETED', startedAt: now, completedAt: now, exitCode: 0, logPath: 'synthetic.log', metadata: {}, createdAt: now, updatedAt: now })
    core.repositories.results.insert({ id: randomUUID(), runId, status: 'COMPLETED', changedFiles: ['bike.ts'], diffArtifact: null, testResults: null, durationMs: 10, exitCode: 0, sourcesConsulted: [], artifacts: [], createdAt: now })
    const first = await core.execution.addResultToConversation(project.id, runId, node.id), second = await core.execution.addResultToConversation(project.id, runId, node.id)
    expect(second.id).toBe(first.id); expect(first.selected).toBe(false)
    expect(first.metadata).toMatchObject({ executorId: 'codex', conversationNodeId: node.id, remoteSessionId: null })
    expect(first.payload).toContain('Tests: Not observed'); expect(first.payload).toContain('Commit: not inferred')
    expect((await core.sources.compile(project.id)).selections).toHaveLength(0)
    const next = await core.conversationNodes.propose({ projectId: project.id, nodeId: node.id, providerId: 'manual', instruction: 'Review observed Result', selectedText: 'Local follow-up', sourceIds: [first.id] })
    expect(next.snapshot.items[1]?.source['sourceType']).toBe('RUN_RESULT')
    const other = await core.projectService.create({ name: 'Other', workspacePath: process.cwd() })
    await expect(core.execution.addResultToConversation(other.id, runId, node.id)).rejects.toThrow('this project')
  })
  it('records source-backed research in an existing Note with version conflict protection', async () => {
    const { core, project } = await fixture(), noteNode = await core.canvasService.createNode({ projectId: project.id, type: 'NOTE', position: { x: 600, y: 0 }, size: { width: 420, height: 340 } })
    const note = await core.contextSurfaces.saveNote({ projectId: project.id, nodeId: noteNode.id, markdown: 'Existing user work', expectedVersion: null })
    const source = await core.sources.create({ projectId: project.id, type: 'WEB_SOURCE', origin: 'browser', locator: { url: 'https://example.com/reference' }, content: 'Explicit reference', metadata: {}, selected: false })
    const report = { title: 'References', findings: [{ id: 'f1', kind: 'FINDING', statement: 'User-selected evidence', sourceIds: [source.id], evidence: 'OBSERVED' }] }
    const saved = await core.library.recordResearch(project.id, noteNode.id, report, note.version)
    expect(saved.markdown).toContain('Existing user work'); expect(saved.markdown).toContain(source.id); expect(saved.markdown).toContain(source.createdAt)
    await expect(core.library.recordResearch(project.id, noteNode.id, report, note.version)).rejects.toThrow('conflict')
    expect(() => core.library.recordResearch(project.id, noteNode.id, { ...report, findings: [{ ...report.findings[0], sourceIds: [randomUUID()] }] }, saved.version)).toThrow('unknown Source')
  })
})

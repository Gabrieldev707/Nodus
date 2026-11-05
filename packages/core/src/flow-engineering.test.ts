import { EventEmitter } from 'node:events'
import { mkdtemp, rm, writeFile, symlink, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { afterEach, describe, expect, it } from 'vitest'
import type { CliProcess } from '@nodus/terminal-runtime'
import { createCoreApplication } from './application.js'
import { flowFileEvidence } from './flow-file-evidence.js'

class TestProcess extends EventEmitter implements CliProcess {
  constructor(readonly pid: number) { super() }
  onOutput(fn: (data: string, stream?: 'stdout' | 'stderr') => void) { this.on('output', fn); return { dispose: () => this.off('output', fn) } }
  onExit(fn: (event: { exitCode: number | null; signal: string | null }) => void) { this.on('exit', fn); return { dispose: () => this.off('exit', fn) } }
  interrupt() { this.terminate() }
  terminate() { this.emit('exit', { exitCode: 1, signal: null }) }
}
const cleanup: (() => Promise<unknown>)[] = []
afterEach(async () => { for (const fn of cleanup.splice(0).reverse()) await fn() })
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'nodus-flow-engineering-')); cleanup.push(() => rm(root, { recursive: true, force: true }))
  let spawns = 0, fail = false, wait = false, launchFailure = false
  const processes: TestProcess[] = [], launches: string[][] = []
  const databasePath = join(root, 'nodus.sqlite')
  const core = createCoreApplication({ databasePath, artifactsRoot: join(root, 'artifacts'), codex: {
    detect: async () => ({ version: 'fixture' }), resolveLaunch: async () => { if (launchFailure) throw Error('fixture unavailable'); return { file: 'fixture-codex', argsPrefix: [] } },
    processFactory: { spawn: (_file, args) => {
      const process = new TestProcess(100 + ++spawns); processes.push(process); launches.push([...args])
      setTimeout(() => {
        if (wait) return
        process.emit('output', '{"type":"thread.started","thread_id":"10000000-0000-4000-8000-000000000010"}\n', 'stdout')
        process.emit('output', JSON.stringify({ type: 'item.completed', item: { id: 'answer', type: 'agent_message', text: 'Fixture analysis: compare boundaries. access_token=syntheticSensitiveValue' } }) + '\n', 'stdout')
        process.emit('exit', { exitCode: fail ? 9 : 0, signal: null })
      }, 10)
      return process
    } },
  } }); core.start(); cleanup.push(() => core.stop())
  const project = await core.projectService.create({ name: 'Engineering fixture', workspacePath: root })
  const draft = core.library.propose({ projectId: project.id, blueprintId: 'arch_layer_review', blueprintVersion: 2, answers: { idea: 'Review login access', region: '', goal: 'REVIEW', research: false, locale: 'pt-BR', acknowledgedMissing: [] } })
  const { path } = core.library.apply(project.id, draft.id)
  const profile = (await core.execution.listProfiles(project.id)).find(profile => profile.executorId === 'codex' && profile.kind === 'REVIEW')!
  core.permissionService.saveRule({ capability: 'EXTERNAL_INTEGRATION_ACTION', decision: 'ALLOW', scope: 'PROJECT', scopeId: project.id })
  const note = core.flows.state(project.id, path.id).steps.find(step => step.type === 'NOTE')!
  const finish = async (runId: string) => { await expect.poll(() => core.execution.runDetail(project.id, runId)?.run.status, { timeout: 5000 }).toMatch(/COMPLETED|FAILED|INTERRUPTED/u); return core.flows.state(project.id, path.id) }
  const implementation = async () => {
    let state = core.flows.run(project.id, path.id)
    for (let guard = 0; guard < 20; guard++) {
      const next = state.steps.find(step => step.status === 'NEEDS_INPUT')
      if (!next) break
      state = next.template ? core.flows.complete(project.id, path.id, next.nodeId, '') : core.flows.skip(project.id, path.id, next.nodeId)
    }
    const step = state.steps.find(step => step.status === 'WAITING_APPROVAL')!
    await core.execution.bindCanvasAgent({ projectId: project.id, nodeId: step.nodeId, kind: 'CLI', profileId: profile.id })
    return step
  }
  return { core, root, databasePath, project, path, profile, note, finish, implementation, processes, launches, spawns: () => spawns, mode: (value: 'FAIL' | 'WAIT' | 'PRE_FAIL') => { fail = value === 'FAIL'; wait = value === 'WAIT'; launchFailure = value === 'PRE_FAIL' } }
}

describe('Engineering execution ownership in production Core (synthetic CLI)', () => {
  it('prepares read-only analysis without dispatch; applies only an explicitly reviewed result and redacts secrets', async () => {
    const f = await fixture(), original = f.core.repositories.notes.getByNode(f.project.id, f.note.nodeId)!
    const preview = await f.core.flows.previewExecution(f.project.id, f.path.id, f.note.nodeId, f.profile.id, 'pt-BR', 'ANALYZE')
    expect(f.spawns()).toBe(0); expect(preview.executionConfig).toMatchObject({ sandboxMode: 'read-only', permissionMode: 'deny' })
    expect(preview.instruction).toContain('Arquitetura pretendida'); expect(preview.instruction).toContain('somente leitura')
    const handle = await f.core.flows.startExecution(f.project.id, f.path.id, f.note.nodeId, preview.previewId)
    const state = await f.finish(handle.runId), step = state.steps.find(step => step.nodeId === f.note.nodeId)!
    expect(step.execution).toMatchObject({ status: 'COMPLETED', runId: handle.runId, purpose: 'ANALYZE' })
    expect(step.execution?.output).toContain('Fixture analysis'); expect(step.execution?.output).not.toContain('syntheticSensitiveValue')
    expect(f.core.repositories.notes.getByNode(f.project.id, f.note.nodeId)?.markdown).toBe(original.markdown)
    await f.core.flows.applyAnalysis(f.project.id, f.path.id, f.note.nodeId)
    expect(f.core.repositories.notes.getByNode(f.project.id, f.note.nodeId)?.markdown).toContain('Fixture analysis')
    await expect(f.core.flows.applyAnalysis(f.project.id, f.path.id, f.note.nodeId)).rejects.toThrow('FLOW_INPUT_CHANGED')
    expect(f.spawns()).toBe(1)
  })
  it('derives a project-only read-only profile from a write-enabled selection', async () => {
    const f = await fixture()
    const writer = await f.core.execution.saveProfile({ projectId: f.project.id, name: 'Writer', kind: 'CUSTOM', executorId: 'codex', model: null, reasoningMode: null, sandboxMode: 'workspace-write', permissionMode: 'deny', isDefault: false })
    const preview = await f.core.flows.previewExecution(f.project.id, f.path.id, f.note.nodeId, writer.id, 'en', 'ANALYZE')
    expect(preview.executionConfig).toMatchObject({ sandboxMode: 'read-only', permissionMode: 'deny' })
    expect(preview.executionConfig.profileId).not.toBe(writer.id)
    expect((await f.core.execution.listProfiles(f.project.id)).find(profile => profile.id === writer.id)?.sandboxMode).toBe('workspace-write')
    expect(f.spawns()).toBe(0)
  })
  it('blocks changed inputs, replaced previews and another project before dispatch', async () => {
    const f = await fixture()
    const first = await f.core.flows.previewExecution(f.project.id, f.path.id, f.note.nodeId, f.profile.id, 'en', 'ANALYZE')
    const second = await f.core.flows.previewExecution(f.project.id, f.path.id, f.note.nodeId, f.profile.id, 'en', 'ANALYZE')
    await expect(f.core.flows.startExecution(f.project.id, f.path.id, f.note.nodeId, first.previewId)).rejects.toThrow('FLOW_PREVIEW_CHANGED')
    const other = await f.core.projectService.create({ name: 'Other', workspacePath: f.root })
    await expect(f.core.flows.startExecution(other.id, f.path.id, f.note.nodeId, second.previewId)).rejects.toThrow('FLOW_NOT_FOUND')
    const note = f.core.repositories.notes.getByNode(f.project.id, f.note.nodeId)!
    await f.core.contextSurfaces.saveNote({ projectId: f.project.id, nodeId: f.note.nodeId, markdown: '# Changed while reviewing', expectedVersion: note.version })
    await expect(f.core.flows.startExecution(f.project.id, f.path.id, f.note.nodeId, second.previewId)).rejects.toThrow('FLOW_INPUT_CHANGED')
    expect(f.spawns()).toBe(0)
  })
  it('finishes an implementation without a mounted UI and preserves its Run and input basis across restart', async () => {
    const f = await fixture(), step = await f.implementation()
    const preview = await f.core.flows.previewExecution(f.project.id, f.path.id, step.nodeId, null, 'en', 'IMPLEMENT')
    const handle = await f.core.flows.startExecution(f.project.id, f.path.id, step.nodeId, preview.previewId)
    const state = await f.finish(handle.runId)
    expect(state.steps.find(item => item.nodeId === step.nodeId)).toMatchObject({ status: 'DONE', qualification: 'EXECUTED', execution: { runId: handle.runId, status: 'COMPLETED' }, stale: false })
    expect(state.recommendations.map(item => item.blueprintId)).toContain('security')
    cleanup.pop(); await f.core.stop()
    const restarted = createCoreApplication({ databasePath: f.databasePath }); restarted.start(); cleanup.push(() => restarted.stop())
    expect(restarted.flows.state(f.project.id, f.path.id).steps.find(item => item.nodeId === step.nodeId)).toMatchObject({ status: 'DONE', execution: { runId: handle.runId } })
    expect(f.spawns()).toBe(1)
  })
  it('prevents duplicates and orphaning while running and exposes failure without marking delivery done', async () => {
    const f = await fixture(), step = await f.implementation(); f.mode('WAIT')
    const preview = await f.core.flows.previewExecution(f.project.id, f.path.id, step.nodeId, null, 'en', 'IMPLEMENT')
    const handle = await f.core.flows.startExecution(f.project.id, f.path.id, step.nodeId, preview.previewId)
    await expect(f.core.flows.startExecution(f.project.id, f.path.id, step.nodeId, preview.previewId)).rejects.toThrow('FLOW_EXECUTION_ACTIVE')
    expect(() => f.core.flows.reset(f.project.id, f.path.id)).toThrow('FLOW_EXECUTION_ACTIVE')
    expect(() => f.core.flows.skip(f.project.id, f.path.id, step.nodeId)).toThrow('FLOW_EXECUTION_ACTIVE')
    await expect.poll(f.spawns).toBe(1)
    f.processes[0]!.emit('exit', { exitCode: 9, signal: null })
    const state = await f.finish(handle.runId)
    expect(state.steps.find(item => item.nodeId === step.nodeId)).toMatchObject({ status: 'WAITING_APPROVAL', execution: { status: 'FAILED' } })
  })
  it('restores a retryable step when the CLI fails before dispatch', async () => {
    const f = await fixture(), step = await f.implementation(); f.mode('PRE_FAIL')
    const preview = await f.core.flows.previewExecution(f.project.id, f.path.id, step.nodeId, null, 'en', 'IMPLEMENT')
    const handle = await f.core.flows.startExecution(f.project.id, f.path.id, step.nodeId, preview.previewId)
    const state = await f.finish(handle.runId)
    expect(state.steps.find(item => item.nodeId === step.nodeId)).toMatchObject({ status: 'WAITING_APPROVAL', execution: { status: 'FAILED' } })
    expect(f.spawns()).toBe(0)
  })
  it('rejects applying a completed analysis after the note was edited', async () => {
    const f = await fixture(), preview = await f.core.flows.previewExecution(f.project.id, f.path.id, f.note.nodeId, f.profile.id, 'en', 'ANALYZE')
    const handle = await f.core.flows.startExecution(f.project.id, f.path.id, f.note.nodeId, preview.previewId); await f.finish(handle.runId)
    const note = f.core.repositories.notes.getByNode(f.project.id, f.note.nodeId)!
    await f.core.contextSurfaces.saveNote({ projectId: f.project.id, nodeId: f.note.nodeId, markdown: 'New decision from person', expectedVersion: note.version })
    await expect(f.core.flows.applyAnalysis(f.project.id, f.path.id, f.note.nodeId)).rejects.toThrow('FLOW_INPUT_CHANGED')
    expect(f.core.repositories.notes.getByNode(f.project.id, f.note.nodeId)?.markdown).toBe('New decision from person')
  })
  it('makes a completed delivery stale when selected file bytes change at the same path', async () => {
    const f = await fixture(); await writeFile(join(f.root, 'source.txt'), 'aaaa')
    const files = f.core.flows.state(f.project.id, f.path.id).steps.find(step => step.type === 'FILES')!
    await f.core.contextSurfaces.setFileSelection({ projectId: f.project.id, nodeId: files.nodeId, path: 'source.txt', selected: true })
    const step = await f.implementation(), preview = await f.core.flows.previewExecution(f.project.id, f.path.id, step.nodeId, null, 'en', 'IMPLEMENT')
    const handle = await f.core.flows.startExecution(f.project.id, f.path.id, step.nodeId, preview.previewId); await f.finish(handle.runId)
    expect(f.core.flows.state(f.project.id, f.path.id).steps.find(item => item.nodeId === step.nodeId)?.stale).toBe(false)
    await writeFile(join(f.root, 'source.txt'), 'bbbb')
    expect(f.core.flows.state(f.project.id, f.path.id).steps.find(item => item.nodeId === step.nodeId)?.stale).toBe(true)
  })
  it('saving a flow retains editorial templates and methods, excluding filled private notes', async () => {
    const f = await fixture(), note = f.core.repositories.notes.getByNode(f.project.id, f.note.nodeId)!
    await f.core.contextSurfaces.saveNote({ projectId: f.project.id, nodeId: f.note.nodeId, markdown: 'PRIVATE_FILLED_FINDING', expectedVersion: note.version })
    const saved = f.core.library.savePathAsBlueprint(f.project.id, f.path.id, 'Reusable architecture')
    expect(saved.nodes.filter(node => node.template).length).toBe(f.core.library.definition('arch_layer_review', 2).nodes.filter(node => node.template).length)
    expect(saved.nodes.every(node => node.method)).toBe(true); expect(JSON.stringify(saved)).not.toContain('PRIVATE_FILLED_FINDING')
    const draft = f.core.library.propose({ projectId: f.project.id, blueprintId: saved.id, blueprintVersion: saved.version, answers: { idea: 'Another project', region: '', goal: 'REVIEW', research: false, acknowledgedMissing: [] } })
    const applied = f.core.library.apply(f.project.id, draft.id)
    expect(f.core.flows.state(f.project.id, applied.path.id).steps.every(step => step.method)).toBe(true)
  })
})

describe('Flow file evidence', () => {
  it('observes same-size edits, missing/oversized inputs and refuses traversal or junctions', async () => {
    const f = await fixture(); await writeFile(join(f.root, 'code.txt'), 'aaaa')
    const first = flowFileEvidence(f.root, ['code.txt']); expect(first).not.toBeNull()
    await writeFile(join(f.root, 'code.txt'), 'bbbb'); expect(flowFileEvidence(f.root, ['code.txt'])).not.toBe(first)
    expect(flowFileEvidence(f.root, ['missing.txt'])).toBeNull(); expect(flowFileEvidence(f.root, ['../code.txt'])).toBeNull()
    await writeFile(join(f.root, 'large.txt'), Buffer.alloc(4 * 1024 * 1024 + 1)); expect(flowFileEvidence(f.root, ['large.txt'])).toBeNull()
    await mkdir(join(f.root, 'real')); await writeFile(join(f.root, 'real', 'file.txt'), 'private')
    await symlink(join(f.root, 'real'), join(f.root, 'link'), 'junction'); expect(flowFileEvidence(f.root, ['link/file.txt'])).toBeNull()
  })
})

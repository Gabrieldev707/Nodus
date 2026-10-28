import { EventEmitter } from 'node:events'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { executionContractSchema } from '@nodus/domain'
import { contractHash, redactContextContent, redactMetadataValue } from '@nodus/orchestration'
import type { CliProcess } from '@nodus/terminal-runtime'
import { createCoreApplication } from './application.js'

const official = '10000000-0000-4000-8000-000000000010'
const cores: ReturnType<typeof createCoreApplication>[] = [], roots: string[] = []
afterEach(async () => { for (const core of cores.splice(0)) await core.stop(); for (const root of roots.splice(0)) await rm(root, { recursive: true, force: true }) })
class FakeProcess extends EventEmitter implements CliProcess {
  constructor(readonly pid: number) { super() }
  onOutput(listener: (data: string, stream?: 'stdout' | 'stderr') => void) { this.on('output', listener); return { dispose: () => this.off('output', listener) } }
  onExit(listener: (event: { exitCode: number | null; signal: string | null }) => void) { this.on('exit', listener); return { dispose: () => this.off('exit', listener) } }
  interrupt() { this.terminate() }
  terminate() { this.emit('exit', { exitCode: 1, signal: null }) }
}
async function fixture() {
  const root = await mkdtemp(join(tmpdir(), 'nodus-agent-foundation-')); roots.push(root)
  let releaseLaunch: (() => void) | null = null, launchGate: Promise<void> | null = null
  let spawns = 0, detections = 0, mode: 'SUCCESS' | 'FAIL' | 'WAIT' | 'PRE_FAIL' = 'SUCCESS'
  const launches: readonly string[][] = []
  const core = createCoreApplication({ databasePath: join(root, 'nodus.sqlite'), artifactsRoot: join(root, 'artifacts'), codex: {
    detect: async () => { detections++; return { version: 'test' } },
    resolveLaunch: async () => { if(launchGate) await launchGate; if (mode === 'PRE_FAIL') throw new Error('Deterministic failure before vendor identity'); return { file: 'test-codex', argsPrefix: [] } },
    processFactory: { spawn: (_file, args) => {
      const process = new FakeProcess(100 + ++spawns)
      ;(launches as string[][]).push([...args])
      setTimeout(() => {
        process.emit('output', JSON.stringify({ type: 'thread.started', thread_id: official }) + '\n', 'stdout')
        process.emit('output', '{"type":"item.completed","item":{"id":"stderr","type":"agent_message","text":"Do not capture stderr"}}\n', 'stderr')
        if (mode === 'WAIT') return
        process.emit('output', JSON.stringify({ type: 'item.completed', item: { id: 'answer', type: 'agent_message', text: 'Actual official structured answer. access_token=syntheticSensitiveValue Cookie: privateCookie' } }) + '\n', 'stdout')
        process.emit('output', '{"type":"turn.completed","usage":{"input_tokens":7,"cached_input_tokens":2,"output_tokens":4}}\n', 'stdout')
        process.emit('exit', { exitCode: mode === 'FAIL' ? 9 : 0, signal: null })
      }, 10)
      return process
    } },
  } })
  core.start(); cores.push(core)
  const project = await core.projectService.create({ name: 'Foundation fixture', workspacePath: root })
  const profile = (await core.execution.listProfiles(project.id)).find(item => item.kind === 'REVIEW')!
  const node = await core.canvasService.createNode({ projectId: project.id, type: 'CONVERSATION', position: { x: 0, y: 0 }, size: { width: 480, height: 380 } })
  const session = await core.execution.createAgentSession(project.id, profile.id)
  const prepare = async (text = 'Read explicit context only') => {
    const handoff = await core.conversationNodes.propose({ projectId: project.id, nodeId: node.id, providerId: 'manual', instruction: text, selectedText: 'Explicit untrusted excerpt', sourceIds: [] })
    const preview = await core.execution.previewRun({ projectId: project.id, profileId: profile.id, agentSessionId: session.id, source: { kind: 'HANDOFF', id: handoff.handoff.id }, instruction: text })
    return { handoff, preview }
  }
  const allow = () => core.permissionService.saveRule({ capability: 'EXTERNAL_INTEGRATION_ACTION', decision: 'ALLOW', scope: 'PROJECT', scopeId: project.id })
  const done = async (id: string) => {
    await expect.poll(() => core.repositories.agents.session(session.id)?.activeRunId, { timeout: 5000 }).toBe(null)
    return core.execution.runDetail(project.id, id)!
  }
  return { core, root, project, profile, node, session, prepare, allow, done, launches, delayLaunch: () => { launchGate = new Promise(resolve => { releaseLaunch = resolve }); return () => releaseLaunch!() }, counts: () => ({ spawns, detections }), mode: (next: typeof mode) => { mode = next } }
}
describe('AgentSession foundation through production core', () => {
  it('enables Stop only after the live owned process is dispatched and clears readiness on completion', async () => {
    const f = await fixture(); f.allow(); f.mode('WAIT'); const release = f.delayLaunch()
    expect(f.core.execution.agentSessionDetail(f.project.id,f.session.id).canStop).toBe(false)
    const prepared = await f.prepare(), handle = await f.core.execution.startRun(f.project.id,prepared.preview.previewId)
    await expect.poll(() => f.core.repositories.runs.get(handle.runId)?.status).toBe('RUNNING')
    expect(f.core.execution.agentSessionDetail(f.project.id,f.session.id).canStop).toBe(false)
    release(); await expect.poll(() => f.core.execution.agentSessionDetail(f.project.id,f.session.id).canStop).toBe(true)
    await f.core.environmentService.stop(f.project.id,handle.terminalSessionId)
    expect((await f.done(handle.runId)).run.status).toBe('INTERRUPTED')
    expect(f.core.execution.agentSessionDetail(f.project.id,f.session.id).canStop).toBe(false)
  })
  it('keeps ten idle workspace agents, friendly names, drafts, selection and rename durable with zero dispatch', async () => {
    const f = await fixture()
    for(let i=0;i<9;i++) await f.core.execution.createAgentSession(f.project.id,f.profile.id)
    const initial = f.core.execution.workspace(f.project.id)
    expect(initial.entries).toHaveLength(10)
    expect(initial.entries.map(item=>item.name)).toEqual(Array.from({length:10},(_,i)=>'Codex '+(i+1)))
    for(const item of initial.entries) { f.core.execution.selectSession(f.project.id,item.id); f.core.execution.agentSessionDetail(f.project.id,item.id) }
    f.core.execution.updatePresentation({ projectId:f.project.id,id:f.session.id,title:'Review parser',draft:'Keep this task draft',hidden:true })
    f.core.execution.selectSession(f.project.id,f.session.id)
    expect(f.core.execution.workspace(f.project.id).entries[0]).toMatchObject({ name:'Review parser',draft:'Keep this task draft',hidden:true })
    expect(f.counts()).toEqual({spawns:0,detections:0})
    expect(f.core.terminals.listLive()).toEqual([])
    expect(f.core.repositories.nodes.listByProject(f.project.id)).toHaveLength(1)
    await f.core.stop(); cores.splice(cores.indexOf(f.core),1)
    const restored = createCoreApplication({ databasePath:join(f.root,'nodus.sqlite'),artifactsRoot:join(f.root,'artifacts') }); restored.start(); cores.push(restored)
    expect(restored.execution.workspace(f.project.id)).toMatchObject({selectedId:f.session.id,preferredProfileId:f.profile.id})
    expect(restored.execution.workspace(f.project.id).entries[0]).toMatchObject({name:'Review parser',draft:'Keep this task draft',hidden:true,status:'IDLE'})
    expect(restored.terminals.listLive()).toEqual([])
  })
  it('reviews only explicit task context and continues with one dispatch per approval, never copying logs', async () => {
    const f = await fixture(); f.allow()
    const source = await f.core.sources.create({projectId:f.project.id,type:'CONVERSATION_SELECTION',origin:'conversation',locator:{reference:f.node.id},content:'Globally selected text must stay excluded',selected:true})
    const prepare = (instruction: string,sourceIds: string[]=[],includePreviousResult=false) => f.core.execution.prepareAgentTask({projectId:f.project.id,sessionId:f.session.id,instruction,sourceIds,includePreviousResult})
    const first = await prepare('First explicit workspace task')
    expect(f.core.repositories.sources.listHeadersByProject(f.project.id)[0]).not.toHaveProperty('payload')
    expect(first.snapshot.serialization).not.toContain(source.payload)
    expect(first.executionContract!.contract.task.instruction).toBe('First explicit workspace task')
    expect(f.counts().spawns).toBe(0)
    const a = await f.core.execution.startRun(f.project.id,first.previewId); await f.done(a.runId)
    const second = await prepare('Second task',[source.id],true)
    expect(second.snapshot.serialization).toContain('Globally selected text must stay excluded')
    expect(second.snapshot.serialization).toContain('Actual official structured answer')
    expect(second.continuation).toMatchObject({vendorSessionId:official,previousRunId:a.runId})
    expect(f.counts().spawns).toBe(1)
    const b = await f.core.execution.startRun(f.project.id,second.previewId); await f.done(b.runId)
    expect(f.counts().spawns).toBe(2)
    expect(f.core.execution.agentSessionDetail(f.project.id,f.session.id).runs).toHaveLength(2)
    expect(()=>f.core.execution.workspaceShell(f.project.id,b.terminalSessionId)).toThrow('project')
    await expect(f.core.execution.startRun(f.project.id,second.previewId)).rejects.toThrow()
    expect(f.counts().spawns).toBe(2)
  })
  it('rejects cross-project presentation, unknown selection and agent IDs used as free Shells', async () => {
    const f = await fixture(), other = await f.core.projectService.create({name:'Other',workspacePath:f.root})
    expect(()=>f.core.execution.updatePresentation({projectId:other.id,id:f.session.id,title:'Wrong owner'})).toThrow('project')
    expect(()=>f.core.execution.selectSession(f.project.id,'missing')).toThrow('project')
    expect(()=>f.core.execution.workspaceShell(f.project.id,f.session.id)).toThrow('Shell')
    expect(f.counts().spawns).toBe(0)
  })
  it('creates/views/switches/restores idle metadata without a model, CLI, TerminalSession or PTY', async () => {
    const f = await fixture()
    expect(f.counts()).toEqual({ spawns: 0, detections: 0 })
    expect(f.core.execution.listAgentSessions(f.project.id)).toHaveLength(1)
    expect(f.core.execution.agentSessionDetail(f.project.id, f.session.id).runs).toEqual([])
    expect(f.core.repositories.terminals.listByProject(f.project.id)).toEqual([])
    expect(f.core.terminals.listLive()).toEqual([])
    const claude = await f.core.execution.saveProfile({ projectId: f.project.id, name: 'Claude structural', kind: 'CUSTOM', executorId: 'claude', model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: false })
    const c = await f.core.execution.createAgentSession(f.project.id, claude.id)
    expect(c).toMatchObject({ agentType: 'CLAUDE_CODE', status: 'IDLE', vendorSessionId: null })
    expect(f.counts()).toEqual({ spawns: 0, detections: 0 })
    expect(() => f.core.execution.agentSessionDetail('other-project', c.id)).toThrow('project')
  })
  it('uses exact review bytes, strict schema/hash, scope and drift rejection before any spawn', async () => {
    const f = await fixture(), { handoff, preview } = await f.prepare()
    const contract = preview.executionContract!
    expect(contract.contract.provenance.handoffId).toBe(handoff.handoff.id)
    expect(contract.sha256).toBe(contractHash(contract.contract))
    expect(contract.contract.context.references[0]?.trust).toBe('UNTRUSTED_DATA')
    expect(executionContractSchema.safeParse({ ...contract.contract, version: 2 }).success).toBe(false)
    expect(executionContractSchema.safeParse({ ...contract.contract, hiddenCommands: ['x'] }).success).toBe(false)
    expect(executionContractSchema.safeParse({ ...contract.contract, project: {} }).success).toBe(false)
    expect(contractHash({ a: 1, b: { x: 2, y: 3 } })).toBe(contractHash({ b: { y: 3, x: 2 }, a: 1 }))
    expect(executionContractSchema.safeParse({ ...contract.contract, agent: { ...contract.contract.agent, type: 'SHELL_AGENT' } }).success).toBe(false)
    expect(executionContractSchema.safeParse({ ...contract.contract, agent: { ...contract.contract.agent, configuration: { ...contract.contract.agent.configuration, reasoningMode: 'invented' } } }).success).toBe(false)
    expect(executionContractSchema.safeParse({ ...contract.contract, permissions: { ...contract.contract.permissions, scope: 'GLOBAL' } }).success).toBe(false)
    expect(executionContractSchema.safeParse({ ...contract.contract, permissions: { ...contract.contract.permissions, effectiveSandbox: 'workspace-write' } }).success).toBe(false)
    await expect(f.core.codexRunService.execute({ projectId: f.project.id, terminalSessionId: 'unowned', handoffId: handoff.handoff.id, cwd: f.root, instruction: 'unreviewed', contextSerialization: '' })).rejects.toThrow('ExecutionContract')
    expect(() => f.core.agentSessions.validate({ ...contract, sha256: '0'.repeat(64) }, preview.executionConfig)).toThrow('integrity')
    expect(() => f.core.agentSessions.validate({ ...contract, contract: { ...contract.contract, task: { instruction: 'unreviewed' } } }, preview.executionConfig)).toThrow('integrity')
    f.core.permissionService.saveRule({ capability: 'EXTERNAL_INTEGRATION_ACTION', decision: 'DENY', scope: 'PROJECT', scopeId: f.project.id })
    await expect(f.core.execution.startRun(f.project.id, preview.previewId)).rejects.toThrow()
    expect(f.counts().spawns).toBe(0)
    const second = await f.prepare()
    await f.core.handoffService.markSent(second.handoff.handoff.id); f.allow()
    await expect(f.core.execution.startRun(f.project.id, second.preview.previewId)).rejects.toThrow('Handoff')
    expect(f.counts().spawns).toBe(0)
    const tamper = await f.prepare()
    f.core.database.sqlite.prepare('UPDATE handoff_context_items SET content=? WHERE handoff_id=?').run('corrupted after review', tamper.handoff.handoff.id)
    await expect(f.core.execution.startRun(f.project.id, tamper.preview.previewId)).rejects.toThrow('hash mismatch')
    expect(f.counts().spawns).toBe(0)
    const third = await f.prepare()
    await f.core.execution.saveProfile({ ...f.profile, expectedVersion: f.profile.version, name: 'Edited' })
    await expect(f.core.execution.startRun(f.project.id, third.preview.previewId)).rejects.toThrow('Profile changed')
    expect(f.counts().spawns).toBe(0)
  })
  it('persists two Runs, same vendor UUID, exact contract and real redacted narrative/result/conversation references across restart', async () => {
    const f = await fixture(); f.allow()
    const first = await f.prepare(), handle = await f.core.execution.startRun(f.project.id, first.preview.previewId)
    const a = await f.done(handle.runId)
    expect(a.run).toMatchObject({ agentSessionId: f.session.id, executionContractId: first.preview.executionContract!.contract.id, executionContractSha256: first.preview.executionContract!.sha256, status: 'COMPLETED' })
    expect(a.agentResponse?.text).toContain('Actual official structured answer')
    expect(a.agentResponse?.text).not.toContain('syntheticSensitiveValue')
    expect(a.agentResponse?.text).not.toContain('privateCookie')
    expect(a.agentResponse?.text).not.toContain('stderr')
    expect(a.result?.agentResponseId).toBe(a.agentResponse?.id)
    expect(a.run.metadata['cliUsage']).toMatchObject({ tokens: { input_tokens: 7, output_tokens: 4 }, billing: 'NOT_INFERRED' })
    expect(await readFile(a.run.logPath, 'utf8')).toContain('syntheticSensitiveValue')
    const second = await f.prepare('Second explicitly reviewed instruction')
    expect(second.preview.continuation?.vendorSessionId).toBe(official)
    const next = await f.core.execution.startRun(f.project.id, second.preview.previewId), b = await f.done(next.runId)
    expect(b.run.id).not.toBe(a.run.id)
    expect(b.run.terminalSessionId).not.toBe(a.run.terminalSessionId)
    expect(f.launches[1]).toEqual(expect.arrayContaining(['exec', 'resume', '--json', official]))
    expect(f.core.execution.agentSessionDetail(f.project.id, f.session.id).runs).toHaveLength(2)
    expect(f.core.repositories.agents.session(f.session.id)?.vendorSessionId).toBe(official)
    const timeline = await f.core.conversationNodes.timeline(f.project.id, f.node.id)
    expect(timeline.sources).toHaveLength(2)
    expect(timeline.sources.every(source => !source.selected && source.metadata['agentResponseId'])).toBe(true)
    expect((await f.core.sources.compile(f.project.id)).selections).toEqual([])
    await f.core.stop(); cores.splice(cores.indexOf(f.core), 1)
    const restored = createCoreApplication({ databasePath: join(f.root, 'nodus.sqlite'), artifactsRoot: join(f.root, 'artifacts') }); restored.start(); cores.push(restored)
    expect(restored.execution.agentSessionDetail(f.project.id, f.session.id).runs).toHaveLength(2)
    expect(restored.execution.runDetail(f.project.id, b.run.id)?.agentResponse?.id).toBe(b.agentResponse?.id)
    expect(restored.repositories.agents.session(f.session.id)).toMatchObject({ status: 'COMPLETED', vendorSessionId: official, activeRunId: null, reservationId: null })
    expect(restored.terminals.listLive()).toEqual([])
  })
  it('reserves once, stops only the active owned Run, finalizes a failure and leaves the logical session reusable', async () => {
    const f = await fixture(); f.allow(); f.mode('WAIT')
    f.core.permissionService.saveRule({ capability: 'PROCESS_TERMINATE', decision: 'ALLOW', scope: 'PROJECT', scopeId: f.project.id })
    const first = await f.prepare()
    const results = await Promise.allSettled([f.core.execution.startRun(f.project.id, first.preview.previewId), f.core.execution.startRun(f.project.id, first.preview.previewId)])
    expect(results.filter(value => value.status === 'fulfilled')).toHaveLength(1)
    const handle = (results.find(value => value.status === 'fulfilled') as PromiseFulfilledResult<{ runId: string; terminalSessionId: string }>).value
    await expect.poll(() => f.core.repositories.runs.get(handle.runId)?.metadata['vendorSession']).toBeTruthy()
    await f.core.environmentService.stop(f.project.id, handle.terminalSessionId)
    const a = await f.done(handle.runId)
    expect(a.run.status).toBe('INTERRUPTED')
    expect(f.core.repositories.agents.session(f.session.id)?.status).toBe('INTERRUPTED')
    f.mode('FAIL'); const second = await f.prepare('Explicit failure fixture')
    const next = await f.core.execution.startRun(f.project.id, second.preview.previewId), b = await f.done(next.runId)
    expect(b.run.status).toBe('FAILED'); expect(b.agentResponse?.partial).toBe(true)
    expect(f.core.terminals.listLive()).toEqual([])
  })
  it('requires a fresh explicit review to retry a failed attempt without inventing a vendor thread', async () => {
    const f = await fixture(); f.allow(); f.mode('PRE_FAIL')
    const first = await f.prepare(), handle = await f.core.execution.startRun(f.project.id, first.preview.previewId)
    expect((await f.done(handle.runId)).run.status).toBe('FAILED')
    expect(f.core.repositories.agents.session(f.session.id)?.vendorSessionId).toBe(null)
    expect(f.counts().spawns).toBe(0)
    f.mode('SUCCESS'); const second = await f.prepare('Explicit reviewed retry without official history')
    expect(second.preview.continuation).toBe(null)
    expect(second.preview.agentSessionId).toBe(f.session.id)
    const next = await f.core.execution.startRun(f.project.id, second.preview.previewId)
    expect((await f.done(next.runId)).run.status).toBe('COMPLETED')
    expect(f.core.execution.agentSessionDetail(f.project.id, f.session.id).runs).toHaveLength(2)
    expect(f.launches[0]).not.toContain('resume')
  })
  it('blocks cross-project profiles, unsupported Shell sessions and agent auto-advance, redacts sensitive context consistently', async () => {
    const f = await fixture()
    const other = await f.core.projectService.create({ name: 'Other', workspacePath: f.root })
    await expect(f.core.execution.createAgentSession(other.id, f.profile.id)).rejects.toThrow('scope')
    const shell = (await f.core.execution.listProfiles(f.project.id)).find(item => item.executorId === 'shell')!
    await expect(f.core.execution.createAgentSession(f.project.id, shell.id)).rejects.toThrow()
    expect(() => f.core.execution.configureNote(f.project.id, 'unknown', true, f.profile.id, 'ON_SUCCESS')).toThrow()
    const secret = 'access_token=syntheticSecret refresh_token=syntheticRefresh oauth_code=syntheticCode\nCookie: a=private; b=private\napi_key=syntheticKey'
    const redacted = redactContextContent(secret)
    expect(redacted.content).not.toMatch(/synthetic|private/u)
    expect(redactContextContent(redacted.content).content).toBe(redacted.content)
    const jsonSecret = redactContextContent('{"access_token":"syntheticJSONToken","cookie":"syntheticJSONCookie"} OPENAI_API_KEY=syntheticEnvironmentValue https://example.com/callback?code=syntheticOAuthCode')
    expect(jsonSecret.content).not.toContain('synthetic')
    expect(redactContextContent(jsonSecret.content).content).toBe(jsonSecret.content)
    expect(JSON.parse(redactContextContent('{"access_token":"syntheticToken","title":"keep"}').content)).toEqual({ access_token: '[REDACTED]', title: 'keep' })
    const metadata = redactMetadataValue({ cookie: 'syntheticCookie', oauth_code: 'syntheticCode', env: { OPENAI_API_KEY: 'syntheticEnv' } })
    expect(JSON.stringify(metadata.value)).not.toContain('synthetic')
    expect(redactMetadataValue(metadata.value).value).toEqual(metadata.value)
  })
})

it('rechecks an external actor guard before dispatch and never spawns when that guard rejects',async()=>{
 const f=await fixture();f.allow();const prepared=await f.prepare();let checked=0;
 const handle=await f.core.execution.startRun(f.project.id,prepared.preview.previewId,()=>{checked++;throw Error('MCP access revoked')}).catch(()=>null);
 if(handle)await f.done(handle.runId);
 expect(checked).toBe(1);expect(f.counts().spawns).toBe(0);
})
it('attributes a reviewed external task to its actor without replacing the existing execution contract checks',async()=>{
 const f=await fixture();f.allow();const prepared=await f.prepare(),actor='mcp:10000000-0000-4000-8000-000000000099';
 const handle=await f.core.execution.startRun(f.project.id,prepared.preview.previewId,run=>{f.core.repositories.runs.updateMetadata(run.id,{mcpActorId:actor},new Date().toISOString())});
 const result=await f.done(handle.runId);expect(result.run.metadata['mcpActorId']).toBe(actor);expect(result.run.status).toBe('COMPLETED');expect(f.counts().spawns).toBe(1);
})

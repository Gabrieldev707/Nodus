import { randomUUID } from 'node:crypto'
import { afterEach, describe, expect, it } from 'vitest'
import { createCoreApplication } from './application.js'
import { conversationOrigin } from './conversation-continuity.js'

const cores: ReturnType<typeof createCoreApplication>[] = []
afterEach(async()=>{for(const core of cores.splice(0))await core.stop()})
describe('durable conversation continuity boundary',()=>{
 it('rejects provenance cycles and cross-project chains',()=>{
  const base = {projectId:'one',source:{kind:'HANDOFF',id:'b'}}
  const get = (id:string)=>({id,...base,source:{kind:'HANDOFF',id:id==='a'?'b':'a'}}) as never
  expect(conversationOrigin('one','a',get)).toBe(null)
  expect(conversationOrigin('two','a',get)).toBe(null)
 })
 it('reconciles actual nested Handoff results once, isolates conversations and leaves context unselected',async()=>{
  const core = createCoreApplication({databasePath:':memory:'});core.start();cores.push(core)
  const project=await core.projectService.create({name:'Continuity',workspacePath:process.cwd()})
  const node=await core.canvasService.createNode({projectId:project.id,type:'CONVERSATION',position:{x:0,y:0},size:{width:480,height:380}})
  const other=await core.canvasService.createNode({projectId:project.id,type:'CONVERSATION',position:{x:500,y:0},size:{width:480,height:380}})
  const proposed=await core.conversationNodes.propose({projectId:project.id,nodeId:node.id,providerId:'manual',instruction:'Explicit request',selectedText:'Local message',sourceIds:[]})
  const dispatched=await core.handoffService.create({projectId:project.id,source:{kind:'HANDOFF',id:proposed.handoff.id},destination:{kind:'SHELL',id:null},instruction:'Explicit request',context:[]})
  const now=new Date().toISOString(),sessionId=randomUUID(),runId=randomUUID()
  core.repositories.terminals.insert({id:sessionId,projectId:project.id,nodeId:null,status:'STOPPED',cwd:process.cwd(),processId:null,logPath:null,createdAt:now,updatedAt:now})
  core.repositories.runs.insert({id:runId,projectId:project.id,terminalSessionId:sessionId,handoffId:dispatched.handoff.id,adapterId:'shell',status:'INTERRUPTED',startedAt:now,completedAt:now,exitCode:null,logPath:'fixture.log',metadata:{},createdAt:now,updatedAt:now})
  core.repositories.results.insert({id:randomUUID(),runId,status:'INTERRUPTED',changedFiles:['partial.ts'],diffArtifact:null,testResults:null,durationMs:10,exitCode:null,sourcesConsulted:[],artifacts:[],createdAt:now})
  const first=await core.conversationNodes.timeline(project.id,node.id),second=await core.conversationNodes.timeline(project.id,node.id)
  expect(first.runs.map(detail=>detail.run.id)).toEqual([runId]);expect(second.sources.map(source=>source.id)).toEqual(first.sources.map(source=>source.id))
  expect(first.sources[0]?.selected).toBe(false);expect(first.sources[0]?.metadata['handoffId']).toBe(dispatched.handoff.id)
  expect(first.sources[0]?.payload).toContain('partial.ts');expect(first.sources[0]?.payload).toContain('Tests: Not observed')
  expect((await core.conversationNodes.timeline(project.id,other.id)).runs).toEqual([])
  expect((await core.sources.compile(project.id)).selections).toEqual([])
  await expect(core.conversationNodes.timeline(randomUUID(),node.id)).rejects.toThrow('project')
  expect(core.terminals.listLive()).toHaveLength(0)
 })
})

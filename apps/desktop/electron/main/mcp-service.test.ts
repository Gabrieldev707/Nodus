import {EventEmitter} from 'node:events'
import type {CliProcess} from '@nodus/terminal-runtime'
import {afterEach,expect,it,vi} from 'vitest'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {randomUUID,createHmac} from 'node:crypto'
import {createConnection} from 'node:net'
import {createCoreApplication} from '@nodus/core'
import {NodusMcpService} from './mcp-service.js'
import {dpapi,protectMcpDirectory} from './mcp-protection.js'

const disposers:(()=>Promise<unknown>)[]=[]
afterEach(async()=>{for(const cleanup of disposers.splice(0).reverse())await cleanup()})
async function fixture(beforeMutation:()=>Promise<()=>void>=async()=>()=>undefined,spawn?:()=>CliProcess){
 const root=await mkdtemp(join(tmpdir(),'nodus-mcp-')),home=join(root,'mcp')
 const core=createCoreApplication({databasePath:join(root,'data.sqlite'),artifactsRoot:join(root,'artifacts'),codex:{detect:async()=>({version:'fixture'}),resolveLaunch:async()=>({file:'fixture-codex',argsPrefix:[]}),processFactory:{spawn:()=>{if(spawn)return spawn();throw Error('Unexpected CLI dispatch')}}}});core.start()
 const first=await core.projectService.create({name:'Allowed',workspacePath:root}),other=await core.projectService.create({name:'Private',workspacePath:root})
 const protect=async(mode:'protect'|'unprotect',bytes:Buffer)=>mode==='protect'?Buffer.concat([Buffer.from('sealed:'),bytes]):bytes.subarray(7)
 const service=new NodusMcpService({core,home,nodeExecutable:process.execPath,helperScript:process.execPath,changed:()=>undefined,beforeMutation,afterMutation:()=>undefined,protect,secureDirectory:async()=>undefined})
 await service.initialize();await service.enable(true)
 const c=await service.save({name:'Fixture AI',client:'CLAUDE_CODE',projectIds:[first.id],access:'READ'})
 disposers.push(async()=>{await service.close();await core.stop();await rm(root,{recursive:true,force:true})})
 return {root,home,core,service,c,first,other,protect}
}
async function client(home:string,id:string,wrong=false){
 const descriptor=JSON.parse(await readFile(join(home,'endpoint.json'),'utf8')),token=(await readFile(join(home,'credentials',id+'.bin'))).subarray(7),socket=createConnection(descriptor.path);socket.setEncoding('utf8')
 const pending=new Map<string,{resolve:(v:unknown)=>void;reject:(e:Error)=>void}>();let buffer='',readyResolve!:()=>void,readyReject!:(e:Error)=>void
 const ready=new Promise<void>((resolve,reject)=>{readyResolve=resolve;readyReject=reject})
 const timer=setTimeout(()=>{socket.destroy();readyReject(Error('Timeout'))},5000)
 socket.on('data',(chunk:string)=>{buffer+=chunk;let end:number;while((end=buffer.indexOf('\n'))>=0){const v=JSON.parse(buffer.slice(0,end));buffer=buffer.slice(end+1);if(v.type==='challenge'){socket.write(JSON.stringify({type:'authenticate',connectionId:id,clientNonce:'a'.repeat(64),proof:createHmac('sha256',wrong?Buffer.alloc(32):token).update('client:'+v.nonce+':'+ 'a'.repeat(64)).digest('hex')})+'\n')}else if(v.type==='authenticated'){clearTimeout(timer);readyResolve()}else{const p=pending.get(v.id);pending.delete(v.id);if(p){if(v.error)p.reject(Error(v.error.code));else p.resolve(v.result)}}}})
 socket.on('error',()=>readyReject(Error('Connection rejected')));socket.on('close',()=>{clearTimeout(timer);readyReject(Error('Connection rejected'));for(const p of pending.values())p.reject(Error('Connection closed'));pending.clear()})
 await ready;disposers.push(async()=>{socket.destroy()})
 const rpc=(method:string,params?:unknown)=>new Promise<unknown>((resolve,reject)=>{const requestId=randomUUID();pending.set(requestId,{resolve,reject});socket.write(JSON.stringify({id:requestId,method,...(params?{params}:{})})+'\n')})
 return {socket,call:(name:string,args:Record<string,unknown>={})=>rpc('tools/call',{name,arguments:args}),list:()=>rpc('tools/list')}
}
it('exposes only granted projects and read tools; copying configuration does not mark the connection connected',async()=>{
 const f=await fixture();expect(f.service.snapshot().connections[0]?.connected).toBe(false)
 const config=f.service.configuration(f.c.id);expect(config.command).toContain('--scope project');expect(config.command).toContain(f.c.id);expect(config.command).not.toContain('sealed:')
 const a=await client(f.home,f.c.id);expect(await a.call('nodus_list_projects')).toEqual([{id:f.first.id,name:'Allowed'}]);await expect(a.call('nodus_get_canvas',{projectId:f.other.id})).rejects.toThrow('MCP_SCOPE_DENIED')
 expect(JSON.stringify(await a.list())).not.toContain('nodus_update_note');await expect(a.call('nodus_update_note',{projectId:f.first.id,nodeId:randomUUID(),requestId:randomUUID(),expectedVersion:null,markdown:'bad'})).rejects.toThrow('MCP_ACCESS_DENIED')
 expect(f.core.repositories.runs.listByProject(f.first.id)).toHaveLength(0);expect(f.service.snapshot().connections[0]?.connected).toBe(true)
})
it('rejects an invalid credential and cannot resolve permissions or impersonate another actor through arbitrary tools',async()=>{
 const f=await fixture();await expect(client(f.home,f.c.id,true)).rejects.toThrow('rejected');const a=await client(f.home,f.c.id);await expect(a.call('permissions.resolve',{allow:true})).rejects.toThrow('MCP_TOOL_UNAVAILABLE');await expect(a.call('nodus_get_status',{actorId:'human'})).rejects.toThrow('MCP_INVALID_INPUT');expect(f.service.snapshot().connections[0]?.actorId).toBe('mcp:'+f.c.id)
})
it('exposes paginated workflow methods without advancing steps or reading another project',async()=>{
 const f=await fixture(),a=await client(f.home,f.c.id)
 const draft=f.core.library.propose({projectId:f.first.id,blueprintId:'arch_layer_review',blueprintVersion:2,answers:{idea:'Review dependency evidence',region:'',goal:'REVIEW',research:false,locale:'en',acknowledgedMissing:[]}})
 const {path}=f.core.library.apply(f.first.id,draft.id)
 const listed=await a.call('nodus_list_flows',{projectId:f.first.id,limit:1}) as {total:number;hasMore:boolean;flows:{id:string;nodeCount:number}[]}
 expect(listed).toMatchObject({total:1,hasMore:false,flows:[{id:path.id,nodeCount:8}]})
 expect(await a.call('nodus_list_flows',{projectId:f.first.id,offset:1,limit:1})).toMatchObject({flows:[],hasMore:false})
 const flow=await a.call('nodus_get_flow',{projectId:f.first.id,pathId:path.id}) as {steps:{method:unknown;status:string}[]}
 expect(flow.steps).toHaveLength(8);expect(flow.steps.every(step=>step.method&&step.status==='PENDING')).toBe(true)
 await expect(a.call('nodus_get_flow',{projectId:f.other.id,pathId:path.id})).rejects.toThrow('MCP_SCOPE_DENIED')
 await expect(a.call('nodus_get_flow',{projectId:f.first.id,pathId:randomUUID()})).rejects.toThrow('MCP_SCOPE_DENIED')
 expect(f.core.repositories.runs.listByProject(f.first.id)).toHaveLength(0)
})
it('preserves Unicode, CAS and idempotency; records the connection actor and blocks foreign note ownership',async()=>{
 const f=await fixture();const connection=await f.service.save({id:f.c.id,name:f.c.name,client:f.c.client,projectIds:f.c.projectIds,access:'ORGANIZE'});const a=await client(f.home,connection.id),doc=f.core.canvasStructure.snapshot(f.first.id),nodeId=randomUUID(),requestId=randomUUID()
 const patch={projectId:f.first.id,requestId,expectedVersion:doc.version,nodes:[{id:nodeId,type:'NOTE',position:{x:20,y:30},size:{width:400,height:300},frameId:null}]}
 const first=await a.call('nodus_apply_canvas_patch',patch);expect(await a.call('nodus_apply_canvas_patch',patch)).toEqual(first);expect(f.core.canvasStructure.snapshot(f.first.id).structure.nodes).toHaveLength(1)
 const note={projectId:f.first.id,nodeId,requestId:randomUUID(),expectedVersion:null,markdown:'Olá, ação da IA 😀'}
 expect(await a.call('nodus_update_note',note)).toMatchObject({markdown:note.markdown,version:1});expect(await a.call('nodus_update_note',note)).toMatchObject({version:1})
 await expect(a.call('nodus_update_note',{...note,requestId:randomUUID(),markdown:'stale'})).rejects.toThrow('MCP_VERSION_CONFLICT')
 expect(f.core.contextSurfaces.getNote(f.first.id,nodeId)?.markdown).toBe(note.markdown)
 await expect(a.call('nodus_read_note',{projectId:f.first.id,nodeId:(await f.core.canvasService.createNode({projectId:f.other.id,type:'NOTE',position:{x:0,y:0},size:{width:400,height:300}})).id})).rejects.toThrow()
 expect(f.service.snapshot().activity.filter(e=>e.tool==='nodus_update_note'&&e.status==='COMPLETED')).toHaveLength(1)
 expect(f.service.snapshot().activity.find(e=>e.tool==='nodus_apply_canvas_patch')?.entityIds).toContain(nodeId)
 expect(f.service.snapshot().activity.every(e=>e.actorId===f.c.actorId)).toBe(true)
})
it('validates an entire Canvas patch before persisting anything',async()=>{
 const f=await fixture();await f.service.save({id:f.c.id,name:f.c.name,client:f.c.client,projectIds:f.c.projectIds,access:'ORGANIZE'});const a=await client(f.home,f.c.id),doc=f.core.canvasStructure.snapshot(f.first.id)
 await expect(a.call('nodus_apply_canvas_patch',{projectId:f.first.id,requestId:randomUUID(),expectedVersion:doc.version,nodes:[{id:randomUUID(),type:'NOTE',position:{x:0,y:0},size:{width:400,height:300},frameId:null},{id:randomUUID(),type:'NOTE',position:{x:0,y:0},size:{width:1,height:1},frameId:null}]})).rejects.toThrow('MCP_INVALID_INPUT')
 expect(f.core.canvasStructure.snapshot(f.first.id)).toEqual(doc)
})
it('waits for the editor flush and rechecks access after it, so pausing while waiting cannot apply a mutation',async()=>{
 let unblock!:()=>void;const gate=new Promise<void>(r=>{unblock=r}),flush=vi.fn(async()=>{await gate;return()=>undefined})
 const f=await fixture(flush);await f.service.save({id:f.c.id,name:f.c.name,client:f.c.client,projectIds:f.c.projectIds,access:'ORGANIZE'});const a=await client(f.home,f.c.id),doc=f.core.canvasStructure.snapshot(f.first.id)
 const task=a.call('nodus_apply_canvas_patch',{projectId:f.first.id,requestId:randomUUID(),expectedVersion:doc.version,nodes:[{id:randomUUID(),type:'NOTE',position:{x:0,y:0},size:{width:400,height:300},frameId:null}]}).catch(e=>e)
 await expect.poll(()=>flush.mock.calls.length).toBe(1);expect(f.core.canvasStructure.snapshot(f.first.id)).toEqual(doc);f.service.transition(f.c.id,'PAUSED');unblock();await task;await new Promise(r=>setTimeout(r,20));expect(f.core.canvasStructure.snapshot(f.first.id)).toEqual(doc)
})
it('prepares an agent without dispatch, and execution requires local review with a fresh grant',async()=>{
 const f=await fixture();await f.service.save({id:f.c.id,name:f.c.name,client:f.c.client,projectIds:f.c.projectIds,access:'EXECUTE'});const profile=(await f.core.execution.listProfiles(f.first.id)).find(p=>p.executorId==='codex')!,node=await f.core.canvasService.createNode({projectId:f.first.id,type:'TERMINAL',position:{x:0,y:0},size:{width:720,height:560}}),a=await client(f.home,f.c.id)
 await a.call('nodus_bind_agent',{projectId:f.first.id,requestId:randomUUID(),nodeId:node.id,profileId:profile.id});const session=f.core.execution.listAgentSessions(f.first.id)[0]!
 const prepared=await a.call('nodus_prepare_agent_task',{projectId:f.first.id,requestId:randomUUID(),sessionId:session.id,instruction:'Inspect explicit context only',sourceIds:[]}) as {id:string}
 expect(f.core.repositories.runs.listByProject(f.first.id)).toHaveLength(0)
 await a.call('nodus_request_task_execution',{projectId:f.first.id,requestId:randomUUID(),taskId:prepared.id});expect(f.service.snapshot().tasks).toHaveLength(1);expect(f.core.repositories.runs.listByProject(f.first.id)).toHaveLength(0)
 await f.service.reviewTask(prepared.id,false);expect(await a.call('nodus_get_task',{projectId:f.first.id,taskId:prepared.id})).toMatchObject({task:{state:'DENIED'}});expect(f.core.repositories.runs.listByProject(f.first.id)).toHaveLength(0)
})
it('revocation closes active connections, prevents reconnect, and leaves existing project content intact',async()=>{
 const f=await fixture(),a=await client(f.home,f.c.id);await a.call('nodus_get_canvas',{projectId:f.first.id});f.service.transition(f.c.id,'REVOKED');await expect.poll(()=>a.socket.destroyed).toBe(true);await expect(client(f.home,f.c.id)).rejects.toThrow();expect(f.core.repositories.projects.get(f.first.id)?.name).toBe('Allowed');expect(()=>f.service.transition(f.c.id,'ACTIVE')).toThrow('MCP_CONNECTION_UNAVAILABLE')
})
it.skipIf(process.platform!=='win32')('roundtrips a real Windows DPAPI credential under an owned private directory',async()=>{const root=await mkdtemp(join(tmpdir(),'nodus-mcp-dpapi-'));disposers.push(()=>rm(root,{recursive:true,force:true}));await protectMcpDirectory(root);const data=Buffer.from(randomUUID()),sealed=await dpapi('protect',data);expect(sealed.equals(data)).toBe(false);expect(await dpapi('unprotect',sealed)).toEqual(data)},30000)

it('connects only owned nodes with idempotency and never sends a handoff or executes',async()=>{
 const f=await fixture();await f.service.save({id:f.c.id,name:f.c.name,client:f.c.client,projectIds:f.c.projectIds,access:'ORGANIZE'});const a=await client(f.home,f.c.id),create=(projectId:string)=>f.core.canvasService.createNode({projectId,type:'NOTE',position:{x:0,y:0},size:{width:400,height:300}}),one=await create(f.first.id),two=await create(f.first.id),other=await create(f.other.id),args={projectId:f.first.id,requestId:randomUUID(),sourceNodeId:one.id,targetNodeId:two.id};
 const edge=await a.call('nodus_connect_nodes',args);expect(await a.call('nodus_connect_nodes',args)).toEqual(edge);expect(f.core.canvasService.snapshot(f.first.id).connections).toHaveLength(1);await expect(a.call('nodus_connect_nodes',{...args,requestId:randomUUID(),targetNodeId:other.id})).rejects.toThrow();expect(f.core.repositories.runs.listByProject(f.first.id)).toHaveLength(0);await expect(a.call('nodus_get_run_result',{projectId:f.first.id,taskId:randomUUID()})).rejects.toThrow('MCP_TASK_UNAVAILABLE')
})

class TestMcpProcess extends EventEmitter implements CliProcess {
 pid=1234
 onOutput(listener:(data:string,stream?:'stdout'|'stderr')=>void){this.on('output',listener);return{dispose:()=>this.off('output',listener)}}
 onExit(listener:(event:{exitCode:number|null;signal:string|null})=>void){this.on('exit',listener);return{dispose:()=>this.off('exit',listener)}}
 interrupt(){this.terminate()} terminate(){this.emit('exit',{exitCode:1,signal:null})}
}
async function preparedForReview(f:Awaited<ReturnType<typeof fixture>>){
 await f.service.save({id:f.c.id,name:f.c.name,client:f.c.client,projectIds:f.c.projectIds,access:'EXECUTE'});const a=await client(f.home,f.c.id),profile=(await f.core.execution.listProfiles(f.first.id)).find(p=>p.executorId==='codex')!,node=await f.core.canvasService.createNode({projectId:f.first.id,type:'TERMINAL',position:{x:0,y:0},size:{width:720,height:560}});await a.call('nodus_bind_agent',{projectId:f.first.id,requestId:randomUUID(),nodeId:node.id,profileId:profile.id});const session=f.core.execution.listAgentSessions(f.first.id)[0]!,task=await a.call('nodus_prepare_agent_task',{projectId:f.first.id,requestId:randomUUID(),sessionId:session.id,instruction:'Owned fixture task',sourceIds:[]}) as{id:string};await a.call('nodus_request_task_execution',{projectId:f.first.id,requestId:randomUUID(),taskId:task.id});return{a,task,session}
}
it('attributes a locally approved task and exposes only its bounded redacted result to the owning connection',async()=>{
 let spawns=0;const f=await fixture(undefined,()=>{spawns++;const child=new TestMcpProcess();setTimeout(()=>{child.emit('output','{"type":"thread.started","thread_id":"10000000-0000-4000-8000-000000000010"}\n','stdout');child.emit('output','{"type":"item.completed","item":{"id":"answer","type":"agent_message","text":"Fixture finished. access_token=syntheticPrivateValue"}}\n','stdout');child.emit('output','{"type":"turn.completed","usage":{"input_tokens":1,"output_tokens":1}}\n','stdout');child.emit('exit',{exitCode:0,signal:null})},10);return child}),{a,task}=await preparedForReview(f);
 f.core.permissionService.saveRule({capability:'EXTERNAL_INTEGRATION_ACTION',decision:'ALLOW',scope:'PROJECT',scopeId:f.first.id});await f.service.reviewTask(task.id,true);await expect.poll(()=>f.core.repositories.runs.listByProject(f.first.id)[0]?.status).toBe('COMPLETED');expect(spawns).toBe(1);const run=f.core.repositories.runs.listByProject(f.first.id)[0]!;expect(run.metadata['mcpActorId']).toBe(f.c.actorId);expect(run.metadata['mcpTaskId']).toBe(task.id);const result=await a.call('nodus_get_run_result',{projectId:f.first.id,taskId:task.id,limit:16}) as{available:boolean;content:string};expect(result.available).toBe(true);expect(result.content.length).toBeLessThanOrEqual(16);expect(JSON.stringify(await a.call('nodus_get_run_result',{projectId:f.first.id,taskId:task.id}))).not.toContain('syntheticPrivateValue');const other=await f.service.save({name:'Other actor',client:'OTHER',projectIds:[f.first.id],access:'READ'}),b=await client(f.home,other.id);await expect(b.call('nodus_get_run_result',{projectId:f.first.id,taskId:task.id})).rejects.toThrow('MCP_TASK_UNAVAILABLE')
})
it('rechecks a revoked connection after the existing human permission gate before any dispatch',async()=>{
 let spawns=0;const f=await fixture(undefined,()=>{spawns++;throw Error('Unexpected revoked dispatch')}),{task}=await preparedForReview(f),review=f.service.reviewTask(task.id,true).catch(error=>error);await expect.poll(()=>f.core.permissionService.snapshot(f.first.id).pending.length).toBe(1);const permission=f.core.permissionService.snapshot(f.first.id).pending[0]!;f.service.transition(f.c.id,'REVOKED');await f.core.permissionService.resolve({requestId:permission.id,decision:'ALLOW',persistScope:null});await review;await expect.poll(()=>f.core.repositories.runs.listByProject(f.first.id)[0]?.status,{timeout:5000}).toBe('FAILED');expect(spawns).toBe(0)
})

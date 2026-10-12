// AUDIT ONLY: production core APIs, real PTYs, one optional tiny official Codex task.
// No direct DB mutation, renderer injection, credential access or product change.
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { performance } from 'node:perf_hooks';
const [repo, packageRoot, localRoot, mode = 'local'] = process.argv.slice(2);
if (!repo || !packageRoot || !localRoot) throw Error('Pass repo, packageRoot, localRoot, local|codex');
const modules = packageRoot + '/resources/app/node_modules/@nodus/';
const { createCoreApplication } = await import(pathToFileURL(modules + 'core/dist/index.js'));
const { ContextService } = await import(pathToFileURL(modules + 'orchestration/dist/index.js'));
await fs.mkdir(localRoot, { recursive: true });
const workspace = path.join(localRoot, 'project'); await fs.mkdir(workspace, {recursive:true});
execFileSync('git', ['init', '-q'], {cwd: workspace, windowsHide:true});
const out = {method:'DIRECT_PRODUCTION_CORE_NOT_HEADED_DOGFOOD',mode, events:[], cycles:[], pty:[], tokens:[], restart:null};
const clean = value => JSON.parse(JSON.stringify(value).replaceAll(localRoot.replaceAll('\\','/'),'[AUDIT]').replaceAll(localRoot.replaceAll('/','\\').replaceAll('\\','\\\\'),'[AUDIT]'));
const delay = ms => new Promise(r=>setTimeout(r,ms));
const waitFor = async (f, timeout=30000) => {const start=Date.now();while(!f()){if(Date.now()-start>timeout)throw Error('Bounded wait expired');await delay(100);}return f();};
let core;
const make = () => {core=createCoreApplication({databasePath:path.join(localRoot,'nodus.sqlite'),artifactsRoot:path.join(localRoot,'artifacts'),codex:{sandbox:'read-only'}});core.start();return core;};
const permission = async operation => {
  const pending = operation(); let done=false, error, result;
  pending.then(v=>{done=true;result=v;},e=>{done=true;error=e;});
  const start=Date.now();
  while(!done){
    if(Date.now()-start>45000) throw Error('Permission/dispatch timeout');
    for(const request of core.permissionService.snapshot(project.id).pending){
      out.events.push({type:'EXPLICIT_AUDIT_PERMISSION',capability:request.capability,resource:request.resource});
      await core.permissionService.resolve({requestId:request.id,decision:'ALLOW',persistScope:null});
    }
    await delay(50);
  }
  if(error)throw error;return result;
};
make();
const project=await core.projectService.create({name:'Forensic disposable project',workspacePath:workspace});
const node=await core.canvasService.createNode({projectId:project.id,type:'CONVERSATION',position:{x:0,y:0},size:{width:480,height:380}});
try {
  const before=core.repositories.runs.listByProject(project.id).length;
  const msg=await core.sources.create({projectId:project.id,type:'CONVERSATION_SELECTION',origin:'conversation',locator:{reference:node.id+':audit-message'},metadata:{conversationNodeId:node.id,provider:'manual',associatedProvider:'manual',captureMethod:'LOCAL_USER_MESSAGE',remoteSessionId:null},content:'Audit local user message.',selected:false});
  const timeline=await core.conversationNodes.timeline(project.id,node.id);
  out.send={sourceType:msg.type,selected:msg.selected,visibleMessages:timeline.sources.length,runsDelta:core.repositories.runs.listByProject(project.id).length-before,livePtys:core.terminals.listLive().length,selectedContextItems:(await core.sources.compile(project.id)).selections.length};
  const compiler=new ContextService();
  const variants={none:[],small:['S'.repeat(128)],multiple:['S'.repeat(128),'M'.repeat(512),'T'.repeat(256)],large:['L'.repeat(262144)],previous_result:['NODUS RUN RESULT\nStatus: COMPLETED\nExit code: 0'],long_logs:['LOG\n'.repeat(20000)]};
  for(const count of [1,10,50,100,200])for(const [variant,contents] of Object.entries(variants)){
    const last='Audit message '+String(count).padStart(3,'0')+'. '+'x'.repeat(80);
    const items=[{id:'excerpt',type:'CONVERSATION_SELECTION',ordinal:0,included:true,source:{captureMethod:'EXPLICIT_USER_PASTE'},content:last},...contents.map((content,index)=>({id:'source'+index,type:variant==='previous_result'?'RUN_RESULT':'CONVERSATION_SELECTION',ordinal:index+1,included:true,source:{sourceId:'source'+index,trust:'UNTRUSTED_DATA'},content}))];
    const snapshot=compiler.compile(items),history=compiler.compile(Array.from({length:count},(_,i)=>({...items[0],id:'message'+i,ordinal:i})));
    out.tokens.push({messages:count,variant,method:'SYNTHETIC_CONTROLLED_COMPILER_FIXTURE_NOT_UI',implicitHistory:false,contentBytes:snapshot.metrics.bytes,estimatedContentTokens:snapshot.metrics.estimatedTokens,serializationBytes:Buffer.byteLength(snapshot.serialization),estimatedSerializationTokens:Math.ceil(snapshot.serialization.length/4),explicitAllHistoryTokens:history.metrics.estimatedTokens});
  }
  const dup=compiler.compile([{id:'a',type:'CONVERSATION_SELECTION',ordinal:0,included:true,source:{},content:'D'.repeat(1000)},{id:'b',type:'CONVERSATION_SELECTION',ordinal:1,included:true,source:{},content:'D'.repeat(1000)}]);
  out.duplication={sameContentDistinctIdentityAccepted:dup.items.length===2,avoidableContentBytes:1000,avoidableEstimatedTokens:250};
  try{compiler.compile([{id:'big',type:'CONVERSATION_SELECTION',ordinal:0,included:true,source:{},content:'X'.repeat(10000001)}]);}catch(e){out.limit={rejected:true,message:e.message};}
  for(const count of [0,1,2,5]){
    while(core.terminals.listLive().length<count)core.terminals.spawn({projectId:project.id,cwd:workspace});
    await delay(300);
    const live=core.terminals.listLive();
    out.pty.push({count,sessionCount:live.length,pids:live.map(s=>s.processId),shell:core.terminals.getCapabilities().shell.split(/[\\/]/).at(-1),nodeWorkingSet:process.memoryUsage().rss});
  }
  try{core.terminals.spawn({projectId:project.id,cwd:workspace});}catch(e){out.capacity={sixthRejected:true,error:e.name,limit:e.limit};}
  const first=core.terminals.listLive()[0],stream=core.terminals.outputStream(first.id)[Symbol.asyncIterator]();
  core.terminals.resize(first.id,100,28);
  core.terminals.write(first.id,'echo NODUS_PTY_AUDIT_OK\r\n');
  let text=''; const end=Date.now()+5000;
  while(!text.includes('NODUS_PTY_AUDIT_OK')&&Date.now()<end){const event=await Promise.race([stream.next(),delay(1000).then(()=>null)]);if(event&&!event.done)text+=event.value.data;}
  out.freeShell={arbitrarySafeCommandObserved:text.includes('NODUS_PTY_AUDIT_OK'),cwdMatchesProject:first.cwd===path.resolve(workspace),resizeInvoked:true,sessionIdStable:core.terminals.getSession(first.id).id===first.id};
  core.terminals.interrupt(first.id); await stream.return();
  await core.terminals.shutdown();out.pty.push({count:0,phase:'after_close',sessionCount:core.terminals.listLive().length,nodeWorkingSet:process.memoryUsage().rss});
  const profiles=await core.execution.listProfiles(project.id),shell=profiles.find(p=>p.executorId==='shell');
  let resultSource=null;
  for(let cycle=1;cycle<=3;cycle++){
    const instruction='echo NODUS_FORENSIC_CYCLE_'+cycle;
    const ready=await core.conversationNodes.propose({projectId:project.id,nodeId:node.id,providerId:'manual',instruction,selectedText:instruction,sourceIds:resultSource?[resultSource.id]:[]});
    const preview=await core.execution.previewRun({projectId:project.id,profileId:shell.id,source:{kind:'HANDOFF',id:ready.handoff.id},instruction});
    const started=performance.now();const handle=await permission(()=>core.execution.startRun(project.id,preview.previewId));
    const result=await waitFor(()=>core.repositories.results.getByRun(handle.runId));
    await core.conversationNodes.timeline(project.id,node.id);
    resultSource=await core.execution.addResultToConversation(project.id,handle.runId,node.id);
    const log=await fs.readFile(core.repositories.runs.get(handle.runId).logPath,'utf8');
    out.cycles.push({cycle,executor:'shell',status:result.status,exitCode:result.exitCode,observedMarker:log.includes('NODUS_FORENSIC_CYCLE_'+cycle),durationMs:result.durationMs,wallMs:Math.round(performance.now()-started),contextItems:preview.context.itemCount,estimatedTokens:preview.context.estimatedTokens,resultContainsCommandOutput:resultSource.payload.includes('NODUS_FORENSIC_CYCLE_'+cycle),resultSelected:resultSource.selected});
    await waitFor(()=>core.terminals.listLive().length===0);
  }
  if(mode==='codex'){
    const detected=await core.codex.detectAvailability();out.codexAvailability={available:detected.available,status:detected.status,version:detected.version};
    if(detected.available){
      const profile=profiles.find(p=>p.kind==='REVIEW'&&p.executorId==='codex');
      const instruction='Read the Nodus immutable supporting context file if needed, then respond with exactly NODUS_FORENSIC_CODEX_OK. Do not modify files. Do not access the network or run other commands.';
      const ready=await core.conversationNodes.propose({projectId:project.id,nodeId:node.id,providerId:'manual',instruction,selectedText:'The authorized disposable audit response is NODUS_FORENSIC_CODEX_OK.',sourceIds:[]});
      const preview=await core.execution.previewRun({projectId:project.id,profileId:profile.id,source:{kind:'HANDOFF',id:ready.handoff.id},instruction});
      const handle=await permission(()=>core.execution.startRun(project.id,preview.previewId));
      out.codexActive={terminalPtyCount:core.terminals.listLive().length,terminalMetadataStatus:core.repositories.terminals.get(handle.terminalSessionId)?.status};
      const result=await waitFor(()=>core.repositories.results.getByRun(handle.runId),120000);
      const run=core.repositories.runs.get(handle.runId),log=await fs.readFile(run.logPath,'utf8');
      const records=log.split('\n').flatMap(line=>{try{return[JSON.parse(line)]}catch{return[]}});
      const types=records.map(r=>r.type),usage=records.find(r=>r.type==='turn.completed')?.usage;
      const source=await core.execution.addResultToConversation(project.id,handle.runId,node.id);
      out.codex={status:result.status,exitCode:result.exitCode,durationMs:result.durationMs,responseInRawLog:log.includes('NODUS_FORENSIC_CODEX_OK'),responseInResultSource:source.payload.includes('NODUS_FORENSIC_CODEX_OK'),officialThreadPersisted:Boolean(run.metadata.vendorSession?.id),stdoutEventTypes:types,reportedUsage:usage??null,requestedModel:run.executionConfig?.model??null,requestedEffort:run.executionConfig?.reasoningMode??null,effectiveModel:null,effectiveEffort:null,changedFiles:result.changedFiles};
    }
  }
  const usage=await core.usageService.snapshot();out.usage={runs:usage.runs.map(r=>({total:r.total,executors:r.executors})),activities:usage.activity.map(a=>({kind:a.kind,executor:a.executor,tokens:a.tokens,cost:a.cost})),context:usage.context.map(c=>({prepared:c.prepared,transferred:c.transferred}))};
  const counts=()=>({sources:core.repositories.sources.listByProject(project.id).length,runs:core.repositories.runs.listByProject(project.id).length,results:core.repositories.runs.listByProject(project.id).filter(r=>core.repositories.results.getByRun(r.id)).length});
  const prior=counts();await core.stop();make();await core.conversationNodes.timeline(project.id,node.id);out.restart={before:prior,after:counts(),livePtys:core.terminals.listLive().length,status:'CORE_CLEAN_RESTART_NOT_ELECTRON_UI'};
}catch(e){out.error={name:e.name,message:e.message.replaceAll(localRoot,'[AUDIT]')};process.exitCode=1;}
finally{await core.stop();await fs.writeFile(path.join(localRoot,'RUNTIME.json'),JSON.stringify(clean(out),null,2)+'\n');console.log(JSON.stringify({mode,cycles:out.cycles,status:out.error?'FAILED':'OBSERVED',codex:out.codex??null}));}

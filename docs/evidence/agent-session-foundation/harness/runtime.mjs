import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
const [app,root]=process.argv.slice(2);
await fs.mkdir(root,{recursive:true});const workspace=path.join(root,'workspace');await fs.mkdir(workspace,{recursive:true});
await fs.writeFile(path.join(workspace,'README.md'),'Nodus Agent Session Foundation fixture. No personal data or credentials.\n');
const {createCoreApplication}=await import(pathToFileURL(path.join(app,'node_modules/@nodus/core/dist/index.js')));
const exec=promisify(execFile), snapshots=[], tracked=new Map(), started=Date.now();
const trees=async()=>{const script="Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,Name,WorkingSetSize,CreationDate | ConvertTo-Json -Compress";const probe=exec('powershell.exe',['-NoProfile','-Command',script],{windowsHide:true,maxBuffer:5000000});const observerPid=probe.child?.pid;const {stdout}=await probe;return {rows:JSON.parse(stdout.replace(/^\uFEFF/u,'')),observerPid};};
let core=createCoreApplication({databasePath:path.join(root,'nodus.sqlite'),artifactsRoot:path.join(root,'artifacts')});core.start();
let project=await core.projectService.create({name:'Agent Foundation Qualification',workspacePath:workspace});
const snapshot=async(label)=>{const {rows,observerPid}=await trees(),ids=new Set([process.pid]),observers=new Set(observerPid?[observerPid]:[]);let changed=true;while(changed){changed=false;for(const row of rows){if(ids.has(row.ParentProcessId)&&!ids.has(row.ProcessId)){ids.add(row.ProcessId);changed=true;}if(observers.has(row.ParentProcessId)&&!observers.has(row.ProcessId)){observers.add(row.ProcessId);changed=true;}}}
const family=rows.filter(row=>ids.has(row.ProcessId)&&!observers.has(row.ProcessId));
for(const row of family)if(row.ProcessId!==process.pid)tracked.set(row.ProcessId,row.CreationDate);
const value={label,elapsedMs:Date.now()-started,hostWorkingSetBytes:Number(rows.find(r=>r.ProcessId===process.pid)?.WorkingSetSize??0),hostHeapUsedBytes:process.memoryUsage().heapUsed,descendants:family.filter(r=>r.ProcessId!==process.pid).map(r=>({name:r.Name,workingSetBytes:Number(r.WorkingSetSize)})),livePTYs:core.terminals.listLive().length,activeRuns:core.repositories.runs.listByProject(project.id).filter(r=>['CREATED','STARTING','RUNNING','WAITING_FOR_INPUT'].includes(r.status)).length};snapshots.push(value);await fs.writeFile(path.join(root,'resources.local.json'),JSON.stringify(snapshots,null,2));console.log(label+' children='+value.descendants.length+' ptys='+value.livePTYs);return value;};
const assert=(test,message)=>{if(!test)throw Error(message);};
const wait=async(test,ms=600000)=>{const deadline=Date.now()+ms;while(!test()){if(Date.now()>deadline)throw Error('Wait timeout');await new Promise(r=>setTimeout(r,100));}};
const result={status:'RUNNING',modelCalls:0,summaryModelCalls:0,nativeUI:'BLOCKED_BY_ENVIRONMENT',formalEV14:false,EV16:'NOT_STARTED'};
try{
await snapshot('core-idle');
const terminalNode=await core.canvasService.createNode({projectId:project.id,type:'TERMINAL',position:{x:0,y:0},size:{width:600,height:400}});
await snapshot('shell-surface-created-no-PTY');
const shell=await core.terminalActions.start({projectId:project.id,nodeId:terminalNode.id,cwd:workspace});core.terminals.write(shell.id,'echo NODUS_FOUNDATION_SHELL\r');core.terminals.resize(shell.id,100,25);await snapshot('one-real-PTY');await core.terminalActions.interrupt(shell.id);await core.terminalActions.stop(shell.id);await wait(()=>core.terminals.listLive().length===0,10000);await snapshot('shell-closed');
const profiles=await core.execution.listProfiles(project.id),profile=profiles.find(p=>p.kind==='REVIEW');
const session=await core.execution.createAgentSession(project.id,profile.id);assert(core.terminals.listLive().length===0,'Idle agent PTY');
await snapshot('idle-agent-session');
const conversation=await core.canvasService.createNode({projectId:project.id,type:'CONVERSATION',position:{x:700,y:0},size:{width:480,height:380}});
core.permissionService.saveRule({capability:'EXTERNAL_INTEGRATION_ACTION',decision:'ALLOW',scope:'PROJECT',scopeId:project.id});
const turns=[];for(let i=1;i<=2;i++){
const instruction='This is an explicitly reviewed Nodus foundation qualification, turn '+i+'. Do not access files, tools, network, environment, or credentials. Reply only FOUNDATION_TURN_'+i+'_OK.';
const handoff=await core.conversationNodes.propose({projectId:project.id,nodeId:conversation.id,providerId:'manual',instruction,selectedText:'Safe synthetic qualification excerpt '+i,sourceIds:[]});
const preview=await core.execution.previewRun({projectId:project.id,agentSessionId:session.id,profileId:profile.id,source:{kind:'HANDOFF',id:handoff.handoff.id},instruction});
assert(preview.executionContract.contract.provenance.handoffId===handoff.handoff.id,'Handoff not reused');
const handle=await core.execution.startRun(project.id,preview.previewId);result.modelCalls++;
await wait(()=>core.repositories.terminals.get(handle.terminalSessionId)?.processId || core.repositories.results.getByRun(handle.runId),15000);
await snapshot('active-codex-turn-'+i);
await wait(()=>!core.repositories.agents.session(session.id).reservationId);
const detail=core.execution.runDetail(project.id,handle.runId),run=detail.run;assert(run.status==='COMPLETED','Real Codex Run failed; inspect local log');
assert(detail.agentResponse?.text.includes('FOUNDATION_TURN_'+i+'_OK'),'Missing official narrative');
assert(detail.result.agentResponseId===detail.agentResponse.id,'Result response link missing');
const contractFile=detail.result.artifacts.find(p=>p.endsWith('execution-contract.json'));assert(createHash('sha256').update((await fs.readFile(contractFile,'utf8')).trim()).digest('hex')===preview.executionContract.sha256,'Contract artifact hash differs');
turns.push({runId:run.id,agentSessionId:run.agentSessionId,terminalSessionId:run.terminalSessionId,vendorSessionId:run.metadata.vendorSession?.id,processId:core.repositories.terminals.get(handle.terminalSessionId).processId,continuation:run.metadata.continuation??null,responseId:detail.agentResponse.id,contractHash:run.executionContractSha256,narrativeSource:detail.agentResponse.source,usage:run.metadata.cliUsage??null,exitCode:run.exitCode});
await snapshot('codex-completed-turn-'+i);
}
assert(turns[0].agentSessionId===turns[1].agentSessionId,'AgentSession changed');assert(turns[0].vendorSessionId===turns[1].vendorSessionId,'Official identity changed');assert(turns[1].continuation.vendorSessionId===turns[0].vendorSessionId,'Resume not used');assert(turns[0].terminalSessionId!==turns[1].terminalSessionId,'Run process metadata reused');
const timeline=await core.conversationNodes.timeline(project.id,conversation.id);assert(timeline.sources.length===2&&timeline.sources.every(s=>!s.selected&&s.metadata.agentResponseId),'Conversation link mismatch');
const cp=await core.execution.saveProfile({projectId:project.id,name:'Claude Structural',kind:'CUSTOM',executorId:'claude',model:null,reasoningMode:null,sandboxMode:null,permissionMode:null,isDefault:false});const claude=await core.execution.createAgentSession(project.id,cp.id);
result.claudeType=claude.agentType;const catalog=await core.execution.catalog();result.claudeAvailability=catalog.find(row=>row.capabilities.adapterId==='claude').availability?.status??'UNREPORTED';
await core.stop();core=createCoreApplication({databasePath:path.join(root,'nodus.sqlite'),artifactsRoot:path.join(root,'artifacts')});core.start();
assert(core.execution.agentSessionDetail(project.id,session.id).runs.length===2,'Runs lost after restart');assert(core.repositories.agents.session(session.id).vendorSessionId===turns[0].vendorSessionId,'Vendor identity lost');assert(core.execution.runDetail(project.id,turns[1].runId).agentResponse.id===turns[1].responseId,'Response lost');await snapshot('clean-restart-agent-surface-restored-no-child');
result.turns=turns;result.restart='PASS';result.liveStdin='NO';result.continuationSemantics='OFFICIAL_CODEX_EXEC_RESUME_NEW_PROCESS';
const idleStart=Date.now();for(let i=0;i<21;i++){if(i)await new Promise(r=>setTimeout(r,30000));const snap=await snapshot('idle-10min-'+i);assert(snap.livePTYs===0&&snap.activeRuns===0&&snap.descendants.length===0,'Hidden idle execution');}
result.idleElapsedMs=Date.now()-idleStart;result.idleModelCalls=0;result.idleChildren=0;result.shell='PASS';result.multiRunSameSession='PASS';
await core.stop();let remaining=[];for(let retry=0;retry<5;retry++){const {rows:finalRows}=await trees();remaining=[...tracked].filter(([id,createdAt])=>finalRows.some(row=>row.ProcessId===id&&row.CreationDate===createdAt));if(!remaining.length)break;await new Promise(r=>setTimeout(r,250));}result.trackedChildrenStillAlive=remaining.map(([id])=>id);assert(remaining.length===0,'Observed process identity remains');result.cleanup='PASS';result.status='PASS_CORE_RUNTIME_NATIVE_UI_BLOCKED';
}catch(cause){result.status='FAIL';result.error=cause instanceof Error?cause.message:String(cause);try{await core.stop();}catch{}process.exitCode=1;}
await fs.writeFile(path.join(root,'RUNTIME.local.json'),JSON.stringify(result,null,2));console.log('RUNTIME '+result.status);

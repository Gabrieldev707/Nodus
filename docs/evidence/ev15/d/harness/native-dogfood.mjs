/* global process, Buffer, window, CustomEvent, crypto, document, console */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
const work=process.env.EV15D_WORK_ROOT, runtime=process.env.EV15D_APP;
if(!work || !runtime) throw new Error('Set EV15D_WORK_ROOT and EV15D_APP to fresh isolated validation paths');
const output=process.env.EV15D_EVIDENCE ?? path.join(work,'evidence');
await fs.mkdir(output,{recursive:true});await fs.mkdir(path.join(work,'mixed'),{recursive:true});
await fs.writeFile(path.join(work,'mixed','context-b.txt'),'EV15D_FILE_B: explicitly included workspace file.\n');
await fs.writeFile(path.join(work,'mixed','binary.bin'),Buffer.from([0xff,0,0xfe]));
await fs.writeFile(path.join(work,'mixed','large.txt'),'x'.repeat(2_000_001));
const { _electron:electron }=await import(pathToFileURL(path.join(repo,'apps/desktop/node_modules/playwright/index.mjs')).href);
const env={...process.env,VITE_DEV_SERVER_URL:'',NODUS_CANVAS_FIXTURE:'1',NODUS_SMOKE_TEST:'',PATH:'C:/Program Files/Git/cmd;C:/Users/dluxa/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin;C:/Users/dluxa/AppData/Local/Programs/OpenAI/Codex/bin;'+process.env.PATH};delete env.ELECTRON_RUN_AS_NODE;
let app,page;const checks=[],errors=[],scenarios={};
const record=(name,evidence=true)=>{checks.push({name,status:'PASS',evidence});console.log('PASS '+name)};
const write=async(name,value)=>fs.writeFile(path.join(output,name),JSON.stringify(value,null,2)+'\n');
const processIdentity=processes=>processes.map(p=>({sessionId:p.sessionId,processId:p.processId,state:p.state}));
const capture=async(name)=>{const data=await app.evaluate(async({BrowserWindow})=>Array.from((await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG()));await fs.writeFile(path.join(output,name),Buffer.from(data))};
async function launch(kind,cwd){
 app=await electron.launch({executablePath:path.join(repo,'apps/desktop/node_modules/electron/dist/electron.exe'),args:[runtime,'--user-data-dir='+path.join(work,kind+'-profile')],cwd,env:{...env,NODUS_DATA_PATH:path.join(work,kind+'.sqlite')},timeout:60000});
 page=await app.firstWindow();page.setDefaultTimeout(20000);page.on('pageerror',error=>errors.push(error.message));await page.locator('.canvas-node').first().waitFor();
 const window=await app.browserWindow(page);await window.evaluate(window=>window.setContentSize(1320,920));
 return page.evaluate(async cwd=>(await window.nodus.navigation.snapshot()).projects.find(p=>p.workspacePath.replaceAll('\\','/')===cwd.replaceAll('\\','/')).id,cwd);
}
async function execute(prepared,executor,{resumeRunId=null,name='run',expectedExit=0,stop=false}={}){
 await page.evaluate(detail=>window.dispatchEvent(new CustomEvent('nodus:execute-request',{detail})),{projectId:prepared.projectId,source:{kind:'HANDOFF',id:prepared.handoff.id},instruction:prepared.handoff.instruction,label:'EV15-D explicit '+name});
 const dialog=page.getByRole('dialog',{name:'Execute with...',exact:true});await dialog.waitFor();await dialog.getByRole('button',{name:new RegExp('^'+executor+'\\b')}).click();
 await dialog.getByText('Advanced',{exact:true}).click();await dialog.getByLabel('Run profile').selectOption(prepared.profileId);
 if(resumeRunId){await dialog.getByText('Official Codex continuation',{exact:true}).click();await dialog.getByLabel('Previous Nodus Run for official resume').fill(resumeRunId)}
 const before=await page.evaluate(p=>window.nodus.environment.snapshot(p),prepared.projectId);
 await dialog.getByRole('button',{name:'Preview Handoff',exact:true}).click();await dialog.getByRole('region',{name:'Handoff Preview',exact:true}).waitFor();
 const payload=await dialog.getByRole('region',{name:'Handoff Preview',exact:true}).locator('details').filter({has:page.getByText('Exact compiled payload',{exact:true})}).locator('pre').innerText();
 assert.equal(payload,prepared.snapshot.serialization);assert.equal(createHash('sha256').update(payload).digest('hex'),prepared.snapshot.manifest.serializationSha256);
 assert.deepEqual(processIdentity((await page.evaluate(p=>window.nodus.environment.snapshot(p),prepared.projectId)).processes),processIdentity(before.processes));record(name+': exact preview and no dispatch before explicit Run');
 if(resumeRunId)assert.match(await dialog.innerText(),/Prior history retained by the vendor/);
 await capture(name+'-preview.png');await dialog.getByRole('button',{name:/^Run with /}).click();
 await page.waitForFunction(()=>document.querySelector('.permission-allow') || document.querySelector('.run-workspace') || document.querySelector('[role="dialog"] [role="alert"]'),null,{timeout:30000});
 for(let attempt=0;attempt<4 && await dialog.getByRole('button',{name:'Allow once',exact:true}).count();attempt++){await dialog.getByRole('button',{name:'Allow once',exact:true}).first().click();await page.waitForTimeout(400)}
 await dialog.waitFor({state:'hidden',timeout:30000});const panel=page.getByRole('complementary',{name:'Run workspace',exact:true});await panel.waitFor();
 if(stop){await panel.getByRole('button',{name:'Stop',exact:true}).waitFor();await panel.getByRole('button',{name:'Stop',exact:true}).click()}
 await page.waitForFunction(()=>!!document.querySelector('.run-workspace__primary[data-state="COMPLETED"],.run-workspace__primary[data-state="FAILED"],.run-workspace__primary[data-state="INTERRUPTED"]'),null,{timeout:180000});
 const status=await panel.locator('.run-workspace__primary').getAttribute('data-state');await panel.getByText('Details',{exact:true}).click();
 const runId=await panel.locator('.run-workspace__facts').locator('div').filter({has:page.getByText('Run',{exact:true})}).locator('code').innerText();
 await page.waitForFunction(async({p,r})=>Boolean((await window.nodus.execution.runDetail(p,r))?.result),{p:prepared.projectId,r:runId},{timeout:30000});
 const detail=await page.evaluate(({p,r})=>window.nodus.execution.runDetail(p,r),{p:prepared.projectId,r:runId});
 await write(name+'-result.json',detail);await capture(name+'-result.png');if(expectedExit===0){assert.equal(status,'COMPLETED');assert.equal(detail.result.exitCode,0)}else if(stop){assert.notEqual(status,'COMPLETED')}else{assert.equal(status,'FAILED');assert.equal(detail.result.exitCode,expectedExit)}
 const contextPath=detail.result.artifacts.find(file=>file.endsWith('context.txt'));assert.equal(await fs.readFile(contextPath,'utf8'),payload);record(name+': real '+executor+' Result and exact execution artifact');
 if(expectedExit!==0){await panel.getByRole('button',{name:'Close Run workspace',exact:true}).click();return detail}
 await panel.getByRole('button',{name:'Add Result to Conversation',exact:true}).click();const returned=page.getByRole('dialog',{name:'Add Result to Conversation',exact:true});await returned.getByRole('button',{name:'Add local Result',exact:true}).click();await returned.waitFor({state:'hidden'});
 const resultSource=await page.evaluate(p=>window.nodus.context.listSources(p),prepared.projectId);assert.ok(resultSource.some(source=>source.type==='RUN_RESULT' && source.locator.runId===runId && source.selected===false));record(name+': Result returns locally without automatic context inclusion');
 await page.locator('.canvas-inspector').filter({hasText:'Conversation'}).waitFor();
 const focus=page.getByRole('dialog',{name:/Focus Mode$/});if(await focus.count()){await focus.getByRole('button',{name:'Back to Canvas',exact:true}).click();await focus.waitFor({state:'hidden'})}
 return detail;
}
async function openFocus(type){
 await page.getByRole('button',{name:'Fit Canvas',exact:true}).click();await page.waitForTimeout(600);
 await page.locator(`.canvas-node[data-node-type="${type}"] .canvas-node__header`).first().click({button:'right'});
 await page.getByRole('dialog',{name:'Node actions',exact:true}).getByRole('button',{name:'Enter Focus Mode',exact:true}).click();
}
try{
 if(process.env.EV15D_SCENARIO!=='B'){
 const projectA=await launch('a',repo);
 const a=await page.evaluate(async projectId=>{
  const nodes=(await window.nodus.canvas.snapshot(projectId)).nodes,conversation=nodes.find(n=>n.type==='CONVERSATION'),files=nodes.find(n=>n.type==='FILES');
  const profile=await window.nodus.execution.saveProfile({projectId,name:'EV15-D read-only Codex',kind:'REVIEW',executorId:'codex',model:null,reasoningMode:null,sandboxMode:'read-only',permissionMode:'deny',isDefault:false});
  const source=await window.nodus.context.createSource({projectId,type:'FILE',origin:'workspace',locator:{path:'packages/terminal-runtime/src/execution-adapter.ts'},metadata:{nodeId:files.id},selected:true});await window.nodus.context.setFileSelection({projectId,nodeId:files.id,path:source.locator.path,selected:true});
  await window.nodus.context.createSource({projectId,type:'CONVERSATION_SELECTION',origin:'conversation',locator:{reference:'excluded-a'},content:'EV15D_EXCLUDED_A never sent',selected:true});
  const proposed=await window.nodus.conversation.propose({projectId,nodeId:conversation.id,providerId:'manual',instruction:'Read the immutable Nodus context snapshot. Review the execution-adapter.ts contract, identify the local process session and official vendor UUID distinction, and finish with EV15D_A_PROVENANCE_OK. Do not modify files, run tests, commit, use network tools, or inspect unrelated files. Do not spawn agents.',selectedText:'EV15D_CONVERSATION_A: Review the existing Nodus execution boundary. This explicit manual excerpt and the selected File are the entire newly compiled context.',sourceIds:[source.id]});
  return {projectId,profileId:profile.id,...proposed};
 },projectA);
 assert.equal(a.snapshot.items.length,2);assert.ok(!a.snapshot.serialization.includes('EV15D_EXCLUDED_A'));assert.ok(a.snapshot.manifest.items.some(i=>i.pathOrUrl==='packages/terminal-runtime/src/execution-adapter.ts'));await write('dogfood-a-context.json',a.snapshot);
 const first=await execute(a,'Codex',{name:'dogfood-a'});const vendor=first.run.metadata.vendorSession;assert.equal(vendor.origin,'CLI_THREAD_STARTED');assert.match(vendor.id,/^[a-f0-9-]{36}$/);assert.notEqual(vendor.id,first.run.terminalSessionId);record('Official Codex UUID is persisted separately from local process/Run handles');scenarios.A={projectId:projectA,runId:first.run.id,vendorSessionId:vendor.id};
 await app.close();app=null;await launch('a',repo);
 const persisted=await page.evaluate(({p,r})=>window.nodus.execution.runDetail(p,r),{p:projectA,r:first.run.id});assert.equal(persisted.run.metadata.vendorSession.id,vendor.id);
 const resumed=await page.evaluate(async({p,profileId})=>{const node=(await window.nodus.canvas.snapshot(p)).nodes.find(n=>n.type==='CONVERSATION');const next=await window.nodus.conversation.propose({projectId:p,nodeId:node.id,providerId:'manual',instruction:'Continue the previous read-only contract review. Read only the newly compiled context snapshot. State the earlier distinction in one sentence and finish with EV15D_OFFICIAL_RESUME_OK. Do not modify files, run commands other than reading context, use network tools, or spawn agents.',selectedText:'EV15D_RESUME_NEW_CONTEXT: Explicit second turn after Nodus restart. Preserve prior contract findings.',sourceIds:[]});return {projectId:p,profileId,...next}},{p:projectA,profileId:a.profileId});
 const continued=await execute(resumed,'Codex',{name:'official-resume',resumeRunId:first.run.id});assert.equal(continued.run.metadata.vendorSession.id,vendor.id);assert.equal(continued.run.metadata.continuation.previousRunId,first.run.id);record('Real official Codex resume after Nodus restart reuses the vendor UUID');await app.close();app=null;
 await write('SCENARIO_A.json',{status:'PASS',checks:[...checks],scenarios});
 }
 const mixedPath=path.join(work,'mixed'),projectB=await launch('b',mixedPath);
 const b=await page.evaluate(async projectId=>{
  const nodes=(await window.nodus.canvas.snapshot(projectId)).nodes,conversation=nodes.find(n=>n.type==='CONVERSATION'),files=nodes.find(n=>n.type==='FILES'),noteNode=nodes.find(n=>n.type==='NOTE'),diagramNode=nodes.find(n=>n.type==='DIAGRAM');
  const profile=await window.nodus.execution.saveProfile({projectId,name:'EV15-D Terminal',kind:'CUSTOM',executorId:'shell',model:null,reasoningMode:null,sandboxMode:null,permissionMode:null,isDefault:false});
  const note=await window.nodus.context.saveNote({projectId,nodeId:noteNode.id,markdown:'EV15D_NOTE_B: explicit saved constraints; read selected context only.',expectedVersion:null});
  const diagram=await window.nodus.context.saveDiagram({projectId,nodeId:diagramNode.id,title:'EV15D_DIAGRAM_B',elements:[{id:'input',kind:'CONCEPT',label:'Selected context'},{id:'output',kind:'PROCESS',label:'Explicit Run'}],edges:[{id:'documentation',sourceId:'input',targetId:'output',label:'Documentation relationship, no execution'}],expectedVersion:null});
  const captured=await window.nodus.archive.capture({requestId:crypto.randomUUID(),projectId,title:'EV15-D explicit history',sourceKind:'NODUS_CONVERSATION',content:'EV15D_HISTORY_B: historical immutable decision excerpt.',captureMethod:'EXPLICIT_USER_PASTE',originNodeId:conversation.id,decision:true});if(captured.status!=='CAPTURED')throw new Error('History capture blocked');
  const history=await window.nodus.archive.source({projectId,archiveId:captured.entry.id,range:null});
  const sourceIds=[history.id];for(const input of [{type:'FILE',origin:'workspace',locator:{path:'context-b.txt'}},{type:'NOTE',origin:'note',locator:{noteId:note.id}},{type:'DIAGRAM',origin:'diagram',locator:{diagramId:diagram.id}}]){const source=await window.nodus.context.createSource({projectId,...input,selected:true});sourceIds.push(source.id)}
  await window.nodus.context.setFileSelection({projectId,nodeId:files.id,path:'context-b.txt',selected:true});
  const instruction='node -e "const fs=require(\'fs\'),c=require(\'crypto\'),s=fs.readFileSync(process.env.NODUS_HANDOFF_CONTEXT,\'utf8\'); const markers=[\'EV15D_CONVERSATION_B\',\'EV15D_HISTORY_B\',\'EV15D_FILE_B\',\'EV15D_NOTE_B\',\'EV15D_DIAGRAM_B\'];if(!markers.every(m=>s.includes(m)))process.exit(7);fs.writeFileSync(\'observed-context.json\',JSON.stringify({sha256:c.createHash(\'sha256\').update(s).digest(\'hex\'),markers}));console.log(\'EV15D_MIXED_CONTEXT_OK\');console.error(\'EV15D_STDERR_CAPTURE_OK\')"';
  const proposed=await window.nodus.conversation.propose({projectId,nodeId:conversation.id,providerId:'manual',instruction,selectedText:'EV15D_CONVERSATION_B: Execute only the reviewed command against the five explicitly selected context types.',sourceIds});return {projectId,profileId:profile.id,filesNodeId:files.id,noteNodeId:noteNode.id,diagramNodeId:diagramNode.id,archiveId:captured.entry.id,...proposed};
 },projectB);
 assert.equal(b.snapshot.items.length,5);assert.ok(b.snapshot.manifest.items.some(i=>i.sourceType==='CAPTURED_TRANSCRIPT_SELECTION'));assert.ok(b.snapshot.items.find(i=>i.source.sourceType==='CAPTURED_TRANSCRIPT_SELECTION').source.archiveId===b.archiveId);await write('dogfood-b-context.json',b.snapshot);
 const second=await execute(b,'Terminal',{name:'dogfood-b'});const observed=JSON.parse(await fs.readFile(path.join(mixedPath,'observed-context.json'),'utf8'));assert.equal(observed.sha256,b.snapshot.manifest.serializationSha256);assert.ok((await fs.readFile(second.run.logPath,'utf8')).includes('EV15D_STDERR_CAPTURE_OK'));assert.deepEqual(second.result.changedFiles,['binary.bin','context-b.txt','large.txt','observed-context.json']);scenarios.B={projectId:projectB,runId:second.run.id,observed};record('Mixed context preserves History provenance, exact compiled hash/stdout/stderr, and workspace-scoped Git Result');
 await openFocus('files');const focus=page.getByRole('dialog',{name:/Focus Mode$/});await focus.getByLabel('Open workspace file path').waitFor();
 await focus.getByLabel('Open workspace file path').fill('context-b.txt');await focus.getByRole('button',{name:'Open file',exact:true}).click();await focus.getByRole('region',{name:'Workspace file preview'}).filter({hasText:'EV15D_FILE_B'}).waitFor();
 await focus.getByLabel('Open workspace file path').fill('binary.bin');await focus.getByRole('button',{name:'Open file',exact:true}).click();await focus.getByRole('region',{name:'Workspace file preview'}).filter({hasText:'BINARY'}).waitFor();
 await focus.getByLabel('Open workspace file path').fill('large.txt');await focus.getByRole('button',{name:'Open file',exact:true}).click();await focus.getByRole('region',{name:'Workspace file preview'}).filter({hasText:'TOO_LARGE'}).waitFor();await capture('files-supported-errors.png');record('Native Files text, binary and oversized states are explicit');await focus.getByRole('button',{name:'Back to Canvas',exact:true}).click();
 await app.close();app=null;await launch('b',mixedPath);
 const recovered=await page.evaluate(async b=>({note:await window.nodus.context.getNote(b.projectId,b.noteNodeId),diagram:await window.nodus.context.getDiagram(b.projectId,b.diagramNodeId),sources:await window.nodus.context.listSources(b.projectId),snapshot:await window.nodus.context.handoffSnapshot(b.projectId,b.handoff.id),result:await window.nodus.execution.runDetail(b.projectId,b.runId)}),{...b,runId:second.run.id});
 assert.equal(recovered.snapshot.serialization,b.snapshot.serialization);assert.equal(recovered.result.result.status,'COMPLETED');assert.equal(recovered.note.version,1);assert.equal(recovered.diagram.edges.length,1);assert.ok(recovered.sources.some(s=>s.metadata.archiveId===b.archiveId));record('Restart preserves mixed Sources, Note, Diagram, immutable Handoff and structured Result');
 const beforeEditing=(await page.evaluate(p=>window.nodus.environment.snapshot(p),projectB)).processes;
 await page.evaluate(async p=>{for(const source of await window.nodus.context.listSources(p)){if(source.type==='NOTE'||source.type==='DIAGRAM')await window.nodus.context.setSourceSelected(p,source.id,false)}},projectB);
 await openFocus('note');
 const noteFocus=page.getByRole('dialog',{name:/Focus Mode$/});await noteFocus.getByLabel('Note Markdown').fill('EV15D_NOTE_B: explicit saved constraints; reviewed native edit.');await noteFocus.getByRole('button',{name:'Save note',exact:true}).click();await page.waitForFunction(async p=>(await window.nodus.context.getNote(p,(await window.nodus.canvas.snapshot(p)).nodes.find(n=>n.type==='NOTE').id)).version===2,projectB);
 assert.equal((await page.evaluate(p=>window.nodus.context.listSources(p),projectB)).find(s=>s.type==='NOTE').selected,false);await noteFocus.getByText('Execution settings',{exact:true}).click();await noteFocus.getByRole('button',{name:'Select saved Note as Source',exact:true}).click();await page.waitForFunction(async p=>(await window.nodus.context.listSources(p)).some(s=>s.type==='NOTE'&&s.selected),projectB);
 await capture('note-explicit-source.png');await noteFocus.getByRole('button',{name:'Back to Canvas',exact:true}).click();record('Saving Note does not select context; explicit native Source action does');
 await openFocus('diagram');const diagramFocus=page.getByRole('dialog',{name:/Diagram editor$/});await diagramFocus.getByRole('button',{name:'Save diagram',exact:true}).click();await diagramFocus.getByText(/^Saved locally/).waitFor();assert.equal((await page.evaluate(p=>window.nodus.context.listSources(p),projectB)).find(s=>s.type==='DIAGRAM').selected,false);await diagramFocus.getByRole('button',{name:'Select saved Diagram as Source',exact:true}).click();await diagramFocus.getByLabel('Saved Diagram context').waitFor();await page.waitForFunction(async p=>(await window.nodus.context.listSources(p)).some(s=>s.type==='DIAGRAM'&&s.selected),projectB);await capture('diagram-explicit-source.png');await diagramFocus.getByRole('button',{name:'Back to Canvas',exact:true}).click();assert.deepEqual((await page.evaluate(p=>window.nodus.environment.snapshot(p),projectB)).processes,beforeEditing);record('Diagram export is explicitly selected and relationships do not dispatch execution');
 const failure=await page.evaluate(async({p,profileId})=>{const node=(await window.nodus.canvas.snapshot(p)).nodes.find(n=>n.type==='CONVERSATION');return {projectId:p,profileId,...await window.nodus.conversation.propose({projectId:p,nodeId:node.id,providerId:'manual',instruction:'node -e "console.error(\'EV15D_NONZERO\');process.exit(7)"',selectedText:'EV15D_FAILURE: intentional nonzero exit.',sourceIds:[]})}},{p:projectB,profileId:b.profileId});
 await execute(failure,'Terminal',{name:'terminal-nonzero',expectedExit:7});record('Native nonzero exit 7 persists FAILED Result');
 const cancellation=await page.evaluate(async({p,profileId})=>{const node=(await window.nodus.canvas.snapshot(p)).nodes.find(n=>n.type==='CONVERSATION');return {projectId:p,profileId,...await window.nodus.conversation.propose({projectId:p,nodeId:node.id,providerId:'manual',instruction:'node -e "console.log(\'EV15D_CANCEL_READY\');setInterval(()=>{},1000)"',selectedText:'EV15D_CANCEL: explicitly stop this owned long-running process.',sourceIds:[]})}},{p:projectB,profileId:b.profileId});
 const stopped=await execute(cancellation,'Terminal',{name:'terminal-cancel',expectedExit:null,stop:true});await page.waitForFunction(async({p,s})=>!(await window.nodus.environment.snapshot(p)).processes.some(proc=>proc.sessionId===s&&proc.state==='RUNNING'),{p:projectB,s:stopped.run.terminalSessionId});record('Native Stop terminates the owned Terminal session and persists a failure Result');
 assert.deepEqual(errors,[]);await write('NATIVE_DOGFOOD.json',{status:'PASS',scenarioScope:process.env.EV15D_SCENARIO==='B'?'B':'A_AND_B',checks,scenarios,rendererErrors:errors});
}catch(error){await write('NATIVE_DOGFOOD.json',{status:'FAILED',checks,scenarios,rendererErrors:errors,error:String(error)});await capture('failure.png').catch(()=>{});console.error(error);process.exitCode=1}
finally{await app?.close().catch(()=>{})}

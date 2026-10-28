/* global process, Buffer, window, CustomEvent, document, console */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
const work=process.env.EV15F_WORK_ROOT, runtime=process.env.EV15F_APP;
if(!work || !runtime) throw new Error('Set EV15F_WORK_ROOT and EV15F_APP to fresh isolated validation paths');
const output=process.env.EV15F_EVIDENCE ?? path.join(work,'evidence');
await fs.mkdir(output,{recursive:true});await fs.mkdir(path.join(work,'mixed'),{recursive:true});
await fs.writeFile(path.join(work,'mixed','context-b.txt'),'EV15F_FILE_B: explicitly included workspace file.\n');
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
 await page.evaluate(detail=>window.dispatchEvent(new CustomEvent('nodus:execute-request',{detail})),{projectId:prepared.projectId,source:{kind:'HANDOFF',id:prepared.handoff.id},instruction:prepared.handoff.instruction,label:'EV15-F explicit '+name});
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

try{
 if(process.env.EV15F_SCENARIO!=='B'){
 const projectA=await launch('a',repo);
 const a=await page.evaluate(async projectId=>{
  const nodes=(await window.nodus.canvas.snapshot(projectId)).nodes,conversation=nodes.find(n=>n.type==='CONVERSATION'),files=nodes.find(n=>n.type==='FILES');
  const profile=await window.nodus.execution.saveProfile({projectId,name:'EV15-F read-only Codex',kind:'REVIEW',executorId:'codex',model:null,reasoningMode:null,sandboxMode:'read-only',permissionMode:'deny',isDefault:false});
  const source=await window.nodus.context.createSource({projectId,type:'FILE',origin:'workspace',locator:{path:'packages/terminal-runtime/src/execution-adapter.ts'},metadata:{nodeId:files.id},selected:true});await window.nodus.context.setFileSelection({projectId,nodeId:files.id,path:source.locator.path,selected:true});
  await window.nodus.context.createSource({projectId,type:'CONVERSATION_SELECTION',origin:'conversation',locator:{reference:'excluded-a'},content:'EV15F_EXCLUDED_A never sent',selected:true});
  const proposed=await window.nodus.conversation.propose({projectId,nodeId:conversation.id,providerId:'manual',instruction:'Read the immutable Nodus context snapshot. Review the execution-adapter.ts contract, identify the local process session and official vendor UUID distinction, and finish with EV15F_A_PROVENANCE_OK. Do not modify files, run tests, commit, use network tools, or inspect unrelated files. Do not spawn agents.',selectedText:'EV15F_CONVERSATION_A: Review the existing Nodus execution boundary. This explicit manual excerpt and the selected File are the entire newly compiled context.',sourceIds:[source.id]});
  return {projectId,profileId:profile.id,...proposed};
 },projectA);
 assert.equal(a.snapshot.items.length,2);assert.ok(!a.snapshot.serialization.includes('EV15F_EXCLUDED_A'));assert.ok(a.snapshot.manifest.items.some(i=>i.pathOrUrl==='packages/terminal-runtime/src/execution-adapter.ts'));await write('dogfood-a-context.json',a.snapshot);
 const first=await execute(a,'Codex',{name:'dogfood-a'});const vendor=first.run.metadata.vendorSession;assert.equal(vendor.origin,'CLI_THREAD_STARTED');assert.match(vendor.id,/^[a-f0-9-]{36}$/);assert.notEqual(vendor.id,first.run.terminalSessionId);record('Official Codex UUID is persisted separately from local process/Run handles');scenarios.A={projectId:projectA,runId:first.run.id,vendorSessionId:vendor.id};
 await app.close();app=null;await launch('a',repo);
 const persisted=await page.evaluate(({p,r})=>window.nodus.execution.runDetail(p,r),{p:projectA,r:first.run.id});assert.equal(persisted.run.metadata.vendorSession.id,vendor.id);
 const resumed=await page.evaluate(async({p,profileId})=>{const node=(await window.nodus.canvas.snapshot(p)).nodes.find(n=>n.type==='CONVERSATION');const next=await window.nodus.conversation.propose({projectId:p,nodeId:node.id,providerId:'manual',instruction:'Continue the previous read-only contract review. Read only the newly compiled context snapshot. State the earlier distinction in one sentence and finish with EV15F_OFFICIAL_RESUME_OK. Do not modify files, run commands other than reading context, use network tools, or spawn agents.',selectedText:'EV15F_RESUME_NEW_CONTEXT: Explicit second turn after Nodus restart. Preserve prior contract findings.',sourceIds:[]});return {projectId:p,profileId,...next}},{p:projectA,profileId:a.profileId});
 const continued=await execute(resumed,'Codex',{name:'official-resume',resumeRunId:first.run.id});assert.equal(continued.run.metadata.vendorSession.id,vendor.id);assert.equal(continued.run.metadata.continuation.previousRunId,first.run.id);record('Real official Codex resume after Nodus restart reuses the vendor UUID');await app.close();app=null;
 await write('SCENARIO_A.json',{status:'PASS',checks:[...checks],scenarios});
 }
 assert.deepEqual(errors,[]);await write('CODEX.json',{status:'PASS',checks,scenarios,rendererErrors:errors});
}catch(error){await write('CODEX.json',{status:'FAIL',checks,scenarios,rendererErrors:errors,error:String(error)});console.error(error);process.exitCode=1;}finally{await app?.close().catch(()=>{});}
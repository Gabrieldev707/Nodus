/* global process, console, window, Buffer */
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../../..'),work=process.env.EV15E_WORK_ROOT,runtime=process.env.EV15E_APP;
if(!work||!runtime)throw new Error('Owned completed lifecycle fixture required');
const output=path.join(work,'evidence'),receipt=JSON.parse(await fs.readFile(output+'/NATIVE_LIFECYCLE.json','utf8'));assert.equal(receipt.status,'PASS');
const {_electron:electron}=await import(pathToFileURL(repo+'/apps/desktop/node_modules/playwright/index.mjs').href);
const env={...process.env,NODUS_DATA_PATH:path.join(work,'nodus.sqlite'),VITE_DEV_SERVER_URL:'',NODUS_CANVAS_FIXTURE:'1'};delete env.ELECTRON_RUN_AS_NODE;
let app,page;const checks=[],errors=[];
const record=name=>{checks.push({name,status:'PASS'});console.log('PASS '+name)};
async function launch(){app=await electron.launch({executablePath:repo+'/apps/desktop/node_modules/electron/dist/electron.exe',args:[runtime,'--user-data-dir='+path.join(work,'profile')],cwd:repo,env,timeout:60000});page=await app.firstWindow();page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));await page.locator('.canvas-node').first().waitFor();}
async function open(type){await page.getByRole('button',{name:/unread notifications$/}).click();const center=page.getByRole('dialog',{name:'Notifications',exact:true});await center.locator('.notification-list li').filter({hasText:type}).first().getByRole('button',{name:'Open',exact:true}).click();const panel=page.getByRole('complementary',{name:'Run workspace',exact:true});await panel.waitFor();await panel.locator('.run-workspace__primary[data-state="'+(type==='RUN_FAILED'?'FAILED':'COMPLETED')+'"]').waitFor();return panel;}
try{
 await launch();let panel=await open('RUN_FAILED');assert.equal(await panel.locator('.run-workspace__primary').getAttribute('data-state'),'FAILED');record('Persisted failure notification navigates to the failed Run after restart');await panel.getByRole('button',{name:'Close Run workspace',exact:true}).click();
 panel=await open('RUN_COMPLETED');assert.equal(await panel.locator('.run-workspace__primary').getAttribute('data-state'),'COMPLETED');await panel.getByRole('button',{name:'Add Result to Conversation',exact:true}).click();const returned=page.getByRole('dialog',{name:'Add Result to Conversation',exact:true});await returned.getByLabel('Result Conversation').selectOption(receipt.ids.conversation);await returned.getByRole('button',{name:'Add local Result',exact:true}).click();await returned.waitFor({state:'hidden'});
 const source=(await page.evaluate(p=>window.nodus.context.listSources(p),receipt.projectId)).find(s=>s.type==='RUN_RESULT'&&s.locator.runId===receipt.ids.runId);assert.ok(source);assert.equal(source.selected,false);record('Completed Result returns to the selected local Conversation only through explicit native action');
 await app.close();app=null;await launch();const sources=await page.evaluate(p=>window.nodus.context.listSources(p),receipt.projectId);assert.equal(sources.find(s=>s.id===source.id).selected,false);const old=JSON.parse(await fs.readFile(output+'/immutable-handoff.json','utf8'));const retained=await page.evaluate(({p,h})=>window.nodus.context.handoffSnapshot(p,h),{p:receipt.projectId,h:receipt.ids.handoffId});assert.equal(retained.serialization,old.serialization);record('Explicit Result return survives another restart without context auto-inclusion or old Handoff mutation');
 assert.deepEqual(errors,[]);const png=await app.evaluate(async({BrowserWindow})=>Array.from((await BrowserWindow.getAllWindows()[0].webContents.capturePage()).toPNG()));await fs.writeFile(output+'/result-return-restart.png',Buffer.from(png));await fs.writeFile(output+'/NATIVE_RESULT_NAVIGATION.json',JSON.stringify({status:'PASS',checks,rendererErrors:errors},null,2)+'\n');
}catch(error){await fs.writeFile(output+'/NATIVE_RESULT_NAVIGATION.json',JSON.stringify({status:'FAILED',checks,rendererErrors:errors,error:String(error)},null,2)+'\n');console.error(error);process.exitCode=1;}
finally{await app?.close().catch(()=>{});}

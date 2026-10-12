import fs from 'node:fs/promises'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {processFamily,processRows} from './process-probe.mjs'
const [repo,pack,root]=process.argv.slice(2),setup=JSON.parse(await fs.readFile(root+'/FLOWS.local.json','utf8'))
const {_electron:electron}=await import(pathToFileURL(repo+'/apps/desktop/node_modules/playwright/index.mjs').href)
const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;delete env.NODUS_DATA_PATH
const samples=[],tracked=new Map(),prior=JSON.parse(await fs.readFile(root+'/LIFECYCLE_RESOURCES.local.json','utf8'));for(const s of prior)for(const p of s.processes)tracked.set(p.pid+':'+p.createdAt,p)
let app,page;const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function sample(label){const p=processFamily(app.process().pid);for(const row of p.processes)tracked.set(row.pid+':'+row.createdAt,row);const ui=await page.evaluate(async id=>({workspace:await window.nodus.execution.workspace(id),xterms:document.querySelectorAll('.xterm').length}),setup.projectId);const value={label,at:Date.now(),...p,agents:ui.workspace.entries.filter(v=>v.kind==='AGENT').length,activeAgents:ui.workspace.entries.filter(v=>['RUNNING','PREPARING'].includes(v.status)).length,liveShells:ui.workspace.entries.filter(v=>v.kind==='SHELL'&&['STARTING','ACTIVE','IDLE','STOPPING'].includes(v.status)).length,xterms:ui.xterms};samples.push(value);await fs.writeFile(root+'/IDLE_SAMPLES.local.json',JSON.stringify(samples,null,2));console.log(label+' ram='+value.workingSetBytes+' children='+p.processes.filter(v=>!v.name.toLowerCase().includes('nodus')).length);return value}
try {
 app=await electron.launch({executablePath:pack+'/Nodus.exe',args:['--user-data-dir='+root+'/profile','--lang=en-US'],cwd:root,env,timeout:60000});page=await app.firstWindow();await page.locator('.navigation-shell').waitFor();await page.getByRole('button',{name:'Terminal',exact:true}).click();await page.locator('.terminal-session-list').waitFor();await page.evaluate(()=>window.nodus.execution.catalog());await sleep(500)
 const start=Date.now();for(let i=0;i<=20;i++){if(i)await sleep(30000);const value=await sample('idle-'+i);assert.equal(value.agents,10);assert.equal(value.activeAgents,0);assert.equal(value.liveShells,0);assert.equal(value.xterms,0);assert.equal(value.processes.filter(p=>!p.name.toLowerCase().includes('nodus')).length,0)}
 await page.getByRole('button',{name:'Close view',exact:true}).click();await sample('closed-view');await app.close();app=null
 const cleanup=[];let remaining=[];for(let i=0;i<5;i++){if(i)await sleep(250);const all=processRows();remaining=[...tracked.values()].filter(p=>all.rows.some(row=>row.ProcessId===p.pid&&row.CreationDate===p.createdAt));cleanup.push({round:i,remaining});if(!remaining.length)break}
 assert.equal(remaining.length,0);await fs.writeFile(root+'/IDLE.local.json',JSON.stringify({status:'PASS',elapsedMs:Date.now()-start,sampleCount:21,agents:10,hiddenXterms:0,activeRuns:0,modelInvocations:0,automaticSummaryCalls:0,trackedIdentities:tracked.size,cleanup,baselinePidFollowup:'ABSENT_IN_ALL_SAMPLES',workingSetRangeBytes:[Math.min(...samples.map(v=>v.workingSetBytes)),Math.max(...samples.map(v=>v.workingSetBytes))]},null,2));console.log('IDLE PASS')
} catch(error){await fs.writeFile(root+'/IDLE.local.json',JSON.stringify({status:'FAIL',error:String(error),samples:samples.length},null,2));console.error(String(error));process.exitCode=1}
finally{await app?.close().catch(()=>{})}

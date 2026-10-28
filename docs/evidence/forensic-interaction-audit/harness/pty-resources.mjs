// AUDIT ONLY. Direct production core, not renderer/UI or formal EV14 benchmark.
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
const [packageRoot,root]=process.argv.slice(2);
await fs.mkdir(root,{recursive:true});
const {createCoreApplication}=await import(pathToFileURL(packageRoot+'/resources/app/node_modules/@nodus/core/dist/index.js'));
const core=createCoreApplication({databasePath:path.join(root,'nodus.sqlite'),artifactsRoot:path.join(root,'artifacts')});core.start();
const project=await core.projectService.create({name:'PTY resource audit',workspacePath:root});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const samples=[],allPids=[];
const sample=phase=>{
 const script=`$auditAll=@(Get-CimInstance Win32_Process); $auditIds=[Collections.Generic.HashSet[int]]::new(); [void]$auditIds.Add(${process.pid}); do {$auditAdded=$false;foreach($auditP in $auditAll){if($auditIds.Contains([int]$auditP.ParentProcessId)-and -not $auditIds.Contains([int]$auditP.ProcessId)){[void]$auditIds.Add([int]$auditP.ProcessId);$auditAdded=$true}}}while($auditAdded); @($auditAll|Where-Object{$auditIds.Contains([int]$_.ProcessId)-and $_.Name -ne 'powershell.exe'}|ForEach-Object{$auditP=Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue;if($auditP){[pscustomobject]@{pid=$_.ProcessId;parent=$_.ParentProcessId;name=$_.Name;workingSet=$auditP.WorkingSet64;privateBytes=$auditP.PrivateMemorySize64;handles=$auditP.HandleCount;cpuSeconds=$auditP.CPU}}})|ConvertTo-Json -Compress`;
 const text=execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{encoding:'utf8',windowsHide:true});
 const parsed=JSON.parse(text),rows=Array.isArray(parsed)?parsed:[parsed];
 samples.push({phase,at:new Date().toISOString(),liveSessions:core.terminals.listLive().length,hostNodePid:process.pid,processes:rows,workingSetTotal:rows.reduce((n,r)=>n+r.workingSet,0)});
};
try{
 sample('0');
 for(const count of [1,2,5]){while(core.terminals.listLive().length<count){const s=core.terminals.spawn({projectId:project.id,cwd:root});allPids.push(s.processId);}await delay(1000);sample(String(count));}
 const active=core.terminals.listLive()[0];core.terminals.write(active.id,'echo NODUS_RESOURCE_COMMAND\r\n');await delay(500);sample('active_safe_command');
 await core.terminals.shutdown();await delay(1000);sample('post_close');
 // Repeated create/close checks exercise native ownership cleanup without expensive model calls.
 for(let i=0;i<5;i++){const s=core.terminals.spawn({projectId:project.id,cwd:root});allPids.push(s.processId);await delay(100);core.terminals.terminate(s.id);await delay(300);}
 await core.terminals.shutdown();await delay(1000);sample('post_5_repetitions');
 const liveShellPids=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',`@(${allPids.join(',')})|ForEach-Object{Get-Process -Id $_ -ErrorAction SilentlyContinue}|Select-Object -ExpandProperty Id|ConvertTo-Json -Compress`],{encoding:'utf8',windowsHide:true}).trim()||'[]');
 await fs.writeFile(path.join(root,'PTY_RESOURCES.json'),JSON.stringify({method:'DIRECT_CORE_HOST_SAMPLING_NOT_ELECTRON_UI',samples,createdShellPids:allPids,survivingShellPids:liveShellPids,liveSessions:core.terminals.listLive().length,leakClaim:'NO_SURVIVING_CREATED_SHELL_PIDS_IN_BOUNDED_CHECK_ONLY'},null,2));
 console.log('PTY resource observations complete');
}finally{await core.stop();}

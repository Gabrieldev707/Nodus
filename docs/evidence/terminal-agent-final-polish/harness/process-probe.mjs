import { spawnSync } from 'node:child_process'
const query="$ErrorActionPreference='Stop'; $rows=Get-CimInstance Win32_Process | Select-Object ProcessId,ParentProcessId,Name,WorkingSetSize,@{Name='CreationDate';Expression={if($_.CreationDate){$_.CreationDate.ToUniversalTime().ToString('o')}else{$null}}}; @{observerPid=$PID;rows=@($rows)} | ConvertTo-Json -Depth 5 -Compress"
export function processRows() {
 const result=spawnSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',query],{encoding:'utf8',windowsHide:true,maxBuffer:5000000});if(result.status!==0)throw Error('Process identity probe failed')
 return JSON.parse(result.stdout)
}
export function processFamily(pid) {
 const data=processRows(),owned=new Set([pid]),observer=new Set([data.observerPid]);for(let i=0;i<12;i++)for(const row of data.rows){if(owned.has(row.ParentProcessId))owned.add(row.ProcessId);if(observer.has(row.ParentProcessId))observer.add(row.ProcessId)}
 const allOwned=data.rows.filter(row=>owned.has(row.ProcessId)&&!observer.has(row.ProcessId))
 // Playwright on this Windows host returns the cmd launcher PID. Exclude only
 // that exact automation wrapper; real cmd descendants (Shells) remain owned.
 const wrapper=allOwned.find(row=>row.ProcessId===pid&&row.Name.toLowerCase()==='cmd.exe')
 const family=allOwned.filter(row=>row!==wrapper)
 return {automationLauncher:wrapper?{pid:wrapper.ProcessId,name:wrapper.Name,parent:wrapper.ParentProcessId,createdAt:wrapper.CreationDate}:null,workingSetBytes:family.reduce((n,row)=>n+Number(row.WorkingSetSize),0),processes:family.map(row=>({pid:row.ProcessId,parent:row.ParentProcessId,name:row.Name,createdAt:row.CreationDate,workingSetBytes:Number(row.WorkingSetSize)})),baselinePid4696:data.rows.filter(row=>row.ProcessId===4696).map(row=>({pid:row.ProcessId,name:row.Name,parent:row.ParentProcessId,createdAt:row.CreationDate}))}
}

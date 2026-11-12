import { spawn } from 'node:child_process'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
import { join } from 'node:path'

// Fixed script and stdin-only data: no credential is placed in a command line or log.
/** Windows tools are addressed by absolute System32 path so a same-named program earlier on PATH can never run in their place. */
const systemTool = (...parts: string[]) => join(process.env['SystemRoot'] ?? 'C:\\Windows', 'System32', ...parts)
export const dpapiScript = `Add-Type -AssemblyName System.Security;$r=[Console]::In.ReadToEnd()|ConvertFrom-Json;$b=[Convert]::FromBase64String($r.data);$e=[Text.Encoding]::UTF8.GetBytes('Nodus MCP credential v1');if($r.mode -eq 'protect'){$v=[Security.Cryptography.ProtectedData]::Protect($b,$e,[Security.Cryptography.DataProtectionScope]::CurrentUser)}elseif($r.mode -eq 'unprotect'){$v=[Security.Cryptography.ProtectedData]::Unprotect($b,$e,[Security.Cryptography.DataProtectionScope]::CurrentUser)}else{throw 'Invalid operation'};[Console]::Out.Write([Convert]::ToBase64String($v))`
export async function dpapi(mode:'protect'|'unprotect',data:Buffer):Promise<Buffer> {
  if(process.platform!=='win32')throw Error('MCP_PROTECTED_STORAGE_UNAVAILABLE')
  return new Promise((resolve,reject)=>{
    const child=spawn(systemTool('WindowsPowerShell', 'v1.0', 'powershell.exe'),['-NoLogo','-NoProfile','-NonInteractive','-Command',dpapiScript],{windowsHide:true,stdio:['pipe','pipe','pipe']})
    let output='',bytes=0,settled=false
    const finish=(error?:Error)=>{if(settled)return;settled=true;clearTimeout(timer);if(error)reject(error);else resolve(Buffer.from(output.trim(),'base64'))}
    const timer=setTimeout(()=>{child.kill();finish(Error('MCP_PROTECTED_STORAGE_UNAVAILABLE'))},15000)
    child.stdout.on('data',(chunk:Buffer)=>{bytes+=chunk.length;if(bytes>32768){child.kill();finish(Error('MCP_PROTECTED_STORAGE_UNAVAILABLE'))}else output+=chunk.toString('utf8')})
    child.stderr.resume();child.on('error',()=>finish(Error('MCP_PROTECTED_STORAGE_UNAVAILABLE')));child.on('close',code=>finish(code===0&&output.trim()?undefined:Error('MCP_PROTECTED_STORAGE_UNAVAILABLE')))
    child.stdin.on('error',()=>finish(Error('MCP_PROTECTED_STORAGE_UNAVAILABLE')));child.stdin.end(JSON.stringify({mode,data:data.toString('base64')}))
  })
}
export async function protectMcpDirectory(path:string) {
  if(process.platform!=='win32')throw Error('MCP_PROTECTED_STORAGE_UNAVAILABLE')
  const run=promisify(execFile),identity=await run(systemTool('whoami.exe'),['/user','/fo','csv','/nh'],{windowsHide:true,timeout:5000})
  const sid=identity.stdout.match(/S-1-\d+(?:-\d+)+/u)?.[0];if(!sid)throw Error('MCP_PROTECTED_STORAGE_UNAVAILABLE')
  await run('icacls.exe',[path,'/inheritance:r','/grant:r',`*${sid}:(OI)(CI)F`,'*S-1-5-18:(OI)(CI)F'],{windowsHide:true,timeout:5000})
}

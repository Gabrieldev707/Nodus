// AUDIT ONLY. Reuse isolated build pipeline; no output into frozen product directories.
import fs from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const [repo,root,mode]=process.argv.slice(2);
await fs.mkdir(root,{recursive:true});
const run=async(args,name)=>{const r=spawnSync(process.execPath,args,{cwd:repo,encoding:'utf8',maxBuffer:12000000,windowsHide:true});await fs.writeFile(root+'/'+name+'.local.log',(r.stdout??'')+(r.stderr??''));console.log(name+' exit='+r.status);if(r.status!==0)throw Error(name+' failed');};
if(mode==='build'){
 const out=root+'/compiled';process.env.EV15D_WORK_ROOT=root+'/configs';process.env.EV15D_APP=out;await fs.mkdir(out+'/node_modules',{recursive:true});
 for(const from of [repo+'/apps/desktop/node_modules',repo+'/node_modules',...['domain','events','persistence','terminal-runtime','orchestration','graphql','core'].map(n=>repo+'/packages/'+n+'/node_modules')])for(const e of await fs.readdir(from,{withFileTypes:true})){
  if(e.name.startsWith('.')||e.name==='@nodus')continue;
  const to=out+'/node_modules/'+e.name;try{await fs.access(to);}catch{await fs.symlink(from+'/'+e.name,to,'junction');}
 }
 await run([repo+'/docs/evidence/ev15/d/harness/validation-build.mjs'],'build-typecheck');
 await fs.writeFile(root+'/BUILD.json',JSON.stringify({status:'PASS',typecheck:'PASS_SEVEN_PACKAGES_ELECTRON_RENDERER',build:'PASS_ISOLATED',formalEV14:false,EV16:'NOT_STARTED'},null,2));
} else if(mode==='lint'){
 const {ESLint}=await import(pathToFileURL(repo+'/node_modules/eslint/lib/api.js'));const eslint=new ESLint({cwd:repo});
 const files=['apps/desktop/src','apps/desktop/electron','packages/core/src','packages/domain/src','packages/orchestration/src','packages/terminal-runtime/src','packages/persistence/src','packages/events/src','packages/graphql/src'];
 const rows=await eslint.lintFiles(files),messages=rows.flatMap(f=>f.messages.map(m=>({path:f.filePath.slice(repo.length+1),line:m.line,rule:m.ruleId,message:m.message})));
 await fs.writeFile(root+'/LINT.json',JSON.stringify({status:messages.length?'FAIL':'PASS',files:rows.length,diagnostics:messages},null,2));console.log('lint files='+rows.length+' diagnostics='+messages.length);
} else if(mode==='freeze'){
 const manifest=JSON.parse(await fs.readFile(repo+'/docs/evidence/ev15/EV14_FREEZE_INTEGRITY.json','utf8'));
 const mismatches=[];for(const f of manifest.files){try{if(createHash('sha256').update(await fs.readFile(repo+'/'+f.path)).digest('hex')!==f.sha256)mismatches.push(f.path);}catch{mismatches.push(f.path);}}
 const result={status:mismatches.length?'FAIL':'PASS',files:manifest.files.length,mismatches,formalEV14:false};await fs.writeFile(root+'/FREEZE.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));if(mismatches.length)process.exitCode=1;
} else throw Error('mode build|lint|freeze');

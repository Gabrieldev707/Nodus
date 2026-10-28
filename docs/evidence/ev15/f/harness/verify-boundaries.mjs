/* global process, console */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../../..'),work=process.env.EV15F_WORK_ROOT;
if(!work)throw new Error('EV15F_WORK_ROOT is required');
const git='C:/Program Files/Git/cmd/git.exe',baseline='f16d8c7ac294ffd05f02087b2cfc7ac606005efc',out=path.join(work,'evidence');await fs.mkdir(out,{recursive:true});
const run=args=>execFileSync(git,args,{cwd:repo,encoding:'utf8',maxBuffer:30_000_000}).trim();
const sha=data=>createHash('sha256').update(data).digest('hex');
const freeze=JSON.parse(await fs.readFile(repo+'/docs/evidence/ev15/EV14_FREEZE_INTEGRITY.json','utf8')),bad=[];
for(const file of freeze.files)if(sha(await fs.readFile(repo+'/'+file.path))!==file.sha256)bad.push(file.path);
const d=JSON.parse(await fs.readFile(repo+'/docs/evidence/ev15/d/INTEGRITY.json','utf8')),dBad=[];
for(const file of d.files)if(sha(execFileSync(git,['show','8aefd898712dc31fffe7a56f0df0fa7a71ad7eb4:'+file.path],{cwd:repo,maxBuffer:30_000_000}))!==file.sha256)dBad.push(file.path);
const e=JSON.parse(await fs.readFile(repo+'/docs/evidence/ev15/e/INTEGRITY.json','utf8')),eBad=[];for(const file of e.files)if(sha(execFileSync(git,['show',baseline+':'+file.path],{cwd:repo,maxBuffer:30_000_000}))!==file.sha256)eBad.push(file.path);
const historicalDiff=run(['diff',baseline,'--name-only','--','docs/evidence/ev15/c','docs/evidence/ev15/d','docs/evidence/ev15/e']);
const changes=run(['diff','--name-only']).split('\n').filter(Boolean),fresh=run(['ls-files','--others','--exclude-standard']).split('\n').filter(p=>p&&(!p.startsWith('docs/evidence/ev14/')));
const files=[...new Set([...changes,...fresh])].filter(p=>/\.(?:ts|tsx|mjs)$/.test(p));
const lint=spawnSync(process.execPath,['node_modules/eslint/bin/eslint.js',...files,'--config',process.env.EV15F_ESLINT_CONFIG,'--format','json','--output-file',work+'/product-lint.json','--max-warnings=0'],{cwd:repo,encoding:'utf8',maxBuffer:5_000_000});
const lintRows=JSON.parse(await fs.readFile(work+'/product-lint.json','utf8'));
const product=lintRows.flatMap(row=>row.messages.map(m=>({file:row.filePath,rule:m.ruleId,line:m.line,message:m.message,severity:m.severity})));
const current=JSON.parse(await fs.readFile(process.env.EV15F_GLOBAL_LINT,'utf8')),old=JSON.parse(await fs.readFile(process.env.EV15F_BASELINE_LINT,'utf8'));
const failures=rows=>rows.flatMap(row=>row.messages.filter(m=>m.severity===2).map(m=>({file:row.filePath.replaceAll('\\','/').split('/Nodus/').at(-1),rule:m.ruleId,line:m.line,column:m.column,message:m.message})));
const previous=failures(old),now=failures(current),counts=new Map();
const key=row=>JSON.stringify({file:row.file,rule:row.rule,message:row.message});
for(const row of previous)counts.set(key(row),(counts.get(key(row))??0)+1);
const introduced=[];for(const row of now){const count=counts.get(key(row))??0;if(count)counts.set(key(row),count-1);else introduced.push(row);}
const secretPattern=/\b(?:sk-or-v1-[a-f0-9]{64}|nvapi-[a-zA-Z0-9_-]{32,}|gh[pousr]_[A-Za-z0-9]{32,}|sk-[A-Za-z0-9_-]{40,})\b|-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g;
const secrets=[];for(const file of [...new Set([...changes,...fresh])]){const data=await fs.readFile(repo+'/'+file);if(secretPattern.test(data.toString('utf8')))secrets.push(file);secretPattern.lastIndex=0;}
const result={status:bad.length||dBad.length||eBad.length||historicalDiff||lint.status!==0||introduced.length||secrets.length?'FAIL':'PASS',baseline,EV14:{checked:freeze.files.length,mismatches:bad},EV15_C_D_E_EVIDENCE:{changed:historicalDiff.split('\n').filter(Boolean)},EV15_D_CANONICAL_BASELINE:{checked:d.files.length,mismatches:dBad,evidenceFiles:d.files.filter(f=>f.path.startsWith('docs/evidence/')).length,productionEvolution:changes.filter(p=>d.files.some(f=>f.path===p))},EV15_E_CANONICAL_BASELINE:{checked:e.files.length,mismatches:eBad},PRODUCT_LINT:{status:lint.status===0?'PASS':'FAIL',checked:files.length,messages:product},GLOBAL_LINT:{status:introduced.length?'FAIL':'PASS_WITH_HISTORICAL_DEBT',baselineErrors:previous.length,currentErrors:now.length,introduced,comparison:'file/rule/message occurrence counts; line movement does not create a new violation'},SECRET_SCAN:{checked:[...new Set([...changes,...fresh])].length,findings:secrets},changed:changes,fresh:fresh.filter(p=>!p.startsWith('docs/evidence/ev14/'))};
await fs.writeFile(out+'/BOUNDARY_VERIFICATION.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({...result,changed:undefined,fresh:undefined},null,2));if(result.status!=='PASS')process.exitCode=1;

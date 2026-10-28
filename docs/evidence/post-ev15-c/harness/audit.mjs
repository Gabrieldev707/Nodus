/* global process, console */
import fs from 'node:fs/promises';import crypto from 'node:crypto';import {execFileSync} from 'node:child_process';
const repo='C:/Users/dluxa/Documents/Codex/Nodus',out='C:/Users/dluxa/OneDrive/Documentos/ChatGPT/Nodus/evidence';
const manifest=JSON.parse(await fs.readFile(repo+'/docs/evidence/ev15/EV14_FREEZE_INTEGRITY.json','utf8'));const mismatches=[];
for(const file of manifest.files){try{const hash=crypto.createHash('sha256').update(await fs.readFile(repo+'/'+file.path)).digest('hex');if(hash!==file.sha256)mismatches.push(file.path)}catch{mismatches.push(file.path)}}
const git=(args)=>execFileSync('C:/Program Files/Git/cmd/git.exe',args,{cwd:repo,encoding:'utf8'}).trim();
const modified=git(['diff','--name-only']).split('\n').filter(Boolean);const added=git(['ls-files','--others','--exclude-standard']).split('\n').filter(p=>p && !p.startsWith('docs/evidence/ev14/'));
const files=[...new Set([...modified,...added])];const detections=[];
const patterns=[/\bsk-[A-Za-z0-9_-]{20,}\b/g,/\bnvapi-[A-Za-z0-9_-]{20,}\b/g,/\bgh[pousr]_[A-Za-z0-9]{30,}\b/g,/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g];
for(const file of files){if(!/\.(?:ts|tsx|cts|mjs|css|md|json)$/i.test(file))continue;const text=await fs.readFile(repo+'/'+file,'utf8');for(let i=0;i<patterns.length;i++)if(patterns[i].test(text))detections.push({file,pattern:i});patterns.forEach(pattern=>pattern.lastIndex=0)}
const result={freeze:{status:mismatches.length?'FAIL':'PASS',checked:manifest.files.length,mismatches},secretScan:{status:detections.length?'REVIEW':'PASS',files:files.length,detections,limitation:'Pattern scan plus code review; private profiles, SQLite databases and CLI authentication files are excluded from evidence.'},git:{commit:git(['rev-parse','HEAD']),branch:git(['branch','--show-current']),upstream:git(['rev-parse','--abbrev-ref','--symbolic-full-name','@{upstream}']),aheadBehind:git(['rev-list','--left-right','--count','HEAD...@{upstream}'])},files};
await fs.writeFile(out+'/final-audit.json',JSON.stringify(result,null,2));console.log(JSON.stringify({...result,files:files.length},null,2));if(mismatches.length||detections.length)process.exitCode=1;

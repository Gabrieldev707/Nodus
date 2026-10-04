/* global process */
import fs from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
const repo='C:/Users/dluxa/Documents/Codex/Nodus';
const scripts=repo+'/apps/desktop/scripts';
const vitest=[],nodeTest=[];
for(const name of (await fs.readdir(scripts)).filter(name=>name.endsWith('.test.mjs')).sort()) {
 const contents=await fs.readFile(scripts+'/'+name,'utf8');
 const relative='apps/desktop/scripts/'+name;
 if(/from\s+['"]vitest['"]/.test(contents))vitest.push(relative);
 else if(/from\s+['"]node:test['"]/.test(contents))nodeTest.push(relative);
 else throw new Error('Unknown test runner: '+relative);
}
if(vitest.length!==4 || nodeTest.length!==34)throw new Error('Historical harness inventory changed; review the runner selection');
for(const args of [
 ['node_modules/vitest/vitest.mjs','run','packages','apps/desktop/src','apps/desktop/electron','--exclude','.tmp/**','--maxWorkers=2'],
 ['node_modules/vitest/vitest.mjs','run',...vitest,'--maxWorkers=2'],
 ['--test',...nodeTest],
]) {
 const result=spawnSync(process.execPath,args,{cwd:repo,stdio:'inherit',env:process.env});
 if(result.error)throw result.error;
 if(result.status!==0)process.exit(result.status ?? 1);
}

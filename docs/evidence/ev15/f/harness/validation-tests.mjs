/* global process, console */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../../..'),vitest=[],nodeTest=[];
for(const name of (await fs.readdir(repo+'/apps/desktop/scripts')).filter(name=>/\.test\.(?:mjs|ts)$/.test(name)).sort()){
 const body=await fs.readFile(repo+'/apps/desktop/scripts/'+name,'utf8'),file='apps/desktop/scripts/'+name;
 if(/from\s+['"]vitest['"]/.test(body))vitest.push(file);
 else if(/from\s+['"]node:test['"]/.test(body))nodeTest.push(file);
}
console.log(JSON.stringify({desktopVitestFiles:vitest.length,nodeTestFiles:nodeTest.length}));
for(const args of [
 ['node_modules/vitest/vitest.mjs','run','packages','apps/desktop/src','apps/desktop/electron','--exclude','.tmp/**','--maxWorkers=2'],
 ['node_modules/vitest/vitest.mjs','run',...vitest,'--exclude','.tmp/**','--maxWorkers=2'],
 ['--test',...nodeTest],
]){const r=spawnSync(process.execPath,args,{cwd:repo,stdio:'inherit',env:process.env});if(r.error)throw r.error;if(r.status!==0)process.exit(r.status??1);}

/* global process, console */
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const repo='C:/Users/dluxa/Documents/Codex/Nodus',out='C:/Users/dluxa/OneDrive/Documentos/ChatGPT/Nodus/work/runtime';
await fs.mkdir(out+'/desktop/node_modules/@nodus',{recursive:true});
for(const base of [repo+'/apps/desktop/node_modules',repo+'/node_modules',...['domain','events','persistence','terminal-runtime','orchestration','graphql','core'].map(name=>repo+'/packages/'+name+'/node_modules')]) for(const entry of await fs.readdir(base,{withFileTypes:true})) {
 if(['@nodus','.pnpm','.bin'].includes(entry.name))continue;
 const target=out+'/desktop/node_modules/'+entry.name;
 try{await fs.access(target)}catch{await fs.symlink(path.resolve(base,entry.name),target,'junction')}
}
const run=(args)=>{const r=spawnSync(process.execPath,args,{cwd:repo,encoding:'utf8',env:process.env,maxBuffer:3_000_000});if(r.stdout)process.stdout.write(r.stdout);if(r.stderr)process.stderr.write(r.stderr);if(r.status!==0)throw new Error('Build command failed '+args.join(' '))};
for(const name of ['domain','events','persistence','terminal-runtime','orchestration','graphql','core']) {
 const dir=out+'/desktop/node_modules/@nodus/'+name;await fs.mkdir(dir,{recursive:true});await fs.copyFile(repo+'/packages/'+name+'/package.json',dir+'/package.json');
 run(['node_modules/typescript/bin/tsc','-p','packages/'+name+'/tsconfig.json','--outDir',dir+'/dist','--tsBuildInfoFile',out+'/'+name+'.tsbuildinfo']);
}
await fs.copyFile(repo+'/apps/desktop/package.json',out+'/desktop/package.json');
run(['node_modules/typescript/bin/tsc','-p','apps/desktop/tsconfig.electron.json','--outDir',out+'/desktop/dist-electron','--tsBuildInfoFile',out+'/electron-build.tsbuildinfo']);
run(['apps/desktop/node_modules/vite/bin/vite.js','build','apps/desktop','--config','C:/Users/dluxa/OneDrive/Documentos/ChatGPT/Nodus/work/validation-vite.config.mts','--outDir',out+'/desktop/dist','--emptyOutDir']);
console.log('Separate complete build PASS');

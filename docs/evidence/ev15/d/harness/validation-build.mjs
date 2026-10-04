/* global process, console */
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../../..'),work=process.env.EV15D_WORK_ROOT,out=process.env.EV15D_APP;
if(!work||!out)throw new Error('Set EV15D_WORK_ROOT and EV15D_APP to separate validation directories');
await fs.mkdir(work,{recursive:true});
const names=['domain','events','persistence','terminal-runtime','orchestration','graphql','core'];
const paths=Object.fromEntries(names.map(name=>['@nodus/'+name,[out+'/node_modules/@nodus/'+name+'/dist/index.d.ts']]));
const nodeTypes=await fs.realpath(repo+'/node_modules/@types/node');paths['undici-types']=[await fs.realpath(nodeTypes+'/../../undici-types/index.d.ts')];
const run=args=>{const r=spawnSync(process.execPath,args,{cwd:repo,encoding:'utf8',maxBuffer:5_000_000});process.stdout.write(r.stdout??'');process.stderr.write(r.stderr??'');if(r.status!==0)throw new Error('Build failed: '+args.join(' '))};
const config=async(name,base,overrides={})=>{const file=work+'/ev15d-'+name+'.json';await fs.writeFile(file,JSON.stringify({extends:repo+'/'+base,compilerOptions:{paths,typeRoots:[nodeTypes+'/..',repo+'/node_modules/@types',repo+'/apps/desktop/node_modules/@types'],types:[nodeTypes+'/index.d.ts',...(name==='electron'?[repo+'/apps/desktop/node_modules/electron']:name==='renderer'?[repo+'/apps/desktop/node_modules/vite/client.d.ts']:[])],...overrides}}));return file};
for(const name of names){const dir=out+'/node_modules/@nodus/'+name;await fs.mkdir(dir,{recursive:true});await fs.copyFile(repo+'/packages/'+name+'/package.json',dir+'/package.json');run(['node_modules/typescript/bin/tsc','-p',await config(name,'packages/'+name+'/tsconfig.json',{outDir:dir+'/dist',tsBuildInfoFile:work+'/ev15d-'+name+'.tsbuildinfo'})])}
run(['node_modules/typescript/bin/tsc','-p',await config('electron','apps/desktop/tsconfig.electron.json',{outDir:out+'/dist-electron',tsBuildInfoFile:work+'/ev15d-electron.tsbuildinfo'})]);
run(['node_modules/typescript/bin/tsc','-p',await config('renderer','apps/desktop/tsconfig.renderer.json',{tsBuildInfoFile:work+'/ev15d-renderer.tsbuildinfo'}),'--noEmit']);
const viteConfig=work+'/ev15d-vite.config.mts';await fs.writeFile(viteConfig,'import config from '+JSON.stringify(repo+'/apps/desktop/vite.config.ts')+'; export default {...config,resolve:{conditions:["development"]}};\n');
run(['apps/desktop/node_modules/vite/bin/vite.js','build','apps/desktop','--config',viteConfig,'--outDir',out+'/dist','--emptyOutDir']);console.log('EV15-D isolated packages/Electron/renderer typecheck and build PASS');

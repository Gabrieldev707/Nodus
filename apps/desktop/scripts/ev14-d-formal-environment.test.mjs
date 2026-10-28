import assert from 'node:assert/strict'
import { test } from 'node:test'
import { mkdtemp, writeFile, readFile, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { URL } from 'node:url'
import { inheritEnvironment, augmentRegisteredPath, resolveExecutable, inspectCollectorEnvironment, qualifyFormalEnvironment } from './ev14-d-formal-environment.mjs'
import { prepareFormalExecution, createFormalHostDriver } from './ev14-d-formal-runner.mjs'
import { hashBytes } from './ev14-d-contract.mjs'
const identity = { platform: 'win32', arch: 'x64', nodeVersion: '24.19.0', electronVersion: '44.2.0', binaries: {node:'a'.repeat(64),chrome:'b'.repeat(64),electron:'c'.repeat(64)} }
async function fixture() {
  const root=await mkdtemp(join(tmpdir(),'ev14-env-'))
  await writeFile(join(root,'powershell.exe'),'fake-powershell')
  await writeFile(join(root,'git.exe'),'fake-git')
  const parent={Path:root,PATHEXT:'.EXE',KEEP:'preserved'}
  const manifest={runtimeIdentity:identity,files:[]}
  const roles=['HOST_COLLECTOR','FORMAL_RUNNER','PERF_01_ADAPTER','EV4_ADAPTER','EVIDENCE_SCHEMA','DPR_VALIDATOR','FIXTURE_READY_VALIDATOR','VISIBLE_SIGNAL_VALIDATOR','PROTOCOL','ACCEPTANCE_MATRIX','FIXTURE_DEFINITION']
  for(const role of roles){await writeFile(join(root,role),role);manifest.files.push({path:role,role,sha256:hashBytes(role)})}
  return {root,parent,manifest,runtimeReader:async()=>identity}
}
test('A: Git on parent PATH resolves in an inherited child snapshot',()=>{
  const env=inheritEnvironment({Path:'C:/tools',PATHEXT:'.EXE'})
  assert.equal(resolveExecutable('git',env,{exists:p=>p===resolve('C:/tools/git.exe')}),resolve('C:/tools/git.exe'))
})
test('B: deliberate custom override preserves PATH and unrelated parent keys',()=>{
  assert.deepEqual(inheritEnvironment({PATH:'tools',KEEP:'value'},{CUSTOM:'yes'}),{PATH:'tools',KEEP:'value',CUSTOM:'yes'})
  assert.deepEqual(inheritEnvironment({PATH:'old'},{Path:'new'}),{Path:'new'})
})
test('registered Windows paths append without a hardcoded Git installation or dropping parent entries',()=>{
  const env=augmentRegisteredPath({Path:'old;SHARED',PATHEXT:'.EXE'},['installed;shared'],'C:/runtime/node.exe')
  assert.equal(env.Path,'C:/runtime;old;SHARED;installed')
})
test('C: PATH absent blocks without discovery, series creation or a collector',async()=>{
  let calls=0
  await assert.rejects(qualifyFormalEnvironment({root:'.',manifest:{},parent:{},runCommand:()=>calls++}),/PATH_ABSENT/)
  assert.equal(calls,0)
})
test('D: missing Git blocks before a collector can start',async()=>{
  const f=await fixture();await unlink(join(f.root,'git.exe'))
  let calls=0
  await assert.rejects(qualifyFormalEnvironment({...f,runCommand:()=>{calls++;return '[]'}}),/EXECUTABLE_MISSING:git/)
  assert.equal(calls,1) // Registered PATH lookup only; no collector/oracle command.
  const source=await readFile(new URL('./ev14-d-formal-runner.mjs',import.meta.url),'utf8')
  assert(source.indexOf('await qualify({ root, manifest })')<source.indexOf('await create({ repo: root'))
})
test('E: changed child Git identity cannot qualify',async()=>{
  const f=await fixture()
  const runCommand=(_file,args,{env})=>{
    if(args.includes('-Command'))return '[]'
    const expected=JSON.parse(env.NODUS_EV14_ENV_IDENTITY)
    return JSON.stringify({status:'QUALIFIED',hostSampleStarted:false,cwd:f.root,pathHash:hashBytes(env.Path),modulePathHash:hashBytes(env.PSModulePath),pathext:env.PATHEXT,executables:{...expected,git:{...expected.git,sha256:'0'.repeat(64)}}})
  }
  await assert.rejects(qualifyFormalEnvironment({...f,runCommand}),/TOOLING_MISMATCH:CHILD_git/)
})
test('F: invalid working directory blocks before a child command',async()=>{
  let called=false
  await assert.rejects(qualifyFormalEnvironment({root:'Z:/missing/invalid-ev14',parent:{PATH:'something'},manifest:{},runCommand:()=>called=true}),/INVALID_CWD/)
  assert.equal(called,false)
})
test('G: child command failure is a pre-series method block, never a host validity result',async()=>{
  const f=await fixture();let created=false
  await assert.rejects(prepareFormalExecution({...f,manifestHash:hashBytes(JSON.stringify(f.manifest)),seriesId:'not-created',qualify:async()=>inspectCollectorEnvironment({root:f.root,env:f.parent,powershell:'mock',runCommand:()=>{throw Error('child exit 1')}}),create:async()=>created=true}),/CHILD_ENVIRONMENT_PREFLIGHT_FAILED/)
  assert.equal(created,false)
  assert.throws(()=>createFormalHostDriver(),/ENVIRONMENT_NOT_QUALIFIED/)
})
test('child PATH or CWD mismatch fails qualification',()=>{
  for(const changes of [{pathHash:'wrong'},{cwd:'Z:/wrong'}])assert.throws(()=>inspectCollectorEnvironment({root:'.',env:{PATH:'tools'},powershell:'mock',runCommand:()=>JSON.stringify({status:'QUALIFIED',hostSampleStarted:false,pathHash:hashBytes('tools'),cwd:resolve('.'),...changes})}),/CHILD_ENVIRONMENT_PREFLIGHT_FAILED/)
})
test('one-byte protected tooling mismatch rejects before environment or series creation',async()=>{
  const f=await fixture();await writeFile(join(f.root,f.manifest.files[0].path),'changed')
  let called=false
  await assert.rejects(prepareFormalExecution({...f,manifestHash:hashBytes(JSON.stringify(f.manifest)),seriesId:'not-created',qualify:async()=>called=true}),/TOOLING_MISMATCH/)
  assert.equal(called,false)
})
test('environment sanity has a durable return boundary before any host sampling',async()=>{
  const source=await readFile(new URL('./ev14-d-host-gate.ps1',import.meta.url),'utf8')
  const boundary=source.indexOf("Write-DurableJson 'environment-summary.json'")
  const stop=source.indexOf('return # Never enters',boundary)
  const sample=source.indexOf('for ($sampleId = 1;')
  assert(boundary>0 && stop>boundary && sample>stop)
  assert(source.includes('$stream.Flush($true)'))
  const runner=await readFile(new URL('./ev14-d-formal-runner.mjs',import.meta.url),'utf8')
  assert(runner.includes('await handle.sync()'))
})

/* global process, console */
import {readFile,mkdir,open} from 'node:fs/promises'
import {resolve} from 'node:path'
import {prepareFormalExecution,createFormalHostDriver} from './ev14-d-formal-runner.mjs'
import {boundedOperation,verifyToolingManifest} from './ev14-d-formal-core.mjs'
import {hashBytes,safeIdentity} from './ev14-d-contract.mjs'
import {boundIdentity} from './ev14-d-host-identity.mjs'

const root=resolve(import.meta.dirname,'../../..')
const [id,approved]=process.argv.slice(2)
safeIdentity(id)
if(!/^v4-3-git-[a-z0-9-]+$/.test(id)||!approved||process.argv.length!==4)throw new Error('EXPLICIT_GIT_QUALIFICATION_REQUIRED')
const bytes=await readFile(resolve(root,'docs/evidence/ev14/EV14_D_TOOLING_MANIFEST_V4_3.json'))
if(hashBytes(bytes)!==approved)throw new Error('APPROVED_MANIFEST_HASH_MISMATCH')
const manifest=JSON.parse(bytes)
await verifyToolingManifest(root,manifest)
const directory=resolve(root,'docs/evidence/ev14/v4/git-resolution',id)
await mkdir(resolve(directory,'..'),{recursive:true})
await mkdir(directory) // Single invocation, including failed preflight. No retry.
const {environment,sink,binding}=await prepareFormalExecution({manifest,manifestHash:approved,seriesId:id,qualification:true})
const driver=createFormalHostDriver(environment,{environmentOnly:true,binding})
const result=await boundedOperation(signal=>driver.run({seriesId:id,signal}),{timeoutMs:60000,cancel:driver.cancel})
const selected=environment.gitDiscovery.selected,child=result.receipt.executables.git
if(child.path!==selected.path||child.sha256!==selected.sha256||child.version!==selected.version||result.receipt.hostSampleStarted!==false)throw new Error('CHILD_GIT_BINDING_MISMATCH')
await sink.append({kind:'PRE_HOST_BOUNDARY',...boundIdentity(binding),state:'QUALIFIED',detail:{hostSampleStarted:false,purpose:'FORMAL_GIT_RESOLUTION_QUALIFICATION'}})
await sink.seal({status:'QUALIFIED_GIT_RESOLUTION'})
const safePath=path=>process.env.USERPROFILE?path.replaceAll(process.env.USERPROFILE,'%USERPROFILE%'):path
const summary={...boundIdentity(binding),EVIDENCE_PURPOSE:'FORMAL_GIT_RESOLUTION_QUALIFICATION',CLASSIFICATION:'NON_ACCEPTANCE',qualificationId:id,status:'QUALIFIED',candidates:environment.gitDiscovery.candidates.map(c=>({...c,path:safePath(c.path)})),selected,parentGit:'PASS',childGit:'PASS',child:{git:child,branch:result.receipt.branch,head:result.receipt.head},preHostBoundaryReached:true,hostSampleStarted:false,formalSeriesCreated:false,provenanceSanityRepeated:false,D02Started:false,EV4Started:false,policy:'UNIQUE_CANONICAL_PATH_MATCHING_APPROVED_SHA256_AND_VERSION; NO_ENUMERATION_PRECEDENCE',timestamp:new Date().toISOString()}
const handle=await open(resolve(directory,'summary.json'),'wx')
try{await handle.writeFile(JSON.stringify(summary,null,2)+'\n');await handle.sync()}finally{await handle.close()}
console.log(JSON.stringify({status:summary.status,id,preHostBoundaryReached:true,hostSampleStarted:false,candidates:summary.candidates.length}))

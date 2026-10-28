import assert from 'node:assert/strict'
import {test} from 'node:test'
import {mkdtemp,readFile,writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {hostIdentity,assertSeriesBinding,assertChildBinding,boundIdentity} from './ev14-d-host-identity.mjs'
import {fixtureBinding,fixtureMetadata} from './ev14-d-host-identity-test-fixture.mjs'
import {createFormalEvidence} from './ev14-d-evidence.mjs'
import {createFormalHostDriver} from './ev14-d-formal-runner.mjs'
import {createPerf01Adapter} from './ev14-d-perf01-adapter.mjs'
import {createEv4Adapter} from './ev14-d-ev4-adapter.mjs'
import {runFormalCore} from './ev14-d-formal-core.mjs'
import {hashBytes,validateEvidenceRecord} from './ev14-d-contract.mjs'
const temporary=()=>mkdtemp(join(tmpdir(),'ev14-host-id-test-'))
test('A: canonical deterministic authority excludes mutable performance and arbitrary private fields',()=>{
 const a=hostIdentity(fixtureMetadata);const b=hostIdentity({...fixtureMetadata,totalCpu:99,freeMiB:1,privateToken:'never-emitted'})
 assert.deepEqual(a,b);assert(!JSON.stringify(b).includes('never-emitted'))
 assert.equal(hostIdentity({...fixtureMetadata,os:'Different OS'}).HOST_ID,a.HOST_ID)
})
test('B/C: missing, empty or placeholder host identity blocks before series creation',async()=>{
 for(const value of [undefined,'','unknown','local','default']){const root=await temporary();await assert.rejects(createFormalEvidence({repo:root,seriesId:'absent',manifestHash:'a'.repeat(64),binding:value?{HOST_ID:value}:undefined}),/HOST_ID_UNQUALIFIED/)}
})
test('D/E/F: matching child accepted, mismatch and mutation rejected',async()=>{
 const root=await temporary(),binding=await fixtureBinding(root,'same')
 assert.equal(assertSeriesBinding(binding),binding)
 assertChildBinding(boundIdentity(binding),binding)
 assert.throws(()=>assertChildBinding({...boundIdentity(binding),HOST_ID:'ev14-host-'+ '0'.repeat(64)},binding),/HOST_ID_UNQUALIFIED/)
 assert.throws(()=>{binding.HOST_ID='changed'},TypeError)
 assert.throws(()=>{binding.HOST_METADATA.cpu='changed'},TypeError)
 const sink=await createFormalEvidence({repo:root,seriesId:'same',manifestHash:'a'.repeat(64),binding,qualification:true})
 const r=await sink.append({kind:'STATE',state:'PREFLIGHT'})
 assert.equal(r.HOST_ID,binding.HOST_ID)
 for(const bad of [undefined,'','unknown','ev14-host-'+'0'.repeat(64)])assert.throws(()=>validateEvidenceRecord({...r,HOST_ID:bad},{binding}),/HOST_ID_UNQUALIFIED/)
 await assert.rejects(sink.append({kind:'STATE',HOST_ID:'different'}),/HOST_ID_UNQUALIFIED/)
 assert.throws(()=>{sink.binding={}},TypeError)
})
test('G: missing binding rejects host driver before any collector spawn',async()=>{
 const driver=createFormalHostDriver({env:{PATH:'none'},powershell:'not-an-executable',child:{}},{})
 await assert.rejects(driver.run({seriesId:'none'}),/HOST_ID_UNQUALIFIED/)
})
test('H/I: missing attribution cannot start D02 input or an EV4 segment',async()=>{
 const root=await temporary(),binding=await fixtureBinding(root,'adapters');let launches=0
 const perf=createPerf01Adapter({binding,launchCell:()=>launches++})
 assert.throws(()=>perf.attempt({},{}),/HOST_ID_UNQUALIFIED/)
 await assert.rejects(perf.prepare({},{}),/HOST_ID_UNQUALIFIED/)
 const ev4=createEv4Adapter({repo:root,seriesRoot:root,seriesId:'adapters',binding})
 await assert.rejects(ev4.runSegment({},{}),/HOST_ID_UNQUALIFIED/)
 assert.equal(launches,0)
})
test('J: synthetic series -> host -> 20 D02 -> 18 EV4 -> terminal seal preserves one immutable identity',async()=>{
 const root=await temporary(),files=[]
 for(const role of ['HOST_COLLECTOR','FORMAL_RUNNER','PERF_01_ADAPTER','EV4_ADAPTER','EVIDENCE_SCHEMA','DPR_VALIDATOR','FIXTURE_READY_VALIDATOR','VISIBLE_SIGNAL_VALIDATOR','PROTOCOL','ACCEPTANCE_MATRIX','FIXTURE_DEFINITION','HOST_ID_AUTHORITY','HOST_METADATA_READER','HOST_ID_PROPAGATION_TEST','HOST_ID_PROTOCOL']){await writeFile(join(root,role),role);files.push({path:role,role,sha256:hashBytes(role)})}
 const manifest={version:'4.2',hostId:hostIdentity(fixtureMetadata).HOST_ID,files},manifestHash=hashBytes(JSON.stringify(manifest)),binding=await fixtureBinding(root,'pipeline',manifestHash)
 const sink=await createFormalEvidence({repo:root,seriesId:'pipeline',manifestHash,binding,qualification:true})
 const sample={...boundIdentity(binding),SAMPLE_VALIDITY:'VALID',result:'PASS',totalCpu:10,freeMiB:4096,largestUnrelatedProcessCpu:1,combinedUnrelatedProcessCpu:2,gpuStatus:'UNAVAILABLE',processIssues:[]}
 let attempts=0,segments=0
 const result=await runFormalCore({seriesId:'pipeline',root,manifest,manifestHash,sink,
 host:{run:async()=>({...boundIdentity(binding),status:'PASS',samples:[sample,sample]}),cancel:async()=>{}},
 perf:{prepare:async c=>assertChildBinding(c,binding),warmup:async()=>({validity:'VALID'}),attempt:async(c,{identity})=>{assertChildBinding(c,binding);assertChildBinding(identity,binding);attempts++;return{validity:'VALID',latencyUpperMs:1}},cleanupAttempt:async()=>{},cleanupCell:async()=>{},cancel:async()=>{}},
 ev4:{prepareWorkload:async s=>assertChildBinding(s,binding),runSegment:async(s,{identity})=>{assertChildBinding(s,binding);assertChildBinding(identity,binding);segments++;return{segmentId:s.id,validity:'VALID',stateAssertion:'PASS',cleanupStatus:'COMPLETE',frameUndo:'PASS',fps:60}},cleanupWorkload:async()=>{},cancel:async()=>{}}})
 assert.equal(result.state,'COMPLETE');assert.equal(attempts,20);assert.equal(segments,18)
 for(const e of sink.entries){const bytes=await readFile(join(sink.root,e.file));assert.equal(hashBytes(bytes),e.sha256);assertChildBinding(JSON.parse(bytes),binding)}
 const seal=JSON.parse(await readFile(join(sink.root,'seal.json')));assertChildBinding(seal,binding);assert.equal(seal.CLASSIFICATION,'NON_ACCEPTANCE')
 await assert.rejects(sink.append({kind:'STATE'}),/SEALED_SERIES_IMMUTABLE/)
})
test('legacy record without HOST_ID remains readable explicitly as historical; current record cannot downgrade',async()=>{
 const root=await temporary(),binding=await fixtureBinding(root,'legacy');const sink=await createFormalEvidence({repo:root,seriesId:'legacy',manifestHash:'a'.repeat(64),binding,qualification:true})
 const r=await sink.append({kind:'STATE',state:'PREFLIGHT'});const legacy={...r};delete legacy.RECORD_CLASS;delete legacy.HOST_ID
 validateEvidenceRecord(legacy,{recordClass:'LEGACY_HISTORICAL_RECORD'})
 assert.throws(()=>validateEvidenceRecord({...r,HOST_ID:undefined},{binding}),/HOST_ID_UNQUALIFIED/)
 assert.throws(()=>validateEvidenceRecord(r,{recordClass:'LEGACY_HISTORICAL_RECORD'}),/CANNOT_DOWNGRADE/)
})

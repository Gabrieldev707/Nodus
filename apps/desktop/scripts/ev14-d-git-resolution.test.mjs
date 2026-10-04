import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {URL} from 'node:url'
import {selectCanonicalGit} from './ev14-d-git-resolution.mjs'
import {hashBytes} from './ev14-d-contract.mjs'
const a={path:'C:\\SystemGit\\git.exe',sha256:'a'.repeat(64),version:'git version qualified',type:'SYSTEM_INSTALLED'}
const b={path:'C:\\PrivateGit\\git.exe',sha256:'b'.repeat(64),version:'private',type:'PRIVATE_OR_BUNDLED'}
const approved={sha256:a.sha256,version:a.version}
test('A one candidate selected',()=>assert.equal(selectCanonicalGit([a],approved).path,a.path))
test('B reversed order same winner',()=>assert.deepEqual(selectCanonicalGit([a,b],approved),selectCanonicalGit([b,a],approved)))
test('C system plus bundled uses approved identity, not installation label',()=>assert.equal(selectCanonicalGit([b,a],approved).path,a.path))
test('D exact hash/version accepted',()=>assert.equal(selectCanonicalGit([a],approved).sha256,approved.sha256))
test('E hash mismatch blocked, no fallback',()=>assert.throws(()=>selectCanonicalGit([b],approved),/GIT_IDENTITY/))
test('F no candidate blocked',()=>assert.throws(()=>selectCanonicalGit([],approved),/GIT_IDENTITY/))
test('G equal authority at two canonical paths blocked',()=>assert.throws(()=>selectCanonicalGit([a,{...a,path:'C:\\Other\\git.exe'}],approved),/GIT_EXECUTABLE_AMBIGUOUS/))
test('H child and collector use bound executable',()=>{const oracle=readFileSync(new URL('./ev14-d-environment-oracle.ps1',import.meta.url),'utf8');const collector=readFileSync(new URL('./ev14-d-host-gate.ps1',import.meta.url),'utf8');assert.match(oracle,/\$git = \$expected.git.path/);assert.match(collector,/& \$canonicalGit -C \$repo rev-parse HEAD/);assert.doesNotMatch(oracle,/@\('git','node','powershell'\)/)})
test('I duplicate canonical path deduplicated; wrong version blocked',()=>{assert.equal(selectCanonicalGit([a,{...a}],approved).path,a.path);assert.throws(()=>selectCanonicalGit([{...a,version:'different'}],approved),/GIT_VERSION/)})
test('J CPU and churn module byte-identical to V4.2',()=>{const manifest=JSON.parse(readFileSync(new URL('../../../docs/evidence/ev14/EV14_D_TOOLING_MANIFEST_V4_2.json',import.meta.url)));const path='apps/desktop/scripts/ev14-d-host-gate-policy.psm1';assert.equal(hashBytes(readFileSync(new URL('./ev14-d-host-gate-policy.psm1',import.meta.url))),manifest.files.find(f=>f.path===path).sha256)})

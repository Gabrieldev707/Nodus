/* global process */
import {realpathSync,statSync,readFileSync} from 'node:fs'
import {resolve,basename} from 'node:path'
import {execFileSync} from 'node:child_process'
import {hashBytes} from './ev14-d-contract.mjs'

export function selectCanonicalGit(candidates, approved) {
  if (!/^[a-f0-9]{64}$/.test(approved?.sha256 ?? '')) throw new Error('GIT_APPROVED_IDENTITY_MISSING')
  const unique = new Map()
  for (const candidate of candidates) {
    const key = candidate.path.toLowerCase()
    if (unique.has(key) && unique.get(key).sha256 !== candidate.sha256) throw new Error('GIT_IDENTITY_INCONSISTENT')
    unique.set(key, candidate)
  }
  const winners = [...unique.values()].filter(candidate => candidate.sha256 === approved.sha256)
  if (!winners.length) throw new Error('TOOLING_OR_ENVIRONMENT_MISMATCH:GIT_IDENTITY')
  if (winners.length !== 1) throw new Error('BLOCKED_BY_METHOD:GIT_EXECUTABLE_AMBIGUOUS')
  const winner = winners[0]
  if (approved.version && winner.version !== approved.version) throw new Error('TOOLING_OR_ENVIRONMENT_MISMATCH:GIT_VERSION')
  return Object.freeze({...winner})
}

export function discoverCanonicalGit(env, approved, {realpath=realpathSync, exists=path=>{try{return statSync(path).isFile()}catch{return false}},read=readFileSync,run=(path,args)=>execFileSync(path,args,{env,windowsHide:true,encoding:'utf8',timeout:10000,stdio:['ignore','pipe','pipe']})}={}) {
  const pathKey=Object.keys(env).find(key=>key.toLowerCase()==='path')
  if(!pathKey || !env[pathKey]?.trim()) throw new Error('BLOCKED_BY_METHOD:GIT_PATH_ABSENT')
  const candidates=[],seen=new Set()
  for(const directory of env[pathKey].split(';').filter(Boolean)) {
    const proposed=resolve(directory.replace(/^"|"$/g,''),'git.exe')
    if(!exists(proposed))continue
    const path=realpath(proposed),key=path.toLowerCase()
    if(seen.has(key))continue
    seen.add(key)
    const sha256=hashBytes(read(path))
    // Unapproved candidates are inventory only; do not execute unknown binaries.
    const version=sha256===approved.sha256?run(path,['--version']).trim():'NOT_EXECUTED_UNAPPROVED_IDENTITY'
    const programFiles=env.ProgramFiles ?? process.env.ProgramFiles
    const type=programFiles && path.toLowerCase().startsWith(programFiles.toLowerCase()+'\\')?'SYSTEM_INSTALLED':'PRIVATE_OR_BUNDLED'
    candidates.push({path,basename:basename(path),sha256,version,type,source:'CANONICALIZED_CHILD_PATH',reachable:true})
  }
  return Object.freeze({selected:selectCanonicalGit(candidates,approved),candidates:Object.freeze(candidates.sort((a,b)=>a.path.toLowerCase().localeCompare(b.path.toLowerCase())))})
}

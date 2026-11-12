import { expect, it, vi } from 'vitest'
import type { AgentSession, TerminalSession } from '@nodus/domain'
import { InteractiveAgentTerminals } from './interactive-agent-terminals.js'
const at='2026-10-15T00:00:00.000Z'
function fixture() {
  let agent:AgentSession={id:'agent',projectId:'project',agentType:'CODEX',cwd:'workspace',configuration:{profileId:'profile',profileVersion:1,executorId:'codex',adapterVersion:'test',model:null,reasoningMode:null,sandboxMode:'read-only',permissionMode:'ask'},status:'IDLE',vendorSessionId:null,lastRunId:null,activeRunId:null,reservationId:null,createdAt:at,updatedAt:at}
  let live:TerminalSession[]=[]
  let allow!:()=>void, deny!:(error:Error)=>void
  const gate=new Promise<void>((resolve,reject)=>{allow=resolve;deny=reject})
  const spawn=vi.fn(()=>{const session:TerminalSession={id:'pty-'+(spawn.mock.calls.length),projectId:'project',nodeId:null,cwd:'workspace',status:'ACTIVE',processId:100,logPath:null,createdAt:at,updatedAt:at};live.push(session);return session})
  const launch=vi.fn(async()=>({file:'codex.exe',args:['--sandbox','read-only']})),persist=vi.fn()
  const terminate=vi.fn((id:string)=>{live=live.filter(s=>s.id!==id)})
  const service=new InteractiveAgentTerminals({requireAgent:(projectId,id)=>{if(projectId!==agent.projectId||id!==agent.id)throw Error('scope');return agent},authorize:()=>gate,cancelPermission:async()=>{deny(Error('cancelled'))},launch,persist,terminals:{spawn,listLive:()=>live,terminate}})
  return{service,spawn,launch,persist,terminate,allow,deny,change:(patch:Partial<AgentSession>)=>{agent={...agent,...patch}}}
}
it('launches only after authorization, deduplicates repeated starts and reattaches to the same live PTY',async()=>{const f=fixture(),first=f.service.start('project','agent'),second=f.service.start('project','agent');expect(first).toBe(second);await Promise.resolve();expect(f.spawn).not.toHaveBeenCalled();f.allow();const id=await first;expect(await f.service.start('project','agent')).toBe(id);expect(f.spawn).toHaveBeenCalledTimes(1);expect(f.spawn).toHaveBeenCalledWith(expect.objectContaining({projectId:'project',cwd:'workspace',nodeId:null}),{file:'codex.exe',args:['--sandbox','read-only']})})
it('rejects foreign project and session access without dispatch',()=>{const f=fixture();expect(()=>f.service.snapshot('foreign','agent')).toThrow('scope');expect(()=>f.service.start('project','foreign')).toThrow('scope');expect(f.spawn).not.toHaveBeenCalled()})
it('does not join a launch started with a different approval nonce', async () => {
  const f = fixture(), first = f.service.start('project', 'agent', 'first')
  await expect(f.service.start('project', 'agent', 'second')).rejects.toThrow('another approval')
  expect(f.spawn).not.toHaveBeenCalled()
  f.allow(); await first
  expect(f.spawn).toHaveBeenCalledOnce()
})
it('a denied or cancelled request cannot dispatch a process',async()=>{const f=fixture(),result=f.service.start('project','agent');const rejected=expect(result).rejects.toThrow('cancelled');await f.service.cancel('project','agent');await rejected;expect(f.spawn).not.toHaveBeenCalled();expect(f.service.snapshot('project','agent').starting).toBe(false)})
it('rechecks scope and running state after waiting for authorization',async()=>{const f=fixture(),result=f.service.start('project','agent');f.change({activeRunId:'another-run'});f.allow();await expect(result).rejects.toThrow('settings changed');expect(f.spawn).not.toHaveBeenCalled()})
it('does not dispatch if a launch was cancelled during executable resolution',async()=>{const f=fixture();let release!:()=>void;f.launch.mockImplementation(async()=>{await new Promise<void>(r=>{release=r});return{file:'codex.exe',args:[]}});const result=f.service.start('project','agent');f.allow();await expect.poll(()=>Boolean(release)).toBe(true);await f.service.cancel('project','agent');release();await expect(result).rejects.toThrow('cancelled');expect(f.spawn).not.toHaveBeenCalled()})
it('terminates only the newly created PTY if presentation persistence fails',async()=>{const f=fixture();f.persist.mockImplementation(()=>{throw Error('disk failure')});f.allow();await expect(f.service.start('project','agent')).rejects.toThrow('disk failure');expect(f.terminate).toHaveBeenCalledWith('pty-1');expect(f.service.snapshot('project','agent').sessionId).toBe(null)})

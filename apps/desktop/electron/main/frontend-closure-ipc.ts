import { execFile } from 'node:child_process'
import { access } from 'node:fs/promises'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { z } from 'zod'
import { entityIdSchema } from '@nodus/domain'
import type { CoreApplication } from '@nodus/core'
import type { ContextIpcMain } from './context-ipc.js'
import type { SetupTool, SourceRelation } from '../shared/frontend-closure.js'
const locate=promisify(execFile)
const tools=[['git','Git'],['codex','Codex CLI'],['claude','Claude Code CLI'],['node','Node.js'],['npm','npm'],['pnpm','pnpm'],['yarn','Yarn'],['code','VS Code']] as const
export async function detectSetupTools(find: (id:string)=>Promise<SetupTool['state']> = async id => {
  try { await locate(process.platform==='win32'?'where.exe':'which',[id],{timeout:3000,maxBuffer:16384,windowsHide:true});return 'AVAILABLE' }
  catch(cause) {
    if(id==='code') { const paths=process.platform==='win32'?[join(process.env['LOCALAPPDATA']??'','Programs','Microsoft VS Code','Code.exe'),join(process.env['ProgramFiles']??'','Microsoft VS Code','Code.exe')]:process.platform==='darwin'?['/Applications/Visual Studio Code.app/Contents/MacOS/Electron']:[];for(const p of paths)try{await access(p);return 'AVAILABLE'}catch{ /* Try only fixed installation locations. */ } }
    return (cause as {code?:unknown}).code===1?'NOT_FOUND':'UNKNOWN'
  }
}):Promise<SetupTool[]> { return Promise.all(tools.map(async([id,label])=>({id,label,state:await find(id),authentication:'NOT_CHECKED' as const,optional:id!=='git'}))) }
export function readSourceRelations(core:CoreApplication, projectId:string, sourceId:string):SourceRelation[] {
  const source=core.repositories.sources.get(sourceId);if(!source||source.projectId!==projectId)throw Error('Source not found in project')
  const relations:SourceRelation[]=[],handoffIds=new Set<string>()
  for(const h of core.repositories.handoffs.listByProject(projectId))if(core.repositories.handoffs.listContextReferences(h.id).some(item=>item.source['sourceId']===sourceId)) { handoffIds.add(h.id);relations.push({kind:'HANDOFF',id:h.id,createdAt:h.createdAt});if(h.source.kind==='CONVERSATION'&&h.source.id)relations.push({kind:'CONVERSATION',id:h.source.id,createdAt:h.createdAt}) }
  for(const run of core.repositories.runs.listByProject(projectId))if(run.handoffId&&handoffIds.has(run.handoffId)) { relations.push({kind:'RUN',id:run.id,createdAt:run.createdAt});const result=core.repositories.results.getByRun(run.id);if(result)relations.push({kind:'RESULT',id:result.id,createdAt:result.createdAt}) }
  return [...new Map(relations.map(r=>[r.kind+':'+r.id,r])).values()]
}
export function registerFrontendClosureIpc(ipc:ContextIpcMain,core:CoreApplication,trusted:(e:unknown)=>boolean) {
  const scope=z.object({projectId:entityIdSchema,sourceId:entityIdSchema}).strict(),handoff=scope.extend({instruction:z.string().trim().min(1).max(10000)}).strict()
  const channels=['nodus:frontend:tools','nodus:frontend:relations','nodus:frontend:source-handoff','nodus:frontend:history']
  const authorize=(e:unknown)=>{if(!trusted(e))throw Error('Untrusted frontend sender')}
  let pending:Promise<SetupTool[]>|null=null
  ipc.handle(channels[0]!, (e,input)=>{authorize(e);if(input!==undefined)throw Error('Tool input not accepted');pending??=detectSetupTools().finally(()=>{pending=null});return pending})
  ipc.handle(channels[1]!, (e,input)=>{authorize(e);const v=scope.parse(input);return readSourceRelations(core,v.projectId,v.sourceId)})
  ipc.handle(channels[2]!, (e,input)=>{authorize(e);const v=handoff.parse(input);return core.sources.createSnapshotHandoff({projectId:v.projectId,sourceIds:[v.sourceId],instruction:v.instruction})})
  ipc.handle(channels[3]!, (e,input)=>{authorize(e);const {projectId}=z.object({projectId:entityIdSchema}).strict().parse(input);if(!core.repositories.projects.get(projectId))throw Error('Project not found');return core.repositories.runs.listByProject(projectId).flatMap(run=>{const base={projectId,executor:run.executionConfig?.executorId??run.adapterId,status:run.status,runId:run.id};const result=core.repositories.results.getByRun(run.id);return [{...base,id:run.id,kind:'RUN',createdAt:run.createdAt},...(result?[{...base,id:result.id,kind:'RESULT',createdAt:result.createdAt}]:[])]})})
  return ()=>{for(const c of channels)ipc.removeHandler(c)}
}

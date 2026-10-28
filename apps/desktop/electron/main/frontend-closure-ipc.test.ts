import { randomUUID } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe,it,expect } from 'vitest'
import { createCoreApplication } from '@nodus/core'
import { detectSetupTools,readSourceRelations,registerFrontendClosureIpc } from './frontend-closure-ipc.js'
describe('bounded frontend closure ports',()=>{
 it('detects fixed tools with honest unavailable/error states and never claims authenticated',async()=>{const called:string[]=[];const rows=await detectSetupTools(async id=>{called.push(id);return id==='git'?'AVAILABLE':id==='code'?'UNKNOWN':'NOT_FOUND'});expect(called).toEqual(['git','codex','claude','node','npm','pnpm','yarn','code']);expect(rows.find(r=>r.id==='code')?.state).toBe('UNKNOWN');expect(rows.every(r=>r.authentication==='NOT_CHECKED')).toBe(true)})
 it('preserves explicit Source/Handoff relations and metadata across restart without dispatch',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'nodus-frontend-test-')),options={databasePath:join(dir,'nodus.sqlite')};let core=createCoreApplication(options);core.start()
  try{const project=await core.projectService.create({name:'Synthetic closure',workspacePath:dir});const source=await core.sources.create({projectId:project.id,type:'WEB_SOURCE',origin:'browser',locator:{url:'https://example.com'},content:'Synthetic external context',selected:false});expect(readSourceRelations(core,project.id,source.id)).toEqual([]);expect(core.sources.list(project.id)[0]?.trust).toBe('UNTRUSTED_DATA');const {handoff}=await core.sources.createSnapshotHandoff({projectId:project.id,sourceIds:[source.id],instruction:'Review fixture'});expect(readSourceRelations(core,project.id,source.id)).toEqual([{kind:'HANDOFF',id:handoff.id,createdAt:handoff.createdAt}]);expect(core.sources.list(project.id)[0]?.selected).toBe(false);expect(core.repositories.runs.listByProject(project.id)).toEqual([]);expect(()=>readSourceRelations(core,randomUUID(),source.id)).toThrow('Source not found');await core.stop();core=createCoreApplication(options);core.start();expect(readSourceRelations(core,project.id,source.id)[0]?.id).toBe(handoff.id);expect(core.sources.list(project.id)[0]).toMatchObject({selected:false,trust:'UNTRUSTED_DATA'});
  }finally{await core.stop()}
 })
 it('rejects untrusted callers and malformed scopes before accessing data',()=>{const core=createCoreApplication({databasePath:':memory:'});core.start();const handlers=new Map<string,(e:unknown,i?:unknown)=>unknown>();const dispose=registerFrontendClosureIpc({handle:(c,h)=>{handlers.set(c,h)},removeHandler:c=>{handlers.delete(c)}},core,e=>e==='trusted');expect(()=>handlers.get('nodus:frontend:tools')!('outside')).toThrow('Untrusted');expect(()=>handlers.get('nodus:frontend:tools')!('trusted',{command:'install'})).toThrow('Tool input');expect(()=>handlers.get('nodus:frontend:source-handoff')!('trusted',{projectId:'invalid',sourceId:'invalid'})).toThrow();dispose();expect(handlers.size).toBe(0);return core.stop()})
})

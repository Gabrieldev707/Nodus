import { renderToStaticMarkup } from 'react-dom/server'
import { expect,it } from 'vitest'
import type { StructuredRunDetail } from '@nodus/orchestration'
import { ConversationRunMessage } from './ConversationRunMessage.js'

const now='2026-10-06T12:00:00.000Z'
it.each(['COMPLETED','FAILED','INTERRUPTED','TIMEOUT','RUNNING'] as const)('renders %s from authoritative detail without inventing validation',state=>{
 const status=state==='TIMEOUT'?'FAILED':state
 const detail:StructuredRunDetail={run:{id:'run',projectId:'project',terminalSessionId:'session',handoffId:'handoff',adapterId:'codex',status,startedAt:now,completedAt:state==='RUNNING'?null:now,exitCode:null,logPath:'run.log',metadata:state==='TIMEOUT'?{terminationReason:'TIMEOUT'}:{},createdAt:now,updatedAt:now},result:state==='RUNNING'?null:{id:'result',runId:'run',status:status as 'COMPLETED'|'FAILED'|'INTERRUPTED',changedFiles:['partial.ts'],testResults:null,diffArtifact:null,durationMs:10,exitCode:null,sourcesConsulted:[],artifacts:[],createdAt:now},profileName:null,executorLabel:'Codex',context:null,actions:{viewDiff:false,viewLog:true,openFiles:true,openTerminal:true,continueInConversation:state!=='RUNNING'}}
 const html=renderToStaticMarkup(<ConversationRunMessage detail={detail} objective="Explicit & scoped request" onUse={()=>undefined} onCorrection={()=>undefined} onRefresh={()=>undefined}/>)
 expect(html).toContain('data-state="'+state+'"');expect(html).toContain('data-run-id="run"');expect(html).toContain('handoff');expect(html).toContain('Explicit &amp; scoped request');expect(html).not.toContain('tests passed')
 if(state!=='RUNNING'){expect(html).toContain('partial.ts');expect(html).toContain('Tests not observed')}
 else expect(html).not.toContain('partial.ts')
})

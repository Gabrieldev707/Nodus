import type { Source } from '@nodus/domain'
export interface ConversationEvent<S,R>{key:string;at:string;message:S|null;run:R|null;result:S|null}
/** Merge authoritative message/Run/import timestamps without modifying captured Sources. */
export function conversationEvents<S extends Source,R extends {run:{id:string;createdAt:string}}>(sources:readonly S[],runs:readonly R[],results:readonly S[]):ConversationEvent<S,R>[] {
 const events:ConversationEvent<S,R>[]=[...sources.filter(source=>source.type==='CONVERSATION_SELECTION' && source.metadata['captureMethod']==='LOCAL_USER_MESSAGE').map(source=>({key:'message:'+source.id,at:source.createdAt,message:source,run:null,result:null})),...runs.map(run=>({key:'run:'+run.run.id,at:run.run.createdAt,message:null,run,result:null}))]
 const represented=new Set(runs.map(detail=>detail.run.id))
 for(const source of [...results].sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id))){
  if(source.type!=='RUN_RESULT')continue
  const identity=source.locator.runId??source.id
  if(represented.has(identity))continue
  represented.add(identity);events.push({key:'import:'+source.id,at:source.createdAt,message:null,run:null,result:source})
 }
 return events.sort((a,b)=>a.at.localeCompare(b.at)||a.key.localeCompare(b.key))
}

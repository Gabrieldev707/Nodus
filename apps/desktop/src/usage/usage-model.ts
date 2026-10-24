import type { UsageActivity } from '@nodus/domain'
export function filterUsage(rows:readonly UsageActivity[],filter:{project:string;provider:string;executor:string;days:number},now=Date.now()) { return [...new Map(rows.map(row=>[row.kind+':'+row.id,row])).values()].filter(row=>(!filter.project||filter.project==='ALL'||row.projectId===filter.project)&&(!filter.provider||row.provider===filter.provider)&&(!filter.executor||row.executor===filter.executor)&&(!filter.days||Date.parse(row.createdAt)>=now-filter.days*86400000)) }
export function summarizeCosts(rows:readonly UsageActivity[]) { const totals=new Map<string,number>();let unknown=0,estimated=false;for(const {cost}of rows){if(cost.kind==='UNKNOWN_COST'||cost.amount===null&&cost.kind!=='NO_COST'||cost.kind!=='NO_COST'&&!cost.currency){unknown++;continue}if(cost.kind==='ESTIMATED_COST')estimated=true;if(cost.currency)totals.set(cost.currency,(totals.get(cost.currency)??0)+(cost.amount??0))}return {totals:[...totals].map(([currency,amount])=>({currency,amount})),unknown,estimated} }

export function summarizeMessages(rows:readonly UsageActivity[]) {
 const requests=[...new Map(rows.filter(row=>row.kind==='MESSAGE').map(row=>[row.id,row])).values()]
 return {requests:requests.filter(row=>row.channel!=='LOCAL').length,messages:requests.reduce((n,row)=>n+(row.messageCount??0),0),
   input:requests.reduce((n,row)=>n+(row.inputTokens??0),0),output:requests.reduce((n,row)=>n+(row.outputTokens??0),0),
   unknownInput:requests.filter(row=>row.inputTokens===null||row.inputTokens===undefined).length,
   unknownOutput:requests.filter(row=>row.outputTokens===null||row.outputTokens===undefined).length}
}

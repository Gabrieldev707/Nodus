import { IdentityLabel } from '../appearance/IdentityLabel.js'
import { IdentitySelect } from '../appearance/IdentitySelect.js'
import { useState } from 'react'
import type { UsageActivity } from '@nodus/domain'
import { t, useLocale, enumLabel } from '../i18n/i18n.js'
import { filterUsage, summarizeCosts, summarizeMessages } from './usage-model.js'

function Stat({ value, label, note }: { value: string | number; label: string; note?: string | undefined }) {
  return <div className="usage-stat"><strong>{typeof value === 'number' ? value.toLocaleString() : value}</strong><span>{label}</span>{note ? <small>{note}</small> : null}</div>
}

export function OperationalUsage({rows,project}:{rows:readonly UsageActivity[];project:string}) {
 const pt=useLocale()==='pt-BR',label=(en:string,br:string)=>pt?br:en
 const [provider,setProvider]=useState(''),[executor,setExecutor]=useState(''),[days,setDays]=useState('0'),[channel,setChannel]=useState('')
 const filtered=filterUsage(rows,{project,provider,executor,days:Number(days)}).filter(row=>!channel||row.channel===channel),cost=summarizeCosts(filtered.filter(row=>row.kind!=='CONVERSATION')),messages=summarizeMessages(filtered)
 const providers=[...new Set(rows.flatMap(r=>r.provider?[r.provider]:[]))],executors=[...new Set(rows.flatMap(r=>r.executor?[r.executor]:[]))]
 const channels={LOCAL:label('Local','Local'),ACCOUNT:label('ChatGPT · Account','ChatGPT · Conta'),API:'API',CLI:'CLI',WEB:'WEB'}
 const tokens=(value:number,unknown:number)=>unknown&&!value?'—':value.toLocaleString()
 const tokenNote=(unknown:number)=>unknown?label(`${unknown} not reported`,`${unknown} não informado(s)`):undefined
 const costValue=cost.totals.length?cost.totals.map(v=>v.amount.toLocaleString(undefined,{style:'currency',currency:v.currency})).join(' + '):'—'
 const costNote=cost.totals.length?(cost.unknown?t('fc.unknownCost'):cost.estimated?t('fc.estimatedCost'):undefined):cost.unknown?t('fc.unknownCost'):t('fc.noCost')
 const columns=[t('ui.project_985959'),t('fc.type'),t('fc.provider'),label('Connection','Conexão'),t('fc.status'),t('fc.tokens'),t('fc.cost')]
 return <section className="operational-usage" aria-label={t('fc.operational')}>
  <div className="usage-filters">
   <label>{t('fc.provider')}<IdentitySelect label={t('fc.provider')} value={provider} onChange={setProvider} options={[{value:'',label:t('fc.all')},...providers.map(p=>({value:p,label:p,identity:p}))]}/></label>
   <label>{t('fc.executor')}<IdentitySelect label={t('fc.executor')} value={executor} onChange={setExecutor} options={[{value:'',label:t('fc.all')},...executors.map(e=>({value:e,label:e,identity:e}))]}/></label>
   <label>{label('Connection','Conexão')}<IdentitySelect label={label('Connection','Conexão')} value={channel} onChange={setChannel} options={[{value:'',label:t('fc.all')},...Object.entries(channels).map(([value,label])=>({value,label,identity:value==='ACCOUNT'?'chatgpt':value==='CLI'?'shell':value}))]}/></label>
   <label>{t('fc.date')}<IdentitySelect label={t('fc.date')} value={days} onChange={setDays} options={[{value:'0',label:t('fc.allTime')},{value:'7',label:t('fc.week')},{value:'30',label:t('fc.month')}]}/></label>
  </div>
  <div className="usage-stats">
   <Stat value={filtered.filter(r=>r.kind==='RUN').length} label={t('fc.runs')}/>
   <Stat value={messages.messages} label={label('Saved messages','Mensagens salvas')}/>
   <Stat value={messages.requests} label={label('AI requests','Solicitações de IA')}/>
   <Stat value={tokens(messages.input,messages.unknownInput)} label={label('Input tokens','Tokens de entrada')} note={tokenNote(messages.unknownInput)}/>
   <Stat value={tokens(messages.output,messages.unknownOutput)} label={label('Output tokens','Tokens de saída')} note={tokenNote(messages.unknownOutput)}/>
   <Stat value={costValue} label={t('fc.cost')} note={costNote}/>
  </div>
  <section className="usage-card" aria-labelledby="usage-activity-heading">
   <header><h2 id="usage-activity-heading">{label('Activity','Atividade')}</h2><p>{label('Tokens come from the provider when it reports them. Nodus does not estimate charges or your remaining plan.','Os tokens vêm do provedor quando ele informa. O Nodus não estima cobrança nem o saldo do seu plano.')}</p></header>
   <table className="usage-table"><thead><tr>{columns.map((k,index)=><th scope="col" key={k} className={index===5?'usage-number':undefined}>{k}</th>)}</tr></thead><tbody>{filtered.map(r=><tr key={r.kind+':'+r.id}>
    <th scope="row" data-label={columns[0]}>{r.projectName}<small className="usage-detail">{new Date(r.createdAt).toLocaleString()}</small></th>
    <td data-label={columns[1]}>{r.kind==='MESSAGE'?label('Conversation request','Solicitação de conversa'):t(r.kind==='RUN'?'fc.runs':'fc.conversationSpaces')}</td>
    <td data-label={columns[2]}>{r.provider??r.executor?<IdentityLabel identity={r.provider??r.executor}/>:'—'}</td>
    <td data-label={columns[3]}>{r.channel?channels[r.channel]:'—'}</td>
    <td data-label={columns[4]}>{r.status==='LOCAL'?t('ui.local_manual_f3b8d8'):enumLabel(r.status)}</td>
    <td data-label={columns[5]} className="usage-number">{r.kind==='CONVERSATION'||r.tokens===null?'—':r.tokens.toLocaleString()}</td>
    <td data-label={columns[6]}>{t(r.cost.kind==='KNOWN_COST'?'fc.knownCost':r.cost.kind==='ESTIMATED_COST'?'fc.estimatedCost':r.cost.kind==='NO_COST'?'fc.noCost':'fc.unknownCost')}</td>
   </tr>)}{!filtered.length?<tr className="usage-empty-row"><td colSpan={7}>{t('fc.usageEmpty')}</td></tr>:null}</tbody></table>
   <details className="usage-method"><summary>{label('How this is measured','Como medimos')}</summary><p>{t('fc.noTelemetry')}</p>{filtered.some(r=>r.kind==='RUN')?<p>{label('CLI tokens and charges are not available in this view.','Tokens e cobrança da CLI não estão disponíveis nesta tela.')}</p>:null}</details>
  </section>
 </section>
}

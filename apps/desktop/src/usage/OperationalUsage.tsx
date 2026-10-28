import { IdentityLabel } from '../appearance/IdentityLabel.js'
import { IdentitySelect } from '../appearance/IdentitySelect.js'
import { useState } from 'react'
import type { UsageActivity } from '@nodus/domain'
import { t, useLocale, enumLabel } from '../i18n/i18n.js'
import { filterUsage, summarizeCosts, summarizeMessages } from './usage-model.js'
export function OperationalUsage({rows,project}:{rows:readonly UsageActivity[];project:string}) {
 const pt=useLocale()==='pt-BR',label=(en:string,br:string)=>pt?br:en
 const [provider,setProvider]=useState(''),[executor,setExecutor]=useState(''),[days,setDays]=useState('0'),[channel,setChannel]=useState('')
 const filtered=filterUsage(rows,{project,provider,executor,days:Number(days)}).filter(row=>!channel||row.channel===channel),cost=summarizeCosts(filtered.filter(row=>row.kind!=='CONVERSATION')),messages=summarizeMessages(filtered)
 const providers=[...new Set(rows.flatMap(r=>r.provider?[r.provider]:[]))],executors=[...new Set(rows.flatMap(r=>r.executor?[r.executor]:[]))]
 const channels={LOCAL:label('Local','Local'),ACCOUNT:label('ChatGPT · Account','ChatGPT · Conta'),API:'API',CLI:'CLI',WEB:'WEB'}
 const counts=(value:number,unknown:number)=>unknown?(value?value.toLocaleString()+' + ':'')+label('unreported','não informado')+' ('+unknown+')':value.toLocaleString()
 return <section className="operational-usage" aria-label={t('fc.operational')}><h2>{t('fc.operational')}</h2><p>{label('Activity recorded inside Nodus. Provider-reported tokens are shown without estimating charges or your remaining plan allowance.','Atividade registrada dentro do Nodus. Tokens informados pelo provedor aparecem sem estimar cobrança ou saldo restante do plano.')}</p>
 <div className="history-filters">
 <label>{t('fc.provider')}<IdentitySelect label={t('fc.provider')} value={provider} onChange={setProvider} options={[{value:'',label:t('fc.all')},...providers.map(p=>({value:p,label:p,identity:p}))]}/></label>
 <label>{t('fc.executor')}<IdentitySelect label={t('fc.executor')} value={executor} onChange={setExecutor} options={[{value:'',label:t('fc.all')},...executors.map(e=>({value:e,label:e,identity:e}))]}/></label>
 <label>{label('Connection','Conexão')}<IdentitySelect label={label('Connection','Conexão')} value={channel} onChange={setChannel} options={[{value:'',label:t('fc.all')},...Object.entries(channels).map(([value,label])=>({value,label,identity:value==='ACCOUNT'?'chatgpt':value==='CLI'?'shell':value}))]}/></label>
 <label>{t('fc.date')}<IdentitySelect label={t('fc.date')} value={days} onChange={setDays} options={[{value:'0',label:t('fc.allTime')},{value:'7',label:t('fc.week')},{value:'30',label:t('fc.month')}]}/></label></div>
 <div className="usage-summary"><strong>{filtered.filter(r=>r.kind==='RUN').length} {t('fc.runs')}</strong><strong>{messages.messages} {label('saved messages','mensagens salvas')}</strong><strong>{messages.requests} {label('AI requests','solicitações de IA')}</strong>
 <span>{label('Input tokens','Tokens de entrada')}: {counts(messages.input,messages.unknownInput)}</span><span>{label('Output tokens','Tokens de saída')}: {counts(messages.output,messages.unknownOutput)}</span>
 <span>{t('fc.cost')}: {cost.totals.length?cost.totals.map(v=>v.amount.toLocaleString(undefined,{style:'currency',currency:v.currency})).join(' + '):cost.unknown?t('fc.unknownCost'):t('fc.noCost')}{cost.totals.length&&cost.unknown?' · '+t('fc.unknownCost'):''}{cost.estimated?' · '+t('fc.estimatedCost'):''}</span></div>
 {filtered.some(r=>r.kind==='RUN')?<p>{label('CLI tokens and charges are not available in this view.','Tokens e cobrança da CLI não estão disponíveis nesta tela.')}</p>:null}
 <p>{t('fc.noTelemetry')}</p><div className="usage-table-scroll"><table className="usage-table"><thead><tr>{[t('ui.project_985959'),t('fc.type'),t('fc.provider'),label('Connection','Conexão'),t('fc.status'),t('fc.tokens'),t('fc.cost')].map(k=><th key={k}>{k}</th>)}</tr></thead><tbody>{filtered.map(r=><tr key={r.kind+':'+r.id}><th>{r.projectName}</th><td>{r.kind==='MESSAGE'?label('Conversation request','Solicitação de conversa'):t(r.kind==='RUN'?'fc.runs':'fc.conversationSpaces')}<small className="usage-detail">{new Date(r.createdAt).toLocaleString()}</small></td><td><IdentityLabel identity={r.provider??r.executor}/></td><td>{r.channel?channels[r.channel]:'—'}</td><td>{r.status==='LOCAL'?t('ui.local_manual_f3b8d8'):enumLabel(r.status)}</td><td>{r.kind==='CONVERSATION'?'—':r.tokens===null?t('fc.unknownCost'):r.tokens.toLocaleString()}</td><td>{t(r.cost.kind==='KNOWN_COST'?'fc.knownCost':r.cost.kind==='ESTIMATED_COST'?'fc.estimatedCost':r.cost.kind==='NO_COST'?'fc.noCost':'fc.unknownCost')}</td></tr>)}{!filtered.length?<tr><td colSpan={7}>{t('fc.usageEmpty')}</td></tr>:null}</tbody></table></div></section>
}

import { useEffect, useState } from 'react'
import { IdentityLabel } from '../appearance/IdentityLabel.js'
import { useLocale } from '../i18n/i18n.js'
export function InspectorSession({projectId,sessionId,executor}:{projectId:string;sessionId:string|null;executor:string|null}) {
 const pt=useLocale()==='pt-BR',label=(en:string,br:string)=>pt?br:en
 const [assignment,setAssignment]=useState<{executor:string;profile:string;version:number}|null>(null),[failed,setFailed]=useState(false)
 useEffect(()=>{setAssignment(null);setFailed(false);if(!sessionId)return;let active=true;void Promise.all([window.nodus!.execution.agentSessionDetail(projectId,sessionId),window.nodus!.execution.profiles(projectId)]).then(([detail,profiles])=>{if(active){const config=detail.session.configuration;setAssignment({executor:config.executorId,profile:profiles.find(p=>p.id===config.profileId)?.name??config.profileId,version:config.profileVersion})}},()=>{if(active)setFailed(true)});return()=>{active=false}},[projectId,sessionId])
 return <><dl className="inspector-properties"><dt>{label('Executor','Executor')}</dt><dd><IdentityLabel identity={assignment?.executor??executor} label={assignment?.executor??executor??label('Not assigned','Não atribuído')}/></dd>{sessionId?<><dt>{label('Reviewed profile','Perfil revisado')}</dt><dd>{assignment?assignment.profile+' · v'+assignment.version:failed?label('Unavailable; reopen session controls','Indisponível; abra os controles da sessão'):label('Reading profile…','Carregando perfil…')}</dd></>:null}</dl>{failed?<p role="status" className="inspector-hint">{label('The session metadata could not be read. Your saved session is preserved.','Não foi possível consultar os dados da sessão. Sua sessão salva foi preservada.')}</p>:null}</>
}

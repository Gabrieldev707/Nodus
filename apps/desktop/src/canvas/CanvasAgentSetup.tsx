import { Bot, Settings2 } from 'lucide-react'
import { Button } from '../appearance/Button.js'
import { useLocale } from '../i18n/i18n.js'
import { useEditorSlice } from './EditorContext.js'
export function CanvasAgentSetup({projectId,nodeId}:{projectId:string;nodeId:string}) {
 const pt=useLocale()==='pt-BR',editing=useEditorSlice(state=>state.mode==='EDIT')
 return <div className="canvas-agent-setup nodrag nopan nowheel" onClick={event=>event.stopPropagation()}><Bot size={24}/><strong>{pt?'Agente do fluxo':'Flow agent'}</strong><p>{pt?'Escolha Codex ou Claude Code e o perfil para trabalhar nesta etapa. O contexto e as conexões do fluxo continuam neste bloco.':'Choose Codex or Claude Code and a profile for this step. Flow context and connections stay in this block.'}</p><Button variant="secondary" disabled={!editing} onClick={()=>window.dispatchEvent(new CustomEvent('nodus:configure-canvas-agent',{detail:{projectId,nodeId}}))}><Settings2 size={16}/>{pt?'Configurar agente':'Configure agent'}</Button><small>{editing?(pt?'Configurar não envia uma tarefa.':'Configuration does not send a task.'):(pt?'Entre no modo Editar para configurar.':'Enter Edit mode to configure.')}</small></div>
}

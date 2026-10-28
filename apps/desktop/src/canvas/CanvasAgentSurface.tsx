import { useCallback, useContext, useEffect, useState } from 'react'
import type { ExecutionWorkspaceSnapshot } from '@nodus/domain'
import { AgentSessionView } from '../execution/TerminalWorkspace.js'
import { ExecutorGlyph } from '../icons.js'
import { useLocale } from '../i18n/i18n.js'
import { CanvasVisibility } from './CanvasVisibility.js'
import { useSpatialNavigation } from '../spatial/SpatialNavigation.js'
import './canvas-content.css'
export function CanvasAgentSurface({projectId,sessionId,executor,focus}:{projectId:string;sessionId:string;executor:'codex'|'claude';focus:boolean}) {
  const pt=useLocale()==='pt-BR', visible=useContext(CanvasVisibility),spatial=useSpatialNavigation()
  const [workspace,setWorkspace]=useState<ExecutionWorkspaceSnapshot|null>(null),[error,setError]=useState(false)
  const refresh=useCallback(async()=>{const value=await window.nodus!.execution.workspace(projectId);setWorkspace(value);setError(false)},[projectId])
  useEffect(()=>{let active=true;void window.nodus!.execution.workspace(projectId).then(v=>{if(active){setWorkspace(v);setError(false)}},()=>{if(active)setError(true)});return()=>{active=false}},[projectId,sessionId])
  const entry=workspace?.entries.find(item=>item.id===sessionId&&item.kind==='AGENT'),owns=visible&&(focus||!spatial?.overlayActive)
  if(!entry||!owns)return <div className="canvas-agent-summary"><ExecutorGlyph executor={executor}/><strong>{executor==='codex'?'Codex':'Claude Code'}</strong><p>{error?(pt?'Não foi possível carregar esta sessão.':'Could not load this session.'):!owns?(pt?'Sessão preservada no Canvas.':'Session preserved on Canvas.'):workspace?(pt?'Sessão indisponível neste projeto.':'Session unavailable in this project.'):(pt?'Carregando sessão…':'Loading session…')}</p></div>
  return <div className="canvas-agent-surface nodrag nopan nowheel" onClick={event=>event.stopPropagation()}><AgentSessionView project={{id:projectId,name:spatial?.projectName??(pt?'Projeto':'Project')}} entry={entry} sources={workspace!.sources} focusAllowed={focus} terminalAppearance onChanged={refresh}/></div>
}

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Check, Pencil, RefreshCw } from 'lucide-react'
import { Button } from '../appearance/Button.js'
import { useLocale } from '../i18n/i18n.js'
import { useSessionContext } from '../navigation/SessionContext.js'
import './canvas-content.css'
export function CanvasNoteSurface({projectId,nodeId}:{projectId:string;nodeId:string}) {
  const pt=useLocale()==='pt-BR',T=(en:string,br:string)=>pt?br:en,continuity=useSessionContext(),instance=useId()
  const [draft,setDraft]=useState(''),[editing,setEditing]=useState(false),[ready,setReady]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState<string|null>(null)
  const state=useRef({text:'',saved:'',version:null as number|null,loaded:false}),alive=useRef(true),pending=useRef<Promise<void>|null>(null)
  const remember=useCallback(()=>{if(!state.current.loaded)return;const visual=continuity?.getVisual();if(visual)continuity?.change({noteDrafts:{...visual.noteDrafts,[nodeId]:{markdown:state.current.text,baseVersion:state.current.version}}})},[continuity,nodeId])
  const save=useCallback(async():Promise<void>=>{
    if(pending.current){await pending.current;return save()}
    if(!state.current.loaded||state.current.text===state.current.saved)return
    const captured=state.current.text,version=state.current.version,finish=continuity?.beginMutation();if(alive.current)setSaving(true)
    const task=window.nodus!.context.saveNote({projectId,nodeId,markdown:captured,expectedVersion:version}).then(value=>{state.current.version=value.version;state.current.saved=value.markdown;remember();if(alive.current)setError(null);window.dispatchEvent(new CustomEvent('nodus:note-saved',{detail:{projectId,nodeId,instance}}))},async cause=>{const observed=await window.nodus!.context.getNote(projectId,nodeId).catch(()=>null);if(observed?.markdown===captured){state.current.version=observed.version;state.current.saved=observed.markdown;remember();if(alive.current)setError(null);return}if(alive.current)setError(T('Save failed. Your draft is preserved; resolve any version conflict before retrying.','Não foi possível salvar. Seu rascunho foi preservado; resolva qualquer conflito de versão antes de tentar novamente.'));throw cause}).finally(()=>{pending.current=null;finish?.();if(alive.current)setSaving(false)})
    pending.current=task;await task;if(state.current.text!==state.current.saved)await save()
  },[continuity,projectId,nodeId,instance,remember,pt])
  useEffect(()=>{alive.current=true;let current=true,attempts=0,timer:ReturnType<typeof setTimeout>|undefined;
    const load=()=>{void window.nodus!.context.getNote(projectId,nodeId).then(value=>{if(!current)return;clearTimeout(timer);const cached=continuity?.getVisual()?.noteDrafts[nodeId];state.current={text:cached?.markdown??value?.markdown??'',saved:value?.markdown??'',version:cached&&cached.markdown!==(value?.markdown??'')?cached.baseVersion:value?.version??null,loaded:true};setDraft(state.current.text);setReady(true);setError(null)},()=>{if(!current)return;if(++attempts<5)timer=setTimeout(load,350);else setError(T('Could not load this note.','Não foi possível carregar esta nota.'))})};
    const persisted=()=>{if(!state.current.loaded)load()};load();window.addEventListener('nodus:canvas-persisted',persisted);
    return()=>{current=false;alive.current=false;clearTimeout(timer);window.removeEventListener('nodus:canvas-persisted',persisted);remember()}
  },[projectId,nodeId])
  useEffect(()=>continuity?.registerFlush(save),[continuity,save])
  useEffect(()=>{if(!ready||state.current.text===state.current.saved)return;const timer=setTimeout(()=>void save().catch(()=>undefined),400);return()=>clearTimeout(timer)},[draft,ready,save])
  useEffect(()=>{const reload=(event:Event)=>{const value=(event as CustomEvent<{projectId:string;nodeId:string;instance?:string}>).detail;if(value?.projectId!==projectId||value.nodeId!==nodeId||value.instance===instance||state.current.text!==state.current.saved)return;void window.nodus!.context.getNote(projectId,nodeId).then(note=>{if(!alive.current||state.current.text!==state.current.saved)return;state.current={text:note?.markdown??'',saved:note?.markdown??'',version:note?.version??null,loaded:true};setDraft(state.current.text);remember()},()=>{if(alive.current)setError(T('Could not refresh this note.','Não foi possível atualizar esta nota.'))})};window.addEventListener('nodus:note-saved',reload);return()=>window.removeEventListener('nodus:note-saved',reload)},[projectId,nodeId,instance,remember,pt])
  const finish=()=>{void save().then(()=>{if(alive.current)setEditing(false)}).catch(()=>undefined)}
  return <div className="canvas-note-surface nodrag nopan nowheel" onClick={event=>event.stopPropagation()}><header><small role="status">{saving?T('Saving…','Salvando…'):error?T('Draft preserved','Rascunho preservado'):ready?(draft!==state.current.saved?T('Unsaved changes…','Alterações locais…'):T('Saved locally','Salvo localmente')):T('Loading…','Carregando…')}</small><Button variant="ghost" disabled={!ready} aria-label={editing?T('Finish editing note','Concluir edição da nota'):T('Edit note on Canvas','Editar nota no Canvas')} onClick={()=>editing?finish():setEditing(true)}>{editing?<Check size={14}/>:<Pencil size={14}/>}<span>{editing?T('Done','Concluir'):T('Edit note','Editar nota')}</span></Button></header>
    {editing?<textarea autoFocus aria-label={T('Note text on Canvas','Texto da nota no Canvas')} placeholder={T('Write your note…','Escreva sua nota…')} maxLength={100000} value={draft} onChange={event=>{state.current.text=event.target.value;setDraft(event.target.value);remember()}} onBlur={()=>void save().catch(()=>undefined)} onKeyDown={event=>{if(event.key==='Escape'||event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();event.stopPropagation();finish()}}}/>:<div className="canvas-note-paper" aria-label={T('Note content','Conteúdo da nota')}>{draft||<span>{T('Your note will stay visible here.','Sua nota continuará visível aqui.')}</span>}</div>}
    {error?<div className="canvas-note-error" role="alert"><p>{error}</p><Button variant="ghost" disabled={saving} onClick={()=>void save().catch(()=>undefined)}><RefreshCw size={13}/>{T('Retry save','Tentar salvar')}</Button></div>:null}
  </div>
}

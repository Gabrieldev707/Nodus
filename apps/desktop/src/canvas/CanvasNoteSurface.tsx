import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Check, Pencil, RefreshCw } from 'lucide-react'
import { Button } from '../appearance/Button.js'
import { useLocale } from '../i18n/i18n.js'
import { useSessionContext } from '../navigation/SessionContext.js'
import { updateNoteDrafts } from '../navigation/note-drafts.js'
import './canvas-content.css'
import type { Note } from '@nodus/domain'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
export function CanvasNoteSurface({projectId,nodeId}:{projectId:string;nodeId:string}) {
  const pt=useLocale()==='pt-BR',T=(en:string,br:string)=>pt?br:en,continuity=useSessionContext(),instance=useId()
  const [draft,setDraft]=useState(''),[editing,setEditing]=useState(false),[ready,setReady]=useState(false),[saving,setSaving]=useState(false),[error,setError]=useState<string|null>(null)
  const [conflict,setConflict]=useState<Note|null>(null),[reviewing,setReviewing]=useState(false)
  const conflictRef=useRef<Note|null>(null)
  const state=useRef({text:'',saved:'',version:null as number|null,loaded:false}),alive=useRef(true),pending=useRef<Promise<void>|null>(null)
  const remember=useCallback(()=>{if(!state.current.loaded)return;const visual=continuity?.getVisual();if(visual)continuity?.change({noteDrafts:updateNoteDrafts(visual.noteDrafts,nodeId,state.current.text,state.current.version,state.current.saved)})},[continuity,nodeId])
  const save=useCallback(async():Promise<void>=>{
    if(pending.current){await pending.current;return save()}
    if(!state.current.loaded||state.current.text===state.current.saved)return
    if(conflictRef.current)throw new Error('Review the newer saved note before retrying')
    const captured=state.current.text,version=state.current.version,finish=continuity?.beginMutation();if(alive.current)setSaving(true)
    const task=window.nodus!.context.saveNote({projectId,nodeId,markdown:captured,expectedVersion:version}).then(value=>{state.current.version=value.version;state.current.saved=value.markdown;remember();if(alive.current)setError(null);window.dispatchEvent(new CustomEvent('nodus:note-saved',{detail:{projectId,nodeId,instance}}))},async cause=>{const observed=await window.nodus!.context.getNote(projectId,nodeId).catch(()=>null);if(observed?.markdown===captured){state.current.version=observed.version;state.current.saved=observed.markdown;remember();if(alive.current)setError(null);return}if(observed&&observed.version!==version){conflictRef.current=observed;if(alive.current)setConflict(observed)}if(alive.current)setError(T('Save failed. Your draft is preserved; resolve any version conflict before retrying.','Não foi possível salvar. Seu rascunho foi preservado; resolva qualquer conflito de versão antes de tentar novamente.'));throw cause}).finally(()=>{pending.current=null;finish?.();if(alive.current)setSaving(false)})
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
  const keepLocal=()=>{
    const latest=conflictRef.current;if(!latest)return
    state.current.version=latest.version;state.current.saved=latest.markdown;conflictRef.current=null;setConflict(null);setReviewing(false);setError(null);remember()
    void save().catch(()=>undefined)
  }
  const useSaved=async()=>{
    try{
      const latest=await window.nodus!.context.getNote(projectId,nodeId);if(!latest)throw new Error('Note unavailable')
      state.current={text:latest.markdown,saved:latest.markdown,version:latest.version,loaded:true};conflictRef.current=null;setConflict(null);setReviewing(false);setDraft(latest.markdown);setEditing(false);setError(null);remember()
    }catch{setError(T('Could not reload the saved note. Your local draft is preserved.','Não foi possível reler a nota salva. Seu rascunho local foi preservado.'))}
  }
  return <div className="canvas-note-surface nodrag nopan nowheel" onClick={event=>event.stopPropagation()}><header><small role="status">{saving?T('Saving…','Salvando…'):error?T('Draft preserved','Rascunho preservado'):ready?(draft!==state.current.saved?T('Unsaved changes…','Alterações locais…'):T('Saved locally','Salvo localmente')):T('Loading…','Carregando…')}</small><Button variant="ghost" disabled={!ready} aria-label={editing?T('Finish editing note','Concluir edição da nota'):T('Edit note on Canvas','Editar nota no Canvas')} onClick={()=>editing?finish():setEditing(true)}>{editing?<Check size={14}/>:<Pencil size={14}/>}<span>{editing?T('Done','Concluir'):T('Edit note','Editar nota')}</span></Button></header>
    {editing?<textarea autoFocus aria-label={T('Note text on Canvas','Texto da nota no Canvas')} placeholder={T('Write your note…','Escreva sua nota…')} maxLength={100000} value={draft} onChange={event=>{state.current.text=event.target.value;setDraft(event.target.value);remember()}} onBlur={()=>void save().catch(()=>undefined)} onKeyDown={event=>{if(event.key==='Escape'||event.key==='Enter'&&(event.ctrlKey||event.metaKey)){event.preventDefault();event.stopPropagation();finish()}}}/>:<div className="canvas-note-paper" aria-label={T('Note content','Conteúdo da nota')}>{draft||<span>{T('Your note will stay visible here.','Sua nota continuará visível aqui.')}</span>}</div>}
    {error?<div className="canvas-note-error" role="alert"><p>{error}</p>{conflict?<Button variant="secondary" onClick={()=>setReviewing(true)}>{T('Compare versions','Comparar versões')}</Button>:<Button variant="ghost" disabled={saving} onClick={()=>void save().catch(()=>undefined)}><RefreshCw size={13}/>{T('Retry save','Tentar salvar')}</Button>}</div>:null}
    {reviewing&&conflict?<NavigationDialog critical family="source" title={T('Review note versions','Revisar versões da nota')} onClose={()=>setReviewing(false)}>
      <p>{T('A newer version was saved elsewhere. Compare both before choosing what to keep.','Uma versão mais recente foi salva em outro lugar. Compare as duas antes de escolher qual manter.')}</p>
      <label>{T('Saved version','Versão salva')}<textarea rows={6} readOnly aria-label={T('Saved note version','Versão salva da nota')} value={conflict.markdown}/></label>
      <label>{T('Your local draft','Seu rascunho local')}<textarea rows={6} readOnly aria-label={T('Local note draft','Rascunho local da nota')} value={draft}/></label>
      <Button variant="ghost" type="button" onClick={()=>setReviewing(false)}>{T('Decide later','Decidir depois')}</Button>
      <Button variant="secondary" type="button" onClick={()=>void useSaved()}>{T('Use saved version','Usar versão salva')}</Button>
      <Button variant="primary" type="button" onClick={keepLocal}>{T('Keep local edit','Manter edição local')}</Button>
    </NavigationDialog>:null}
  </div>
}

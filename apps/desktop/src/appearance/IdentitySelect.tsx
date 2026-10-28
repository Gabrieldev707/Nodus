import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import { IdentityGlyph } from './IdentityLabel.js'
import './identity-select.css'
export interface IdentityOption { value:string; label:string; identity?:string; disabled?:boolean }
/** Single-selection combobox: focus stays on its trigger, selection commits only on Enter/click. */
export function IdentitySelect({label,value,options,onChange,disabled=false}:{label:string;value:string;options:readonly IdentityOption[];onChange:(value:string)=>void;disabled?:boolean}) {
 const id=useId(),trigger=useRef<HTMLButtonElement>(null),menu=useRef<HTMLDivElement>(null),search=useRef({text:'',time:0})
 const [open,setOpen]=useState(false),[active,setActive]=useState(0),[position,setPosition]=useState({left:0,top:0,width:0,maxHeight:240})
 const selected=options.find(item=>item.value===value),enabled=options.flatMap((item,i)=>item.disabled?[]:[i])
 const show=()=>{if(disabled||!enabled.length)return;setActive(options.findIndex(item=>item.value===value&&!item.disabled)>=0?options.findIndex(item=>item.value===value&&!item.disabled):enabled[0]!);setOpen(true)}
 const commit=(index:number)=>{const option=options[index];if(!option||option.disabled)return;setOpen(false);trigger.current?.focus();if(option.value!==value)onChange(option.value)}
 useEffect(()=>{if(disabled)setOpen(false)},[disabled])
 useEffect(()=>{if(!open)return
   const place=()=>{const rect=trigger.current?.getBoundingClientRect();if(!rect)return;const width=Math.min(Math.max(rect.width,220),window.innerWidth-24),below=window.innerHeight-rect.bottom-12,above=rect.top-12,up=below<160&&above>below,maxHeight=Math.min(320,up?above:below);setPosition({left:Math.max(12,Math.min(rect.left,window.innerWidth-width-12)),top:up?Math.max(12,rect.top-maxHeight-6):rect.bottom+6,width,maxHeight})}
   const outside=(event:PointerEvent)=>{if(event.target instanceof Node&&!trigger.current?.contains(event.target)&&!menu.current?.contains(event.target))setOpen(false)}
   place();window.addEventListener('resize',place);window.addEventListener('scroll',place,true);window.addEventListener('pointerdown',outside,true)
   return()=>{window.removeEventListener('resize',place);window.removeEventListener('scroll',place,true);window.removeEventListener('pointerdown',outside,true)}
 },[open])
 useEffect(()=>{if(open)menu.current?.querySelector('[data-active=true]')?.scrollIntoView({block:'nearest'})},[open,active])
 return <><button ref={trigger} type="button" className="identity-select" data-canvas-keyboard-owner role="combobox" aria-label={label} aria-haspopup="listbox" aria-expanded={open} aria-controls={open?id:undefined} aria-activedescendant={open?id+'-'+active:undefined} disabled={disabled} onBlur={event=>{if(!menu.current?.contains(event.relatedTarget))setOpen(false)}} onClick={()=>open?setOpen(false):show()} onKeyDown={event=>{
  if(event.key==='Escape'&&open){event.preventDefault();event.stopPropagation();setOpen(false);return}
  if(event.key==='Tab'){setOpen(false);return}
  if(['ArrowDown','ArrowUp','Home','End','Enter',' '].includes(event.key)){event.preventDefault();event.stopPropagation();if(!open){show();return}if(event.key==='Enter'||event.key===' '){commit(active);return}const current=enabled.indexOf(active),index=event.key==='Home'?0:event.key==='End'?enabled.length-1:event.key==='ArrowDown'?(current+1)%enabled.length:(current-1+enabled.length)%enabled.length;setActive(enabled[index]??0);return}
  if(event.key.length===1&&!event.ctrlKey&&!event.metaKey&&!event.altKey){event.preventDefault();const now=Date.now();search.current={text:(now-search.current.time<600?search.current.text:'')+event.key.toLocaleLowerCase(),time:now};if(!open)show();const match=enabled.find(i=>options[i]!.label.toLocaleLowerCase().startsWith(search.current.text));if(match!==undefined)setActive(match)}
 }}><IdentityGlyph identity={selected?.identity}/><span>{selected?.label??value}</span><ChevronDown size={14} aria-hidden="true"/></button>
 {open&&createPortal(<div ref={menu} id={id} role="listbox" aria-label={label} className="identity-select-menu" data-canvas-keyboard-owner style={{left:position.left,top:position.top,width:position.width,maxHeight:position.maxHeight}} onPointerDown={event=>event.preventDefault()}>{options.map((option,index)=><div key={option.value} id={id+'-'+index} role="option" aria-selected={option.value===value} aria-disabled={option.disabled||undefined} data-active={index===active} className="identity-select-option" onPointerMove={()=>{if(!option.disabled)setActive(index)}} onClick={()=>commit(index)}><IdentityGlyph identity={option.identity}/><span>{option.label}</span>{option.value===value?<Check size={14} aria-hidden="true"/>:null}</div>)}</div>,trigger.current?.closest('dialog[open]')??document.body)}
 </>
}

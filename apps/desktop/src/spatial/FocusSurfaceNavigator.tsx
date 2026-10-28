import { nodeDisplayTitle } from '../i18n/built-in-titles.js'
import { useEffect, useRef, useState } from 'react'
import type { TerminalSession } from '@nodus/domain'
import { Plus } from 'lucide-react'
import { Button } from '../appearance/Button.js'
import { t, useLocale, enumLabel } from '../i18n/i18n.js'
import { useSessionContext } from '../navigation/SessionContext.js'
import { configurationText } from '../canvas/node-visual-model.js'
import type { NodusFlowNode } from '../canvas/canvas-model.js'

/** Navigation between existing surfaces; opening a tab never starts or stops a process. */
export function FocusSurfaceNavigator({ node, nodes, onSwitch, onCreate, pending }: { node: NodusFlowNode; nodes: readonly NodusFlowNode[]; onSwitch: (id: string) => void; onCreate: () => void; pending: boolean }) {
  const locale = useLocale()
  const navigation = useRef<HTMLElement>(null)
  const continuity = useSessionContext()
  const terminals = node.data.nodeType === 'TERMINAL'
  const peers = nodes.filter(candidate => candidate.data.nodeType === node.data.nodeType)
  const [sessions, setSessions] = useState<Record<string, TerminalSession | null>>({})
  const [conversationIdentity,setConversationIdentity]=useState<Record<string,{provider:string;title:string;draft:boolean}>>({})
  const identities = peers.map(peer => peer.id).join(':')
  const sessionLabels = peers.map(peer => sessions[peer.id]?.status ?? (sessions[peer.id] === undefined ? 'loading' : 'empty')).join(':')
  useEffect(() => { navigation.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block:'nearest', inline:'nearest', behavior:'instant' }) }, [node.id, identities, sessionLabels, locale])
  useEffect(() => {
    if (!terminals || !window.nodus) return
    let live = true, busy = false
    const refresh = async () => {
      if (busy) return; busy = true
      try {
        const values = await Promise.all(peers.map(async peer => [peer.id, (await window.nodus!.terminal.snapshot(peer.data.projectId, peer.id)).session] as const))
        if (live) setSessions(Object.fromEntries(values))
      } catch { if (live) setSessions({}) }
      finally { busy = false }
    }
    void refresh(); const timer = window.setInterval(() => void refresh(), 1500)
    return () => { live = false; window.clearInterval(timer) }
  }, [identities, terminals, node.data.projectId])
  useEffect(()=>{if(terminals||!window.nodus?.nativeConversation)return;let live=true;const received=new Set<string>();const listener=(event:Event)=>{const value=(event as CustomEvent<{projectId:string;nodeId:string;provider:string;title:string;draft:boolean}>).detail;if(value?.projectId!==node.data.projectId||!peers.some(peer=>peer.id===value.nodeId))return;received.add(value.nodeId);setConversationIdentity(previous=>({...previous,[value.nodeId]:{provider:value.provider,title:value.title,draft:value.draft}}))};window.addEventListener('nodus:conversation-presentation',listener);void Promise.all(peers.map(async peer=>{const value=await window.nodus!.nativeConversation.snapshot(peer.data.projectId,peer.id),selected=value.conversations.find(item=>item.id===value.selectedId);return [peer.id,selected?{provider:selected.provider,title:selected.title,draft:Boolean(selected.draft||selected.draftAttachments.length)}:null] as const})).then(values=>{if(live)setConversationIdentity(previous=>{const next={...previous};for(const [id,value]of values)if(value&&!received.has(id))next[id]=value;return next})}).catch(()=>undefined);return()=>{live=false;window.removeEventListener('nodus:conversation-presentation',listener)}},[identities,terminals,node.data.projectId])
  const label = terminals ? t('ct.sessions') : t('ct.conversations')
  return <nav ref={navigation} className={terminals ? 'focus-sessions focus-sessions--terminal' : 'focus-sessions focus-sessions--conversation'} aria-label={label}>
    <div className="focus-sessions__items">{peers.map((peer, index) => {
      const draft = continuity?.getVisual()?.conversationDrafts[peer.id]
      const duplicates = peers.filter(item => item.data.title === peer.data.title)
      const title = peer.data.title === 'Terminal' ? 'Terminal ' + (index + 1) : nodeDisplayTitle(peer.data) + (duplicates.length > 1 ? ' · ' + (duplicates.findIndex(item => item.id === peer.id) + 1) : '')
      const provider = draft?.providerId || configurationText(peer.data.configuration, 'providerId', 'manual')
      const session = sessions[peer.id]
      const native=conversationIdentity[peer.id],nativeProvider=native?.provider.startsWith('web:')?native.provider.slice(4)+' · WEB':native?.provider==='LOCAL'?(locale==='pt-BR'?'Notas locais':'Local notes'):native?.provider?native.provider+' · API':null
      const identity = terminals ? sessions[peer.id] === undefined ? '—' : session ? enumLabel(session.status) : t('ct.noSession') : nativeProvider ?? (provider !== 'manual' ? provider : t('ct.local'))
      const preview = native ? native.title+(native.draft?(locale==='pt-BR'?' · Rascunho salvo':' · Saved draft'):'') : draft?.selection.trim().slice(0,120) || t('ct.draftPreview')
      return <Button variant="ghost" type="button" key={peer.id} aria-current={peer.id === node.id ? 'page' : undefined} aria-label={title + ' · ' + identity} title={terminals ? title + ' · ' + identity : title + '\n' + preview} onClick={() => onSwitch(peer.id)}><span className="focus-sessions__name">{title}</span><small>{identity}</small>{!terminals ? <span className="focus-sessions__preview">{preview}</span> : null}</Button>
    })}</div>
    <Button variant="ghost" type="button" disabled={pending} title={t('ct.createHint')} onClick={onCreate}><Plus size={16} />{terminals ? t('ct.addTerminal') : t('ct.addConversation')}</Button>
  </nav>
}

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
  const label = terminals ? t('ct.sessions') : t('ct.conversations')
  return <nav ref={navigation} className={terminals ? 'focus-sessions focus-sessions--terminal' : 'focus-sessions focus-sessions--conversation'} aria-label={label}>
    <div className="focus-sessions__items">{peers.map((peer, index) => {
      const draft = continuity?.getVisual()?.conversationDrafts[peer.id]
      const duplicates = peers.filter(item => item.data.title === peer.data.title)
      const title = peer.data.title === 'Terminal' ? 'Terminal ' + (index + 1) : nodeDisplayTitle(peer.data) + (duplicates.length > 1 ? ' · ' + (duplicates.findIndex(item => item.id === peer.id) + 1) : '')
      const provider = draft?.providerId || configurationText(peer.data.configuration, 'providerId', 'manual')
      const session = sessions[peer.id]
      const identity = terminals ? sessions[peer.id] === undefined ? '—' : session ? enumLabel(session.status) : t('ct.noSession') : provider !== 'manual' ? provider : t('ct.local')
      const preview = draft?.selection.trim().slice(0,120) || t('ct.draftPreview')
      return <Button variant="ghost" type="button" key={peer.id} aria-current={peer.id === node.id ? 'page' : undefined} aria-label={title + ' · ' + identity} title={terminals ? title + ' · ' + identity : title + '\n' + preview} onClick={() => onSwitch(peer.id)}><span className="focus-sessions__name">{title}</span><small>{identity}</small>{!terminals ? <span className="focus-sessions__preview">{preview}</span> : null}</Button>
    })}</div>
    <Button variant="ghost" type="button" disabled={pending} title={t('ct.createHint')} onClick={onCreate}><Plus size={16} />{terminals ? t('ct.addTerminal') : t('ct.addConversation')}</Button>
  </nav>
}

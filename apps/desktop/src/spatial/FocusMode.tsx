import type { Connection } from '@nodus/domain'
import { ArrowLeft, Heart, MessageSquareText } from 'lucide-react'
import { useEffect, useMemo, useRef } from 'react'
import type { NodusFlowEdge, NodusFlowNode } from '../canvas/canvas-model.js'
import { handoffDestinations } from '../canvas/connection-actions.js'
import { NodeVisualSurface } from '../canvas/NodeVisualSurface.js'
import { ContextInspector } from '../context/ContextInspector.js'
import { BrowserInspector } from '../context/BrowserInspector.js'
import { DiagramEditor } from '../diagram/DiagramEditor.js'
import { NodeTypeIcon } from '../icons.js'
import { keyboardOwnerSelector } from './spatial-model.js'

export function FocusMode({ node, nodes, edges, favorite, favoritePending, onFavorite, onClose }: { readonly node: NodusFlowNode; readonly nodes: readonly NodusFlowNode[]; readonly edges: readonly NodusFlowEdge[]; readonly favorite: boolean; readonly favoritePending: boolean; readonly onFavorite: () => void; readonly onClose: () => void }) {
  const root = useRef<HTMLElement>(null)
  const destinations = useMemo(() => handoffDestinations(node.id, nodes, edges), [edges, node.id, nodes])
  const visualDestinations = useMemo(() => destinations.map(item => ({ ...item, title: nodes.find(candidate => candidate.id === item.id)?.data.title ?? item.type.toLowerCase() })), [destinations, nodes])
  useEffect(() => { root.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true }) }, [node.id])
  if (node.data.nodeType === 'DIAGRAM') return <DiagramEditor projectId={node.data.projectId} nodeId={node.id} nodeTitle={node.data.title} onClose={onClose} />
  const updateConnection: (connection: Connection) => void = () => undefined
  return <section ref={root} className={`focus-mode focus-mode--${node.data.nodeType.toLowerCase()}`} role="dialog" aria-modal="true" aria-label={`${node.data.title} Focus Mode`} onKeyDown={event => {
    if (event.key === 'Escape' && !event.defaultPrevented) { if (event.target instanceof Element && event.target.closest(keyboardOwnerSelector)) return; event.preventDefault(); event.stopPropagation(); onClose(); return }
    if (event.key === 'Tab') { const items = [...(root.current?.querySelectorAll<HTMLElement>('button:not(:disabled),input:not(:disabled),textarea:not(:disabled),select:not(:disabled),[tabindex]:not([tabindex="-1"])') ?? [])]; if (!items.length) return; const first = items[0]!; const last = items.at(-1)!; if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() } else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() } }
  }}>
    <header className="focus-mode__header"><button type="button" className="focus-mode__back" onClick={onClose}><ArrowLeft />Back to Canvas</button><span className="focus-mode__identity"><NodeTypeIcon type={node.data.nodeType} /><span><small>{node.data.nodeType.toLowerCase()} · Focus Mode</small><strong>{node.data.title}</strong></span></span><button type="button" disabled={favoritePending} aria-pressed={favorite} onClick={onFavorite}><Heart fill={favorite ? 'currentColor' : 'none'} />{favorite ? 'Remove favorite' : 'Add favorite'}</button></header>
    <main className="focus-mode__content">
      {node.data.nodeType === 'BROWSER' ? <BrowserInspector embedded projectId={node.data.projectId} nodeId={node.id} onClose={onClose} /> : null}
      {node.data.nodeType === 'NOTE' || node.data.nodeType === 'FILES' ? <section className="focus-mode__embedded-inspector"><ContextInspector embedded projectId={node.data.projectId} node={{ id: node.id, type: node.data.nodeType }} onClose={onClose} handoffDestinations={destinations} onConnectionChanged={updateConnection} /></section> : null}
      {node.data.nodeType === 'TERMINAL' || node.data.nodeType === 'CONVERSATION' ? <div className="focus-mode__node-surface"><NodeVisualSurface id={node.id} data={node.data} destinations={visualDestinations} selected status={node.data.operationalStatus} variant="focus" />{node.data.nodeType === 'CONVERSATION' ? <p className="focus-mode__truth"><MessageSquareText />Provider-neutral explicit capture remains local. Remote history and responses remain unavailable until the Conversation Bridge exposes them.</p> : null}</div> : null}
    </main>
  </section>
}

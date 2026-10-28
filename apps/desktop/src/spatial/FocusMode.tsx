import { nodeDisplayTitle } from '../i18n/built-in-titles.js'
import { Button } from '../appearance/Button.js'
import { t, useLocale, enumLabel } from '../i18n/i18n.js'
import type { Connection } from '@nodus/domain'
import { ArrowLeft, Bot, Heart, ShieldCheck } from 'lucide-react'
import { useMemo, useRef } from 'react'
import type { NodusFlowEdge, NodusFlowNode } from '../canvas/canvas-model.js'
import { handoffDestinations } from '../canvas/connection-actions.js'
import { FocusSurfaceNavigator } from './FocusSurfaceNavigator.js'
import { NodeVisualSurface } from '../canvas/NodeVisualSurface.js'
import { ContextInspector } from '../context/ContextInspector.js'
import { BrowserInspector } from '../context/BrowserInspector.js'
import { DiagramEditor } from '../diagram/DiagramEditor.js'
import { ExecutorGlyph, NodeTypeIcon } from '../icons.js'
import { keyboardOwnerSelector } from './spatial-model.js'
import { useModalFocus } from '../accessibility/useModalFocus.js'
import type { ExecuteWithSource } from '../execution/ExecuteWithDialog.js'

export function FocusMode({ node, nodes, edges, favorite, favoritePending, creationPending, onSwitch, onCreate, onFavorite, onClose }: { readonly node: NodusFlowNode; readonly nodes: readonly NodusFlowNode[]; readonly edges: readonly NodusFlowEdge[]; readonly favorite: boolean; readonly favoritePending: boolean; readonly creationPending: boolean; readonly onSwitch: (id: string) => void; readonly onCreate: () => void; readonly onFavorite: () => void; readonly onClose: () => void }) {
  const pt=useLocale()==='pt-BR'
  const agent=node.data.nodeType==='TERMINAL'&&(node.data.configuration['canvasAgentKind']==='CLI'||node.data.configuration['canvasAgentSetup']===true)

  const root = useRef<HTMLElement>(null)
  useModalFocus(root, node.data.nodeType !== 'DIAGRAM')
  const destinations = useMemo(() => handoffDestinations(node.id, nodes, edges), [edges, node.id, nodes])
  const visualDestinations = useMemo(() => destinations.map(item => ({ ...item, title: nodes.find(candidate => candidate.id === item.id)?.data.title ?? item.type.toLowerCase() })), [destinations, nodes])
  if (node.data.nodeType === 'DIAGRAM') return <DiagramEditor projectId={node.data.projectId} nodeId={node.id} nodeTitle={node.data.title} onClose={onClose} />
  const updateConnection: (connection: Connection) => void = () => undefined
  const execute = (request: ExecuteWithSource) => window.dispatchEvent(new CustomEvent('nodus:execute-request', { detail: { projectId: node.data.projectId, ...request } }))
  const conversationControls = node.data.nodeType === 'CONVERSATION' ? <><Button variant="ghost" type="button" className="focus-mode__back" onClick={onClose}><ArrowLeft />{t("ui.back_to_canvas_7fd47e")}</Button><Button variant="icon" type="button" aria-label={t("ui.permission_center_30c38b")} onClick={() => window.dispatchEvent(new CustomEvent("nodus:permissions-open", { detail: { projectId: node.data.projectId } }))}><ShieldCheck size={16} /></Button><Button variant="ghost" type="button" disabled={favoritePending} className="focus-mode__shortcut" title={t("ct.shortcutHint")} aria-label={t("ct.shortcut")} aria-pressed={favorite} onClick={onFavorite}><Heart fill={favorite ? 'currentColor' : 'none'} /><span>{t("ct.shortcut")}</span></Button></> : undefined;
  const conversationNavigation = node.data.nodeType === 'CONVERSATION' ? <FocusSurfaceNavigator node={node} nodes={nodes} pending={creationPending} onSwitch={onSwitch} onCreate={onCreate} /> : undefined;
  return <section ref={root} tabIndex={-1} className={`focus-mode focus-mode--${node.data.nodeType.toLowerCase()}`} role="dialog" aria-modal="true" aria-label={t("ui.value_focus_mode_6a4e99", { value0: nodeDisplayTitle(node.data) })} onKeyDown={event => {
    if (event.key === 'Escape' && !event.defaultPrevented) { if (event.target instanceof Element && event.target.closest(keyboardOwnerSelector)) return; event.preventDefault(); event.stopPropagation(); onClose(); return }
  }}>
    {node.data.nodeType !== 'CONVERSATION' ? <header className="focus-mode__header"><Button variant="ghost" type="button" className="focus-mode__back" onClick={onClose}><ArrowLeft />{t("ui.back_to_canvas_7fd47e")}</Button><Button variant="icon" type="button" aria-label={t("ui.permission_center_30c38b")} onClick={() => window.dispatchEvent(new CustomEvent("nodus:permissions-open", { detail: { projectId: node.data.projectId } }))}><ShieldCheck size={16} /></Button><span className="focus-mode__identity">{agent?(node.data.configuration['agentSessionId']?<ExecutorGlyph executor={node.data.configuration['executorId']==='claude'?'claude':'codex'}/>:<Bot size={16}/>):<NodeTypeIcon type={node.data.nodeType}/>}<span><small>{agent?(pt?'Agente':'Agent'):enumLabel(node.data.nodeType)} {t("ui.focus_mode_a4e1ad")}</small><strong>{nodeDisplayTitle(node.data)}</strong></span></span><Button variant="ghost" type="button" disabled={favoritePending} className="focus-mode__shortcut" title={t("ct.shortcutHint")} aria-label={t("ct.shortcut")} aria-pressed={favorite} onClick={onFavorite}><Heart fill={favorite ? 'currentColor' : 'none'} /><span>{t("ct.shortcut")}</span></Button></header> : null}
    <main className="focus-mode__content">
      {node.data.nodeType === 'TERMINAL' && !agent ? <FocusSurfaceNavigator node={node} nodes={nodes} pending={creationPending} onSwitch={onSwitch} onCreate={onCreate} /> : null}
      {node.data.nodeType === 'BROWSER' ? <BrowserInspector embedded focus projectId={node.data.projectId} nodeId={node.id} onClose={onClose} /> : null}
      {node.data.nodeType === 'NOTE' || node.data.nodeType === 'FILES' ? <section className="focus-mode__embedded-inspector"><ContextInspector embedded focus projectId={node.data.projectId} node={{ id: node.id, type: node.data.nodeType }} onClose={onClose} handoffDestinations={destinations} onConnectionChanged={updateConnection} onExecute={execute} /></section> : null}
      {node.data.nodeType === 'TERMINAL' || node.data.nodeType === 'CONVERSATION' ? <div className="focus-mode__node-surface"><NodeVisualSurface id={node.id} data={node.data} destinations={visualDestinations} selected status={node.data.operationalStatus} variant="focus" conversationNavigation={conversationNavigation} conversationControls={conversationControls} /></div> : null}
    </main>
  </section>
}

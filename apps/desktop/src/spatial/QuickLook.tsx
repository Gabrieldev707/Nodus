import { Button } from '../appearance/Button.js'
import { t, useLocale } from '../i18n/i18n.js'
import type { NodusFlowNode } from '../canvas/canvas-model.js'
import { FileText, Globe2, MessageSquareText, Network, SquareTerminal, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSessionContext } from '../navigation/SessionContext.js'
import { quickLookCapability } from './spatial-model.js'
import { useModalFocus } from '../accessibility/useModalFocus.js'

export function QuickLook({ node, onClose }: { readonly node: NodusFlowNode; readonly onClose: () => void }) {
  useLocale()

  const continuity = useSessionContext()
  const [content, setContent] = useState('Loading preview…')
  const panel = useRef<HTMLElement>(null)
  useModalFocus(panel)
  const type = node.data.nodeType
  useEffect(() => {
    let disposed = false
    const load = async () => {
      if (!window.nodus) return 'Preview services are unavailable. Reopen Nodus to retry.'
      if (type === 'NOTE') return continuity?.getVisual()?.noteDrafts[node.id]?.markdown ?? (await window.nodus.context.getNote(node.data.projectId, node.id))?.markdown ?? 'Empty Markdown note'
      if (type === 'DIAGRAM') {
        const draft = continuity?.getVisual()?.diagramDrafts[node.id]
        const diagram = draft ?? await window.nodus.context.getDiagram(node.data.projectId, node.id)
        return diagram ? `${diagram.title}\n\n${diagram.elements.map(item => `• ${item.label}`).join('\n') || 'Empty structured diagram'}\n\n${diagram.edges.length} relationships` : 'Empty structured diagram'
      }
      if (type === 'FILES') {
        const entries = await window.nodus.context.filesSnapshot(node.data.projectId, node.id)
        const flatten = (items: typeof entries, depth = 0): string[] => items.flatMap(item => [`${'  '.repeat(depth)}${item.kind === 'DIRECTORY' ? '▸' : '·'} ${item.name}${item.selected ? '  [source]' : ''}`, ...flatten(item.children, depth + 1)])
        return flatten(entries).slice(0, 80).join('\n') || 'No visible files'
      }
      if (type === 'BROWSER') {
        const state = await window.nodus.browser.snapshot(node.data.projectId, node.id); const observation = state.observations.at(-1)
        return observation ? `${observation.title || 'Untitled page'}\n${observation.url}\n\n${observation.text.slice(0, 6000)}` : `${state.session?.currentUrl ?? 'No isolated page open'}\nNo captured page observation`
      }
      if (type === 'TERMINAL') {
        const state = await window.nodus.terminal.snapshot(node.data.projectId, node.id)
        return `${state.session ? `${state.session.status} · pid ${state.session.processId ?? '—'}\n${state.session.cwd}` : 'No shell session'}\n\n${state.scrollback.slice(-8000)}`
      }
      const provider = typeof node.data.configuration['providerId'] === 'string' ? node.data.configuration['providerId'] : null
      return `${provider ?? 'No provider linked'}\n\nConversation Bridge supports explicit user selection only. No remote conversation history is simulated.`
    }
    void load().then(value => { if (!disposed) setContent(value) }, cause => { if (!disposed) setContent(cause instanceof Error ? cause.message : t("ui.preview_unavailable_b99fa6")) })
    return () => { disposed = true }
  }, [continuity, node, type])
  const icon = type === 'NOTE' || type === 'FILES' ? <FileText /> : type === 'DIAGRAM' ? <Network /> : type === 'BROWSER' ? <Globe2 /> : type === 'TERMINAL' ? <SquareTerminal /> : <MessageSquareText />
  const capability = quickLookCapability(type)
  return <div className="quick-look-backdrop" onPointerDown={event => { if (event.target === event.currentTarget) onClose() }}><section ref={panel} className="quick-look" role="dialog" aria-modal="true" aria-label={t("ui.quick_look_value_d119b7", { value0: node.data.title })} tabIndex={-1} onKeyDown={event => {
    if (event.key === 'Escape' || event.key === ' ') { event.preventDefault(); event.stopPropagation(); onClose(); return }
  }}>
    <header><span>{icon}<small>{t("ui.quick_look_value_1dc74e", { value0: capability.label })}</small><strong>{node.data.title}</strong></span><Button variant="icon" type="button" aria-label={t("ui.close_quick_look_8c9e20")} onClick={onClose}><X /></Button></header>
    <pre tabIndex={0}>{content}</pre><footer>{t("ui.read_only_preview_space_or_esc_to_close_0b1913")}</footer>
  </section></div>
}

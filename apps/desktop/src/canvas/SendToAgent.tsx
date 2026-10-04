import type { Source } from '@nodus/domain'
import { useEffect, useRef, useState } from 'react'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'

/** Local command UI. Remote provider content has no access to this boundary. */
export function SendToAgent({ projectId, nodeId, providerId, selectedText, instruction: initialInstruction, onClose }: { projectId: string; nodeId: string; providerId: string; selectedText: string; instruction: string; onClose: () => void }) {
  const [sources, setSources] = useState<readonly Source[]>([]), [selected, setSelected] = useState<string[]>([]), [instruction, setInstruction] = useState(initialInstruction)
  const [pending, setPending] = useState(false), [error, setError] = useState<string | null>(null), guard = useRef(false)
  useEffect(() => { let active = true; void window.nodus!.context.listSources(projectId).then(value => { if (active) setSources(value) }).catch(() => { if (active) setError('Sources could not be loaded') }); return () => { active = false } }, [projectId])
  const prepare = async () => {
    if (guard.current || !instruction.trim()) return
    guard.current = true; setPending(true); setError(null)
    try {
      const result = await window.nodus!.conversation.propose({ projectId, nodeId, providerId: ['chatgpt', 'claude', 'gemini'].includes(providerId) ? providerId : 'manual', instruction, selectedText, sourceIds: selected })
      window.dispatchEvent(new CustomEvent('nodus:execute-request', { detail: { projectId, source: { kind: 'HANDOFF', id: result.handoff.id }, instruction: result.handoff.instruction, label: `Conversation Handoff ${result.handoff.id.slice(0, 8)}` } }))
      onClose()
    } catch (cause) { guard.current = false; setError(cause instanceof Error ? cause.message : 'Handoff could not be compiled. Nothing was executed.') }
    finally { setPending(false) }
  }
  return <NavigationDialog title="Send to Agent" onClose={() => { if (!pending) onClose() }}><p>Creates an immutable local Handoff from this excerpt and the Sources you choose. Next, select an executor and review its exact payload before Run.</p><label>Instruction<textarea aria-label="Agent instruction" value={instruction} disabled={pending} onChange={event => setInstruction(event.target.value)} /></label><details><summary>Conversation excerpt · explicit selection</summary><pre tabIndex={0}>{selectedText}</pre></details><fieldset><legend>Include Sources</legend>{sources.map(source => <label key={source.id}><input type="checkbox" checked={selected.includes(source.id)} disabled={pending} onChange={event => setSelected(event.target.checked ? [...selected, source.id] : selected.filter(id => id !== source.id))} />{source.type} · {source.locator.path ?? source.locator.url ?? source.id.slice(0, 8)}</label>)}{!sources.length ? <p>No additional Sources. The explicit excerpt is sufficient.</p> : null}</fieldset><p>Other conversations, unchosen Sources and external accounts are excluded.</p><button type="button" disabled={pending || !instruction.trim()} onClick={() => void prepare()}>{pending ? 'Compiling...' : 'Prepare Handoff'}</button><button type="button" disabled={pending} onClick={onClose}>Cancel</button>{error ? <p role="alert">{error}</p> : null}</NavigationDialog>
}

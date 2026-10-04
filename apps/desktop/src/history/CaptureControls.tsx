import { useEffect, useRef, useState } from 'react'
import type { ArchiveCaptureInput, CapturePolicy } from '@nodus/domain'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'

export const policyLabels: Record<CapturePolicy, string> = { OFF: 'Capture off', ASK: 'Ask before saving', ALWAYS: 'Auto-save eligible Nodus activity' }
export function CapturePolicyControl() {
  const [policy, setPolicy] = useState<CapturePolicy | null>(null); const [error, setError] = useState('')
  useEffect(() => { void window.nodus?.archive.policy().then(setPolicy).catch(() => setError('Capture settings unavailable')) }, [])
  return <div className="history-policy"><label>History capture policy<select aria-label="History capture policy" value={policy ?? 'OFF'} disabled={!policy} onChange={event => { const next = event.target.value as CapturePolicy; void window.nodus?.archive.setPolicy(next).then(setPolicy).catch(() => setError('Policy was not saved')) }}>{Object.entries(policyLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><small>Global setting · default Off. Eligible activity means an explicit Conversation Use as Source or Add to Handoff action. Draft edits and external pages are never auto-captured. Explicit Save to History and imports work with capture Off.</small>{error ? <p role="alert">{error}</p> : null}</div>
}
export function ConversationArchiveCapture({ projectId, nodeId, provider, content, eligibleEvent }: { projectId: string; nodeId: string; provider: string; content: string; eligibleEvent: string }) {
  const [policy, setPolicy] = useState<CapturePolicy | null>(null); const [status, setStatus] = useState('Not archived'); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const [ask, setAsk] = useState<ArchiveCaptureInput | null>(null)
  useEffect(() => { setStatus('Not archived') }, [content,provider])
  const previous = useRef(eligibleEvent)
  const pending = useRef<ArchiveCaptureInput | null>(null)
  useEffect(() => { void window.nodus?.archive.policy().then(setPolicy).catch(() => setError('History capture unavailable')) }, [])
  const input = (mode: 'EXPLICIT' | 'ELIGIBLE_LOCAL_EVENT'): ArchiveCaptureInput => ({ requestId: crypto.randomUUID(), projectId, originNodeId: nodeId, title: `${provider === 'manual' ? 'Local Conversation' : provider} capture`, sourceKind: provider === 'chatgpt' ? 'CHATGPT_WEB' : provider === 'claude' ? 'CLAUDE_WEB' : provider === 'gemini' ? 'GEMINI_WEB' : 'NODUS_CONVERSATION', providerId: ['chatgpt','claude','gemini'].includes(provider) ? provider as 'chatgpt' | 'claude' | 'gemini' : null, content, captureMethod: 'EXPLICIT_USER_PASTE', mode })
  const save = async (value: ArchiveCaptureInput) => {
    if (!window.nodus) return
    setBusy(true); setError(''); pending.current = value
    try {
      const result = await window.nodus.archive.capture(value)
      if (result.status === 'ASK_REQUIRED') { setAsk(value); setStatus('Not archived · awaiting your choice') }
      else { setAsk(null); pending.current = null; setStatus(result.status === 'CAPTURED' ? 'Captured in History' : 'Not archived') }
      setPolicy(await window.nodus.archive.policy())
    } catch { setError('History capture failed. Your local content remains available. Retry uses the same capture request.') }
    finally { setBusy(false) }
  }
  useEffect(() => {
    if (eligibleEvent === previous.current) return
    previous.current = eligibleEvent
    if (eligibleEvent && content.trim()) void save(input('ELIGIBLE_LOCAL_EVENT'))
  }, [eligibleEvent])
  return <div className="conversation-history-capture"><small>{policy ? policyLabels[policy] : 'Loading capture policy…'} · <span role="status">{status}</span></small><button type="button" disabled={busy || !content.trim()} onClick={() => void save(input('EXPLICIT'))}>Save to History</button>{error ? <><small role="alert">{error}</small><button type="button" disabled={busy} onClick={() => { if (pending.current) void save(pending.current) }}>Retry archive</button></> : null}{ask ? <NavigationDialog title="Save this capture to History?" onClose={() => void save({ ...ask, decision: false })}><p>Save the explicit local excerpt as an immutable historical record? No provider history is read.</p><button type="button" disabled={busy} onClick={() => void save({ ...ask, decision: true })}>Save capture</button><button type="button" disabled={busy} onClick={() => void save({ ...ask, decision: false })}>Do not archive</button></NavigationDialog> : null}</div>
}

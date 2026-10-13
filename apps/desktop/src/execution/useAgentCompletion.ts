import { useEffect, useRef, useState } from 'react'
import { completedTransitions } from './agent-polish-model.js'
/** Metadata observation only. Completion never invokes navigation or moves focus. */
export function useAgentCompletion(projectId: string | null) {
  const [completed,setCompleted] = useState<readonly string[]>([]), previous = useRef(new Map<string,string>())
  useEffect(() => {
    previous.current.clear(); setCompleted([]); if (!projectId) return
    let live = true, busy = false
    const refresh = async () => { if (busy) return; busy = true; try { const snapshot = await window.nodus!.execution.workspace(projectId); if (live) { const done = completedTransitions(previous.current,snapshot.entries); previous.current = new Map(snapshot.entries.map(v => [v.id,v.status])); if (done.length) setCompleted(current => [...new Set([...current,...done])].slice(-100)) } } catch { /* The session surface owns visible fetch errors. */ } finally { busy = false } }
    void refresh(); const timer = setInterval(() => void refresh(),1000)
    const seen = (event: Event) => { const value = (event as CustomEvent<{projectId: string;sessionId: string}>).detail; if(value?.projectId === projectId)setCompleted(current => current.filter(id => id !== value.sessionId)) }
    window.addEventListener('nodus:agent-session-seen',seen)
    return () => { live = false; clearInterval(timer); window.removeEventListener('nodus:agent-session-seen',seen) }
  },[projectId])
  return completed
}

import type { AgentSession } from '@nodus/domain'
import { Button } from '../appearance/Button.js'
/** Compatibility entry point; the project Agents view owns session creation and UI. */
export function AgentSessionsPanel({projectId}: {readonly projectId:string; readonly cwd:string; readonly onOpenNode:(id:string)=>void; readonly onPrepare:(session:AgentSession)=>void}) {
 return <Button variant="secondary" onClick={()=>window.dispatchEvent(new CustomEvent('nodus:agent-session-open',{detail:{projectId}}))}>Agents · Codex / Claude Code</Button>
}

import { IdentityLabel } from '../appearance/IdentityLabel.js'
import { useLocale } from '../i18n/i18n.js'
import type { AgentSession } from '@nodus/domain'
import { Button } from '../appearance/Button.js'
/** Compatibility entry point; the project Agents view owns session creation and UI. */
export function AgentSessionsPanel({projectId}: {readonly projectId:string; readonly cwd:string; readonly onOpenNode:(id:string)=>void; readonly onPrepare:(session:AgentSession)=>void}) {
 const pt=useLocale()==='pt-BR'
 return <Button variant="secondary" onClick={()=>window.dispatchEvent(new CustomEvent('nodus:agent-session-open',{detail:{projectId}}))}><span className="agent-provider-links">{pt?'Agentes':'Agents'} · <IdentityLabel identity="codex" label="Codex"/> / <IdentityLabel identity="claude" label="Claude Code"/></span></Button>
}

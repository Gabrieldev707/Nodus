import { Braces, NotebookPen } from 'lucide-react'
import { ExecutorGlyph, ProviderGlyph } from '../icons.js'
import './identity-label.css'
export function identityKind(value:string|null|undefined) {
 const key=(value??'').toLowerCase().replace(/^web:/,'').split(' · ')[0]!.replace(/[ _]/g,'-')
 if(['codex','codex-cli','chatgpt','chatgpt-web','openai','gpt'].includes(key))return 'chatgpt'
 if(['claude','claude-web','claude-code','anthropic'].includes(key))return 'claude'
 if(['gemini','gemini-web'].includes(key))return 'gemini'
 if(['api','openrouter','llm-api'].includes(key))return 'api'
 if(['shell','powershell','pwsh','cmd','terminal'].includes(key))return 'shell'
 if(['local','manual','nodus-conversation','manual-import'].includes(key))return 'local'
 return null
}
export function IdentityGlyph({identity}:{identity:string|null|undefined}) {const kind=identityKind(identity);return kind==='chatgpt'||kind==='claude'||kind==='gemini'?<ProviderGlyph provider={kind}/>:kind==='api'?<Braces size={18} aria-hidden="true"/>:kind==='shell'?<ExecutorGlyph executor="shell"/>:kind==='local'?<NotebookPen size={18} aria-hidden="true"/>:null}
export function IdentityLabel({identity,label}:{identity:string|null|undefined;label?:string}){return <span className="identity-label" data-identity={identityKind(identity)??undefined}><IdentityGlyph identity={identity}/><span translate="no">{label??identity??'—'}</span></span>}

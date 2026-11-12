import { IdentitySelect } from '../appearance/IdentitySelect.js'
import { useEffect, useRef, useState } from 'react'
import type { ExecutionProfile, NativeProviderStatus } from '@nodus/domain'
import { Bot, Braces, Check, ChevronDown, X } from 'lucide-react'
import { Button } from '../appearance/Button.js'
import { NavigationDialog } from '../navigation/NavigationDialogs.js'
import { ExecutorGlyph, ProviderGlyph } from '../icons.js'
import { useLocale } from '../i18n/i18n.js'
import { useEditor } from './EditorContext.js'
import { createCanvasBlock } from './create-canvas-block.js'
import { userMessage } from '../i18n/user-message.js'
type Bridge = NonNullable<typeof window.nodus>['execution']
type Catalog = Awaited<ReturnType<Bridge['catalog']>>
type CliAgent = { readonly kind: 'codex' | 'claude'; readonly profileId: string }

// The last CLI agent created on a Canvas, so the dock can add the next one in a single click.
const lastAgentKey = 'nodus.lastCanvasAgent'
export function lastCanvasAgent(): CliAgent | null {
  try { const value = JSON.parse(localStorage.getItem(lastAgentKey) ?? 'null') as CliAgent | null; return value && (value.kind === 'codex' || value.kind === 'claude') && typeof value.profileId === 'string' ? value : null } catch { return null }
}
function rememberCanvasAgent(agent: CliAgent) { try { localStorage.setItem(lastAgentKey, JSON.stringify(agent)) } catch { /* Remembering is a convenience only. */ } }

/** Creates a CLI agent block bound to an execution profile; creating it never sends a task. */
export async function createCanvasAgent(editor: ReturnType<typeof useEditor>, projectId: string, flush: () => Promise<void>, agent: CliAgent, existingNodeId: string | null = null): Promise<string> {
  await flush()
  const bridge = window.nodus!.execution
  const profiles = await bridge.profiles(projectId)
  const profile = profiles.find(item => item.id === agent.profileId && item.executorId === agent.kind) ?? profiles.find(item => item.executorId === agent.kind && item.isDefault) ?? profiles.find(item => item.executorId === agent.kind) ?? await bridge.saveProfile({ projectId, name: agent.kind === 'codex' ? 'Codex' : 'Claude Code', kind: 'CUSTOM', executorId: agent.kind, model: null, reasoningMode: null, sandboxMode: null, permissionMode: null, isDefault: false })
  const id = existingNodeId ?? createCanvasBlock(editor, 'TERMINAL', { width: 720, height: 560 })
  await flush(); await bridge.bindCanvasAgent({ projectId, nodeId: id, kind: 'CLI', profileId: profile.id })
  rememberCanvasAgent({ kind: agent.kind, profileId: profile.id })
  window.dispatchEvent(new CustomEvent('nodus:canvas-persisted'))
  return id
}
export function CanvasAgentPicker({projectId,flush,onClose,existingNodeId=null}:{projectId:string;flush:()=>Promise<void>;onClose:()=>void;existingNodeId?:string|null}) {
  const pt=useLocale()==='pt-BR', T=(en:string,br:string)=>pt?br:en, editor=useEditor()
  const [catalog,setCatalog]=useState<Catalog|null>(null),[profiles,setProfiles]=useState<readonly ExecutionProfile[]>([]),[api,setApi]=useState<readonly NativeProviderStatus[]>([])
  const [kind,setKind]=useState<'codex'|'claude'|'api'>(()=>lastCanvasAgent()?.kind??'codex'),[profileId,setProfile]=useState(()=>lastCanvasAgent()?.profileId??''),[provider,setProvider]=useState<'OPENAI'|'ANTHROPIC'|'GEMINI'>('OPENAI'),[pending,setPending]=useState(false),[error,setError]=useState<string|null>(null)
  const locked=useRef(false), created=useRef<string|null>(existingNodeId)
  useEffect(()=>{let active=true;void Promise.all([window.nodus!.execution.catalog(),window.nodus!.execution.profiles(projectId),window.nodus!.execution.canvasApiProviders(projectId)]).then(([c,p,a])=>{if(active){setCatalog(c);setProfiles(p);setApi(a);const ready=a.find(v=>v.credentialConfigured&&v.secureStorageAvailable&&v.model);if(ready)setProvider(ready.provider as typeof provider)}},()=>{if(active)setError(T('Could not read agent choices.','Não foi possível carregar as opções de agente.'))});return()=>{active=false}},[projectId])
  const availableProfiles=profiles.filter(p=>p.executorId===kind), selectedProfile=availableProfiles.find(p=>p.id===profileId)??availableProfiles.find(p=>p.isDefault)??availableProfiles[0]
  const chosenApi=api.find(p=>p.provider===provider), apiReady=Boolean(chosenApi?.credentialConfigured&&chosenApi.secureStorageAvailable&&chosenApi.model)
  const adapter=catalog?.find(a=>a.capabilities.adapterId===kind), cliReady=Boolean(adapter?.availability?.available)
  const create=async()=>{if(locked.current)return;locked.current=true;setPending(true);setError(null);try{
    await flush();const bridge=window.nodus!.execution
    if(kind==='api'){
      const id=created.current??createCanvasBlock(editor,'CONVERSATION');created.current=id;await flush();await bridge.bindCanvasAgent({projectId,nodeId:id,kind:'API',provider})
      window.dispatchEvent(new CustomEvent('nodus:canvas-persisted'))
    }else created.current=await createCanvasAgent(editor,projectId,flush,{kind,profileId:selectedProfile?.id??''},created.current)
    onClose()
  }catch(cause){setError(cause instanceof Error ? userMessage(cause) :T('Could not create this agent.','Não foi possível criar este agente.'))}finally{locked.current=false;setPending(false)}}
  return <NavigationDialog size="M" family="session" title={T('Agent on Canvas','Agente no Canvas')} onClose={()=>{if(!pending)onClose()}}><p>{T('Choose how this block will work. Creating it does not send a task.','Escolha como o bloco vai trabalhar. Criar não envia uma tarefa.')}</p>
    <div className={`canvas-agent-choices${existingNodeId?' canvas-agent-choices--cli':''}`}>{(['codex','claude','api'] as const).filter(value=>!existingNodeId||value!=='api').map(value=>{const a=catalog?.find(item=>item.capabilities.adapterId===value), ready=value==='api'||Boolean(a?.availability?.available);return <Button key={value} variant="secondary" aria-pressed={kind===value} disabled={pending||!catalog||!ready} onClick={()=>{setKind(value);setProfile('')}}>{value==='api'?<Braces aria-hidden="true"/>:<ExecutorGlyph executor={value}/>}<span><strong>{value==='codex'?'Codex':value==='claude'?'Claude Code':'API'}</strong><small>{value==='api'?T('Conversation through a configured API','Conversa por API configurada'):ready?T('Managed CLI session','Sessão CLI gerenciada'):!catalog?T('Checking…','Verificando…'):T('CLI unavailable','CLI indisponível')}</small></span></Button>})}</div>
    {kind==='api'?<><label className="canvas-agent-field"><span><Braces size={14}/>{T('API provider','Provedor API')}</span><IdentitySelect label={T('API provider','Provedor API')} value={provider} disabled={pending} onChange={value=>setProvider(value as typeof provider)} options={[{value:'OPENAI',label:'OpenAI',identity:'openai'},{value:'ANTHROPIC',label:'Claude',identity:'claude'},{value:'GEMINI',label:'Gemini',identity:'gemini'}]}/></label><div className="canvas-api-info"><ProviderGlyph provider={provider==='OPENAI'?'chatgpt':provider==='ANTHROPIC'?'claude':'gemini'}/><p>{apiReady?T('Configured model: ','Modelo configurado: ')+chosenApi!.model:T('Configure a protected key and model in a Conversation in API mode first.','Configure uma chave protegida e um modelo em uma Conversa no modo API primeiro.')}</p></div><small>{T('API requests follow provider billing. This block uses the native conversation; it does not execute CLI tools.','Solicitações API seguem a cobrança do provedor. Este bloco usa a conversa nativa; não executa ferramentas de CLI.')}</small></>:<label className="canvas-agent-field"><span><ChevronDown size={14}/>{T('Execution profile','Perfil de execução')}</span><IdentitySelect label={T('Execution profile','Perfil de execução')} disabled={pending} value={selectedProfile?.id??''} onChange={setProfile} options={availableProfiles.length?availableProfiles.map(p=>({value:p.id,label:p.name,identity:p.executorId})):[{value:'',label:T('CLI defaults','Padrões da CLI'),identity:kind}]}/></label>}
    <div className="canvas-agent-actions"><Button variant="ghost" disabled={pending} onClick={onClose}><X size={15}/>{T('Cancel','Cancelar')}</Button><Button variant="primary" disabled={pending||!catalog||(kind==='api'?!apiReady:!cliReady)} onClick={()=>void create()}><Check size={15}/>{pending?T('Creating…','Criando…'):T('Create agent on Canvas','Criar agente no Canvas')}</Button></div>{error?<p role="alert">{error}</p>:null}<small><Bot size={12}/> {T('Context, permissions and task dispatch remain explicit.','Contexto, permissões e envio de tarefa continuam explícitos.')}</small>
  </NavigationDialog>
}

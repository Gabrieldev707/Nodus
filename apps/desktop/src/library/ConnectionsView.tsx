import { useEffect, useState } from 'react'
import { ArrowRight, ChevronRight, Snowflake, ShieldCheck } from 'lucide-react'
import type { NativeProvider, NativeProviderStatus } from '@nodus/domain'
import type { ChatGPTAccountStatus } from '../../electron/shared/chatgpt-account.js'
import { ProviderGlyph } from '../icons.js'
import { Button } from '../appearance/Button.js'
import { t, useLocale, getAdvancedMode } from '../i18n/i18n.js'
import { BuilderConnectionSettings } from './BuilderRemoteControls.js'
import { GitHubConnectionCard } from './GitHubConnectionCard.js'
import { NodusMcpSection } from './NodusMcpSection.js'
import { IntegrationGlyph } from './IntegrationGlyph.js'
import './connections.css'

const providers = [
  { id: 'chatgpt', name: 'ChatGPT', api: 'OPENAI' },
  { id: 'claude', name: 'Claude', api: 'ANTHROPIC' },
  { id: 'gemini', name: 'Gemini', api: 'GEMINI' },
] as const
const deferred = [{ id: 'mcp', name: 'MCP remoto (HTTPS)' }, { id: 'drive', name: 'Google Drive' }, { id: 'calendar', name: 'Google Calendar' }, { id: 'mail', name: 'Gmail' }, { id: 'notion', name: 'Notion' }]

export function ConnectionsView({ onCanvas, onPermissions, onGitHub, setupMode = false, onConversation, onOpenProject, currentProjectId = null }: {
  onCanvas: () => void; onPermissions: () => void; onGitHub: () => void
  onConversation?: ((provider: NativeProvider) => void | Promise<void>) | undefined
  /** Offered when no project is open: AI access lives in a project conversation. */
  onOpenProject?: (() => void | Promise<void>) | undefined
  setupMode?: boolean; currentProjectId?: string | null
}) {
  const pt = useLocale() === 'pt-BR', text = (br: string, en: string) => pt ? br : en
  const [selected, setSelected] = useState<(typeof providers)[number]['id']>('chatgpt')
  const [observed, setObserved] = useState<{ projectId: string; api: readonly NativeProviderStatus[]; account: ChatGPTAccountStatus | null } | null>(null)
  const [checking, setChecking] = useState(false), [pending, setPending] = useState(false), [failure, setFailure] = useState<string | null>(null)
  useEffect(() => {
    let active = true
    setObserved(null); setFailure(null)
    if (!currentProjectId || !window.nodus) return
    setChecking(true)
    void window.nodus.canvas.snapshot(currentProjectId).then(async canvas => {
      const node = canvas.nodes.find(item => item.type === 'CONVERSATION')
      if (!node) return
      const [snapshot, account] = await Promise.all([window.nodus!.nativeConversation.snapshot(currentProjectId, node.id), window.nodus!.nativeConversation.chatgptStatus({ projectId: currentProjectId, nodeId: node.id }).catch(() => null)])
      if (active) setObserved({ projectId: currentProjectId, api: snapshot.providers, account })
    }).catch(() => { if (active) setFailure(text('Não foi possível verificar as conexões. Abra a conversa para tentar novamente.', 'Could not check connections. Open the conversation to try again.')) }).finally(() => { if (active) setChecking(false) })
    return () => { active = false }
  }, [currentProjectId])
  const current = observed?.projectId === currentProjectId ? observed : null
  const selectedProvider = providers.find(item => item.id === selected)!
  const status = (id: typeof selected) => {
    const provider = providers.find(item => item.id === id)!, config = current?.api.find(item => item.provider === provider.api)
    if (checking) return text('Verificando…', 'Checking…')
    if (id === 'chatgpt' && current?.account?.state === 'CONNECTED') return text('Conta conectada', 'Account connected')
    if (config?.qualification === 'RESPONSE_OBSERVED') return text('Resposta API recebida', 'API response received')
    if (config?.credentialConfigured) return text('API configurada', 'API configured')
    if (!currentProjectId) return text('Abra um projeto para conectar', 'Open a project to connect')
    return current ? text('Configuração necessária', 'Setup needed') : text('Verificar na conversa', 'Check in conversation')
  }
  const open = async (provider: NativeProvider) => {
    if (!onConversation || pending) return
    setPending(true); setFailure(null)
    try { await onConversation(provider) } catch { setFailure(text('Não foi possível abrir a conversa. Seu conteúdo foi preservado.', 'Could not open the conversation. Your content was preserved.')) } finally { setPending(false) }
  }
  return <section className="library-view connections-view" aria-label={text('Conexões', 'Connections')}>
    <header className="connections-heading"><div><h2>{text('Conexões', 'Connections')}</h2><p>{text('Suas contas e ferramentas, no mesmo espaço.', 'Your accounts and tools, in one space.')}</p></div>{!setupMode ? <div className="github-actions"><Button variant="ghost" onClick={onPermissions}><ShieldCheck size={16}/>{text('Permissões', 'Permissions')}</Button><Button variant="ghost" actionIcon="back" onClick={onCanvas}>{text('Voltar ao Canvas', 'Back to Canvas')}</Button></div> : null}</header>
    <section className="connections-section" aria-labelledby="connections-ai-title"><header><h3 id="connections-ai-title">{text('Inteligência artificial', 'Artificial intelligence')}</h3><p>{text('Escolha o serviço e configure o acesso na conversa do projeto.', 'Choose a service and configure access in the project conversation.')}</p></header>
      <div className="connections-split"><nav className="connections-provider-list" aria-label={text('Serviços de IA', 'AI services')}>{providers.map(provider => <button type="button" key={provider.id} className="connections-provider-row" aria-pressed={selected === provider.id} onClick={() => setSelected(provider.id)}><ProviderGlyph provider={provider.id}/><span><strong>{provider.name}</strong><small>{status(provider.id)}</small></span><ChevronRight size={15}/></button>)}</nav>
        <div className="connections-provider-detail"><header><ProviderGlyph provider={selected}/><h4>{selectedProvider.name}</h4></header><p>{selected === 'chatgpt' ? text('Converse dentro do Nodus com sua conta ChatGPT ou com uma chave de API da OpenAI.', 'Chat inside Nodus with your ChatGPT account or an OpenAI API key.') : text(`Converse dentro do Nodus com a API ${selected === 'claude' ? 'Anthropic' : 'Gemini'}. O acesso da assinatura pelo modo WEB depende da compatibilidade do serviço.`, `Chat inside Nodus with the ${selected === 'claude' ? 'Anthropic' : 'Gemini'} API. Subscription access through WEB mode depends on service compatibility.`)}</p>
          <p className="connections-observed" role="status">{status(selected)}</p>{!setupMode && !onConversation ? <div className="connections-provider-actions connections-needs-project"><p>{text('A conta e a chave de API ficam na conversa de um projeto. Abra a pasta de um projeto para conectar.', 'Your account and API key live in a project conversation. Open a project folder to connect.')}</p>{onOpenProject ? <Button variant="primary" onClick={() => void onOpenProject()}>{text('Abrir pasta do projeto', 'Open project folder')}<ArrowRight size={15}/></Button> : null}</div> : null}{!setupMode && onConversation ? <div className="connections-provider-actions">{selected === 'chatgpt' ? <Button variant="primary" disabled={!onConversation || pending} onClick={() => void open('CHATGPT')}>{text('Abrir ChatGPT', 'Open ChatGPT')}<ArrowRight size={15}/></Button> : null}<Button variant={selected === 'chatgpt' ? 'secondary' : 'primary'} disabled={!onConversation || pending} onClick={() => void open(selectedProvider.api)}>{text('Configurar API', 'Configure API')}<ArrowRight size={15}/></Button></div> : null}
          <small>{text('As credenciais e o histórico de cada serviço ficam separados. O uso segue os limites do provedor.', 'Credentials and history stay separate for each service. Usage follows provider limits.')}</small>
        </div>
      </div>{failure ? <p role="alert">{failure}</p> : null}
    </section>
    <section className="connections-section" aria-labelledby="connections-tools-title"><header><h3 id="connections-tools-title">{text('Ferramentas', 'Tools')}</h3><p>{text('Controle o acesso ao seu trabalho.', 'Control access to your work.')}</p></header><GitHubConnectionCard {...(!setupMode ? { onOpen: onGitHub } : {})}/></section>
    {/* Itens que ainda não existem só aparecem no modo avançado, para não parecerem opções disponíveis. */}
    {getAdvancedMode() ? <>
    <section className="connections-local-sources" aria-label={text('Fontes locais', 'Local Sources')}><header><IntegrationGlyph service="manual"/><h4>{text('Fontes locais', 'Local Sources')}</h4><small>{text('Disponível', 'Available')}</small></header><p>{text('Escolha e capture apenas o contexto que você quer usar no projeto.', 'Choose and capture only the context you want to use in your project.')}</p><Button variant="secondary" onClick={onCanvas}>{t('ui.use_explicit_sources_db5b0d')}</Button></section>
    <section className="connections-local-sources" aria-label={text('Pesquisa web', 'Web research')}><header><IntegrationGlyph service="search"/><h4>{text('Pesquisa web', 'Web research')}</h4><small>{t('hp.connectorNotConfigured')}</small></header><p>{text('A pesquisa automática ainda não está disponível. Você pode adicionar fontes escolhidas por você.', 'Automatic research is not available yet. You can add Sources you choose yourself.')}</p></section>
    {!setupMode ? <NodusMcpSection currentProjectId={currentProjectId}/> : null}
    {!setupMode ? <details className="connections-builder"><summary>{text('Assistência opcional do Builder', 'Optional Builder assistance')}</summary><BuilderConnectionSettings/></details> : null}
    <details className="connections-deferred"><summary><Snowflake size={16}/>{text('Para depois', 'Deferred')}<span>{deferred.length}</span></summary><p>{text('Estas integrações estão pausadas. Voltaremos a elas em uma próxima etapa.', 'These integrations are paused. We will return to them in a future stage.')}</p><ul>{deferred.map(item => <li key={item.id}><IntegrationGlyph service={item.id}/><span>{item.name}</span><small>{text('Pausado', 'Paused')}</small></li>)}</ul></details>
    </>: null}
  </section>
}

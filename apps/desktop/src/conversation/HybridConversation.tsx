import {SendToAgent} from '../canvas/SendToAgent.js'
import {ExecuteWithDialog,type ExecuteWithSource} from '../execution/ExecuteWithDialog.js'
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { NativeConversation, NativeConversationSnapshot, NativeMessage, NativeProvider, Source } from '@nodus/domain';
import { Button } from '../appearance/Button.js';
import { useLocale } from '../i18n/i18n.js';
import { SafeAgentMarkdown } from '../execution/SafeAgentMarkdown.js';
import { PermissionRequests } from '../permissions/PermissionCenter.js';
import { ProviderFocusControls } from '../canvas/ProviderFocusControls.js';
import { CanvasVisibility } from '../canvas/CanvasVisibility.js';
import { useSpatialNavigation } from '../spatial/SpatialNavigation.js';
import { useSessionContext } from '../navigation/SessionContext.js';
import './hybrid-conversation.css';
type Attachment = {
    name: string;
    text: string;
};
const choices = [['LOCAL', 'Local'], ['web:chatgpt', 'ChatGPT · WEB'], ['OPENAI', 'OpenAI · API'], ['web:claude', 'Claude · WEB'], ['ANTHROPIC', 'Anthropic · API'], ['web:gemini', 'Gemini · WEB'], ['GEMINI', 'Gemini · API']] as const;
const api = () => { if (!window.nodus?.nativeConversation)
    throw Error('Reopen Nodus to load native Conversation.'); return window.nodus.nativeConversation; };
export function HybridConversation({ projectId, nodeId, full, focus, legacy }: {
    projectId: string;
    nodeId: string;
    full: boolean;
    focus: boolean;
    legacy: ReactNode;
}) {
    const [handoffSourceIds,setHandoffSourceIds]=useState<string[]>([])
    const [handoffMessage,setHandoffMessage]=useState<NativeMessage|null>(null),[review,setReview]=useState<ExecuteWithSource|null>(null)
    const pt = useLocale() === 'pt-BR', label = (en: string, br: string) => pt ? br : en;
    const spatial = useSpatialNavigation(), visible = useContext(CanvasVisibility), continuity = useSessionContext();
    const ownsView = visible && (focus || !spatial?.overlayActive);
    const [snapshot, setSnapshot] = useState<NativeConversationSnapshot>({ conversations: [], selectedId: null, providers: [] });
    const [thread, setThread] = useState<NativeConversation | null>(null), [mode, setMode] = useState('LOCAL');
    const [messages, setMessages] = useState<NativeMessage[]>([]), [total, setTotal] = useState(0), [earlier, setEarlier] = useState(false);
    const [draft, setDraft] = useState(''), [attachments, setAttachments] = useState<Attachment[]>([]), [sourceIds, setSourceIds] = useState<string[]>([]);
    const [sources, setSources] = useState<Source[]>([]), [historyOpen, setHistoryOpen] = useState(false), [contextOpen, setContextOpen] = useState(false), [legacyOpen, setLegacyOpen] = useState(false);
    const [configOpen, setConfigOpen] = useState(false), [model, setModel] = useState(''), [secret, setSecret] = useState(''), [busy, setBusy] = useState(false), [switching, setSwitching] = useState(full);
    const [error, setError] = useState<string | null>(null), [receipt, setReceipt] = useState(''), [includeHistory, setIncludeHistory] = useState(true), [tail, setTail] = useState(false);
    const current = useRef<NativeConversation | null>(null), edit = useRef({ draft: '', attachments: [] as Attachment[], sourceIds: [] as string[] }), saves = useRef(Promise.resolve()), dirty = useRef(false);
    const scroller = useRef<HTMLDivElement>(null), composer = useRef<HTMLTextAreaElement>(null), follows = useRef(true), sending = useRef(false), alive = useRef(true);
    const positions = useRef(new Map<string, number>());
    const recoveredPending = messages.some(m => m.status === 'PENDING'), requestActive = busy || recoveredPending;
    const scope = { projectId, nodeId }, web = mode.startsWith('web:'), config = snapshot.providers.find(p => p.provider === mode);
    const fail = (cause: unknown) => { if (alive.current)
        setError(cause instanceof Error ? cause.message : label('Conversation unavailable. Your saved work is preserved.', 'Conversa indisponível. Seu trabalho salvo foi preservado.')); };
    const flush = () => {
        const item = current.current, captured = edit.current;
        if (!item || !dirty.current)
            return saves.current;
        dirty.current = false;
        const task = saves.current.then(async () => {
            const owner = current.current?.id === item.id ? current.current : item;
            const saved = await api().draft({ ...scope, conversationId: item.id, draft: captured.draft, attachments: captured.attachments, sourceIds: captured.sourceIds, expectedVersion: owner!.draftVersion });
            if (current.current?.id === item.id) {
                current.current = saved;
                if (alive.current)
                    setThread(saved);
            }
        });
        saves.current = task.catch(cause => { dirty.current = true; fail(cause); });
        return task;
    };
    const refresh = async () => { const value = await api().snapshot(projectId, nodeId); if (alive.current)
        setSnapshot(value); return value; };
    const open = async (item: NativeConversation) => {
        if (current.current && scroller.current)
            positions.current.set(current.current.id, scroller.current.scrollTop);
        await flush();
        const fresh=await api().snapshot(projectId,nodeId),authoritative=fresh.conversations.find(value=>value.id===item.id);if(!authoritative)throw Error('Conversation unavailable in this node');item=authoritative;
        const page = await api().messages({ ...scope, conversationId: item.id, limit: 50 });
        current.current = item;
        edit.current = { draft: item.draft, attachments: item.draftAttachments, sourceIds: item.draftSourceIds };
        dirty.current = false;
        setThread(item);
        setMode(item.provider);
        setDraft(item.draft);
        setAttachments(item.draftAttachments);
        setSourceIds(item.draftSourceIds);
        setMessages(page.messages);
        setTotal(page.total);
        setEarlier(page.hasEarlier);
        setHistoryOpen(false);
        setError(null);
        follows.current = !positions.current.has(item.id);
        requestAnimationFrame(() => { if (scroller.current)
            scroller.current.scrollTop = positions.current.get(item.id) ?? scroller.current.scrollHeight; });
    };
    useEffect(() => {
        alive.current = true;
        if (!ownsView)
            return;
        let disposed = false;
        if(full)setSwitching(true);
        void refresh().then(async (value) => { if (disposed || !full)
            return; const item = value.conversations.find(c => c.id === value.selectedId); if (item)
            await open(item); }).catch(fail).finally(()=>{if(!disposed&&alive.current)setSwitching(false)});
        return () => { disposed = true; void flush().catch(fail); alive.current = false; };
    }, [projectId, nodeId, ownsView, full]);
    useEffect(() => { if (!full || !ownsView)
        return; const detach = continuity?.registerFlush(flush); return () => detach?.(); }, [continuity, full, ownsView]);
    useEffect(() => { if (!dirty.current)
        return; const timer = setTimeout(() => void flush().catch(fail), 350); return () => clearTimeout(timer); }, [draft, attachments, sourceIds]);
    useEffect(() => { if (scroller.current && follows.current)
        scroller.current.scrollTop = scroller.current.scrollHeight; }, [messages.length, busy]);
    useEffect(() => { if (!ownsView || !full || !thread || (!busy && !recoveredPending))
        return; let active = true; const poll = async () => { try {
        const page = await api().messages({ ...scope, conversationId: thread.id, limit: 50 });
        if (active) {
            setMessages(page.messages);
            setTotal(page.total);
            setEarlier(page.hasEarlier);
        }
    }
    catch (cause) {
        if (active)
            fail(cause);
    } }; void poll(); const timer = setInterval(() => void poll(), 750); return () => { active = false; clearInterval(timer); }; }, [ownsView, full, thread?.id, busy, recoveredPending]);
    useEffect(()=>{if(focus&&spatial?.conversationRunTarget)setLegacyOpen(true)},[focus,spatial?.conversationRunTarget?.request])
    useEffect(()=>{if(!full||!ownsView||switching)return;window.dispatchEvent(new CustomEvent('nodus:conversation-presentation',{detail:{projectId,nodeId,provider:mode,title:web?choices.find(item=>item[0]===mode)?.[1]??mode:thread?.title??label('New conversation','Nova conversa'),draft:Boolean(draft||attachments.length)}}))},[projectId,nodeId,mode,thread?.title,draft,attachments.length,ownsView,full,switching])
    const change = (value: typeof edit.current) => { edit.current = value; dirty.current = true; setDraft(value.draft); setAttachments(value.attachments); setSourceIds(value.sourceIds); };
    const perform = async (work: () => Promise<void>) => { if (switching || sending.current || recoveredPending)
        return; setSwitching(true); try {
        await work();
    }
    catch (cause) {
        fail(cause);
    }
    finally {
        setSwitching(false);
    } };
    const newThread = async (provider = mode as NativeProvider) => { await flush(); const item = await api().create({ ...scope, provider }); await refresh(); await open(item); composer.current?.focus({ preventScroll: true }); };
    const choose = async (value: string) => { await flush(); setConfigOpen(false); setContextOpen(false); setLegacyOpen(false); if (value.startsWith('web:')) {
        setMode(value);
        return;
    } const valueSnapshot = await refresh(), existing = valueSnapshot.conversations.find(item => item.provider === value); if (existing) {
        await api().select({ ...scope, conversationId: existing.id });
        await open(existing);
    }
    else
        await newThread(value as NativeProvider); };
    const reloadMessages = async (id: string) => { const page = await api().messages({ ...scope, conversationId: id, limit: 50 }); setMessages(page.messages); setTotal(page.total); setEarlier(page.hasEarlier); const value = await refresh(), item = value.conversations.find(c => c.id === id); if (item) {
        current.current = item;
        setThread(item);
    } };
    const send = async () => {
        const item = current.current;
        if (web || !item || !edit.current.draft.trim() || sending.current || switching)
            return;
        sending.current = true;
        setBusy(true);
        setError(null);
        follows.current = true;
        try {
            await flush();
            const outgoing = edit.current;
            const task = api().send({ ...scope, conversationId: item.id, requestId: crypto.randomUUID(), text: outgoing.draft, attachments: outgoing.attachments, sourceIds: outgoing.sourceIds, includeHistory });
            const result = await task;
            if (alive.current && current.current?.id === item.id) {
                edit.current = { draft: '', attachments: [], sourceIds: [] };
                dirty.current = false;
                setDraft('');
                setAttachments([]);
                setSourceIds([]);
                await reloadMessages(item.id);
                if (result.error)
                    setError(result.error);
                composer.current?.focus({ preventScroll: true });
            }
        }
        catch (cause) {
            fail(cause);
        }
        finally {
            sending.current = false;
            if (alive.current)
                setBusy(false);
        }
    };
    const upload = async (files: FileList | null) => {
        if (!files)
            return;
        try {
            const next = [...edit.current.attachments];
            for (const file of Array.from(files)) {
                if (!/\.(txt|md|json|csv)$/iu.test(file.name) || file.size > 65536 || next.length >= 4)
                    throw Error(label('Use up to four text files of 64 KiB each (.txt, .md, .json, .csv).', 'Use até quatro arquivos de texto de 64 KiB (.txt, .md, .json, .csv).'));
                const text = new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
                if (text.includes('\u0000'))
                    throw Error(label('Binary attachments are unsupported.', 'Anexos binários não são suportados.'));
                next.push({ name: file.name.slice(0, 160), text });
            }
            change({ ...edit.current, attachments: next });
        }
        catch (cause) {
            fail(cause);
        }
    };
    const capture = async (message: NativeMessage) => { try {
        const selected = window.getSelection()?.toString() ?? '', start = selected ? message.text.indexOf(selected) : 0, end = selected ? start + selected.length : message.text.length;
        if (start < 0)
            throw Error(label('Select text from this message.', 'Selecione texto desta mensagem.'));
        await api().source({ ...scope, conversationId: message.conversationId, messageId: message.id, start, end });
        setReceipt(label('Source saved. Choose it explicitly for a future message or Handoff.', 'Source salva. Selecione explicitamente para uma mensagem futura ou Handoff.'));
    }
    catch (cause) {
        fail(cause);
    } };
    if (!ownsView)
        return null;
    if (!full)
        return <div className="hybrid-compact nodrag nopan"><strong>{snapshot.conversations.find(c => c.id === snapshot.selectedId)?.title ?? label('Conversation', 'Conversa')}</strong><small>{snapshot.conversations.find(c => c.id === snapshot.selectedId)?.provider ?? label('Local / WEB / API', 'Local / WEB / API')} · {snapshot.conversations.length} {label('conversations', 'conversas')}</small><p>{label('Open Focus for conversation and saved excerpts.', 'Abra Focus para conversar e acessar trechos salvos.')}</p><Button variant="secondary" onClick={() => spatial?.enterFocus(nodeId)}>{label('Open Focus', 'Abrir Focus')}</Button></div>;
    return <section className="hybrid-conversation nodrag nopan nowheel" data-conversation-layout="full" onClick={event => event.stopPropagation()} onKeyDown={event => { if (event.key === 'Escape') {
        setHistoryOpen(false);
        setContextOpen(false);
        setConfigOpen(false);
        composer.current?.focus();
    } }}>
    <header className="hybrid-header"><select aria-label={label('Conversation provider and mode', 'Provedor e modo da conversa')} value={mode} disabled={requestActive || switching} onChange={event => void perform(() => choose(event.target.value))}>{choices.map(([value, title]) => <option key={value} value={value}>{value === 'LOCAL' ? label('Local notes', 'Notas locais') : title}</option>)}</select><strong title={thread?.title}>{web ? choices.find(c => c[0] === mode)?.[1] : thread?.title ?? label('New conversation', 'Nova conversa')}</strong><Button variant="ghost" disabled={busy || switching || web} onClick={() => void perform(() => newThread())}>{label('New', 'Nova')}</Button><Button variant="ghost" disabled={busy || switching} aria-expanded={historyOpen} onClick={() => { setHistoryOpen(!historyOpen); void refresh().catch(fail); }}>{label('Open', 'Abrir')}</Button><Button variant="ghost" aria-expanded={legacyOpen} onClick={() => { setLegacyOpen(!legacyOpen); setConfigOpen(false); setContextOpen(false); }}>{label('Excerpts & results', 'Trechos e resultados')}</Button></header>
    {historyOpen ? <div className="hybrid-panel" role="region" aria-label={label('Saved conversations', 'Conversas salvas')}><strong>{label('Saved in this node', 'Salvas neste node')}</strong>{snapshot.conversations.length ? snapshot.conversations.map(item => <Button key={item.id} variant="ghost" disabled={busy || switching} onClick={() => void perform(async () => { await flush(); await api().select({ ...scope, conversationId: item.id }); const fresh = await refresh(); await open(fresh.conversations.find(c => c.id === item.id)!); setLegacyOpen(false); })}><span>{item.title}</span><small>{item.provider} · {new Date(item.updatedAt).toLocaleString()}</small></Button>) : <p>{label('No saved conversations yet.', 'Nenhuma conversa salva ainda.')}</p>}</div> : null}
    {!web && !legacyOpen ? <div className="hybrid-status"><span>{mode === 'LOCAL' ? label('Saved locally · no model request', 'Salvo localmente · sem chamada de modelo') : config?.credentialConfigured ? `${thread?.model ?? config.model} · API · ${label('cost unknown', 'custo desconhecido')} · ${config.requestsDispatched} ${label('requests','requisições')}` : label('API key and model required · web subscription is separate', 'API exige chave e modelo · assinatura WEB é separada')}</span>{mode !== 'LOCAL' ? <Button variant="ghost" disabled={busy || switching} onClick={() => { setConfigOpen(!configOpen); setModel(config?.model ?? ''); setSecret(''); setContextOpen(false); }}>{label('Configure API', 'Configurar API')}</Button> : null}</div> : null}
    {configOpen && !web ? <form className="hybrid-panel hybrid-config" onSubmit={event => { event.preventDefault(); void perform(async () => { await flush(); await api().configure({ ...scope, provider: mode, model, ...(secret ? { secret } : {}) }); setSecret(''); setConfigOpen(false); await newThread(); setReceipt(label('Configuration saved, unverified. A new conversation keeps provider histories separate.', 'Configuração salva, não verificada. Nova conversa preserva a separação dos históricos.')); }); }}><label>{label('API model', 'Modelo da API')}<input required maxLength={128} aria-label={label('API model', 'Modelo da API')} value={model} onChange={event => setModel(event.target.value)} placeholder={label('Exact model available in your API account', 'Modelo exato disponível na sua conta API')}/></label><label>{label('API key', 'Chave da API')}<input type="password" autoComplete="off" aria-label={label('API key', 'Chave da API')} value={secret} onChange={event => setSecret(event.target.value)} placeholder={config?.credentialConfigured ? label('Leave blank to retain protected key', 'Deixe vazio para manter a chave protegida') : label('Protected by this Windows account', 'Protegida por esta conta Windows')}/></label><small>{label('Text only. Non-streaming. No tools or images. Usage appears only when reported; price is unknown. API and CLI authentication are separate.', 'Somente texto. Sem streaming, ferramentas ou imagens. Uso aparece se informado; preço desconhecido. Autenticação API e CLI são separadas.')}</small><Button variant="primary" disabled={switching || !model.trim() || (!config?.credentialConfigured && !secret.trim())} type="submit">{label('Save configuration', 'Salvar configuração')}</Button></form> : null}
    {legacyOpen ? <div className="hybrid-legacy">{legacy}</div> : web ? <div className="hybrid-web"><p>{label('Chat and history belong to the selected web provider. Paste only chosen excerpts through Excerpts & results.', 'Chat e histórico pertencem ao provedor WEB. Cole apenas trechos escolhidos em Trechos e resultados.')}</p>{focus ? <ProviderFocusControls compact projectId={projectId} nodeId={nodeId} provider={mode.slice(4)} onProvider={value => setMode('web:' + value)}/> : <Button variant="primary" onClick={() => spatial?.enterFocus(nodeId)}>{label('Open WEB in Focus', 'Abrir WEB no Focus')}</Button>}</div> : <>
      <div className="hybrid-history" ref={scroller} role="log" aria-live="off" aria-label={label('Conversation messages', 'Mensagens da conversa')} onScroll={() => { const el = scroller.current; if (el) {
            follows.current = el.scrollHeight - el.scrollTop - el.clientHeight < 72;
            setTail(!follows.current);
        } }}>
        {earlier ? <Button variant="ghost" disabled={busy || switching} onClick={() => void perform(async () => { if (!thread || !scroller.current)
            return; const height = scroller.current.scrollHeight, top = scroller.current.scrollTop, page = await api().messages({ ...scope, conversationId: thread.id, before: messages[0]?.ordinal, limit: 50 }); follows.current = false; setMessages([...page.messages, ...messages]); setEarlier(page.hasEarlier); requestAnimationFrame(() => { if (scroller.current)
            scroller.current.scrollTop = top + scroller.current.scrollHeight - height; }); })}>{label('Load earlier messages', 'Carregar mensagens anteriores')} · {messages.length}/{total}</Button> : null}
        {!messages.length ? <div className="hybrid-empty"><strong>{label('A place to think together', 'Um espaço para pensar em conjunto')}</strong><p>{mode === 'LOCAL' ? label('Keep notes here, or choose a WEB / API provider.', 'Guarde notas aqui ou escolha um provedor WEB / API.') : label('Choose selected context, then send your message. No agent starts from a chat response.', 'Escolha o contexto e envie sua mensagem. Uma resposta no chat não inicia um agente.')}</p>{!thread ? <Button variant="primary" onClick={() => void perform(() => newThread())}>{label('New conversation', 'Nova conversa')}</Button> : null}</div> : null}
        {messages.map(message => <article className={'hybrid-message hybrid-message--' + message.role.toLowerCase()} data-message-role={message.role} data-message-id={message.id} key={message.id}><header><strong>{message.role === 'USER' ? label('You', 'Você') : label('Assistant', 'Assistente')}</strong><time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleTimeString()}</time>{message.status !== 'COMPLETED' ? <small>{message.status}</small> : null}</header><SafeAgentMarkdown text={message.text}/>{message.attachments.length ? <small>{message.attachments.map(file => file.name).join(', ')}</small> : null}{message.error ? <p role="status">{message.error}</p> : null}{message.partial ? <p role="status">{label('Partial response. Continue only with an explicit new message.', 'Resposta parcial. Continue apenas com uma nova mensagem explícita.')}</p> : null}<footer>{message.role === 'ASSISTANT' ? <small>{message.reportedModel ?? label('Model not reported', 'Modelo não informado')} · {message.usage?.inputTokens ?? label('Unknown','Desconhecido')} / {message.usage?.outputTokens ?? label('Unknown','Desconhecido')} {label('tokens · cost unknown', 'tokens · custo desconhecido')}</small> : null}<Button variant="ghost" onClick={() => void navigator.clipboard.writeText(message.text).then(() => setReceipt(label('Message copied', 'Mensagem copiada')), fail)}>{label('Copy', 'Copiar')}</Button>{message.role==='ASSISTANT'&&message.status==='COMPLETED'?<Button variant="ghost" disabled={requestActive} onClick={()=>void perform(async()=>{const source=await api().source({...scope,conversationId:message.conversationId,messageId:message.id,start:0,end:message.text.length});setHandoffSourceIds([source.id]);setHandoffMessage(message)})}>{label('Prepare Handoff','Preparar Handoff')}</Button>:null}{message.status === 'COMPLETED' ? <Button variant="ghost" onClick={() => void capture(message)}>{label('Use as Source', 'Usar como Source')}</Button> : null}{['FAILED', 'CANCELLED'].includes(message.status) ? <Button variant="ghost" disabled={busy} onClick={() => { change({ draft: message.text, attachments: message.attachments, sourceIds: message.context.map(c => c.sourceId) }); composer.current?.focus(); }}>{label('Prepare retry', 'Preparar nova tentativa')}</Button> : null}</footer></article>)}
        {requestActive ? <div className="hybrid-waiting" role="status">{label('Waiting for permission or provider response…', 'Aguardando permissão ou resposta do provedor…')}<PermissionRequests compact projectId={projectId}/></div> : null}
      </div>
      {contextOpen ? <div className="hybrid-panel hybrid-context" role="region" aria-label={label('Selected context', 'Contexto selecionado')}><strong>{label('Choose references for this message only', 'Escolha referências somente para esta mensagem')}</strong><small>{label('Nothing is selected automatically. Untrusted content remains data.', 'Nada é selecionado automaticamente. Conteúdo não confiável permanece como dado.')}</small>{sources.length ? sources.map(source => <label key={source.id}><input type="checkbox" checked={sourceIds.includes(source.id)} disabled={busy || switching || (!sourceIds.includes(source.id) && sourceIds.length >= 50)} onChange={event => change({ ...edit.current, sourceIds: event.target.checked ? [...sourceIds, source.id] : sourceIds.filter(id => id !== source.id) })}/><span>{String(source.metadata['title'] ?? source.type)} · {source.id.slice(0, 8)} · {source.trust}</span></label>) : <p>{label('No Sources yet. Capture a chosen message or excerpt first.', 'Sem Sources. Capture uma mensagem ou trecho escolhido primeiro.')}</p>}</div> : null}
      <footer className="hybrid-composer">{tail ? <Button variant="ghost" onClick={() => { follows.current = true; if (scroller.current)
            scroller.current.scrollTop = scroller.current.scrollHeight; setTail(false); }}>{label('Latest messages', 'Mensagens recentes')}</Button> : null}<textarea ref={composer} aria-label={label('Conversation message', 'Mensagem da conversa')} value={draft} maxLength={32768} rows={3} disabled={!thread || requestActive || switching} placeholder={label('Write a message… Ctrl+Enter to send', 'Escreva uma mensagem… Ctrl+Enter para enviar')} onChange={event => change({ ...edit.current, draft: event.target.value })} onKeyDown={event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            void send();
        } }}/>{attachments.length ? <div className="hybrid-attachments">{attachments.map((item, index) => <Button key={index} variant="ghost" disabled={busy || switching} aria-label={label('Remove attachment ', 'Remover anexo ') + item.name} onClick={() => change({ ...edit.current, attachments: attachments.filter((_, i) => i !== index) })}>{item.name} ×</Button>)}</div> : null}<div className="hybrid-composer-actions"><Button variant="ghost" disabled={!thread || busy || switching} aria-expanded={contextOpen} onClick={() => { setContextOpen(!contextOpen); setConfigOpen(false); void window.nodus!.context.listSources(projectId).then(value => setSources([...value]), fail); }}>{label('Context', 'Contexto')} {sourceIds.length ? `(${sourceIds.length})` : ''}</Button><label className="hybrid-attach">{label('Attach text', 'Anexar texto')}<input type="file" aria-label={label('Attach text files', 'Anexar arquivos de texto')} accept=".txt,.md,.json,.csv" multiple disabled={!thread || busy || switching} onChange={event => { void upload(event.target.files); event.target.value = ''; }}/></label><label><input type="checkbox" checked={includeHistory} disabled={busy} onChange={event => setIncludeHistory(event.target.checked)}/>{label('Recent history', 'Histórico recente')}</label>{requestActive ? <Button variant="secondary" onClick={() => void api().cancel({ ...scope, conversationId: thread!.id }).catch(fail)}>{label('Stop', 'Parar')}</Button> : <Button variant="primary" disabled={!thread || switching || !draft.trim() || (mode !== 'LOCAL' && (!config?.credentialConfigured || !thread.model || thread.configRevision !== config.revision))} onClick={() => void send()}>{mode === 'LOCAL' ? label('Save locally', 'Salvar localmente') : label('Send', 'Enviar')}</Button>}</div><small>{sourceIds.length} {label('selected references', 'referências selecionadas')} · {mode === 'LOCAL' ? label('local only', 'somente local') : label('API request only on Send', 'API apenas ao Enviar')}</small></footer>
    </>}
{handoffMessage?<SendToAgent projectId={projectId} nodeId={nodeId} providerId="manual" selectedText={handoffMessage.text} instruction="" sourceIds={handoffSourceIds} onClose={()=>setHandoffMessage(null)} onPrepared={handoff=>setReview({source:{kind:'HANDOFF',id:handoff.id},instruction:handoff.instruction,label:handoff.id.slice(0,8)})}/>:null}
    {review?<div className="hybrid-panel"><ExecuteWithDialog inline projectId={projectId} request={review} onClose={()=>setReview(null)} onStarted={()=>{setReview(null);setLegacyOpen(true)}}/></div>:null}
    {receipt ? <p className="hybrid-receipt" role="status">{receipt}</p> : null}{error ? <p className="hybrid-error" role="alert">{error}</p> : null}
  </section>;
}

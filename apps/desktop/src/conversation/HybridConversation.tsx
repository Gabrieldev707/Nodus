import { IdentitySelect } from '../appearance/IdentitySelect.js'
import { IdentityLabel } from '../appearance/IdentityLabel.js'
import { ChatGPTAccountControls } from './ChatGPTAccountControls.js'
import type { ChatGPTAccountStatus } from '../../electron/shared/chatgpt-account.js'
import {SendToAgent} from '../canvas/SendToAgent.js'
import {ExecuteWithDialog,type ExecuteWithSource} from '../execution/ExecuteWithDialog.js'
import { useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { NativeConversation, NativeConversationSnapshot, NativeMessage, NativeProvider, Source } from '@nodus/domain';
import { Button } from '../appearance/Button.js';
import { t, useLocale, getLocale } from '../i18n/i18n.js';
import { SafeAgentMarkdown } from '../execution/SafeAgentMarkdown.js';
import { PermissionRequests } from '../permissions/PermissionCenter.js';
import { ProviderFocusControls } from '../canvas/ProviderFocusControls.js';
import { CanvasVisibility } from '../canvas/CanvasVisibility.js';
import { useSpatialNavigation } from '../spatial/SpatialNavigation.js';
import { useSessionContext } from '../navigation/SessionContext.js';
import './hybrid-conversation.css';
import { ArrowUp, Ellipsis, PanelLeft, Paperclip, Plus, SlidersHorizontal, X } from 'lucide-react';
import { userMessage } from '../i18n/user-message.js'
import { enumLabel } from '../i18n/i18n.js'
type Attachment = {
    name: string;
    text: string;
};
const choices = [['LOCAL', 'Local'], ['CHATGPT', 'ChatGPT'], ['OPENAI', 'OpenAI (API key)'], ['web:claude', 'Claude (website)'], ['ANTHROPIC', 'Anthropic (API key)'], ['web:gemini', 'Gemini (website)'], ['GEMINI', 'Gemini (API key)']] as const;
const choicesPt: Readonly<Record<string, string>> = { OPENAI: 'OpenAI (chave de API)', 'web:claude': 'Claude (site)', ANTHROPIC: 'Anthropic (chave de API)', 'web:gemini': 'Gemini (site)', GEMINI: 'Gemini (chave de API)' };
const api = () => { if (!window.nodus?.nativeConversation)
    throw Error('Reopen Nodus to load native Conversation.'); return window.nodus.nativeConversation; };
export function HybridConversation({ projectId, nodeId, full, focus, legacy, navigation, focusControls, tools }: {
    projectId: string;
    nodeId: string;
    full: boolean;
    focus: boolean;
    legacy: ReactNode;
    navigation?: ReactNode;
    focusControls?: ReactNode;
    tools?: ReactNode;
}) {
    const [handoffSourceIds,setHandoffSourceIds]=useState<string[]>([])
    const [handoffMessage,setHandoffMessage]=useState<NativeMessage|null>(null),[review,setReview]=useState<ExecuteWithSource|null>(null)
    const pt = useLocale() === 'pt-BR', label = (en: string, br: string) => pt ? br : en;
    const spatial = useSpatialNavigation(), visible = useContext(CanvasVisibility), continuity = useSessionContext();
    const ownsView = visible && (focus || !spatial?.overlayActive);
    const [accountStatus,setAccountStatus]=useState<ChatGPTAccountStatus|null>(null);
    const [snapshot, setSnapshot] = useState<NativeConversationSnapshot>({ conversations: [], selectedId: null, providers: [] });
    const [thread, setThread] = useState<NativeConversation | null>(null), [mode, setMode] = useState('LOCAL');
    const [messages, setMessages] = useState<NativeMessage[]>([]), [total, setTotal] = useState(0), [earlier, setEarlier] = useState(false);
    const [draft, setDraft] = useState(''), [attachments, setAttachments] = useState<Attachment[]>([]), [sourceIds, setSourceIds] = useState<string[]>([]);
    const [sources, setSources] = useState<Source[]>([]), [historyOpen, setHistoryOpen] = useState(focus), [contextOpen, setContextOpen] = useState(false), [legacyOpen, setLegacyOpen] = useState(false);
    const [configOpen, setConfigOpen] = useState(false), [model, setModel] = useState(''), [secret, setSecret] = useState(''), [busy, setBusy] = useState(false), [switching, setSwitching] = useState(full);
    const [error, setError] = useState<string | null>(null), [receipt, setReceipt] = useState(''), [includeHistory, setIncludeHistory] = useState(true), [tail, setTail] = useState(false);
    const current = useRef<NativeConversation | null>(null), edit = useRef({ draft: '', attachments: [] as Attachment[], sourceIds: [] as string[] }), saves = useRef(Promise.resolve()), dirty = useRef(false);
    const scroller = useRef<HTMLDivElement>(null), composer = useRef<HTMLTextAreaElement>(null), follows = useRef(true), sending = useRef(false), alive = useRef(true);
    const positions = useRef(new Map<string, number>());
    const [optionsOpen, setOptionsOpen] = useState(false), [historyLimit, setHistoryLimit] = useState(50);
    const threadTitle = (value: NativeConversation | null) => !value || value.title === 'New conversation' ? label('New conversation', 'Nova conversa') : value.title;
    const providerTitle = (value: string) => value === 'LOCAL' ? label('Notes only (no AI)', 'Só anotar (sem IA)') : value === 'CHATGPT' ? label('ChatGPT (your account)','ChatGPT (sua conta)') : (getLocale() === 'pt-BR' ? choicesPt[value] : undefined) ?? choices.find(item => item[0] === value)?.[1] ?? value;
    const rememberMode = (value: string) => {
      const visual = continuity?.getVisual(); if (!visual || !continuity) return;
      const prior = visual.conversationDrafts[nodeId];
      continuity.change({ conversationDrafts: { ...visual.conversationDrafts, [nodeId]: { providerId: value.startsWith('web:') ? value.slice(4) : 'manual', selection: prior?.selection ?? '', instruction: prior?.instruction ?? '', destinationId: prior?.destinationId ?? '' } } });
    };
    const recoveredPending = messages.some(m => m.status === 'PENDING'), requestActive = busy || recoveredPending;
    const scope = { projectId, nodeId }, web = mode.startsWith('web:'), config = snapshot.providers.find(p => p.provider === mode);
    const initialAccountBinding = mode === 'CHATGPT' && thread?.model === null && total === 0 && Boolean(config?.model);
    const accountGate = mode === 'CHATGPT' && (accountStatus?.state !== 'CONNECTED' || !accountStatus.planUse || !accountStatus.models.length);
    const fail = (cause: unknown) => { if (alive.current)
        setError(cause instanceof Error ? userMessage(cause) : label('Conversation unavailable. Your saved work is preserved.', 'Conversa indisponível. Seu trabalho salvo foi preservado.')); };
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
        if (!focus) setHistoryOpen(false);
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
        const savedProvider = continuity?.getVisual()?.conversationDrafts[nodeId]?.providerId;
        void refresh().then(async (value) => { if (disposed || !full)
            return; const item = value.conversations.find(c => c.id === value.selectedId); if (item)
            await open(item); if (savedProvider === 'chatgpt') await choose('CHATGPT'); else if (savedProvider && ['claude', 'gemini'].includes(savedProvider)) setMode('web:' + savedProvider); }).catch(fail).finally(()=>{if(!disposed&&alive.current)setSwitching(false)});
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
    useEffect(()=>{if(!full||!ownsView||switching)return;window.dispatchEvent(new CustomEvent('nodus:conversation-presentation',{detail:{projectId,nodeId,provider:mode,title:web?(getLocale()==='pt-BR'?choicesPt[mode]:undefined)??choices.find(item=>item[0]===mode)?.[1]??mode:thread?.title??label('New conversation','Nova conversa'),draft:Boolean(draft||attachments.length)}}))},[projectId,nodeId,mode,thread?.title,draft,attachments.length,ownsView,full,switching])
    useEffect(() => {
      if (!full || !ownsView) return
      const reload = (event: Event) => {
        const target = (event as CustomEvent<{projectId:string;nodeId:string;conversationId:string}>).detail
        if (target?.projectId !== projectId || target.nodeId !== nodeId) return
        void perform(async () => { await flush(); const value=await refresh(); const item=value.conversations.find(c=>c.id===target.conversationId); if(item) { await open(item); rememberMode(item.provider); setContextOpen(true) } }).catch(fail)
      }
      window.addEventListener('nodus:native-draft-changed',reload)
      return () => window.removeEventListener('nodus:native-draft-changed',reload)
    }, [projectId,nodeId,full,ownsView,switching,recoveredPending])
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
    const newThread = async (provider = mode as NativeProvider) => { await flush(); const item = await api().create({ ...scope, provider }); await refresh(); await open(item); rememberMode(provider); composer.current?.focus({ preventScroll: true }); };
    const choose = async (value: string) => { await flush(); setConfigOpen(false); setContextOpen(false); setLegacyOpen(false); if (value.startsWith('web:')) {
        setMode(value);
        rememberMode(value);
        return;
    } const valueSnapshot = await refresh(), existing = valueSnapshot.conversations.find(item => item.provider === value); if (existing) {
        await api().select({ ...scope, conversationId: existing.id });
        await open(existing);
    }
    else
        await newThread(value as NativeProvider); rememberMode(value); };
    const reloadMessages = async (id: string) => { const page = await api().messages({ ...scope, conversationId: id, limit: 50 }); setMessages(page.messages); setTotal(page.total); setEarlier(page.hasEarlier); const value = await refresh(), item = value.conversations.find(c => c.id === id); if (item) {
        current.current = item;
        setThread(item);
    } };
    const send = async () => {
        const item = current.current;
        if (web || accountGate || !item || !edit.current.draft.trim() || sending.current || switching)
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
        return <div className="hybrid-compact nodrag nopan"><strong>{snapshot.conversations.find(c => c.id === snapshot.selectedId)?.title ?? label('Conversation', 'Conversa')}</strong><small><IdentityLabel identity={snapshot.conversations.find(c=>c.id===snapshot.selectedId)?.provider} label={snapshot.conversations.find(c=>c.id===snapshot.selectedId)?.provider??label('Local / WEB / API','Local / WEB / API')}/> · {snapshot.conversations.length} {label('conversations', 'conversas')}</small><p>{label('Open Focus for conversation and saved excerpts.', 'Abra Focus para conversar e acessar trechos salvos.')}</p><Button variant="secondary" onClick={() => spatial?.enterFocus(nodeId)}>{label('Open Focus', 'Abrir Focus')}</Button></div>;
    return <section className={'hybrid-conversation nodrag nopan nowheel' + (historyOpen ? ' hybrid-conversation--history' : '')} data-conversation-layout="full" data-presentation={focus ? 'focus' : 'canvas'} onClick={event => event.stopPropagation()} onKeyDown={event => {
      if (event.key === 'Escape' && (optionsOpen || contextOpen || configOpen || legacyOpen || (!focus && historyOpen))) {
        event.preventDefault(); event.stopPropagation(); setOptionsOpen(false); setContextOpen(false); setConfigOpen(false); setLegacyOpen(false); if (!focus) setHistoryOpen(false); composer.current?.focus();
      }
    }}>
      <header className="hybrid-header">
        <Button variant="icon" aria-label={label('Conversation history', 'Histórico de conversas')} aria-expanded={historyOpen} onClick={() => { setHistoryOpen(!historyOpen); void refresh().catch(fail); }}><PanelLeft size={17} aria-hidden="true" /></Button>
        <strong title={web ? label('Web conversation', 'Conversa WEB') : threadTitle(thread)}>{web ? label('Web conversation', 'Conversa WEB') : threadTitle(thread)}</strong>
        <span className="hybrid-mode-selector"><IdentitySelect label={label('Conversation provider and mode','Provedor e modo da conversa')} value={mode} disabled={requestActive||switching} onChange={value=>void perform(()=>choose(value))} options={choices.map(([value])=>({value,label:providerTitle(value),identity:value}))}/></span>
        <div className="hybrid-header-controls">{focusControls}<Button variant="icon" aria-label={label('Conversation options', 'Opções da conversa')} aria-expanded={optionsOpen} onClick={() => setOptionsOpen(!optionsOpen)}><Ellipsis size={18} aria-hidden="true" /></Button></div>
      </header>
      {optionsOpen ? <div className="hybrid-options" role="dialog" aria-modal="true" aria-label={label('Conversation options', 'Opções da conversa')}>
        <div className="hybrid-panel-heading"><strong>{label('Conversation options', 'Opções da conversa')}</strong><Button variant="icon" aria-label={label('Close conversation options', 'Fechar opções da conversa')} onClick={() => setOptionsOpen(false)}><X size={16} aria-hidden="true" /></Button></div>
        {!web && mode !== 'LOCAL' && mode !== 'CHATGPT' ? <Button variant="ghost" disabled={requestActive || switching} onClick={() => { setOptionsOpen(false); setConfigOpen(true); setModel(config?.model ?? ''); setSecret(''); setContextOpen(false); }}>{label('Configure API', 'Configurar API')}</Button> : null}
        <Button variant="ghost" onClick={() => { setOptionsOpen(false); setLegacyOpen(!legacyOpen); setConfigOpen(false); setContextOpen(false); }}>{label('Excerpts & results', 'Trechos e resultados')}</Button>
        {tools}
        {!web ? <small>{mode === 'LOCAL' ? label('Local notes do not request a model.', 'Notas locais não chamam um modelo.') : mode === 'CHATGPT' ? label('Uses the ChatGPT account you authorized.', 'Usa a conta ChatGPT que você autorizou.') : label('API usage and web subscriptions are separate.', 'Uso de API e assinatura WEB são separados.')}{config ? ` ${config.requestsDispatched} ${label('requests · cost unknown', 'requisições · custo desconhecido')}` : ''}</small> : null}
      </div> : null}
      <div className="hybrid-chat-shell">
        {historyOpen ? <aside className="hybrid-history-rail" aria-label={label('Saved conversations', 'Conversas salvas')}>
          <div className="hybrid-rail-heading"><strong>{label('Conversations', 'Conversas')}</strong>{!focus ? <Button variant="icon" aria-label={label('Close history', 'Fechar histórico')} onClick={() => setHistoryOpen(false)}><X size={15} aria-hidden="true" /></Button> : null}</div>
          <Button variant="secondary" disabled={requestActive || switching} onClick={() => void perform(() => newThread(web ? 'LOCAL' : mode as NativeProvider))}><Plus size={15} aria-hidden="true" />{web ? label('New local conversation', 'Nova conversa local') : label('New conversation', 'Nova conversa')}</Button>
          <div className="hybrid-thread-list">{snapshot.conversations.slice(0, historyLimit).map(item => <Button key={item.id} variant="ghost" aria-current={!web && item.id === thread?.id ? 'page' : undefined} disabled={requestActive || switching} onClick={() => void perform(async () => { await flush(); await api().select({ ...scope, conversationId: item.id }); const fresh = await refresh(); await open(fresh.conversations.find(c => c.id === item.id)!); rememberMode(item.provider); setLegacyOpen(false); })}><span>{threadTitle(item)}</span><small><IdentityLabel identity={item.provider} label={providerTitle(item.provider)}/>{item.draft || item.draftAttachments.length ? label(' · Draft', ' · Rascunho') : ''}</small></Button>)}{!snapshot.conversations.length ? <p>{label('Your saved conversations appear here.', 'Suas conversas salvas aparecem aqui.')}</p> : null}{snapshot.conversations.length > historyLimit ? <Button variant="ghost" onClick={() => setHistoryLimit(previous => previous + 50)}>{label('Show more conversations', 'Mostrar mais conversas')}</Button> : null}</div>
          <div className="hybrid-rail-footer">{web ? <small>{label('Web history stays with the provider.', 'O histórico WEB fica com o provedor.')}</small> : <small>{label('Saved on this device', 'Salvo neste dispositivo')}</small>}{navigation ? <details className="hybrid-surface-navigation"><summary>{label('Canvas conversations', 'Conversas do Canvas')}</summary>{navigation}</details> : null}</div>
        </aside> : null}
        <main className="hybrid-workspace">
          {mode === 'CHATGPT' ? <ChatGPTAccountControls projectId={projectId} nodeId={nodeId} onState={setAccountStatus} onReady={refresh} onSelection={() => newThread('CHATGPT')} /> : null}
          {configOpen && !web ? <form className="hybrid-panel hybrid-config" onSubmit={event => { event.preventDefault(); void perform(async () => { await flush(); await api().configure({ ...scope, provider: mode, model, ...(secret ? { secret } : {}) }); setSecret(''); setConfigOpen(false); await newThread(); setReceipt(label('Configuration saved, unverified. A new conversation keeps provider histories separate.', 'Configuração salva, não verificada. Nova conversa preserva a separação dos históricos.')); }); }}>
            <div className="hybrid-panel-heading"><strong><IdentityLabel identity={mode} label={providerTitle(mode)}/></strong><Button variant="icon" type="button" aria-label={label('Close API configuration', 'Fechar configuração API')} onClick={() => { setConfigOpen(false); setSecret(''); }}><X size={16} aria-hidden="true" /></Button></div>
            <label>{label('API model', 'Modelo da API')}<input name="api-model" autoComplete="off" spellCheck={false} required maxLength={128} aria-label={label('API model', 'Modelo da API')} value={model} onChange={event => setModel(event.target.value)} placeholder={t('ui.provider_model_id_c89c13')} /></label>
            <label>{label('API key', 'Chave da API')}<input name="api-key" type="password" autoComplete="off" spellCheck={false} aria-label={label('API key', 'Chave da API')} value={secret} onChange={event => setSecret(event.target.value)} placeholder={config?.credentialConfigured ? label('Leave blank to retain protected key…', 'Deixe vazio para manter a chave protegida…') : label('API key…', 'Chave da API…')} /></label>
            <small>{label('Text only. Key remains in protected local storage. No request until you send.', 'Somente texto. A chave permanece no armazenamento local protegido. Nenhuma chamada antes de enviar.')}</small><Button variant="primary" disabled={switching || !model.trim() || (!config?.credentialConfigured && !secret.trim())} type="submit">{label('Save configuration', 'Salvar configuração')}</Button>
          </form> : null}
          {legacyOpen ? <div className="hybrid-legacy"><div className="hybrid-panel-heading"><strong>{label('Excerpts & results', 'Trechos e resultados')}</strong><Button variant="ghost" onClick={() => setLegacyOpen(false)}>{label('Back to conversation', 'Voltar à conversa')}</Button></div>{legacy}</div> : web ? <div className="hybrid-web">{focus ? <ProviderFocusControls compact projectId={projectId} nodeId={nodeId} provider={mode.slice(4)} onProvider={value => { rememberMode('web:' + value); setMode('web:' + value); }} /> : <div className="hybrid-web-entry"><strong>{label('Your web conversation, in Focus', 'Sua conversa WEB no Focus')}</strong><p>{label('Open the isolated provider page in a larger workspace. Web history stays with the provider.', 'Abra a página isolada do provedor em uma área ampla. O histórico WEB fica com o provedor.')}</p><Button variant="primary" onClick={() => spatial?.enterFocus(nodeId)}>{label('Open WEB in Focus', 'Abrir WEB no Focus')}</Button></div>}</div> : <>
            <div hidden={accountGate} className="hybrid-history" ref={scroller} role="log" aria-live="off" aria-label={label('Conversation messages', 'Mensagens da conversa')} onScroll={() => { const el = scroller.current; if (el) { follows.current = el.scrollHeight - el.scrollTop - el.clientHeight < 72; setTail(!follows.current); } }}>
              {earlier ? <Button variant="ghost" disabled={busy || switching} onClick={() => void perform(async () => { if (!thread || !scroller.current) return; const height = scroller.current.scrollHeight, top = scroller.current.scrollTop, page = await api().messages({ ...scope, conversationId: thread.id, before: messages[0]?.ordinal, limit: 50 }); follows.current = false; setMessages([...page.messages, ...messages]); setEarlier(page.hasEarlier); requestAnimationFrame(() => { if (scroller.current) scroller.current.scrollTop = top + scroller.current.scrollHeight - height; }); })}>{label('Load earlier messages', 'Carregar mensagens anteriores')} · {messages.length}/{total}</Button> : null}
              {!messages.length ? <div className="hybrid-empty"><h2>{label('What are we working on?', 'No que vamos trabalhar?')}</h2><p>{mode === 'LOCAL' ? label('A thought, a question, a place to start.', 'Uma ideia, uma pergunta, um ponto de partida.') : config?.credentialConfigured ? label('Ask a question and choose the context you need.', 'Faça uma pergunta e escolha o contexto de que precisa.') : label('Connect your API to start this conversation.', 'Conecte sua API para começar esta conversa.')}</p>{!thread ? <Button variant="secondary" onClick={() => void perform(() => newThread())}>{label('Start a conversation', 'Começar conversa')}</Button> : mode !== 'LOCAL' && !config?.credentialConfigured ? <Button variant="secondary" onClick={() => { setConfigOpen(true); setModel(config?.model ?? ''); setSecret(''); }}>{label('Configure API', 'Configurar API')}</Button> : null}</div> : null}
              {messages.map(message => <article className={'hybrid-message hybrid-message--' + message.role.toLowerCase()} data-message-role={message.role} data-message-id={message.id} key={message.id}><header><strong>{message.role==='ASSISTANT'?<IdentityLabel identity={mode} label={label('Assistant','Assistente')}/>:label('You','Você')}</strong><time dateTime={message.createdAt}>{new Date(message.createdAt).toLocaleTimeString()}</time>{message.status !== 'COMPLETED' ? <small>{enumLabel(message.status)}</small> : null}</header><SafeAgentMarkdown text={message.text}/>{message.attachments.length ? <small>{message.attachments.map(file => file.name).join(', ')}</small> : null}{message.error ? <p role="status">{message.error}</p> : null}{message.partial ? <p role="status">{label('Partial response. Continue only with an explicit new message.', 'Resposta parcial. Continue apenas com uma nova mensagem explícita.')}</p> : null}<details className="hybrid-message-actions"><summary>{label('Message actions', 'Opções da mensagem')}</summary><footer>{message.role === 'ASSISTANT' ? <small>{message.reportedModel ?? label('Model not reported', 'Modelo não informado')} · {message.usage?.inputTokens ?? label('Unknown','Desconhecido')} / {message.usage?.outputTokens ?? label('Unknown','Desconhecido')} {label('tokens · cost unknown', 'tokens · custo desconhecido')}</small> : null}<Button variant="ghost" onClick={() => void navigator.clipboard.writeText(message.text).then(() => setReceipt(label('Message copied', 'Mensagem copiada')), fail)}>{label('Copy', 'Copiar')}</Button>{message.role==='ASSISTANT'&&message.status==='COMPLETED'?<Button variant="ghost" disabled={requestActive} onClick={()=>void perform(async()=>{const source=await api().source({...scope,conversationId:message.conversationId,messageId:message.id,start:0,end:message.text.length});setHandoffSourceIds([source.id]);setHandoffMessage(message)})}>{label('Prepare Handoff','Preparar Handoff')}</Button>:null}{message.status === 'COMPLETED' ? <Button variant="ghost" onClick={() => void capture(message)}>{label('Use as Source', 'Usar como Source')}</Button> : null}{['FAILED', 'CANCELLED'].includes(message.status) ? <Button variant="ghost" disabled={busy} onClick={() => { change({ draft: message.text, attachments: message.attachments, sourceIds: message.context.map(c => c.sourceId) }); composer.current?.focus(); }}>{label('Prepare retry', 'Preparar nova tentativa')}</Button> : null}</footer></details></article>)}
              {requestActive ? <div className="hybrid-waiting" role="status">{label('Waiting for permission or provider response…', 'Aguardando permissão ou resposta do provedor…')}<PermissionRequests compact projectId={projectId} /></div> : null}
            </div>
            {contextOpen ? <div className="hybrid-panel hybrid-context" role="region" aria-label={label('Selected context', 'Contexto selecionado')}><div className="hybrid-panel-heading"><strong>{label('Context for this message', 'Contexto desta mensagem')}</strong><Button variant="icon" aria-label={label('Close context', 'Fechar contexto')} onClick={() => setContextOpen(false)}><X size={15} aria-hidden="true" /></Button></div><label><input type="checkbox" checked={includeHistory} disabled={busy} onChange={event => setIncludeHistory(event.target.checked)} />{label('Include recent conversation history', 'Incluir histórico recente da conversa')}</label><small>{label('Only references you choose are attached.', 'Somente as referências que você escolher serão anexadas.')}</small>{sources.length ? sources.map(source => <label key={source.id}><input type="checkbox" checked={sourceIds.includes(source.id)} disabled={busy || switching || (!sourceIds.includes(source.id) && sourceIds.length >= 50)} onChange={event => change({ ...edit.current, sourceIds: event.target.checked ? [...sourceIds, source.id] : sourceIds.filter(id => id !== source.id) })} /><span>{String(source.metadata['title'] ?? source.type)} · {source.id.slice(0, 8)} · {source.trust}</span></label>) : <p>{label('No Sources yet. Capture a chosen message or excerpt first.', 'Sem Sources. Capture uma mensagem ou trecho escolhido primeiro.')}</p>}</div> : null}
            <footer hidden={accountGate} className="hybrid-composer-wrap">
              {tail ? <Button variant="ghost" className="hybrid-latest" onClick={() => { follows.current = true; if (scroller.current) scroller.current.scrollTop = scroller.current.scrollHeight; setTail(false); }}>{label('Latest messages', 'Mensagens recentes')}</Button> : null}
              <div className="hybrid-composer"><textarea ref={composer} name="conversation-message" aria-label={label('Conversation message', 'Mensagem da conversa')} value={draft} maxLength={32768} rows={2} disabled={!thread || requestActive || switching} placeholder={label('Write a message…', 'Escreva uma mensagem…')} onChange={event => change({ ...edit.current, draft: event.target.value })} onKeyDown={event => { if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); void send(); } }} />{attachments.length ? <div className="hybrid-attachments">{attachments.map((item, index) => <Button key={index} variant="ghost" disabled={busy || switching} aria-label={label('Remove attachment ', 'Remover anexo ') + item.name} onClick={() => change({ ...edit.current, attachments: attachments.filter((_, i) => i !== index) })}>{item.name} ×</Button>)}</div> : null}
                <div className="hybrid-composer-actions"><label className="hybrid-attach"><Paperclip size={16} aria-hidden="true" /><span>{label('Attach text', 'Anexar texto')}</span><input type="file" aria-label={label('Attach text files', 'Anexar arquivos de texto')} accept=".txt,.md,.json,.csv" multiple disabled={!thread || busy || switching} onChange={event => { void upload(event.target.files); event.target.value = ''; }} /></label><Button variant="ghost" disabled={!thread || busy || switching} aria-expanded={contextOpen} onClick={() => { setContextOpen(!contextOpen); setConfigOpen(false); void window.nodus!.context.listSources(projectId).then(value => setSources([...value]), fail); }}><SlidersHorizontal size={15} aria-hidden="true" />{label('Context', 'Contexto')}{sourceIds.length ? ` (${sourceIds.length})` : ''}</Button><small>{mode === 'LOCAL' ? label('Notes only (no AI)', 'Só anotar (sem IA)') : thread?.model ?? (mode === 'CHATGPT' ? config?.model : null) ?? label('API not configured', 'API não configurada')}</small>{requestActive ? <Button variant="secondary" onClick={() => void api().cancel({ ...scope, conversationId: thread!.id }).catch(fail)}>{label('Stop', 'Parar')}</Button> : <Button variant="primary" disabled={!thread || switching || !draft.trim() || (mode !== 'LOCAL' && (!config?.credentialConfigured || !config.model || (!initialAccountBinding && (!thread.model || thread.configRevision !== config.revision))))} onClick={() => void send()}><ArrowUp size={16} aria-hidden="true" />{mode === 'LOCAL' ? label('Save locally', 'Salvar localmente') : label('Send', 'Enviar')}</Button>}</div>
              </div><small className="hybrid-composer-hint">{mode === 'LOCAL' ? label('Saved on your device. No model request.', 'Salvo no seu dispositivo. Sem chamada de modelo.') : label('Ctrl+Enter to send · only chosen context', 'Ctrl+Enter para enviar · apenas o contexto escolhido')}</small>
            </footer>
          </>}
        </main>
      </div>
      {handoffMessage ? <SendToAgent projectId={projectId} nodeId={nodeId} providerId="manual" selectedText={handoffMessage.text} instruction="" sourceIds={handoffSourceIds} onClose={() => setHandoffMessage(null)} onPrepared={handoff => setReview({ source: { kind: 'HANDOFF', id: handoff.id }, instruction: handoff.instruction, label: handoff.id.slice(0, 8) })} /> : null}
      {review ? <div className="hybrid-panel hybrid-review"><ExecuteWithDialog inline projectId={projectId} request={review} onClose={() => setReview(null)} onStarted={() => { setReview(null); setLegacyOpen(true); }} /></div> : null}
      {receipt ? <p className="hybrid-receipt" role="status">{receipt}</p> : null}{error ? <p className="hybrid-error" role="alert">{error}</p> : null}
    </section>;
}

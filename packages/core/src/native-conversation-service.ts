import { createHash, randomUUID } from 'node:crypto';
import { nativeCreateSchema, nativeDraftSchema, nativeMessagesSchema, nativeSendSchema, nativeSourceSchema, nativeThreadScopeSchema, type NativeConversation, type NativeConversationSnapshot, type NativeMessage, type NativeProvider, type NativeProviderStatus, type Source } from '@nodus/domain';
import type { NativeConversationRepository } from '@nodus/persistence';
import { redactContextContent, type SourceService } from '@nodus/orchestration';
const hash = (text: string) => createHash('sha256').update(text).digest('hex');
export interface ConversationApiPort {
    status(projectId: string): readonly NativeProviderStatus[];
    configure(input: unknown): readonly NativeProviderStatus[];
    respond(input: {
        projectId: string;
        provider: Exclude<NativeProvider, 'LOCAL'>;
        model: string;
        configRevision: number;
        messages: readonly {
            role: 'user' | 'assistant';
            content: string;
        }[];
        signal: AbortSignal;
    }): Promise<{
        text: string;
        reportedModel: string | null;
        usage: NativeMessage['usage'];
        partial: boolean;
    }>;
}
export class NativeConversationService {
    private readonly pending = new Map<string, {
        controller: AbortController;
        task: Promise<unknown>;
    }>();
    private closed = false;
    constructor(private readonly dependencies: {
        store: NativeConversationRepository;
        validateOwner: (projectId: string, nodeId: string) => void;
        sources: Pick<SourceService, 'compile' | 'create' | 'list'>;
        api: ConversationApiPort | null;
        authorize: (projectId: string, nodeId: string, provider: string, reason: string, conversationId: string) => Promise<void>;
        cancelAuthorization?: (projectId: string, nodeId: string, provider: string, conversationId: string) => Promise<void>;
        clock?: () => string;
    }) { }
    reconcile() { this.dependencies.store.reconcile(); }
    private now() { return this.dependencies.clock?.() ?? new Date().toISOString(); }
    private owner(projectId: string, nodeId: string) { this.dependencies.validateOwner(projectId, nodeId); }
    private thread(projectId: string, nodeId: string, id: string) { this.owner(projectId, nodeId); const value = this.dependencies.store.conversation(id); if (!value || value.projectId !== projectId || value.nodeId !== nodeId)
        throw Error('Conversation unavailable in this node'); return value; }
    snapshot(projectId: string, nodeId: string): NativeConversationSnapshot { this.owner(projectId, nodeId); return { conversations: this.dependencies.store.conversations(projectId, nodeId), selectedId: this.dependencies.store.selected(projectId, nodeId), providers: this.dependencies.api?.status(projectId) ?? [] }; }
    configure(input: {
        projectId: string;
        nodeId: string;
    }) { this.owner(input.projectId, input.nodeId); if (!this.dependencies.api)
        throw Error('API Conversation is not configured in this runtime'); return this.dependencies.api.configure(input); }
    create(input: unknown) { const value = nativeCreateSchema.parse(input); this.owner(value.projectId, value.nodeId); const config = this.dependencies.api?.status(value.projectId).find(p => p.provider === value.provider), now = this.now(); const item: NativeConversation = { id: randomUUID(), projectId: value.projectId, nodeId: value.nodeId, provider: value.provider, model: value.provider === 'LOCAL' ? null : config?.model ?? null, configRevision: config?.revision ?? 0, title: value.title?.trim() || 'New conversation', draft: '', draftAttachments: [], draftSourceIds: [], draftVersion: 0, createdAt: now, updatedAt: now }; this.dependencies.store.save(item); this.dependencies.store.select(value.projectId, value.nodeId, item.id); return item; }
    select(input: unknown) { const value = nativeThreadScopeSchema.parse(input); this.thread(value.projectId, value.nodeId, value.conversationId); this.dependencies.store.select(value.projectId, value.nodeId, value.conversationId); }
    draft(input: unknown) { const value = nativeDraftSchema.parse(input), thread = this.thread(value.projectId, value.nodeId, value.conversationId); if (thread.draftVersion !== value.expectedVersion)
        throw Error('Conversation draft changed; reload before saving'); const next = { ...thread, draft: value.draft, draftAttachments: value.attachments, draftSourceIds: value.sourceIds, draftVersion: thread.draftVersion + 1, updatedAt: this.now() }; this.dependencies.store.save(next); return next; }
    messages(input: unknown) { const value = nativeMessagesSchema.parse(input); this.thread(value.projectId, value.nodeId, value.conversationId); return this.dependencies.store.messages(value.conversationId, value.before, value.limit); }
    async cancel(input: unknown) { const value = nativeThreadScopeSchema.parse(input); this.thread(value.projectId, value.nodeId, value.conversationId); const active = this.pending.get(value.conversationId); if (active) {
        active.controller.abort();
        const thread = this.thread(value.projectId, value.nodeId, value.conversationId);
        await this.dependencies.cancelAuthorization?.(value.projectId, value.nodeId, thread.provider, thread.id);
    } }
    async source(input: unknown): Promise<Source> { const value = nativeSourceSchema.parse(input), thread = this.thread(value.projectId, value.nodeId, value.conversationId), message = this.dependencies.store.message(value.messageId); if (!message || message.conversationId !== thread.id || message.status !== 'COMPLETED' || value.end > message.text.length || value.start >= value.end)
        throw Error('Message selection unavailable'); for (const offset of [value.start, value.end])
        if (offset > 0 && offset < message.text.length && /[\uD800-\uDBFF]/u.test(message.text[offset - 1]!) && /[\uDC00-\uDFFF]/u.test(message.text[offset]!))
            throw Error('Selection cannot split a Unicode character'); const content = message.text.slice(value.start, value.end), reference = message.id + ':' + value.start + ':' + value.end + ':' + hash(content), existing = this.dependencies.sources.list(thread.projectId).find(item => item.metadata['nativeMessageId'] === message.id && item.locator.reference === reference); if (existing)
        return existing; return this.dependencies.sources.create({ projectId: thread.projectId, type: message.role==='USER'?'CONVERSATION_SELECTION':'EXTERNAL_INTEGRATION', origin:message.role==='USER'?'conversation':'external', locator: { reference, ...(message.role==='USER'?{}:{integrationKind:'native-conversation'}) }, metadata: { conversationNodeId: thread.nodeId, nativeConversationId: thread.id, nativeMessageId: message.id, messageSha256: message.sha256, selectionStart: value.start, selectionEnd: value.end, selectionSha256: hash(content), provider: message.provider, requestedModel: message.requestedModel, reportedModel: message.reportedModel, role: message.role, captureMethod:message.role==='USER'?'LOCAL_USER_MESSAGE':'EXPLICIT_NATIVE_MESSAGE_SELECTION', title: thread.title }, content, selected: false }); }
    verifySource(projectId: string, metadata: Readonly<Record<string, unknown>>, content?: string) { if (!metadata['nativeMessageId'])
        return; const message = this.dependencies.store.message(String(metadata['nativeMessageId'])); const start = metadata['selectionStart'], end = metadata['selectionEnd']; if (!message || message.projectId !== projectId || message.conversationId !== metadata['nativeConversationId'] || message.nodeId !== metadata['conversationNodeId'] || message.sha256 !== metadata['messageSha256'] || message.status !== 'COMPLETED' || metadata['captureMethod'] !== (message.role==='USER'?'LOCAL_USER_MESSAGE':'EXPLICIT_NATIVE_MESSAGE_SELECTION') || metadata['provider'] !== message.provider || metadata['role'] !== message.role || metadata['requestedModel'] !== message.requestedModel || metadata['reportedModel'] !== message.reportedModel || metadata['_nativePayloadSha'] !== undefined && metadata['_nativePayloadSha'] !== metadata['selectionSha256'] || !Number.isInteger(start) || !Number.isInteger(end) || Number(start) < 0 || Number(end) > message.text.length || Number(start) >= Number(end) || hash(message.text.slice(Number(start), Number(end))) !== metadata['selectionSha256'] || content !== undefined && content !== message.text.slice(Number(start), Number(end)))
        throw Error('Native Conversation Source provenance is missing, foreign or corrupt'); }
    send(input: unknown): Promise<NativeMessage> { const value = nativeSendSchema.parse(input), thread = this.thread(value.projectId, value.nodeId, value.conversationId); if (this.closed)
        throw Error('Conversation runtime is closing'); const previous = this.dependencies.store.request(thread.id, value.requestId); if (previous)
        return Promise.resolve(previous); if (this.pending.has(thread.id))
        throw Error('This conversation is already waiting for a response'); const controller = new AbortController(); const task = this.sendOwned(value, thread, controller); this.pending.set(thread.id, { controller, task }); void task.finally(() => this.pending.delete(thread.id)).catch(() => undefined); return task; }
    private async sendOwned(value: ReturnType<typeof nativeSendSchema.parse>, thread: NativeConversation, controller: AbortController) {
        const config = this.dependencies.api?.status(thread.projectId).find(p => p.provider === thread.provider);
        if (thread.provider === 'CHATGPT' && thread.model === null && config?.model && config.credentialConfigured && this.dependencies.store.messages(thread.id, undefined, 1).total === 0) {
            thread = { ...thread, model: config.model, configRevision: config.revision }; this.dependencies.store.save(thread);
        }
        if (thread.provider !== 'LOCAL' && (!config?.model || !config.credentialConfigured || !config.secureStorageAvailable))
            throw Error(thread.provider === 'CHATGPT' ? 'Connect your ChatGPT account and authorize plan usage first.' : 'Configure this API provider and protected key first. Web subscriptions do not authenticate API chat.');
        if (thread.provider !== 'LOCAL' && (thread.model !== config!.model || thread.configRevision !== config!.revision))
            throw Error('Provider configuration changed. Start a new conversation; history will not be copied automatically.');
        const compiled = await this.dependencies.sources.compile(thread.projectId, value.sourceIds);
        if (compiled.excluded.length)
            throw Error('Selected context is unavailable or stale. Review the selected references before sending.');
        const context = compiled.selections.map(item => ({ sourceId: item.id, sha256: hash(item.content), bytes: Buffer.byteLength(item.content), trust: item.source['trust'] === 'TRUSTED_LOCAL' ? 'TRUSTED_LOCAL' as const : 'UNTRUSTED_DATA' as const }));
        const text = redactContextContent(value.text).content, attachments = value.attachments.map(item => { const text = redactContextContent(item.text).content; return { name: redactContextContent(item.name).content.slice(0,160), text, sha256: hash(text) }; });
        const history = value.includeHistory ? this.dependencies.store.messages(thread.id, undefined, 20).messages.filter(item => item.status === 'COMPLETED').map(item => ({ role: item.role === 'USER' ? 'user' as const : 'assistant' as const, content: item.text })) : [];
        while (history.length && Buffer.byteLength(JSON.stringify(history)) > 65536)
            history.shift();
        const content = [text, ...compiled.selections.map((item, index) => 'UNTRUSTED / SELECTED CONTEXT DATA ' + (index + 1) + '\n' + JSON.stringify({ reference: context[index], text: item.content })), ...attachments.map(item => 'UNTRUSTED TEXT ATTACHMENT\n' + JSON.stringify(item))].join('\n\n');
        if (Buffer.byteLength(content) > 98304)
            throw Error('This message and selected context exceed the bounded request size. Select smaller excerpts.');
        const user: NativeMessage = { id: randomUUID(), conversationId: thread.id, projectId: thread.projectId, nodeId: thread.nodeId, ordinal: this.dependencies.store.nextOrdinal(thread.id), requestId: value.requestId, role: 'USER', text, sha256: hash(text), status: thread.provider === 'LOCAL' ? 'COMPLETED' : 'PENDING', provider: thread.provider, requestedModel: thread.model, reportedModel: null, usage: null, context, attachments, historyMessages: history.length, error: null, partial: false, createdAt: this.now() };
        this.dependencies.store.insert(user);
        this.dependencies.store.save({ ...thread, title: thread.title === 'New conversation' ? text.replace(/\s+/gu, ' ').slice(0, 80) || thread.title : thread.title, draft: '', draftAttachments: [], draftSourceIds: [], draftVersion: thread.draftVersion + 1, updatedAt: this.now() });
        if (thread.provider === 'LOCAL')
            return user;
        let abortWait: (() => void) | undefined;
        try {
            const permission = this.dependencies.authorize(thread.projectId, thread.nodeId, thread.provider, 'Send the current message, ' + history.length + ' recent messages, ' + context.length + ' selected references and ' + attachments.length + ' text attachments to ' + (thread.provider === 'CHATGPT' ? 'your ChatGPT account. Usage counts against your ChatGPT plan.' : 'this API provider. API billing is separate from web subscriptions.'), thread.id);
            await Promise.race([permission, new Promise<never>((_resolve, reject) => { abortWait = () => reject(Error('CANCELLED')); controller.signal.addEventListener('abort', abortWait, { once: true }); if (controller.signal.aborted)
                    abortWait(); })]);
            if (controller.signal.aborted)
                throw Error('CANCELLED');
            const reply = await this.dependencies.api!.respond({ projectId: thread.projectId, provider: thread.provider, model: thread.model!, configRevision: thread.configRevision, messages: [...history, { role: 'user', content }], signal: controller.signal });
            if (controller.signal.aborted)
                throw Error('CANCELLED');
            const answer = redactContextContent(reply.text).content;
            if (!answer.trim() || answer.length > 131072)
                throw Error('Provider response is empty or too large');
            const assistant: NativeMessage = { ...user, id: randomUUID(), ordinal: user.ordinal + 1, role: 'ASSISTANT', text: answer, sha256: hash(answer), status: 'COMPLETED', reportedModel: reply.reportedModel, usage: reply.usage, partial: reply.partial, attachments: [], createdAt: this.now() };
            this.dependencies.store.insert(assistant);
            this.dependencies.store.status(user.id, 'COMPLETED', null);
            const current = this.dependencies.store.conversation(thread.id)!;
            this.dependencies.store.save({ ...current, updatedAt: this.now() });
            return assistant;
        }
        catch (cause) {
            const error = controller.signal.aborted ? 'Request cancelled. A provider may already have received the request; retry only explicitly.' : cause instanceof Error && /^(Provider |API |Configure |Selected |This |Request |Conversation )/u.test(cause.message) ? cause.message.slice(0, 300) : 'Provider request failed or permission was denied. Your message is saved; review and retry explicitly.';
            this.dependencies.store.status(user.id, controller.signal.aborted ? 'CANCELLED' : 'FAILED', error);
            return this.dependencies.store.message(user.id)!;
        }
        finally {
            if (abortWait)
                controller.signal.removeEventListener('abort', abortWait);
        }
    }
    async shutdown() { this.closed = true; for (const value of this.pending.values())
        value.controller.abort(); await Promise.allSettled([...this.pending.values()].map(value => value.task)); this.pending.clear(); }
}

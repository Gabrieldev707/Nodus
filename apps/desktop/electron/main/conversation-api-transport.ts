import type { ChatGPTAccount } from './chatgpt-account.js'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { safeStorage } from 'electron';
import { nativeConfigSchema, type NativeMessage, type NativeProviderStatus } from '@nodus/domain';
import type { ConversationApiPort } from '@nodus/core';
type Provider = Exclude<NativeProviderStatus['provider'], 'CHATGPT'>;
interface Config {
    model: string | null;
    revision: number;
    requests: number;
    qualification: NativeProviderStatus['qualification'];
}
export class ConversationApiTransport implements ConversationApiPort {
    constructor(private readonly dependencies: {
        root: string;
        chatgpt?: ChatGPTAccount;
        fetch: typeof fetch;
        secure?: {
            available(): boolean;
            encrypt(value: string): Buffer;
            decrypt(value: Buffer): string;
        };
    }) { }
    private secure() { return this.dependencies.secure ?? { available: () => safeStorage.isEncryptionAvailable() && (process.platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text'), encrypt: (v: string) => safeStorage.encryptString(v), decrypt: (v: Buffer) => safeStorage.decryptString(v) }; }
    private directory(projectId: string) { return join(this.dependencies.root, 'conversation-api', createHash('sha256').update(projectId).digest('hex')); }
    private config(projectId: string, provider: Provider): Config { try {
        const value = JSON.parse(readFileSync(join(this.directory(projectId), provider + '.json'), 'utf8')) as Config;
        return { model: typeof value.model === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/u.test(value.model) ? value.model : null, revision: Number.isInteger(value.revision) && value.revision >= 0 ? value.revision : 0, requests: Number.isInteger(value.requests) && value.requests >= 0 ? value.requests : 0, qualification: value.qualification === 'RESPONSE_OBSERVED' ? 'RESPONSE_OBSERVED' : 'UNVERIFIED' };
    }
    catch {
        return { model: null, revision: 0, requests: 0, qualification: 'UNVERIFIED' };
    } }
    private write(projectId: string, provider: Provider, value: Config) { const folder = this.directory(projectId); mkdirSync(folder, { recursive: true }); const path = join(folder, provider + '.json'); writeFileSync(path + '.tmp', JSON.stringify(value), { mode: 0o600 }); renameSync(path + '.tmp', path); }
    private keyPath(projectId: string, provider: Provider) { return join(this.directory(projectId), provider + '.encrypted'); }
    status(projectId: string): readonly NativeProviderStatus[] { return (['OPENAI', 'ANTHROPIC', 'GEMINI'] as const).map((provider): NativeProviderStatus => { const value = this.config(projectId, provider); return { provider, model: value.model, revision: value.revision, credentialConfigured: this.secure().available() && existsSync(this.keyPath(projectId, provider)), secureStorageAvailable: this.secure().available(), qualification: value.qualification, text: true, attachments: 'TEXT_ONLY', streaming: false, tools: false, cost: 'UNKNOWN', requestsDispatched: value.requests }; }).concat(this.dependencies.chatgpt ? [this.dependencies.chatgpt.providerStatus()] : []); }
    configure(input: unknown) { const value = nativeConfigSchema.parse(input); if(value.provider === 'CHATGPT') { if(!this.dependencies.chatgpt) throw Error('ChatGPT account connection unavailable'); this.dependencies.chatgpt.configure(value.model); return this.status(value.projectId) } const previous = this.config(value.projectId, value.provider); if (value.secret) {
        if (!this.secure().available())
            throw Error('API protected key storage is unavailable; no plaintext fallback.');
        if (/\s/u.test(value.secret))
            throw Error('API key must not contain whitespace');
        const folder = this.directory(value.projectId);
        mkdirSync(folder, { recursive: true });
        const key = this.keyPath(value.projectId, value.provider);
        writeFileSync(key + '.tmp', this.secure().encrypt(value.secret), { mode: 0o600 });
        renameSync(key + '.tmp', key);
    } this.write(value.projectId, value.provider, { model: value.model, revision: previous.revision + 1, requests: previous.requests, qualification: 'UNVERIFIED' }); return this.status(value.projectId); }
    private credential(projectId: string, provider: Provider) { if (!this.secure().available())
        throw Error('API protected key storage unavailable'); try {
        return this.secure().decrypt(readFileSync(this.keyPath(projectId, provider)));
    }
    catch {
        throw Error('API key unavailable; configure the provider again');
    } }
    async respond(input: Parameters<ConversationApiPort['respond']>[0]): Promise<Awaited<ReturnType<ConversationApiPort['respond']>>> {
        if(input.provider === 'CHATGPT') { if(!this.dependencies.chatgpt) throw Error('ChatGPT account connection unavailable'); return this.dependencies.chatgpt.respond(input) }
        const pinned = this.config(input.projectId, input.provider);
        if (pinned.model !== input.model || pinned.revision !== input.configRevision)
            throw Error('API configuration changed before dispatch; start a new conversation');
        const key = this.credential(input.projectId, input.provider), controller = new AbortController(), abort = () => controller.abort();
        input.signal.addEventListener('abort', abort, { once: true });
        if (input.signal.aborted)
            controller.abort();
        const timer = setTimeout(() => controller.abort(), 60000);
        let url: string, headers: Record<string, string>, body: unknown;
        if (input.provider === 'OPENAI') {
            url = 'https://api.openai.com/v1/responses';
            headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key };
            body = { model: input.model, input: input.messages.map(m => ({ role: m.role, content: m.content })), store: false, stream: false, max_output_tokens: 2048 };
        }
        else if (input.provider === 'ANTHROPIC') {
            url = 'https://api.anthropic.com/v1/messages';
            headers = { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' };
            body = { model: input.model, messages: input.messages, max_tokens: 2048, stream: false };
        }
        else {
            url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(input.model.replace(/^models\//u, '')) + ':generateContent';
            headers = { 'Content-Type': 'application/json', 'x-goog-api-key': key };
            body = { contents: input.messages.map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })), generationConfig: { maxOutputTokens: 2048 } };
        }
        try {
            const before = this.config(input.projectId, input.provider);
            if (before.model !== input.model || before.revision !== input.configRevision)
                throw Error('API configuration changed before dispatch');
            this.write(input.projectId, input.provider, { ...before, requests: before.requests + 1 });
            const response = await this.dependencies.fetch(url, { method: 'POST', headers, body: JSON.stringify(body), redirect: 'error', signal: controller.signal });
            if (!response.ok)
                throw Error(response.status === 401 || response.status === 403 ? 'Provider rejected the API key or access. Configure the API credential; web subscriptions are separate.' : response.status === 429 ? 'Provider quota or rate limit reached. Check your API account; retry explicitly.' : 'Provider request failed with HTTP ' + response.status + '. Retry explicitly.');
            const reader = response.body?.getReader();
            if (!reader)
                throw Error('Provider returned no response body');
            const chunks: Uint8Array[] = [];
            let bytes = 0;
            while (true) {
                const value = await reader.read();
                if (value.done)
                    break;
                bytes += value.value.length;
                if (bytes > 4000000) {
                    await reader.cancel();
                    throw Error('Provider response exceeded the bounded size');
                }
                ;
                chunks.push(value.value);
            }
            const data = JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>;
            const record = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
            const array = (v: unknown): unknown[] => Array.isArray(v) ? v : [];
            const count = (v: unknown) => typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : null;
            let text = '', usage: NativeMessage['usage'] = null, model: unknown, partial = false;
            if (input.provider === 'OPENAI') {
                text = array(data['output']).flatMap(item => array(record(item)['content'])).filter(item => record(item)['type'] === 'output_text').map(item => String(record(item)['text'] ?? '')).join('\n\n');
                model = data['model'];
                const u = record(data['usage']);
                usage = { inputTokens: count(u['input_tokens']), outputTokens: count(u['output_tokens']) };
                partial = data['status'] === 'incomplete';
            }
            else if (input.provider === 'ANTHROPIC') {
                text = array(data['content']).filter(item => record(item)['type'] === 'text').map(item => String(record(item)['text'] ?? '')).join('\n\n');
                model = data['model'];
                const u = record(data['usage']);
                usage = { inputTokens: count(u['input_tokens']), outputTokens: count(u['output_tokens']) };
                partial = data['stop_reason'] === 'max_tokens';
            }
            else {
                const candidate = record(array(data['candidates'])[0]);
                text = array(record(candidate['content'])['parts']).filter(item => typeof record(item)['text'] === 'string' && record(item)['thought'] !== true).map(item => String(record(item)['text'])).join('\n\n');
                model = data['modelVersion'];
                const u = record(data['usageMetadata']);
                usage = { inputTokens: count(u['promptTokenCount']), outputTokens: count(u['candidatesTokenCount']) };
                partial = candidate['finishReason'] === 'MAX_TOKENS';
            }
            if (!text.trim() || text.length > 131072)
                throw Error('Provider returned no supported text response or exceeded the saved limit');
            const config = this.config(input.projectId, input.provider);
            this.write(input.projectId, input.provider, { ...config, qualification: config.revision === input.configRevision ? 'RESPONSE_OBSERVED' : config.qualification });
            return { text, reportedModel: typeof model === 'string' ? model.slice(0, 128) : null, usage, partial };
            // Untrusted provider exceptions may contain response text or credentials; forward only the safe taxonomy.
        }
        catch (cause) {
            if (controller.signal.aborted)
                throw Error(input.signal.aborted ? 'Request cancelled' : 'Provider request timed out. Retry explicitly.'); // eslint-disable-line preserve-caught-error
            if (cause instanceof Error && /^Provider |^API /u.test(cause.message))
                throw cause;
            throw Error('Provider response unavailable or malformed. Retry explicitly.'); // eslint-disable-line preserve-caught-error
        }
        finally {
            clearTimeout(timer);
            input.signal.removeEventListener('abort', abort);
        }
    }
}

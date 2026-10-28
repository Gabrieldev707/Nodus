import { createServer, type Server } from 'node:http';
import { chatgptLoginPage, chatgptLoginPageHeaders } from './chatgpt-login-page.js';
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { safeStorage } from 'electron';
import { createRemoteJWKSet, customFetch, jwtVerify } from '../vendor/jose.js';
import type { NativeMessage, NativeProviderStatus } from '@nodus/domain';
import type { ConversationApiPort } from '@nodus/core';
import type { ChatGPTAccountStatus } from '../shared/chatgpt-account.js';
const issuer = 'https://auth.openai.com', resource = 'https://api.openai.com/v1';
const tokenEndpoint = issuer + '/api/accounts/oauth/token';
type Account = {
    id: string;
    label: string;
    subject: string;
    clientId: string;
    access: string;
    refresh: string;
    identity: string;
    expires: number;
    scopes: string[];
    models: {
        id: string;
        name: string;
    }[];
};
type Vault = {
    accounts: Account[];
    activeId: string | null;
    revision: number;
    model: string | null;
    requests: number;
    qualification: 'UNVERIFIED' | 'RESPONSE_OBSERVED';
    pendingClientId?: string | undefined;
};
type Failure = NonNullable<ChatGPTAccountStatus['error']>;
const equal = (left: string, right: string) => { const a = Buffer.from(left), b = Buffer.from(right); return a.length === b.length && timingSafeEqual(a, b); };
const empty = (): Vault => ({ accounts: [], activeId: null, revision: 0, model: null, requests: 0, qualification: 'UNVERIFIED' });
class LoginFailure extends Error {
    constructor(readonly code: Failure) { super(code); }
}
export class ChatGPTAccount {
    private error: Failure | null = null;
    private attempt: {
        server: Server;
        timer: ReturnType<typeof setTimeout>;
        state: string;
        nonce: string;
        verifier: string;
        redirect: string;
        clientId: string;
        accountId: string | null;
        used: boolean;
        controller: AbortController;
    } | null = null;
    private refreshing: Promise<Account> | null = null;
    private readonly jwks;
    constructor(private readonly deps: {
        root: string;
        fetch: typeof fetch;
        openBrowser(url: string): Promise<void>;
        reveal(): void;
        secure?: {
            available(): boolean;
            encrypt(text: string): Buffer;
            decrypt(bytes: Buffer): string;
        };
    }) {
        this.jwks = createRemoteJWKSet(new URL(issuer + '/.well-known/jwks.json'), { [customFetch]: deps.fetch, timeoutDuration: 10000, cacheMaxAge: 300000 });
    }
    private secure() { return this.deps.secure ?? { available: () => safeStorage.isEncryptionAvailable() && (process.platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text'), encrypt: (text: string) => safeStorage.encryptString(text), decrypt: (bytes: Buffer) => safeStorage.decryptString(bytes) }; }
    private folder() { return join(this.deps.root, 'chatgpt-account'); }
    private read(): Vault {
        const file = join(this.folder(), 'credentials.encrypted');
        if (!existsSync(file))
            return empty();
        if (!this.secure().available())
            throw new LoginFailure('SECURE_STORAGE_UNAVAILABLE');
        try {
            const value = JSON.parse(this.secure().decrypt(readFileSync(file))) as Vault;
            if (!Array.isArray(value.accounts) || !Number.isInteger(value.revision))
                throw Error();
            return value;
        }
        catch {
            throw new LoginFailure('SECURE_STORAGE_UNAVAILABLE');
        }
    }
    private write(value: Vault) { if (!this.secure().available())
        throw new LoginFailure('SECURE_STORAGE_UNAVAILABLE'); mkdirSync(this.folder(), { recursive: true }); const file = join(this.folder(), 'credentials.encrypted'); writeFileSync(file + '.tmp', this.secure().encrypt(JSON.stringify(value)), { mode: 0o600 }); renameSync(file + '.tmp', file); }
    private active(value = this.read()) { return value.accounts.find(a => a.id === value.activeId) ?? null; }
    private host() { const file = join(this.folder(), 'host.json'); if (existsSync(file)) {
        const host = JSON.parse(readFileSync(file, 'utf8')) as {
            id: string;
        };
        if (/^urn:uuid:[a-f0-9-]{36}$/u.test(host.id))
            return host.id;
        throw new LoginFailure('SECURE_STORAGE_UNAVAILABLE');
    } const id = 'urn:uuid:' + randomUUID(); mkdirSync(this.folder(), { recursive: true }); writeFileSync(file, JSON.stringify({ id }), { flag: 'wx', mode: 0o600 }); return id; }
    status(): ChatGPTAccountStatus {
        try {
            const value = this.read(), active = this.active(value);
            return { state: this.attempt ? 'SIGNING_IN' : this.error ? 'ERROR' : active?.access ? 'CONNECTED' : 'DISCONNECTED', error: this.error, secureStorageAvailable: this.secure().available(), activeAccountId: active?.id ?? null, planUse: Boolean(active?.scopes.includes('chatgpt.tokens.use.direct') && active?.scopes.includes('resource.invoke')), accounts: value.accounts.map(a => ({ id: a.id, label: a.label, connected: Boolean(a.access) })), models: active?.models ?? [], model: value.model };
        }
        catch {
            return { state: 'ERROR', error: 'SECURE_STORAGE_UNAVAILABLE', secureStorageAvailable: false, activeAccountId: null, planUse: false, accounts: [], models: [], model: null };
        }
    }
    providerStatus(): NativeProviderStatus {
        let value = empty();
        try {
            value = this.read();
        }
        catch { /* fail closed */ }
        const status = this.status();
        return { provider: 'CHATGPT', model: value.model, revision: value.revision, credentialConfigured: status.planUse && Boolean(this.active(value)?.access), secureStorageAvailable: status.secureStorageAvailable, qualification: value.qualification, text: true, attachments: 'TEXT_ONLY', streaming: false, tools: false, cost: 'UNKNOWN', requestsDispatched: value.requests };
    }
    configure(model: string) { const value = this.read(), active = this.active(value); if (!active?.models.some(m => m.id === model))
        throw new LoginFailure('MODEL_UNAVAILABLE'); this.write({ ...value, model, revision: value.revision + 1, qualification: 'UNVERIFIED' }); }
    select(id: string) { this.cancel(); const value = this.read(), account = value.accounts.find(a => a.id === id); if (!account?.access)
        throw new LoginFailure('LOGIN_REQUIRED'); this.write({ ...value, activeId: id, model: account.models[0]?.id ?? null, revision: value.revision + 1, qualification: 'UNVERIFIED' }); this.error = null; return this.status(); }
    async signIn(accountId?: string) {
        if (this.attempt)
            return this.status();
        if (!this.secure().available()) {
            this.error = 'SECURE_STORAGE_UNAVAILABLE';
            return this.status();
        }
        this.error = null;
        const value = this.read(), account = accountId ? value.accounts.find(a => a.id === accountId) : null;
        if (accountId && !account)
            throw new LoginFailure('LOGIN_REQUIRED');
        const host = this.host(), state = randomBytes(32).toString('base64url'), nonce = randomBytes(32).toString('base64url'), verifier = randomBytes(48).toString('base64url');
        const server = createServer((request, response) => {
            const pending = this.attempt;
            if (!pending || request.method !== 'GET' || request.headers.host !== new URL(pending.redirect).host || request.socket.remoteAddress !== '127.0.0.1') {
                response.writeHead(400).end('Invalid sign-in return.');
                return;
            }
            let url: URL;
            try {
                url = new URL(request.url ?? '', pending.redirect);
            }
            catch {
                response.writeHead(400).end('Invalid sign-in return.');
                return;
            }
            if (url.pathname !== '/auth/callback' || ['state', 'code', 'client_id', 'error'].some(k => url.searchParams.getAll(k).length > 1) || !equal(url.searchParams.get('state') ?? '', pending.state) || pending.used) {
                response.writeHead(400).end('Invalid sign-in return.');
                return;
            }
            pending.used = true;
            void this.complete(url, pending).then(() => { response.writeHead(200, chatgptLoginPageHeaders).end(chatgptLoginPage); this.error = null; }, cause => { this.error = cause instanceof LoginFailure ? cause.code : 'SIGN_IN_FAILED'; response.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }).end('O login não foi concluído. Volte ao Nodus para ver o estado.'); }).finally(() => { if (this.attempt === pending) {
                this.closeAttempt();
                this.deps.reveal();
            } });
        });
        try {
            await new Promise<void>((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
            const address = server.address();
            if (!address || typeof address === 'string')
                throw Error();
            const redirect = 'http://127.0.0.1:' + address.port + '/auth/callback', clientId = account?.clientId ?? value.pendingClientId ?? 'dynamic_agent_client';
            this.attempt = { server, timer: setTimeout(() => { this.error = 'SIGN_IN_TIMEOUT'; this.closeAttempt(); this.deps.reveal(); }, 600000), state, nonce, verifier, redirect, clientId, accountId: account?.id ?? null, used: false, controller: new AbortController() };
            const url = new URL(issuer + '/api/accounts/authorize');
            for (const [key, item] of Object.entries({ client_id: clientId, ext_agent_host_id: host, response_type: 'code', redirect_uri: redirect, scope: 'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct', resource, state, nonce, code_challenge_method: 'S256', code_challenge: createHash('sha256').update(verifier).digest('base64url') }))
                url.searchParams.set(key, item);
            if (clientId === 'dynamic_agent_client')
                url.searchParams.set('agent_name_hint', 'Nodus');
            if (account?.identity)
                url.searchParams.set('id_token_hint', account.identity);
            await this.deps.openBrowser(url.toString());
            return this.status();
        }
        catch {
            server.close();
            this.error = 'BROWSER_OPEN_FAILED';
            this.closeAttempt();
            return this.status();
        }
    }
    private closeAttempt() { const pending = this.attempt; this.attempt = null; if (pending) {
        clearTimeout(pending.timer);
        pending.controller.abort();
        pending.server.close();
        pending.server.closeIdleConnections();
    } }
    cancel() { this.closeAttempt(); this.error = null; return this.status(); }
    shutdown() { this.closeAttempt(); }
    private async json(url: string, init?: RequestInit) { const response = await this.deps.fetch(url, { ...init, redirect: 'error', signal: init?.signal ?? AbortSignal.timeout(20000) }); if (!response.ok)
        throw new LoginFailure(response.status === 401 || response.status === 403 ? 'LOGIN_REQUIRED' : 'SIGN_IN_FAILED'); const body = await response.text(); if (body.length > 1048576)
        throw new LoginFailure('SIGN_IN_FAILED'); return JSON.parse(body) as Record<string, unknown>; }
    private async token(body: URLSearchParams, signal?: AbortSignal) { const value = await this.json(tokenEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body.toString(), ...(signal ? { signal } : {}) }); if (typeof value.access_token !== 'string' || typeof value.scope !== 'string' || value.token_type !== 'Bearer' || typeof value.expires_in !== 'number' || value.expires_in <= 0 || value.expires_in > 86400)
        throw new LoginFailure('SIGN_IN_FAILED'); return value; }
    private async complete(url: URL, pending: NonNullable<ChatGPTAccount['attempt']>) {
        if (url.searchParams.has('error'))
            throw new LoginFailure(url.searchParams.get('error') === 'access_denied' ? 'ACCESS_DENIED' : 'SIGN_IN_FAILED');
        const returned = url.searchParams.get('client_id'), clientId = pending.clientId === 'dynamic_agent_client' ? returned : pending.clientId, code = url.searchParams.get('code');
        if (!clientId || clientId === 'dynamic_agent_client' || !/^[A-Za-z0-9][A-Za-z0-9._-]{1,200}$/u.test(clientId) || returned && pending.clientId !== 'dynamic_agent_client' && returned !== pending.clientId || !code || code.length > 8192)
            throw new LoginFailure('SIGN_IN_FAILED');
        if (pending.clientId === 'dynamic_agent_client') {
            const value = this.read();
            this.write({ ...value, pendingClientId: clientId });
        }
        const tokens = await this.token(new URLSearchParams({ grant_type: 'authorization_code', client_id: clientId, code, code_verifier: pending.verifier, redirect_uri: pending.redirect, resource }), pending.controller.signal);
        if (typeof tokens.id_token !== 'string' || tokens.id_token.length > 32768 || typeof tokens.refresh_token !== 'string')
            throw new LoginFailure('SIGN_IN_FAILED');
        const verified = await jwtVerify(tokens.id_token, this.jwks, { issuer, audience: clientId, algorithms: ['RS256', 'ES256'], maxTokenAge: '10m', requiredClaims: ['sub', 'exp', 'iat', 'nonce'], clockTolerance: 5 }).catch(() => { throw new LoginFailure('IDENTITY_INVALID'); });
        if (Array.isArray(verified.payload.aud) && verified.payload.aud.length > 1 && verified.payload.azp !== clientId)
            throw new LoginFailure('IDENTITY_INVALID');
        if (typeof verified.payload.sub !== 'string' || typeof verified.payload.nonce !== 'string' || !equal(verified.payload.nonce, pending.nonce))
            throw new LoginFailure('IDENTITY_INVALID');
        const value = this.read(), prior = pending.accountId ? value.accounts.find(a => a.id === pending.accountId) : null;
        if (prior && prior.subject !== verified.payload.sub)
            throw new LoginFailure('IDENTITY_INVALID');
        const scopes = String(tokens.scope).split(' '), id = createHash('sha256').update(clientId + '\n' + verified.payload.sub).digest('hex'), label = typeof verified.payload.email === 'string' ? verified.payload.email.slice(0, 254) : 'ChatGPT ' + id.slice(0, 6);
        const account: Account = { id, label, subject: verified.payload.sub, clientId, identity: tokens.id_token, access: String(tokens.access_token), refresh: tokens.refresh_token, scopes, expires: Date.now() + Number(tokens.expires_in) * 1000, models: [] };
        if (scopes.includes('chatgpt.tokens.use.direct') && scopes.includes('resource.invoke'))
            account.models = await this.models(account.access).catch(() => []);
        if (this.attempt !== pending || pending.controller.signal.aborted)
            throw new LoginFailure('SIGN_IN_FAILED');
        this.write({ ...value, pendingClientId: undefined, accounts: [...value.accounts.filter(a => a.id !== id), account], activeId: id, model: account.models[0]?.id ?? null, revision: value.activeId === id && value.model === account.models[0]?.id ? value.revision : value.revision + 1, qualification: 'UNVERIFIED' });
    }
    private async models(access: string) { const value = await this.json(resource + '/models', { headers: { Authorization: 'Bearer ' + access } }); if (!Array.isArray(value.models))
        throw new LoginFailure('MODEL_UNAVAILABLE'); return value.models.filter((m: unknown): m is {
        slug: string;
        display_name: string;
        visibility: string;
    } => typeof m === 'object' && m !== null && 'slug' in m && typeof m.slug === 'string' && /^[A-Za-z0-9][A-Za-z0-9._:/-]{0,127}$/u.test(m.slug) && 'display_name' in m && typeof m.display_name === 'string' && 'visibility' in m && m.visibility === 'list').slice(0, 100).map(m => ({ id: m.slug, name: m.display_name.slice(0, 100) })); }
    private async credential(): Promise<Account> {
        const value = this.read(), account = this.active(value);
        if (!account?.access)
            throw new LoginFailure('LOGIN_REQUIRED');
        if (account.expires > Date.now() + 60000)
            return account;
        if (this.refreshing)
            return this.refreshing;
        this.refreshing = (async () => { const tokens = await this.token(new URLSearchParams({ grant_type: 'refresh_token', client_id: account.clientId, refresh_token: account.refresh, resource })); const current = this.read(); if (current.activeId !== account.id)
            throw new LoginFailure('ACCOUNT_CHANGED'); const updated = { ...account, access: String(tokens.access_token), refresh: typeof tokens.refresh_token === 'string' ? tokens.refresh_token : account.refresh, identity: typeof tokens.id_token === 'string' ? tokens.id_token : account.identity, expires: Date.now() + Number(tokens.expires_in) * 1000, scopes: String(tokens.scope).split(' ') }; this.write({ ...current, accounts: current.accounts.map(a => a.id === updated.id ? updated : a) }); return updated; })().finally(() => { this.refreshing = null; });
        return this.refreshing;
    }
    async respond(input: Parameters<ConversationApiPort['respond']>[0]): Promise<Awaited<ReturnType<ConversationApiPort['respond']>>> { try {
        return await this.respondOwned(input);
    }
    catch (cause) {
        const error = cause instanceof LoginFailure ? cause : new LoginFailure('REQUEST_FAILED');
        if (error.code === 'LOGIN_REQUIRED')
            this.error = error.code;
        throw error;
    } }
    private async respondOwned(input: Parameters<ConversationApiPort['respond']>[0]): Promise<Awaited<ReturnType<ConversationApiPort['respond']>>> {
        const before = this.read();
        if (before.model !== input.model || before.revision !== input.configRevision)
            throw new LoginFailure('ACCOUNT_CHANGED');
        const account = await this.credential();
        if (!account.scopes.includes('chatgpt.tokens.use.direct'))
            throw new LoginFailure('PLAN_NOT_AUTHORIZED');
        const current = this.read();
        if (current.activeId !== account.id || current.revision !== input.configRevision || input.signal.aborted)
            throw new LoginFailure('ACCOUNT_CHANGED');
        this.write({ ...current, requests: current.requests + 1 });
        const response = await this.deps.fetch(resource + '/responses', { method: 'POST', headers: { Authorization: 'Bearer ' + account.access, 'Content-Type': 'application/json' }, body: JSON.stringify({ model: input.model, input: input.messages.map(m => ({ role: m.role, content: m.content })), store: false, stream: true }), redirect: 'error', signal: AbortSignal.any([input.signal, AbortSignal.timeout(120000)]) });
        if (!response.ok)
            throw new LoginFailure(response.status === 401 || response.status === 403 ? 'LOGIN_REQUIRED' : 'REQUEST_FAILED');
        const reader = response.body?.getReader();
        if (!reader)
            throw new LoginFailure('REQUEST_FAILED');
        let text = '', buffer = '', bytes = 0, completed = false, reportedModel: string | null = null, usage: NativeMessage['usage'] = null;
        const decoder = new TextDecoder();
        try {
            while (true) {
                const chunk = await reader.read();
                if (chunk.done)
                    break;
                bytes += chunk.value.byteLength;
                if (bytes > 2097152)
                    throw new LoginFailure('REQUEST_FAILED');
                buffer = (buffer + decoder.decode(chunk.value, { stream: true })).replaceAll('\r\n', '\n');
                let split: number;
                while ((split = buffer.indexOf('\n\n')) >= 0) {
                    const event = buffer.slice(0, split);
                    buffer = buffer.slice(split + 2);
                    const payload = event.split('\n').filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n');
                    if (!payload || payload === '[DONE]')
                        continue;
                    const item = JSON.parse(payload) as {
                        type?: string;
                        delta?: string;
                        response?: {
                            status?: string;
                            model?: string;
                            usage?: {
                                input_tokens?: number;
                                output_tokens?: number;
                            };
                        };
                    };
                    if (item.type === 'response.output_text.delta' && typeof item.delta === 'string') {
                        text += item.delta;
                        if (text.length > 131072)
                            throw new LoginFailure('REQUEST_FAILED');
                    }
                    if (['response.failed', 'response.incomplete', 'error'].includes(item.type ?? ''))
                        throw new LoginFailure('REQUEST_FAILED');
                    if (item.type === 'response.completed') {
                        if (item.response?.status !== 'completed')
                            throw new LoginFailure('REQUEST_FAILED');
                        completed = true;
                        reportedModel = typeof item.response.model === 'string' ? item.response.model : null;
                        usage = { inputTokens: Number.isInteger(item.response.usage?.input_tokens) ? item.response.usage!.input_tokens! : null, outputTokens: Number.isInteger(item.response.usage?.output_tokens) ? item.response.usage!.output_tokens! : null };
                    }
                }
            }
        }
        finally {
            await reader.cancel().catch(() => undefined);
        }
        if (!completed || !text.trim())
            throw new LoginFailure('REQUEST_FAILED');
        const latest = this.read();
        if (latest.activeId !== account.id || latest.revision !== input.configRevision)
            throw new LoginFailure('ACCOUNT_CHANGED');
        this.write({ ...latest, qualification: 'RESPONSE_OBSERVED' });
        return { text, reportedModel, usage, partial: false };
    }
}

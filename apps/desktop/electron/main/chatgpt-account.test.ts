import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { SignJWT } from '../vendor/jose.js';
import { ChatGPTAccount } from './chatgpt-account.js';
vi.mock('electron', () => ({ safeStorage: { isEncryptionAvailable: () => false } }));
const fixtures: {
    account: ChatGPTAccount;
    root: string;
}[] = [];
afterEach(() => { for (const fixture of fixtures.splice(0)) {
    fixture.account.shutdown();
    if (!resolve(fixture.root).startsWith(resolve(tmpdir()) + '\\') && !resolve(fixture.root).startsWith(resolve(tmpdir()) + '/'))
        throw Error('Fixture path escape');
    rmSync(fixture.root, { recursive: true, force: true });
} });
async function setup(options: {
    nonce?: string;
    audience?: string;
    expired?: boolean;
    browserFailure?: boolean;
    stream?: string;
    permission?: boolean;
} = {}) {
    const root = mkdtempSync(join(tmpdir(), 'nodus-chatgpt-auth-')), key = randomBytes(32), keys = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign', 'verify']), publicKey = await crypto.subtle.exportKey('jwk', keys.publicKey), urls: URL[] = [], calls: string[] = [], bodies: URLSearchParams[] = [], requests: Record<string, unknown>[] = [], reveal = vi.fn();
    const secure = { available: () => true, encrypt: (text: string) => { const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', key, iv); return Buffer.concat([iv, cipher.update(text, 'utf8'), cipher.final(), cipher.getAuthTag()]); }, decrypt: (data: Buffer) => { const decipher = createDecipheriv('aes-256-gcm', key, data.subarray(0, 12)); decipher.setAuthTag(data.subarray(data.length - 16)); return Buffer.concat([decipher.update(data.subarray(12, data.length - 16)), decipher.final()]).toString('utf8'); } };
    const transport: typeof fetch = async (input, init) => { const url = String(input); calls.push(url); if (url.endsWith('/.well-known/jwks.json'))
        return Response.json({ keys: [{ ...publicKey, kid: 'fixture', alg: 'RS256', use: 'sig' }] }); if (url.endsWith('/oauth/token')) {
        const params = new URLSearchParams(String(init?.body));
        bodies.push(params);
        const nonce = options.nonce ?? urls.at(-1)!.searchParams.get('nonce')!;
        const identity = await new SignJWT({ sub: 'synthetic-identity', nonce }).setProtectedHeader({ alg: 'RS256', kid: 'fixture' }).setIssuer('https://auth.openai.com').setAudience(options.audience ?? params.get('client_id')!).setIssuedAt().setExpirationTime(options.expired ? Math.floor(Date.now() / 1000) - 30 : '5m').sign(keys.privateKey);
        return Response.json({ access_token: 'synthetic-protected-access', refresh_token: 'synthetic-protected-refresh', id_token: identity, token_type: 'Bearer', expires_in: 3600, scope: options.permission === false ? 'openid profile' : 'openid profile email offline_access resource.invoke chatgpt.tokens.use.direct' });
    } if (url.endsWith('/models'))
        return Response.json({ models: [{ slug: 'fixture-model', display_name: 'Fixture model', visibility: 'list' }, { slug: 'hidden', display_name: 'Hidden', visibility: 'hidden' }] }); if (url.endsWith('/responses')) {
        requests.push(JSON.parse(String(init?.body)));
        const text = options.stream ?? 'data: {"type":"response.output_text.delta","delta":"Fixture response"}\n\ndata: {"type":"response.completed","response":{"status":"completed","model":"fixture-model","usage":{"input_tokens":4,"output_tokens":2}}}\n\n';
        return new Response(text, { headers: { 'Content-Type': 'text/event-stream' } });
    } throw Error('Unexpected fixture endpoint'); };
    const account = new ChatGPTAccount({ root, fetch: transport, secure, openBrowser: async (url) => { urls.push(new URL(url)); if (options.browserFailure)
            throw Error('Synthetic browser failure'); }, reveal });
    fixtures.push({ root, account });
    return { account, root, urls, calls, bodies, requests, reveal };
}
async function finish(f: Awaited<ReturnType<typeof setup>>, params: Record<string, string> = {}) { const url = f.urls.at(-1)!; const callback = new URL(url.searchParams.get('redirect_uri')!); callback.searchParams.set('state', url.searchParams.get('state')!); callback.searchParams.set('client_id', 'oaiapp_fixture'); callback.searchParams.set('code', 'fixture-code'); for (const [key, value] of Object.entries(params))
    callback.searchParams.set(key, value); const response = await fetch(callback); await response.text(); for (let i = 0; i < 100 && f.account.status().state === 'SIGNING_IN'; i++)
    await new Promise(resolve => setTimeout(resolve, 10)); return response.status; }
describe('Official browser authorization into native Nodus conversation', () => {
    it('starts the callback listener before opening the browser and binds fresh PKCE/state/nonce to a stable host', async () => { const f = await setup(); await f.account.signIn(); const first = f.urls[0]!; expect(first.origin + first.pathname).toBe('https://auth.openai.com/api/accounts/authorize'); expect(first.searchParams.get('client_id')).toBe('dynamic_agent_client'); expect(first.searchParams.get('agent_name_hint')).toBe('Nodus'); expect(first.searchParams.get('code_challenge_method')).toBe('S256'); expect(first.searchParams.get('redirect_uri')).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/auth\/callback$/u); expect(await finish(f, { state: 'wrong-state' })).toBe(400); expect(f.calls).toHaveLength(0); expect(f.account.status().state).toBe('SIGNING_IN'); f.account.cancel(); await f.account.signIn(); expect(f.urls[1]!.searchParams.get('ext_agent_host_id')).toBe(first.searchParams.get('ext_agent_host_id')); expect(f.urls[1]!.searchParams.get('state')).not.toBe(first.searchParams.get('state')); expect(f.urls[1]!.searchParams.get('nonce')).not.toBe(first.searchParams.get('nonce')); });
    it('verifies the issued client identity, persists encrypted credentials, returns focus, and never performs inference while signing in', async () => { const f = await setup(); await f.account.signIn(); expect(await finish(f)).toBe(200); expect(f.account.status()).toMatchObject({ state: 'CONNECTED', planUse: true, models: [{ id: 'fixture-model', name: 'Fixture model' }] }); expect(f.bodies[0]!.get('client_id')).toBe('oaiapp_fixture'); expect(f.bodies[0]!.get('redirect_uri')).toBe(f.urls[0]!.searchParams.get('redirect_uri')); expect(f.bodies[0]!.get('code_verifier')).toBeTruthy(); expect(f.reveal).toHaveBeenCalledOnce(); expect(f.requests).toHaveLength(0); expect(JSON.stringify(f.account.status())).not.toMatch(/synthetic-protected|id_token|refresh_token|access_token/); expect(readFileSync(join(f.root, 'chatgpt-account', 'credentials.encrypted')).toString('utf8')).not.toContain('synthetic-protected-access'); const id = f.account.status().activeAccountId!; await f.account.signIn(id); expect(f.urls[1]!.searchParams.get('client_id')).toBe('oaiapp_fixture'); expect(f.urls[1]!.searchParams.has('agent_name_hint')).toBe(false); expect(f.urls[1]!.searchParams.has('id_token_hint')).toBe(true); });
    it.each([{ nonce: 'wrong-nonce' }, { audience: 'wrong-client' }, { expired: true }])('rejects invalid identity before making any account active: %j', async (options) => { const f = await setup(options); await f.account.signIn(); expect(await finish(f)).toBe(400); expect(f.account.status()).toMatchObject({ state: 'ERROR', error: 'IDENTITY_INVALID', activeAccountId: null }); expect(f.requests).toHaveLength(0); });
    it('keeps declined authorization and identity-only consent separate from plan usage', async () => { const denied = await setup(); await denied.account.signIn(); expect(await finish(denied, { error: 'access_denied' })).toBe(400); expect(denied.calls).toHaveLength(0); expect(denied.account.status().error).toBe('ACCESS_DENIED'); const identityOnly = await setup({ permission: false }); await identityOnly.account.signIn(); expect(await finish(identityOnly)).toBe(200); expect(identityOnly.account.status()).toMatchObject({ state: 'CONNECTED', planUse: false }); expect(identityOnly.account.providerStatus().credentialConfigured).toBe(false); });
    it('exchanges only explicit native sends for streaming plan requests and requires the completed terminal event', async () => { const f = await setup(); await f.account.signIn(); await finish(f); const status = f.account.providerStatus(); const response = await f.account.respond({ projectId: crypto.randomUUID(), provider: 'CHATGPT', model: 'fixture-model', configRevision: status.revision, messages: [{ role: 'user', content: 'Synthetic chosen input' }], signal: new AbortController().signal }); expect(response).toMatchObject({ text: 'Fixture response', reportedModel: 'fixture-model', partial: false }); expect(f.requests[0]).toEqual({ model: 'fixture-model', input: [{ role: 'user', content: 'Synthetic chosen input' }], store: false, stream: true }); expect(f.account.providerStatus().qualification).toBe('RESPONSE_OBSERVED'); const truncated = await setup({ stream: 'data: {"type":"response.output_text.delta","delta":"Unfinished"}\n\n' }); await truncated.account.signIn(); await finish(truncated); await expect(truncated.account.respond({ projectId: crypto.randomUUID(), provider: 'CHATGPT', model: 'fixture-model', configRevision: truncated.account.providerStatus().revision, messages: [], signal: new AbortController().signal })).rejects.toThrow('REQUEST_FAILED'); expect(truncated.account.providerStatus().qualification).toBe('UNVERIFIED'); });
    it('reports browser failure without retaining authorization URLs in renderer state', async () => { const f = await setup({ browserFailure: true }); expect(await f.account.signIn()).toMatchObject({ state: 'ERROR', error: 'BROWSER_OPEN_FAILED' }); expect(JSON.stringify(f.account.status())).not.toContain('state='); });
});

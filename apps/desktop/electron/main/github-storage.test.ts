import { afterEach, describe, expect, it, vi } from 'vitest'
import { mkdtempSync, readFileSync, existsSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const protectedStore = vi.hoisted(() => ({ available: true, secret: '' }))
const broker = vi.hoisted(() => ({ source: 'keyring', token: 'synthetic-cli-credential', missing: false, calls: [] as { args: string[]; env: Record<string, string> }[] }))
vi.mock('node:child_process', async () => {
  const { promisify } = await import('node:util')
  const execute = async (_file: string, args: string[], options: { env: Record<string, string> }) => {
    broker.calls.push({ args, env: options.env })
    if (broker.missing) throw Object.assign(new Error('Sensitive process diagnostics'), { code: 'ENOENT' })
    return { stdout: args.includes('status') ? JSON.stringify({ hosts: { 'github.com': [{ state: 'success', active: true, tokenSource: broker.source }] } }) : broker.token, stderr: '' }
  }
  return { execFile: Object.assign(() => undefined, { [promisify.custom]: execute }) }
})
vi.mock('electron', () => ({ safeStorage: { isEncryptionAvailable: () => protectedStore.available, getSelectedStorageBackend: () => 'keyring', encryptString: (secret: string) => { protectedStore.secret = secret; return Buffer.from('ciphertext-only') }, decryptString: (bytes: Buffer) => { if (bytes.toString() !== 'ciphertext-only') throw new Error('Damaged encrypted data'); return protectedStore.secret } } }))
import { githubStorage, githubCliCredential } from './github-storage.js'

const directories: string[] = []
const directory = () => { const path = mkdtempSync(join(tmpdir(), 'nodus-github-storage-')); directories.push(path); return path }
afterEach(() => { for (const path of directories.splice(0)) { if (!path.startsWith(join(tmpdir(), 'nodus-github-storage-'))) throw new Error('Invalid test cleanup'); rmSync(path, { recursive: true, force: true }) } protectedStore.available = true; protectedStore.secret = ''; broker.source = 'keyring'; broker.missing = false; broker.calls = []; vi.unstubAllEnvs() })
describe('OS protected GitHub credentials', () => {
  it('writes encrypted bytes atomically and reads them after restart', () => { const path = directory(), store = githubStorage(path); store.save('synthetic-credential'); expect(readFileSync(join(path, 'github-credential.encrypted'), 'utf8')).toBe('ciphertext-only'); expect(existsSync(join(path, 'github-credential.encrypted.tmp'))).toBe(false); expect(githubStorage(path).read()).toBe('synthetic-credential') })
  it('never falls back to plaintext when OS storage is unavailable', () => { const path = directory(), store = githubStorage(path); protectedStore.available = false; expect(() => store.save('synthetic-credential')).toThrow('Protected storage unavailable'); expect(store.read()).toBeNull(); expect(store.configured()).toBe(false); expect(existsSync(join(path, 'github-credential.encrypted'))).toBe(false) })
  it('fails closed on corrupted encrypted bytes', () => { const path = directory(), store = githubStorage(path); writeFileSync(join(path, 'github-credential.encrypted'), 'tampered'); expect(store.read()).toBeNull() })
  it('removes only the GitHub credential, preserving unrelated profile data', () => { const path = directory(), store = githubStorage(path); store.save('synthetic-credential'); writeFileSync(join(path, 'nodus.sqlite'), 'existing-project'); store.remove(); expect(store.configured()).toBe(false); expect(readFileSync(join(path, 'nodus.sqlite'), 'utf8')).toBe('existing-project') })
  it('uses only the official active keyring account and strips environment/debug token overrides', async () => { vi.stubEnv('GH_TOKEN', 'environment-credential'); vi.stubEnv('GITHUB_TOKEN', 'environment-credential'); vi.stubEnv('GH_DEBUG', 'api'); expect(await githubCliCredential(new AbortController().signal)).toBe('synthetic-cli-credential'); expect(broker.calls).toHaveLength(2); expect(broker.calls.every(call => !('GH_TOKEN' in call.env) && !('GITHUB_TOKEN' in call.env) && !('GH_DEBUG' in call.env))).toBe(true); expect(broker.calls[1]?.args).toEqual(['auth', 'token', '--hostname', 'github.com']) })
  it('rejects plaintext CLI config before retrieving a credential', async () => { broker.source = 'oauth_token'; await expect(githubCliCredential(new AbortController().signal)).rejects.toThrow('AUTH_FAILED'); expect(broker.calls).toHaveLength(1) })
  it('classifies a missing official CLI without exposing process diagnostics', async () => { broker.missing = true; await expect(githubCliCredential(new AbortController().signal)).rejects.toThrow('CONFIG_ERROR') })
})

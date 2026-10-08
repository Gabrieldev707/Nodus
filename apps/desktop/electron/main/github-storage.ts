import { safeStorage } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import type { GitHubCredentialStore } from './github-service.js'

export function githubStorage(directory: string): GitHubCredentialStore {
  const path = join(directory, 'github-credential.encrypted')
  const available = () => safeStorage.isEncryptionAvailable() && (process.platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text')
  return {
    available, configured: () => available() && existsSync(path),
    read: () => { if (!available()) return null; try { return safeStorage.decryptString(readFileSync(path)) } catch { return null } },
    save: secret => { if (!available()) throw new Error('Protected storage unavailable'); mkdirSync(directory, { recursive: true }); const temporary = `${path}.tmp`; try { writeFileSync(temporary, safeStorage.encryptString(secret), { mode: 0o600 }); renameSync(temporary, path) } finally { rmSync(temporary, { force: true }) } },
    remove: () => { rmSync(path, { force: true }); rmSync(`${path}.tmp`, { force: true }) },
  }
}

/** Official CLI broker, invoked ONLY after an explicit Connect. Reject env/plaintext tokens. */
export async function githubCliCredential(signal: AbortSignal): Promise<string> {
  const environment = { ...process.env }
  for (const key of Object.keys(environment)) if (['GH_TOKEN', 'GITHUB_TOKEN', 'GH_ENTERPRISE_TOKEN', 'GITHUB_ENTERPRISE_TOKEN', 'GH_DEBUG'].includes(key.toUpperCase())) delete environment[key]
  const execute = promisify(execFile)
  const options = { encoding: 'utf8' as const, windowsHide: true, timeout: 15_000, maxBuffer: 64_000, signal, env: environment }
  try {
    const status = JSON.parse((await execute('gh', ['auth', 'status', '--hostname', 'github.com', '--json', 'hosts'], options)).stdout) as { hosts?: { 'github.com'?: { state: string; active: boolean; tokenSource: string }[] } }
    if (!status.hosts?.['github.com']?.some(account => account.active && account.state === 'success' && account.tokenSource === 'keyring')) throw new Error('No protected CLI account')
    const token = (await execute('gh', ['auth', 'token', '--hostname', 'github.com'], { ...options, maxBuffer: 4096 })).stdout.trim()
    if (!token || token.length > 2048 || /\s/u.test(token)) throw new Error('Invalid CLI credential')
    return token
  } catch (error) {
    // Never expose child-process stdout/stderr, which can contain credentials.
    const missing = error instanceof Error && 'code' in error && error.code === 'ENOENT'
    // eslint-disable-next-line preserve-caught-error -- Child-process causes can contain a token; preserve only sanitized dependency classification.
    throw new Error(missing ? 'CONFIG_ERROR' : 'AUTH_FAILED', { cause: missing ? 'Official GitHub CLI unavailable' : 'Protected GitHub CLI authentication unavailable' })
  }
}

import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { safeStorage } from 'electron'
import { defaultBuilderModel, remoteBuilderConfigSchema, type RemoteBuilderConfig } from '../shared/builder-remote.js'
import type { BuilderConfigStore, BuilderCredentialStore } from './builder-remote-service.js'

export function builderRemoteStorage(userData: string): { config: BuilderConfigStore; credentials: BuilderCredentialStore } {
  const configPath = join(userData, 'builder-connection.json'), credentialPath = join(userData, 'builder-credential.encrypted')
  const available = () => safeStorage.isEncryptionAvailable() && (process.platform !== 'linux' || safeStorage.getSelectedStorageBackend() !== 'basic_text')
  const write = (path: string, content: string | Buffer) => { mkdirSync(userData, { recursive: true }); const temporary = `${path}.tmp`; writeFileSync(temporary, content, { mode: 0o600 }); renameSync(temporary, path) }
  return {
    config: {
      read() { try { return remoteBuilderConfigSchema.parse(JSON.parse(readFileSync(configPath, 'utf8'))) } catch { return { provider: 'NONE', model: defaultBuilderModel } } },
      save(config: RemoteBuilderConfig) { write(configPath, JSON.stringify(remoteBuilderConfigSchema.parse(config))) },
    },
    credentials: {
      available, configured: () => available() && existsSync(credentialPath),
      read() { if (!available()) return null; try { return safeStorage.decryptString(readFileSync(credentialPath)) } catch { return null } },
      save(secret) { if (!available()) throw new Error('OS-protected credential storage is unavailable; no plaintext fallback.'); try { write(credentialPath, safeStorage.encryptString(secret)) } catch { throw new Error('Protected credential could not be saved.') } },
      remove() { rmSync(credentialPath, { force: true }) },
    },
  }
}

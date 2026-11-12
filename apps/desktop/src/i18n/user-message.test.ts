import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { setLocalePreference } from './i18n.js'
import { friendlyText, userMessage } from './user-message.js'
const port = { localePreference: async () => 'en' as const, saveLocalePreference: async () => {} }
beforeEach(async () => { await setLocalePreference('pt-BR', port) })
afterEach(async () => { await setLocalePreference('en', port) })
describe('user-facing error text', () => {
  it('drops the Electron IPC wrapper', () => {
    expect(userMessage(new Error("Error invoking remote method 'nodus:context:view-file': Error: Path is outside the project workspace: x"))).toBe('Path is outside the project workspace: x')
  })
  it('explains a stale Canvas draft after permanent deletion without exposing the internal code', () => {
    expect(friendlyText('TRASH_PERMANENTLY_DELETED')).toBe('Um bloco deste rascunho foi apagado definitivamente. Reabra o Canvas para carregar a versão atual.')
  })
  it('never shows a validation dump', () => {
    expect(userMessage(new Error(`Error invoking remote method 'nodus:chatgpt-account:status': [\n  {"expected": "object", "code": "invalid_type", "path": []}\n]`))).toBe('A solicitação veio incompleta ou inválida. Tente de novo.')
  })
  it('replaces system codes and hides the raw path', () => {
    const text = friendlyText("ENOENT: no such file or directory, realpath 'C:\\dev\\x\\CON'")
    expect(text).toBe('O arquivo ou a pasta não foi encontrado.')
    expect(text).not.toContain('C:\\')
    expect(friendlyText('EBUSY: resource busy or locked, unlink x')).toContain('em uso')
  })
  it('strips stable code prefixes and keeps empty reasons empty', () => {
    expect(friendlyText('BACKUP_DAMAGED: Backup file is damaged')).toBe('Backup file is damaged')
    expect(friendlyText('')).toBe('')
    expect(userMessage(new Error(''))).toBe('Algo deu errado. Nada foi alterado.')
  })
})

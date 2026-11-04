import { describe, expect, it } from 'vitest'
import { startupFailureMessage } from './startup-failure.js'

describe('startup failure presentation', () => {
  it.each([['SQLITE_BUSY', 'estão em uso'], ['ENOSPC', 'espaço livre'], ['EACCES', 'permissão'], ['SQLITE_CORRUPT', 'não pôde ser validado'], ['SQLITE_CANTOPEN', 'abrir o armazenamento']])('gives actionable storage advice for %s', (code, text) => {
    expect(startupFailureMessage({ code }, 'pt-BR')).toContain(text)
  })
  it('handles SQLite numeric extended codes and never exposes raw diagnostics', () => {
    expect(startupFailureMessage({ errcode: 5 | 256 }, 'en')).toContain('data is in use')
    const message = startupFailureMessage(new Error('C:/private/profile token=fixture-secret SQL SELECT private'), 'pt-BR')
    expect(message).toContain('iniciar o Nodus')
    expect(message).not.toContain('armazenamento')
    expect(message).not.toContain('private')
    expect(message).not.toContain('fixture-secret')
  })
})

import { describe, expect, it } from 'vitest'

import { inspectUtf8UiText } from './verify-utf8-ui.mjs'

describe('post-EV11 UTF-8 UI guard', () => {
  it('accepts valid Portuguese and rejects replacement/mojibake sequences', () => {
    expect(inspectUtf8UiText('Contexto da ação; conexão concluída.')).toEqual([])
    expect(inspectUtf8UiText('Contexto da aÃ§Ã£o')).toContain('UTF-8 text decoded as Windows-1252')
    expect(inspectUtf8UiText('Contexto da a�ão')).toContain('Unicode replacement character')
  })
})

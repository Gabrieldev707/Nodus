import { afterEach, describe, expect, it } from 'vitest'
import { plainLanguage, plainTerms } from './plain-language.js'
import { formatMessage, setAdvancedMode, t, enumLabel } from './i18n.js'

afterEach(() => setAdvancedMode(false))

describe('linguagem simples (glossário central)', () => {
  it('troca os nomes internos por português simples, com maiúscula só no começo', () => {
    expect(plainLanguage('Handoff confirmado')).toBe('Pacote confirmado')
    expect(plainLanguage('Preparar Handoff')).toBe('Preparar pacote')
    expect(plainLanguage('Aplicar um Path não o executa.')).toBe('Aplicar um roteiro não o executa.')
    expect(plainLanguage('Nenhum Blueprint encontrado.')).toBe('Nenhum modelo encontrado.')
    expect(plainLanguage('Blueprints e Recipes com versões')).toBe('Modelos e receitas com versões')
    expect(plainLanguage('Hash da serialização')).toBe('Código de verificação da serialização')
    expect(plainLanguage('Sandbox do perfil · Executor do perfil')).toBe('Ambiente isolado do perfil · Agente do perfil')
    expect(plainLanguage('Conecte este nó a um destino; 3 nós')).toBe('Conecte este bloco a um destino; 3 blocos')
  })
  it('é idempotente e não toca em palavras parecidas', () => {
    const once = plainLanguage('Handoffs e Paths do Blueprint')
    expect(plainLanguage(once)).toBe(once)
    expect(plainLanguage('Pathology e Resultado')).toBe('Pathology e Resultado')
  })
  it('modo avançado mostra o termo técnico original', () => {
    const key = 'ct.prepare' as const
    expect(formatMessage(key, {}, 'pt-BR')).toBe('Preparar pacote')
    setAdvancedMode(true)
    expect(formatMessage(key, {}, 'pt-BR')).toBe('Preparar Handoff')
  })
  it('o catálogo pt-BR não deixa termo técnico visível no modo simples', () => {
    const technical = new RegExp(`\\b(${plainTerms.filter(term => term.technical !== 'nó').map(term => term.technical).join('|')})s?\\b`, 'u')
    for (const key of ['ct.prepare', 'ui.handoffs_29f217', 'ui.blueprint_696f52', 'ui.executor_bb1867', 'ui.sandbox_67fc62', 'ui.hash_a91069', 'loop.viewResult'] as const) expect(t(key, {}, 'pt-BR')).not.toMatch(technical)
  })
  it('setas do canvas têm rótulo em português', () => {
    expect(enumLabel('x')).toBe('x')
    expect(t('relation.PROGRESSION', {}, 'pt-BR')).toBe('sequência')
  })
})

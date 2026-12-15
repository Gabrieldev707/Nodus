// Glossário central: nomes internos do produto → português simples, aplicado a todo texto pt-BR do catálogo.
// Com o "modo avançado" ligado, nada é trocado e os termos técnicos originais aparecem.
// Só atua em texto de interface (padrões do catálogo), nunca em conteúdo do usuário, caminhos ou ids.
export interface PlainTerm { readonly technical: string; readonly plain: string; readonly explanation: string }

export const plainTerms: readonly PlainTerm[] = [
  { technical: 'Handoff', plain: 'pacote', explanation: 'O pacote de contexto e instruções que você revisa antes de mandar um agente trabalhar.' },
  { technical: 'Path', plain: 'roteiro', explanation: 'O roteiro de etapas que você aplicou no projeto, editável.' },
  { technical: 'Blueprint', plain: 'modelo', explanation: 'Um modelo pronto da Biblioteca, do qual você cria seu roteiro.' },
  { technical: 'Recipe', plain: 'receita', explanation: 'Uma etapa-padrão reutilizável dentro de um modelo.' },
  { technical: 'Result', plain: 'resultado', explanation: 'O que um agente devolveu depois de trabalhar.' },
  { technical: 'Source', plain: 'fonte', explanation: 'Um trecho que você salvou e escolhe incluir numa conversa ou pacote.' },
  { technical: 'Executor', plain: 'agente', explanation: 'Quem faz o trabalho: Codex, Claude Code ou o terminal.' },
  { technical: 'Sandbox', plain: 'ambiente isolado', explanation: 'Uma área separada onde o agente trabalha sem mexer no resto do computador.' },
  { technical: 'Hash', plain: 'código de verificação', explanation: 'Uma assinatura que prova que o conteúdo não foi alterado.' },
  { technical: 'nó', plain: 'bloco', explanation: 'Cada caixinha do Canvas.' },
]

const rules: ReadonlyArray<readonly [RegExp, string, string]> = [
  [/\bHandoffs\b/giu, 'pacotes', 'handoffs'], [/\bHandoff\b/giu, 'pacote', 'handoff'],
  [/\bPaths\b/gu, 'roteiros', 'paths'], [/\bPath\b/gu, 'roteiro', 'path'],
  [/\bBlueprints\b/giu, 'modelos', 'blueprints'], [/\bBlueprint\b/giu, 'modelo', 'blueprint'],
  [/\bRecipes\b/gu, 'receitas', 'recipes'], [/\bRecipe\b/gu, 'receita', 'recipe'],
  [/\bResults\b/gu, 'resultados', 'results'], [/\bResult\b/gu, 'resultado', 'result'],
  [/\bSources\b/gu, 'fontes', 'sources'], [/\bSource\b/gu, 'fonte', 'source'],
  [/\bExecutores\b/giu, 'agentes', 'executores'], [/\bExecutor\b/giu, 'agente', 'executor'],
  [/\bSandbox\b/giu, 'ambiente isolado', 'sandbox'],
  [/\bHash\b/giu, 'código de verificação', 'hash'],
  [/(?<!\p{L})nós(?!\p{L})/giu, 'blocos', 'nós'], [/(?<!\p{L})nó(?!\p{L})/giu, 'bloco', 'nó'],
]
// Maiúscula só no começo de frase ou rótulo; no meio da frase o nome comum fica em minúscula ("Aplicar um roteiro").
const startsSentence = (text: string, offset: number) => /(?:^|[.!?:·→—(\n])\s*$/u.test(text.slice(0, offset))
const capitalize = (value: string) => value[0]!.toLocaleUpperCase() + value.slice(1)

/** Troca os termos internos por português simples. Idempotente: o resultado não contém os termos de origem. */
export function plainLanguage(text: string): string {
  let result = text
  for (const [pattern, replacement] of rules) result = result.replace(pattern, (_match, offset: number, whole: string) => startsSentence(whole, offset) ? capitalize(replacement) : replacement)
  return result
}

export const ADVANCED_STORAGE_KEY = 'nodus.advancedMode.v1'
export function readAdvancedMode(storage: Pick<Storage, 'getItem'> | null): boolean {
  try { return storage?.getItem(ADVANCED_STORAGE_KEY) === '1' } catch { return false }
}

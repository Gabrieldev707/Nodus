import { libraryText } from './library-pt.js'
import { z } from 'zod'
import type { Blueprint } from './library.js'

const localized = z.object({ en: z.string().min(1).max(4000), 'pt-BR': z.string().min(1).max(4000) }).strict()
export const engineeringMethodSchema = z.object({ role: z.enum(['PRODUCT', 'ARCHITECTURE', 'SECURITY', 'DESIGN', 'IMPLEMENTATION', 'VERIFICATION', 'RESEARCH', 'OPERATIONS']), question: localized, delivery: localized, acceptance: localized }).strict()
export type EngineeringMethod = z.infer<typeof engineeringMethodSchema>
type Profile = readonly [EngineeringMethod['role'], string, string, string, string, string, string]
const profiles: Record<string, Profile> = {
  product: ['PRODUCT', 'Which user journey and smallest useful scope should we choose?', 'Qual jornada do usuário e menor escopo útil devemos escolher?', 'A bounded journey, alternatives, assumptions and acceptance criteria.', 'Jornada delimitada, alternativas, hipóteses e critérios de aceite.', 'Tie each scope choice to user needs and distinguish evidence from assumptions.', 'Relacione cada escolha às necessidades do usuário e diferencie evidência de hipótese.'],
  build: ['PRODUCT', 'How can we deliver one usable end-to-end slice?', 'Como entregar uma fatia utilizável de ponta a ponta?', 'Journey, data, responsibilities, risks and small reviewable tasks.', 'Jornada, dados, responsabilidades, riscos e tarefas pequenas revisáveis.', 'State observable behavior, authorization and failure cases; preserve the agreed constraints.', 'Defina comportamento observável, autorização e falhas; preserve as restrições acordadas.'],
  feature: ['PRODUCT', 'What changes and what must remain compatible?', 'O que muda e o que precisa permanecer compatível?', 'Behavior change, affected contracts, data impact and acceptance cases.', 'Mudança de comportamento, contratos afetados, impacto nos dados e casos de aceite.', 'Compare old/new behavior and identify migration or recovery needs.', 'Compare comportamento anterior/novo e identifique necessidades de migração ou recuperação.'],
  bug: ['VERIFICATION', 'What evidence reproduces the defect and distinguishes competing causes?', 'Qual evidência reproduz o defeito e diferencia causas possíveis?', 'Reproduction, tested hypotheses, bounded fix and relevant regression evidence.', 'Reprodução, hipóteses examinadas, correção delimitada e evidência de regressão pertinente.', 'Record expected/observed behavior and actual commands or manual checks. An inconclusive reproduction stays open.', 'Registre comportamento esperado/observado e comandos ou verificações manuais reais. Reprodução inconclusiva continua aberta.'],
  architecture: ['ARCHITECTURE', 'Which responsibilities, boundaries and trade-offs fit the constraints?', 'Quais responsabilidades, limites e trade-offs atendem às restrições?', 'Observed/proposed structure, dependency rules, alternatives, decisions and evidence.', 'Estrutura observada/proposta, regras de dependência, alternativas, decisões e evidências.', 'Ground claims in files/versions; explain costs, exceptions and how the decision will be checked.', 'Fundamente afirmações em arquivos/versões; explique custos, exceções e como a decisão será verificada.'],
  security: ['SECURITY', 'Which actors can access which assets, and what could cross a trust boundary?', 'Quais atores acessam quais ativos e o que pode atravessar uma fronteira de confiança?', 'Scoped actors/assets, trust boundaries, abuse cases, findings and proposed controls.', 'Atores/ativos do escopo, fronteiras de confiança, casos de abuso, achados e controles propostos.', 'Cite evidence for each finding; distinguish tested access controls, suspected risks and unverified areas. Do not certify the whole application.', 'Cite evidência por achado; diferencie controles de acesso testados, riscos suspeitos e áreas não verificadas. Não certifique toda a aplicação.'],
  design: ['DESIGN', 'Where does this journey become hard to understand or operate?', 'Onde esta jornada fica difícil de entender ou operar?', 'A bounded surface, current states, visual alternatives and an explicit before/after review plan.', 'Superfície delimitada, estados atuais, alternativas visuais e plano explícito de comparação antes/depois.', 'Compare equivalent states, sizes and themes; check keyboard, empty, loading and error states; preserve behavior.', 'Compare estados, tamanhos e temas equivalentes; confira teclado, vazio, espera e erro; preserve o comportamento.'],
  research: ['RESEARCH', 'Which evidence changes the project decision?', 'Qual evidência muda a decisão do projeto?', 'Traceable sources, dates, conflicting findings, limitations and implications.', 'Fontes rastreáveis, datas, achados contraditórios, limitações e implicações.', 'Separate observations, inference and open questions. Never fabricate a search or user study.', 'Separe observações, inferências e perguntas abertas. Nunca invente pesquisa ou estudo com usuários.'],
  intake: ['ARCHITECTURE', 'How does this existing project work and what is still unknown?', 'Como este projeto existente funciona e o que ainda é desconhecido?', 'Entry points, run/test instructions, modules, data, current risks and prioritized questions.', 'Pontos de entrada, instruções de execução/teste, módulos, dados, riscos atuais e perguntas priorizadas.', 'Observe before changing. Link each confirmed claim to files, documentation or an actual check.', 'Observe antes de alterar. Ligue cada afirmação confirmada a arquivos, documentação ou verificação real.'],
  api: ['ARCHITECTURE', 'What contract do consumers need and how is it protected?', 'Qual contrato os consumidores precisam e como ele é protegido?', 'Operations, consumers, authorization, validation, error behavior and compatibility.', 'Operações, consumidores, autorização, validação, comportamento de erros e compatibilidade.', 'Exercise positive/negative cases; consider concurrency and idempotency where relevant.', 'Exercite casos positivos/negativos; considere concorrência e idempotência quando pertinentes.'],
  refactor: ['ARCHITECTURE', 'Which behavior invariants must survive this structural change?', 'Quais invariantes de comportamento devem sobreviver à mudança estrutural?', 'Scope, invariants, dependency impact, change plan and recovery path.', 'Escopo, invariantes, impacto nas dependências, plano de mudança e caminho de retorno.', 'Compare observable behavior and relevant checks, not merely the appearance of the diff.', 'Compare comportamento observável e verificações pertinentes, além da aparência do diff.'],
  release: ['OPERATIONS', 'What evidence supports distributing this exact revision?', 'Qual evidência sustenta distribuir esta revisão exata?', 'Release scope, checks, known risks, installation/update and recovery needs.', 'Escopo de entrega, verificações, riscos conhecidos, necessidades de instalação/atualização e recuperação.', 'Bind evidence to the release revision; list missing checks. Publication requires its own approval.', 'Vincule evidências à revisão da entrega; liste verificações ausentes. Publicação exige aprovação própria.'],
}
const keys: Record<string, keyof typeof profiles> = { flow_web_app: 'build', web_app: 'build', flow_feature_delivery: 'feature', feature: 'feature', flow_bug_fix: 'bug', bug: 'bug', flow_ui_polish: 'design', ux: 'design', security: 'security', refactor: 'refactor', api: 'api', release: 'release', onboarding: 'intake', existing_system: 'intake', flow_project_intake: 'intake', flow_conversation_execution: 'feature', flow_product_discovery: 'product', product_discovery: 'product', flow_builder_guided_plan: 'product', market: 'research', competitors: 'research', research: 'research', flow_deep_research: 'research', flow_competitor_analysis: 'research', architecture: 'architecture', arch_layer_review: 'architecture', arch_decision: 'architecture', arch_new_system: 'architecture', arch_migration: 'architecture' }

export function engineeringMethod(blueprintId: string, title: string, recipeId: string): EngineeringMethod | null {
  const profile = profiles[keys[blueprintId] ?? '']
  if (!profile) return null
  return { role: recipeId === 'execution' ? 'IMPLEMENTATION' : recipeId === 'validation' || recipeId === 'review' ? 'VERIFICATION' : profile[0], question: { en: `${title}: ${profile[1]}`, 'pt-BR': `${libraryText(title, 'pt-BR')}: ${profile[2]}` }, delivery: { en: profile[3], 'pt-BR': profile[4] }, acceptance: { en: profile[5], 'pt-BR': profile[6] } }
}

export function enrichEngineeringBlueprint(blueprint: Blueprint): Blueprint {
  if (blueprint.id.startsWith('media_')) return blueprint
  return { ...blueprint, version: 2, nodes: blueprint.nodes.map(node => {
    const method = engineeringMethod(blueprint.id, node.title, node.recipeId)
    if (!method) return node
    const note = ['requirements', 'validation'].includes(node.recipeId)
    const template = Object.fromEntries((['en', 'pt-BR'] as const).map(locale => {
      const pt = locale === 'pt-BR'
      return [locale, `# ${libraryText(node.title, locale)}\n\n{{idea}}\n\n## ${pt ? 'Pergunta de engenharia' : 'Engineering question'}\n${method.question[locale]}\n\n## ${pt ? 'Entrega esperada' : 'Expected delivery'}\n${method.delivery[locale]}\n\n## ${pt ? 'Evidências e fontes (arquivo/versão ou referência)' : 'Evidence and sources (file/version or reference)'}\n\n## ${pt ? 'Decisão e alternativas' : 'Decision and alternatives'}\n\n## ${pt ? 'Critérios e verificação observada' : 'Criteria and observed checks'}\n${method.acceptance[locale]}\n\n| ${pt ? 'Critério | Esperado | Observado | Evidência' : 'Criterion | Expected | Observed | Evidence'} |\n| --- | --- | --- | --- |\n| | | | |\n\n## ${pt ? 'Hipóteses, lacunas e próximo passo' : 'Assumptions, gaps and next step'}\n`]
    })) as { en: string; 'pt-BR': string }
    return { ...node, method, ...(note && !node.template ? { template } : {}) }
  }) }
}

export interface EngineeringRecommendation {
  readonly blueprintId: 'security' | 'flow_ui_polish' | 'release'
  readonly reason: 'SENSITIVE_GOAL' | 'INTERFACE_CHANGED' | 'EXECUTION_COMPLETED'
}

/** Next reviews are suggestions from explicit clues, never automatic work or a safety verdict. */
export function engineeringRecommendations(input: { readonly objective: string; readonly originId?: string; readonly completedExecution: boolean; readonly changedFiles: readonly string[]; readonly existingBlueprintIds: readonly string[] }): EngineeringRecommendation[] {
  if (!input.completedExecution) return []
  const candidates: EngineeringRecommendation[] = []
  if (/auth|login|password|senha|pagamento|payment|sensitive|sens[ií]ve|privac|permiss|access|acesso/iu.test(input.objective)) candidates.push({ blueprintId: 'security', reason: 'SENSITIVE_GOAL' })
  if (input.changedFiles.some(file => /\.(tsx|jsx|css|scss|vue|svelte|html)$/iu.test(file))) candidates.push({ blueprintId: 'flow_ui_polish', reason: 'INTERFACE_CHANGED' })
  candidates.push({ blueprintId: 'release', reason: 'EXECUTION_COMPLETED' })
  return candidates.filter(item => item.blueprintId !== input.originId && !input.existingBlueprintIds.includes(item.blueprintId)).slice(0, 3)
}

import type { Blueprint } from './library.js'

type Locale = 'en' | 'pt-BR'
type Template = Record<Locale, string>
interface Step { readonly key: string; readonly recipeId: string; readonly title: string; readonly section: string; readonly template?: Template }
interface Flow {
  readonly id: string; readonly name: string; readonly description: string; readonly steps: readonly Step[]
  /** Extra edges beyond the linear chain, as [from, to] step keys. */
  readonly extra?: readonly (readonly [string, string])[]
}

const t = (en: string, ptBR: string): Template => ({ en: en.trim() + '\n', 'pt-BR': ptBR.trim() + '\n' })

const qualityTable = t(
  `| Quality attribute | Scenario (stimulus → response) | Measure / target | Priority |
| --- | --- | --- | --- |
| Performance | | | |
| Availability | | | |
| Security | | | |
| Modifiability | | | |
| Operability | | | |`,
  `| Atributo de qualidade | Cenário (estímulo → resposta) | Medida / meta | Prioridade |
| --- | --- | --- | --- |
| Desempenho | | | |
| Disponibilidade | | | |
| Segurança | | | |
| Modificabilidade | | | |
| Operabilidade | | | |`,
)

const adr = t(
  `# Decision record (ADR)

- **Status:** proposed | accepted | superseded by ADR-___
- **Date:**
- **Deciders:**

## Context and forces
What problem, constraints and quality attributes drive this decision?

## Options considered
1. Option A — …
2. Option B — …

## Decision
We will … because …

## Consequences
- Positive:
- Negative / costs:
- Risks and how we will detect them:

## Revisit when
Concrete trigger (metric, date or event) that reopens this decision.`,
  `# Registro de decisão (ADR)

- **Status:** proposta | aceita | substituída pela ADR-___
- **Data:**
- **Decisores:**

## Contexto e forças
Qual problema, restrições e atributos de qualidade motivam esta decisão?

## Opções consideradas
1. Opção A — …
2. Opção B — …

## Decisão
Vamos … porque …

## Consequências
- Positivas:
- Negativas / custos:
- Riscos e como vamos detectá-los:

## Rever quando
Gatilho concreto (métrica, data ou evento) que reabre esta decisão.`,
)

const flows: readonly Flow[] = [
  {
    id: 'arch_layer_review',
    name: 'Architecture Review — Layers and Dependencies',
    description: 'Review an existing codebase against its intended layering: write the rules, map real dependencies, list violations with evidence, decide with trade-offs and enforce with automated checks.',
    extra: [['rules', 'findings']],
    steps: [
      { key: 'inventory', recipeId: 'files', title: 'Map modules and entry points', section: 'Understand' },
      {
        key: 'rules', recipeId: 'requirements', title: 'Intended architecture and dependency rules', section: 'Understand',
        template: t(
          `# Intended architecture and dependency rules

{{idea}}

## Layers / modules
| Layer or module | Responsibility | Owner |
| --- | --- | --- |
| | | |

## Allowed dependencies (who may import whom)
- api -> domain
- infra -> domain
- domain -> (nothing outside domain)

## Rules written as checkable statements
1. "<layer A> must not import <layer B>."
2. "Only <module> may talk to <external system>."
3. "No cycles between top-level modules."

## Out of scope / known exceptions
`,
          `# Arquitetura pretendida e regras de dependência

{{idea}}

## Camadas / módulos
| Camada ou módulo | Responsabilidade | Dono |
| --- | --- | --- |
| | | |

## Dependências permitidas (quem pode importar quem)
- api -> domínio
- infra -> domínio
- domínio -> (nada fora do domínio)

## Regras escritas como afirmações verificáveis
1. "<camada A> não pode importar <camada B>."
2. "Somente <módulo> fala com <sistema externo>."
3. "Sem ciclos entre módulos de topo."

## Fora de escopo / exceções conhecidas
`,
        ),
      },
      { key: 'asis', recipeId: 'architecture', title: 'As-is dependency map', section: 'Analyze' },
      {
        key: 'findings', recipeId: 'validation', title: 'Violations and coupling findings', section: 'Analyze',
        template: t(
          `# Violations and coupling findings

Record only what you verified in the code. Each row needs evidence (file and line).

| # | Rule broken | Evidence (file:line) | Impact | Severity | Proposed fix |
| --- | --- | --- | --- | --- | --- |
| 1 | | | | | |

## Coupling hot spots
Modules with the most inbound/outbound dependencies, and cycles found.

## Not verified
Anything inferred but not confirmed in the code.`,
          `# Violações e acoplamento encontrados

Registre só o que você verificou no código. Cada linha precisa de evidência (arquivo e linha).

| # | Regra violada | Evidência (arquivo:linha) | Impacto | Severidade | Correção proposta |
| --- | --- | --- | --- | --- | --- |
| 1 | | | | | |

## Pontos de acoplamento
Módulos com mais dependências de entrada/saída e ciclos encontrados.

## Não verificado
O que foi inferido mas não confirmado no código.`,
        ),
      },
      { key: 'quality', recipeId: 'requirements', title: 'Quality attributes and trade-offs', section: 'Decide', template: t(`# Quality attributes and trade-offs\n\n${qualityTable['en']}\n## Trade-offs accepted\nWhat do we give up to get the target structure?`, `# Atributos de qualidade e trade-offs\n\n${qualityTable['pt-BR']}\n## Trade-offs aceitos\nO que abrimos mão para chegar à estrutura alvo?`) },
      { key: 'adr', recipeId: 'requirements', title: 'Decision record (ADR)', section: 'Decide', template: adr },
      { key: 'enforce', recipeId: 'execution', title: 'Enforce rules with automated checks', section: 'Enforce' },
      {
        key: 'verify', recipeId: 'validation', title: 'Verify checks fail on violations and pass after the fix', section: 'Enforce',
        template: t(
          `# Verification

| Check | Command | Expected | Observed |
| --- | --- | --- | --- |
| Rule check fails on a known violation | | fails | |
| Rule check passes after the fix | | passes | |
| Existing tests | | pass | |

Never record success from agent prose; paste the actual command output.`,
          `# Verificação

| Verificação | Comando | Esperado | Observado |
| --- | --- | --- | --- |
| A checagem de regra falha numa violação conhecida | | falha | |
| A checagem de regra passa após a correção | | passa | |
| Testes existentes | | passam | |

Nunca registre sucesso pela fala do agente; cole a saída real do comando.`,
        ),
      },
    ],
  },
  {
    id: 'arch_decision',
    name: 'Architecture Decision (ADR)',
    description: 'Make one significant design decision traceably: drivers, evidence from the code, options, a trade-off matrix, the decision record and a challenge round.',
    steps: [
      { key: 'drivers', recipeId: 'requirements', title: 'Context and decision drivers', section: 'Understand', template: t(`# Context and decision drivers\n\n{{idea}}\n\n## Drivers (ranked)\n1. \n2. \n\n## Hard constraints\n\n## Non-goals`, `# Contexto e direcionadores da decisão\n\n{{idea}}\n\n## Direcionadores (em ordem)\n1. \n2. \n\n## Restrições rígidas\n\n## Não-objetivos`) },
      { key: 'evidence', recipeId: 'files', title: 'Evidence in the code', section: 'Understand' },
      { key: 'options', recipeId: 'requirements', title: 'Options considered', section: 'Explore', template: t(`# Options considered\n\nList at least two real options, including "do nothing".\n\n### Option A\n- Idea:\n- Cost:\n- Main risk:\n\n### Option B\n- Idea:\n- Cost:\n- Main risk:`, `# Opções consideradas\n\nListe pelo menos duas opções reais, incluindo "não fazer nada".\n\n### Opção A\n- Ideia:\n- Custo:\n- Principal risco:\n\n### Opção B\n- Ideia:\n- Custo:\n- Principal risco:`) },
      { key: 'sketches', recipeId: 'architecture', title: 'Option sketches', section: 'Explore' },
      { key: 'matrix', recipeId: 'requirements', title: 'Trade-off matrix', section: 'Decide', template: t(`# Trade-off matrix\n\nScore 1–5 per driver, then weight.\n\n| Driver | Weight | Option A | Option B | Do nothing |\n| --- | --- | --- | --- | --- |\n| | | | | |\n| **Total** | | | | |\n\nA number is not the decision: explain any case where the winner is not the top score.`, `# Matriz de trade-offs\n\nNota de 1 a 5 por direcionador, depois o peso.\n\n| Direcionador | Peso | Opção A | Opção B | Não fazer |\n| --- | --- | --- | --- | --- |\n| | | | | |\n| **Total** | | | | |\n\nO número não é a decisão: explique qualquer caso em que o vencedor não é a maior nota.`) },
      { key: 'adr', recipeId: 'requirements', title: 'Decision and consequences (ADR)', section: 'Decide', template: adr },
      { key: 'challenge', recipeId: 'review', title: 'Challenge the decision', section: 'Challenge' },
    ],
  },
  {
    id: 'arch_new_system',
    name: 'New System Architecture (C4)',
    description: 'Design a new system top-down: goals and quality attributes, C4 context and container views, key decisions, risks and trust boundaries, and the first thin slice.',
    steps: [
      { key: 'goals', recipeId: 'requirements', title: 'Goals, constraints and quality attributes', section: 'Understand', template: t(`# Goals, constraints and quality attributes\n\n{{idea}}\n\n## Users and key use cases\n\n## Constraints (team, budget, compliance, existing systems)\n\n## Quality attributes\n\n${qualityTable['en']}`, `# Objetivos, restrições e atributos de qualidade\n\n{{idea}}\n\n## Usuários e casos de uso principais\n\n## Restrições (time, orçamento, conformidade, sistemas existentes)\n\n## Atributos de qualidade\n\n${qualityTable['pt-BR']}`) },
      { key: 'context', recipeId: 'architecture', title: 'C4 level 1 — System context', section: 'Design' },
      { key: 'containers', recipeId: 'architecture', title: 'C4 level 2 — Containers', section: 'Design' },
      { key: 'decisions', recipeId: 'requirements', title: 'Key decisions (ADRs)', section: 'Design', template: t(`# Key decisions\n\nOne line per decision; write a full ADR for the ones that are costly to reverse.\n\n| # | Decision | Why | Reversible? | ADR |\n| --- | --- | --- | --- | --- |\n| 1 | Data store | | | |\n| 2 | Communication style (sync/async) | | | |\n| 3 | Deployment unit (monolith/modules/services) | | | |`, `# Decisões-chave\n\nUma linha por decisão; escreva uma ADR completa para as caras de reverter.\n\n| # | Decisão | Por quê | Reversível? | ADR |\n| --- | --- | --- | --- | --- |\n| 1 | Armazenamento de dados | | | |\n| 2 | Estilo de comunicação (síncrono/assíncrono) | | | |\n| 3 | Unidade de implantação (monolito/módulos/serviços) | | | |`) },
      { key: 'risks', recipeId: 'validation', title: 'Risks, failure modes and trust boundaries', section: 'Challenge', template: t(`# Risks, failure modes and trust boundaries\n\n## Trust boundaries\nWhere does data cross from one trust level to another?\n\n## Failure modes\n| Component | How it fails | Effect on users | Mitigation |\n| --- | --- | --- | --- |\n| | | | |\n\n## Top risks\n1. `, `# Riscos, modos de falha e fronteiras de confiança\n\n## Fronteiras de confiança\nOnde o dado passa de um nível de confiança para outro?\n\n## Modos de falha\n| Componente | Como falha | Efeito nos usuários | Mitigação |\n| --- | --- | --- | --- |\n| | | | |\n\n## Principais riscos\n1. `) },
      { key: 'slice', recipeId: 'requirements', title: 'Roadmap and first thin slice', section: 'Plan', template: t(`# Roadmap and first thin slice\n\nSmallest end-to-end slice that proves the riskiest decisions.\n\n## Slice 1\n- Goal:\n- Components touched:\n- Done when:\n\n## Later\n`, `# Roteiro e primeira fatia fina\n\nMenor fatia ponta a ponta que prova as decisões mais arriscadas.\n\n## Fatia 1\n- Objetivo:\n- Componentes envolvidos:\n- Pronto quando:\n\n## Depois\n`) },
      { key: 'acceptance', recipeId: 'validation', title: 'Architecture acceptance checklist', section: 'Plan', template: t(`# Architecture acceptance checklist\n\n- [ ] Every quality attribute has a measurable target\n- [ ] Every container has one owner and one responsibility\n- [ ] Every external dependency has a failure plan\n- [ ] Costly decisions have an ADR\n- [ ] The first slice is small enough to finish`, `# Checklist de aceite da arquitetura\n\n- [ ] Todo atributo de qualidade tem meta mensurável\n- [ ] Todo contêiner tem um dono e uma responsabilidade\n- [ ] Toda dependência externa tem plano de falha\n- [ ] Decisões caras têm ADR\n- [ ] A primeira fatia é pequena o bastante para terminar`) },
    ],
  },
  {
    id: 'arch_migration',
    name: 'Incremental Migration (Strangler)',
    description: 'Move a system to a new structure one slice at a time: inventory, current vs target map, seams, compatibility and rollback plan, then move and verify one slice.',
    steps: [
      { key: 'inventory', recipeId: 'files', title: 'Current system inventory', section: 'Understand' },
      { key: 'map', recipeId: 'architecture', title: 'Current vs target map', section: 'Understand' },
      { key: 'seams', recipeId: 'requirements', title: 'Seams and slices: what moves first', section: 'Plan', template: t(`# Seams and slices\n\n{{idea}}\n\n| Slice | Seam (where we can cut) | Dependencies | Risk | Order |\n| --- | --- | --- | --- | --- |\n| | | | | |\n\nPick the slice with high value and low coupling first.`, `# Costuras e fatias\n\n{{idea}}\n\n| Fatia | Costura (onde dá para cortar) | Dependências | Risco | Ordem |\n| --- | --- | --- | --- | --- |\n| | | | | |\n\nComece pela fatia de alto valor e baixo acoplamento.`) },
      { key: 'rollback', recipeId: 'requirements', title: 'Compatibility and rollback plan', section: 'Plan', template: t(`# Compatibility and rollback plan\n\n## How old and new coexist\n(adapter, feature flag, routing rule, dual write …)\n\n## Data migration\n\n## Rollback\nExact steps and the signal that triggers them.\n\n## Parity tests to write first\n`, `# Plano de compatibilidade e reversão\n\n## Como o antigo e o novo convivem\n(adaptador, feature flag, regra de roteamento, escrita dupla …)\n\n## Migração de dados\n\n## Reversão\nPassos exatos e o sinal que os dispara.\n\n## Testes de paridade a escrever antes\n`) },
      { key: 'move', recipeId: 'execution', title: 'Move one slice', section: 'Execute' },
      { key: 'parity', recipeId: 'validation', title: 'Verify behavior parity', section: 'Execute', template: t(`# Behavior parity\n\n| Behavior | Old result | New result | Same? |\n| --- | --- | --- | --- |\n| | | | |\n\nAttach the real test output and the diff.`, `# Paridade de comportamento\n\n| Comportamento | Resultado antigo | Resultado novo | Igual? |\n| --- | --- | --- | --- |\n| | | | |\n\nAnexe a saída real dos testes e o diff.`) },
    ],
  },
]

const semanticFor = (recipeId: string): Blueprint['connections'][number]['semantic'] => recipeId === 'validation' ? 'VALIDATION' : 'CONTEXT'

export const architectureBlueprintDefinitions: readonly Blueprint[] = flows.map(flow => {
  const index = new Map(flow.steps.map((step, position) => [step.key, position]))
  const chain = flow.steps.slice(1).map((step, position) => [flow.steps[position]!.key, step.key] as const)
  const pairs = [...chain, ...(flow.extra ?? [])]
  return {
    id: flow.id, version: 1, name: flow.name, description: flow.description, category: 'Design', color: 'PURPLE', builtIn: true, layout: 'ROWS',
    tags: ['design', 'architecture', 'flow'],
    nodes: flow.steps.map(step => ({ key: step.key, recipeId: step.recipeId, recipeVersion: 1, title: step.title, section: step.section, ...(step.template ? { template: step.template } : {}) })),
    connections: pairs.map(([source, target]) => ({ source, target, semantic: semanticFor(flow.steps[index.get(target)!]!.recipeId) })),
    requiredCapabilities: [], optionalCapabilities: [],
  }
})

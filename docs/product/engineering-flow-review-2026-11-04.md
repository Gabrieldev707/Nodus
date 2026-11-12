# Revisão de engenharia da biblioteca de fluxos do Nodus

04/11/2026 — revisão de arquitetura, comportamento e qualidade das entregas.

**Escopo:** avaliar se os fluxos ajudam a criar e profissionalizar um aplicativo com decisões e verificações consistentes. O Start Builder é uma entrada para essa experiência; a avaliação inclui o catálogo, o motor, a execução e a reutilização das entregas.

**Estado:** diagnóstico e proposta para revisão. Nenhuma funcionalidade foi implementada ou alterada. Não dependeu de chave de API, login ou chamada a provedor.

## 1. Parecer

O Nodus já oferece infraestrutura útil para esse objetivo: composição versionada, objetivo do projeto no Path, passagem de contexto, execução por aprovação, resultados, persistência e quatro fluxos de arquitetura com modelos específicos.

A principal lacuna está na passagem de uma sequência de atividades para um processo que produz entregas de engenharia qualificadas. A biblioteca usa muitas etapas que leem conteúdo salvo, instruções editoriais genéricas e encerramento manual. O usuário ainda precisa fornecer boa parte da análise e decidir se a entrega está suficientemente comprovada.

Para a experiência solicitada, o Nodus precisa tornar explícitos o responsável pela análise, a informação necessária, a decisão esperada, o vínculo com a implementação e a evidência que sustenta a conclusão. Isso pode melhorar os fluxos existentes antes de aumentar o catálogo.

## 2. O que foi efetivamente revisado

- Inventário dos **27 fluxos ativos**: **22 de projeto/aplicativo** e **5 de preparação criativa**, mantidos no limite já conhecido de mídia.
- Tipos de etapa, instruções, modelos próprios, relações, geração de tarefa, conclusão e tratamento de contexto.
- Reprodução de comportamentos no Core real, com SQLite em memória e arquivos sintéticos em `.tmp`.
- Leitura do controlador de execução da interface e dos contratos persistidos.

Dos 22 fluxos de projeto, **9 têm uma etapa explícita de agente/executor**. Os demais podem apoiar trabalho guiado e discussão manual. No motor, `AUTO` significa ler o conteúdo já salvo em Nota, Arquivos, Diagrama ou Conversa; isso não aciona automaticamente um modelo para analisar aquele conteúdo. Navegador é manual nesse percurso.

Os quatro fluxos de arquitetura são os que possuem modelos específicos de notas. Os outros 18 fluxos de projeto usam a orientação genérica da Recipe, acrescida do título e do objetivo, na geração inicial das notas. Existem instruções úteis nessas Recipes; o problema é a pouca diferenciação entre entregas de naturezas distintas.

Evidência reproduzível: [script](C:/dev/Nodus/docs/evidence/engineering-flow-review-2026-11-04/review.mjs) e [observações](C:/dev/Nodus/docs/evidence/engineering-flow-review-2026-11-04/observations.json). O JSON registra revisão Git, hashes do código e os passos de cada fluxo. A revisão funcional anterior continua válida no seu escopo; esta avaliação exige um nível adicional de qualidade da entrega.

**Limite da evidência:** as reproduções não são testes E2E do Electron, uma avaliação da qualidade de modelos ou certificação de segurança. Nenhum executor foi despachado e nenhum processo de terminal foi criado.

## 3. Critérios usados para revisar como engenharia

| Critério | Pergunta feita ao fluxo |
| --- | --- |
| Objetivo e escopo | Está claro qual problema será resolvido e o que fica fora? |
| Conhecimento do projeto | Há evidência atual da estrutura, decisões e restrições relevantes? |
| Análise | Quem realmente interpreta as informações: pessoa, agente ou ferramenta determinística? |
| Decisão | O fluxo produz uma escolha com razões, alternativas e consequências? |
| Execução delimitada | A tarefa respeita o escopo e a aprovação, com alterações identificadas? |
| Verificação | O resultado pode ser relacionado a critérios e evidências da revisão correta? |
| Continuidade | A próxima tarefa consegue reutilizar decisões e reconhecer informação antiga? |
| Reutilização | Salvar o procedimento preserva sua metodologia sem copiar dados privados? |

Esses critérios permitem um fluxo somente de diagnóstico ter uma entrega válida. Implementação automática não é condição para todo fluxo; a participação de pessoa, agente e ferramenta precisa ser compreensível e a conclusão precisa corresponder ao trabalho realizado.

## 4. Achados concretos

### E01 — Alteração no arquivo não invalida a revisão anterior

**Prioridade alta. Reproduzido no Core.**

A entrada de Arquivos usada pelo motor guarda a lista de caminhos. A impressão digital de uma etapa anterior consulta essa representação. Trocar o conteúdo do arquivo mantendo sua seleção não alterou o aviso `stale` de uma etapa de revisão concluída.

Na reprodução, `fixture.ts` mudou de uma regra de uma reserva por horário para reservas ilimitadas. Os hashes dos bytes ficaram diferentes; o indicador permaneceu falso. Uma alteração posterior na nota de regras fez o indicador ficar verdadeiro, confirmando que o mecanismo reage à nota, mas não aos bytes desse arquivo selecionado.

**Impacto:** uma conclusão de arquitetura pode parecer atual para o fluxo mesmo depois de o código examinado ter mudado.

**Revisão recomendada:** a base da revisão deve considerar versões/hashes das entradas efetivamente analisadas. Mudanças desconhecidas devem resultar em “precisa verificar”, com delimitação de quais entregas dependiam dos arquivos.

Fonte: [leitura e impressão digital das entradas](C:/dev/Nodus/packages/core/src/flow-run-service.ts:159). A conclusão se refere ao aviso do motor de fluxo; o sistema possui outras verificações de integridade em Sources e snapshots. Não significa que a CLI seja incapaz de ler os arquivos.

### E02 — O corte da instrução pode quebrar o contexto serializado

**Prioridade alta. Reprodução da tarefa no Core e do corte da interface.**

A interface envia `approved.task.slice(0, 32_000)` ao preparar a execução. Uma tarefa sintética com 36.726 caracteres continha o fechamento de `UNTRUSTED_DATA`; após o corte, ele deixou de existir. Parte das informações e da estrutura foi perdida.

**Impacto:** a tarefa apresentada ao executor pode ficar incompleta. Contextos maiores tendem a ocorrer justamente nas revisões mais sofisticadas.

**Revisão recomendada:** compor a tarefa dentro do orçamento, preservando estrutura, objetivo e limites. Informar entradas resumidas ou omitidas e manter referências consultáveis. O limite técnico deve participar da seleção de contexto, antes da serialização final.

Fonte: [preparação da execução](C:/dev/Nodus/apps/desktop/src/library/FlowRunBar.tsx:138) e [composição da tarefa](C:/dev/Nodus/packages/domain/src/flow-run.ts:69). A reprodução comprova truncamento; não demonstra uma exploração de prompt injection.

### E03 — A conclusão da execução depende de coordenação na interface

**Prioridade alta para ampliar a orquestração. Confirmado por inspeção.**

`approveAndRun` prepara e inicia o Run, consulta seu resultado em um laço na interface e chama `flowComplete`. O estado persistido da etapa contém texto, horário, impressão digital e interrupção, mas não um vínculo próprio com Run/tentativa/evidência. Na retomada do aplicativo, etapas `RUNNING` voltam a aguardar aprovação, com aviso para revisar o histórico.

**Impacto arquitetural:** a coordenação de um trabalho longo e a capacidade de reconhecer sua entrega ficam fortemente ligadas a esse percurso da interface. Isso limita uma experiência com tarefas retomáveis e vários responsáveis. O histórico de Runs existe; a lacuna é o vínculo durável específico da etapa.

**Revisão recomendada:** o Core deve possuir a relação etapa → tentativa → Run → resultado e reconciliar seu estado. A interface solicita ações e apresenta o que foi observado. Reabrir a interface deve reencontrar uma entrega concluída, em vez de depender da lembrança do usuário para evitar repetição.

Fontes: [coordenação no painel](C:/dev/Nodus/apps/desktop/src/library/FlowRunBar.tsx:130), [estado persistido](C:/dev/Nodus/packages/domain/src/flow-run.ts:11), [recuperação](C:/dev/Nodus/packages/core/src/flow-run-service.ts:47). Não foi reproduzida nesta rodada uma perda de conclusão com executor real.

### E04 — Percurso encerrado e entrega comprovada são estados diferentes

**Prioridade alta de produto. Comportamento reproduzido; não é, por si só, um defeito da conclusão manual.**

No fluxo de aplicativo foi possível conservar modelos, pular etapas explicitamente e registrar uma saída sintética do agente. O percurso terminou com etapas `DONE`/`SKIPPED` e **zero Runs criados**. A interface informa que etapas podem ter sido puladas; esse fato deve ser preservado.

O ponto de engenharia é a qualificação: `complete` aceita uma declaração não vazia, e uma nota de validação com texto não comprova que os critérios foram exercitados.

**Revisão recomendada:** separar “registrado pela pessoa”, “execução observada”, “critério verificado”, “pulada” e “risco aceito”. A exigência de evidência varia conforme a tarefa. Uma escolha de design pode exigir revisão humana; uma correção de autorização precisa de verificações apropriadas ao seu escopo.

Fontes: [conclusão](C:/dev/Nodus/packages/core/src/flow-run-service.ts:120), [desbloqueio de etapas](C:/dev/Nodus/packages/domain/src/flow-run.ts:57) e [mensagem final](C:/dev/Nodus/apps/desktop/src/library/FlowRunBar.tsx:218).

### E05 — A especialização está mais forte nos títulos do que nos contratos

**Prioridade alta para a visão de produto. Confirmado no catálogo e na geração das notas.**

Os fluxos de arquitetura têm conteúdo específico para regras, ADRs, cenários e migração. Fora deles, notas de escopo, diagnóstico, segurança, visual e validação recebem orientações gerais compartilhadas. O agente de implementação recebe o objetivo, o nome da etapa e os dados anteriores; não existe nesses contratos um papel de análise e uma entrega estruturada por especialidade.

**Revisão recomendada:** cada etapa importante precisa dizer qual pergunta resolver, o que examinar, o que entregar e qual ausência impede uma conclusão. As opções “pessoa faz” e “agente ajuda” podem coexistir, com ferramentas e aprovações próprias.

Fontes: [Recipes](C:/dev/Nodus/packages/domain/src/library.ts:62), [notas iniciais](C:/dev/Nodus/packages/core/src/library-service.ts:143) e [montagem da tarefa](C:/dev/Nodus/packages/core/src/flow-run-service.ts:97).

### E06 — Salvar um Path não preserva seus modelos editoriais de origem

**Prioridade média. Reproduzido no Core.**

Um Path criado de `arch_decision`, cuja definição tem quatro modelos específicos, foi salvo como Blueprint. A nova definição preservou a composição, mas ficou com zero modelos específicos.

Excluir o conteúdo privado das notas é uma proteção importante e está declarado no comportamento. Duplicar diretamente uma definição é outra operação e conserva seus campos. A lacuna aparece quando o usuário quer transformar um procedimento usado em uma receita reutilizável sem perder o método.

**Revisão recomendada:** distinguir instruções/modelos do procedimento e conteúdo privado de uma execução. A interface deve mostrar quais instruções irão para a biblioteca e quais dados permanecerão no projeto.

Fonte: [salvar Path como Blueprint](C:/dev/Nodus/packages/core/src/library-service.ts:127).

### E07 — O próximo fluxo ainda é uma escolha externa ao ciclo de entrega

**Prioridade média/alta de produto. Confirmado por inspeção.**

A sugestão atual escolhe um Blueprint pelo texto da ideia. As entregas dos fluxos não mantêm um conjunto de decisões e lacunas que gere recomendações contextualizadas depois da execução.

**Revisão recomendada:** recomendar a partir do estado observado: dados privados introduzidos, mudança de contrato, evidência antiga, jornada alterada ou lentidão reproduzida. Cada sugestão deve explicar o motivo, a entrega esperada e o que ficará fora da análise.

Fonte: [sugestão atual](C:/dev/Nodus/packages/domain/src/library.ts:175). A proposta não exige trocar o Start Builder nem depender de um modelo para todas as decisões de roteamento.

## 5. Revisão dos 22 fluxos de projeto

As recomendações abaixo descrevem o nível de entrega que eu cobraria como revisor. Não propõem automatizar indiscriminadamente todas as etapas.

| Fluxo | Parecer de engenharia | Revisão que eu cobraria |
| --- | --- | --- |
| `flow_project_intake` | Boa porta para observar um projeto; hoje a análise fica com a pessoa e os documentos preenchidos. | Levantamento assistido de estrutura, execução local, contratos, dados e testes, com achados confirmados e dúvidas separados. Entregar mapa e prioridades. |
| `onboarding` | Sobrepõe parte do levantamento, com um percurso curto e guiado. | Definir como entrada de uma pessoa no código: como executar, depurar, testar e localizar responsabilidades. Distinguir essa finalidade do diagnóstico do produto. |
| `existing_system` | Tem execução, mas o objetivo de investigação e o de alteração podem se misturar. | Padrão de observação sem alteração; diagnóstico e mapa primeiro. Correção vira tarefa delimitada e aprovada separadamente. |
| `flow_product_discovery` | Organiza a descoberta; boa parte da profundidade depende do preenchimento manual. | Jornada prioritária, hipóteses com evidência, restrições e uma fatia do MVP com critérios. Não transformar estimativa de mercado em fato. |
| `market` | Pode apoiar decisões de produto, com coleta manual declarada. | Evidências datadas, alcance das conclusões e consequências para escopo. Recomendação deve poder concluir que faltam informações. |
| `flow_competitor_analysis` | Ajuda a comparar referências; não produz sozinho uma decisão sobre o aplicativo. | Relacionar diferenças observadas a necessidades de usuários e custo da escolha. Propor experiências verificáveis, preservando a origem. |
| `flow_deep_research` | Tem uma boa intenção de separar evidência e contradição, com trabalho manual. | Pergunta explícita, busca quando autorizada, fontes verificadas, lacunas e implicações para uma decisão concreta. |
| `flow_builder_guided_plan` | Descreve o uso do Builder; a API do Builder não muda a natureza das etapas dos outros fluxos. | Tratar como percurso de planejamento/entrada. Entregar objetivo, perguntas em aberto e fluxo aplicável, com revisão antes do Apply. |
| `flow_web_app` | Tem implementação por agente, mas concentra uma entrega grande em uma etapa e não tem modelos próprios das notas. | Definir jornada, dados, riscos e arquitetura; construir uma fatia ponta a ponta; verificar critérios; só então planejar a próxima. |
| `flow_feature_delivery` | Boa sequência de contexto, plano, execução e resultado. Falta um contrato mais específico de compatibilidade e verificação. | Explicitar comportamento novo, preservado, impacto nos dados e critérios. Relacionar alteração e evidência ao Run e à revisão do projeto. |
| `flow_bug_fix` | A sequência de reprodução e hipóteses é útil. O motor não exige que a hipótese tenha sido testada ou a regressão verificada. | Confirmar o defeito, buscar a causa, propor correção pequena e exercitar reprodução e regressões pertinentes. Permitir declarar uma reprodução inconclusiva. |
| `flow_conversation_execution` | É um caminho operacional importante para contexto, aprovação, Run e resultado. | Usá-lo como base de execução, preservando o método específico do fluxo de origem. Uma conversa transferida precisa manter objetivo, restrições e critérios. |
| `arch_layer_review` | Um dos melhores núcleos metodológicos: regras, mapa observado, achados, trade-offs, ADR e verificações. | Manter a estrutura; ligar regras/evidências a arquivos e versões e eliminar os problemas de atualidade e orçamento de contexto. |
| `arch_decision` | Comparação e consequências bem encaminhadas; a rodada de contestação lê uma conversa salva. | Acrescentar assistência de revisão com razões e evidências. O aceite da decisão continua explícito, e uma decisão posterior registra substituição. |
| `arch_new_system` | Bons modelos para contexto, containers, qualidade, riscos e primeira fatia. É desenho guiado, sem etapa de implementação. | Avaliar coerência das alternativas e proporcionalidade da arquitetura; entregar um plano de primeira fatia que alimente o fluxo de construção. |
| `arch_migration` | Boa abordagem incremental, com reversão e paridade no planejamento. | Vincular cada fatia a contratos, versão dos dados, gatilho de retorno e evidência antes/depois. Plano de rollback escrito não equivale a rollback exercitado. |
| `security` | Cinco etapas genéricas e nenhuma etapa explícita de agente/executor. Sustenta organização manual, sem revisar automaticamente o aplicativo. | Delimitar ativos, atores, operações e limites de confiança; produzir ameaças/achados com evidência e verificações apropriadas. Separar analisar, corrigir e rever. |
| `ux` | Pode orientar investigação de uso, mas precisa de uma pergunta e uma jornada concretas. | Descrever tarefas de usuários, fricções observadas, referências e hipótese de melhoria. Diferenciar inspeção por agente de pesquisa realizada com usuários. |
| `flow_ui_polish` | Organiza oito atividades de design; não possui implementação nem análise por agente acionada pelo motor. | Oferecer diagnóstico assistido e, opcionalmente, aplicação aprovada. Comparar os mesmos estados, tamanhos e temas, preservando a jornada. |
| `refactor` | Possui executor, com preparação genérica. | Definir invariantes observáveis, escopo, referências de arquitetura e forma de retorno. Conferir comportamento preservado, além da aparência do diff. |
| `api` | Possui executor, mas “contrato e permissões” precisam de entregas próprias. | Definir operações, consumidores, autorização, validação, erros e compatibilidade. Acrescentar concorrência/idempotência quando forem pertinentes. |
| `release` | Serve como preparação guiada; os registros atuais não formam uma avaliação automática de prontidão. | Reunir evidências da revisão a distribuir, mudanças, riscos conhecidos, instalação/atualização e recuperação pertinentes. Distribuição continua ação própria e aprovada. |

Os cinco fluxos criativos permanecem classificados como preparação. Não foram usados para inferir capacidade de geração ou edição de mídia e nenhuma integração congelada foi acionada.

## 6. O percurso de profissionalização que eu proporia

Uma camada de condução de projeto pode compor os fluxos que já existem e registrar por que cada um foi escolhido.

```mermaid
flowchart TD
  A[Observar o aplicativo atual] --> B[Definir o objetivo da melhoria]
  B --> C[Selecionar analises pertinentes]
  C --> D[Arquitetura]
  C --> E[Seguranca]
  C --> F[Experiencia visual e uso]
  C --> G[Desempenho ou dados]
  D --> H[Priorizar achados com evidencia]
  E --> H
  F --> H
  G --> H
  H --> I[Planejar uma alteracao delimitada]
  I --> J[Revisar e aprovar execucao]
  J --> K[Implementar e verificar]
  K --> L[Registrar decisoes, resultados e pendencias]
  L --> M[Sugerir o proximo trabalho util]
```

O objetivo da melhoria pode ser “confiabilidade da reserva”, “facilidade da primeira compra”, “segurança de dados entre usuários” ou “reduzir uma espera reproduzida”. Isso determina quais análises fazem sentido e qual profundidade é necessária.

Uma análise pode terminar com confirmação de que a estrutura existente é adequada, necessidade de mais evidência ou recomendação de mudança. O número de arquivos alterados não deve servir de indicador de profissionalização.

## 7. Como uma etapa passaria a trabalhar com assistência de agente

Exemplo proposto: **revisar a confiabilidade do agendamento**.

- **Pergunta:** duas solicitações simultâneas conseguem reservar o mesmo horário?
- **Entradas:** regra de negócio aceita, arquivos e contratos pertinentes, esquema de dados e revisão do código.
- **Responsável:** pessoa ou agente de análise, com leitura delimitada e possibilidade de propor uma verificação antes de executá-la.
- **Entrega:** descrição do comportamento observado, hipótese causal, evidência e limites da análise.
- **Decisão:** manter, investigar mais ou preparar correção com escopo.
- **Execução opcional:** tarefa revisada e aprovada com alterações e verificações previstas.
- **Resultado qualificado:** o que mudou, qual verificação foi feita, sobre qual versão e o que permaneceu desconhecido.
- **Memória proposta:** regra e decisão que a próxima tarefa precisa consultar, com origem e revisão explícitas.

O mesmo padrão pode ser aplicado ao visual: identificar uma fricção na jornada, propor alternativas com motivos, revisar uma opção, aplicar somente o escopo escolhido e comparar o resultado nos estados pertinentes.

## 8. Ordem recomendada após esta revisão

1. **Corrigir os problemas de fidelidade do contexto e atualidade:** E01 e E02, com casos que demonstrem arquivo alterado e tarefa extensa.
2. **Fortalecer o vínculo da etapa com a execução e a qualificação da entrega:** E03 e E04. Isso sustenta retomada e futura coordenação entre agentes.
3. **Revisar a metodologia de cinco percursos prioritários:** levantamento de aplicativo, criação de uma fatia, revisão de arquitetura, segurança e melhoria visual. Reaproveitar o que já está bom nos modelos de arquitetura.
4. **Preservar os procedimentos reutilizáveis e suas instruções:** E06, sem copiar conteúdo privado por padrão.
5. **Adicionar continuidade e recomendação contextual:** decisões e lacunas reais alimentando E07, além do texto inicial do Builder.

Os critérios de aceite de cada revisão precisam acompanhar a mudança. Fluxos/documentos antigos conservam sua qualificação original; não devem ganhar automaticamente o estado de “verificado”.

## 9. Limites e próximos testes

Esta rodada confirmou o catálogo e quatro comportamentos: encerramento por declaração/pulo sem Run, falta de invalidação por bytes do arquivo, corte incompleto da instrução e perda de modelos ao salvar Path como Blueprint. O vínculo de execução com a interface e a especialização limitada foram examinados no código.

Ficam para uma rodada própria: exercer o ciclo completo com provedores reais, comparar qualidade de resultados entre modelos, testar retomada em diferentes instantes da execução, avaliar recomendações com usuários e qualificar responsividade/dispositivos. Não foram usados resultados imaginados de agentes para fechar esses pontos.

A proposta anterior de produto e suas fontes de arquitetura permanecem em [pesquisa detalhada](C:/dev/Nodus/docs/product/engineering-workflows-research-2026-11-04.md). Esta revisão acrescenta diagnóstico do código e reproduções de comportamento; não transforma sugestões em implementação autorizada.

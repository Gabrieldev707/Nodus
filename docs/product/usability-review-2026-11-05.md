# Usabilidade do Nodus — revisão de 05/11/2026

O Nodus já permite montar e acompanhar um fluxo, mas ainda exige que a pessoa aprenda sua organização interna e decida como transformar cada etapa em trabalho efetivo. Minha avaliação é de dificuldade considerável para o primeiro uso, especialmente para quem chega com “quero criar um aplicativo”. Isso é uma avaliação técnica da jornada; não é uma nota medida com usuários novos.

## Percurso observado

Instância Electron isolada na porta 9446, perfil novo, um projeto fictício chamado **Agenda de clientes**, sem contas ou API configuradas. A pasta do projeto foi preparada antes: o seletor nativo de pasta não foi avaliado. A janela de teste não apareceu no inventário de janelas nativas; a inspeção foi feita no renderer real por CDP. Não qualifica DPI, trackpad, leitor de tela ou experiência física de janela.

Roteiro: Início → Começar projeto → descrever um aplicativo de agendamento → Ver alterações propostas → Aplicar → Executar fluxo. Também examinei Biblioteca, Agentes e Conexões. Não houve chamada a modelo, login, execução de agente ou alteração de arquivos de um projeto de trabalho.

- O caminho escolheu `arch_new_system`, mas o campo Objetivo veio como **Revisão**.
- A prévia apresentou **sete etapas manuais**, com notas e diagramas; informou corretamente que não executava agente.
- Após aplicar, apareceu o Canvas com sete blocos e o aviso para executar o fluxo.
- Executar parou na primeira nota modelo, em **Precisa de você**, com zero etapas executadas. O botão principal passou a **Executar de novo**.
- A revisão de engenharia e o comando **Preparar análise somente leitura** existem, dentro de uma seção expansível. Antes de iniciar o fluxo, a seção de engenharia apontava para a última etapa, o checklist; depois de iniciar passou a apontar para a primeira.
- Na prévia em **960×640**, largura mínima configurada do desktop, não houve overflow horizontal; o botão Aplicar permaneceu dentro da tela. O painel usou 420 px e teve rolagem vertical. Isso não comprova responsividade de todas as telas.

Evidências: [roteiro e estados](../evidence/usability-review-2026-11-05/journey.json), [Builder](../evidence/usability-review-2026-11-05/fresh-builder.png), [Canvas após aplicar](../evidence/usability-review-2026-11-05/fresh-applied.png), [primeira etapa](../evidence/usability-review-2026-11-05/fresh-first-step.png), [prévia em 960 px](../evidence/usability-review-2026-11-05/fresh-preview-960.png).

## Dificuldades e prioridades

| ID | Prioridade | Observação | Próxima melhoria proposta |
| --- | --- | --- | --- |
| UX01 | Alta | “Começar projeto” de sistema novo inicia com objetivo “Revisão”. Confirmado na interface e em `goalFor`, `LibraryView.tsx:51`. | Definir o objetivo por intenção explícita de cada fluxo e conferir os três caminhos da Home. |
| UX02 | Alta | Quem quer um aplicativo é levado primeiro a um planejamento arquitetural de sete etapas manuais. O escopo é informado, mas a relação com construir e verificar o aplicativo fica para a pessoa descobrir. | Diferenciar “Planejar a arquitetura” e “Criar a primeira versão do aplicativo”; mostrar a entrega esperada e a etapa seguinte. Preservar os fluxos especializados. |
| UX03 | Alta | Após o primeiro clique em Executar, zero etapas foram executadas e a ação principal diz “Executar de novo”. A primeira pendência exige edição ou aceitação de modelo; a ajuda de agente está em uma seção secundária. | Mostrar “Agora: definir o escopo”, quem faz o trabalho e ações contextuais como “Preencher objetivo” ou “Pedir análise”. Reservar linguagem de repetição para uma tentativa que realmente precisa ser refeita. |
| UX04 | Média | Biblioteca começa explicando “Blueprint” e “Path”; há Receitas, Sources, Handoff e Result em diferentes percursos. Os termos são úteis para uso avançado, mas aumentam o que se precisa aprender antes de obter valor. | Usar “modelo de fluxo”, “fluxo do projeto”, “fontes” e “resultado” nos percursos iniciais; explicar termos avançados em contexto. A proposta JSON já fica recolhida, o que é positivo. |
| UX05 | Alta | Conexões orienta configurar a API na conversa; Builder tem assistência separada; os agentes usam perfis de CLI; o supervisor MCP é iniciado pelo PowerShell. São capacidades distintas e a interface ainda deixa a pessoa relacioná-las. | Um resumo por projeto: conversa, planejamento, análise e execução, com disponibilidade observada e botão para a configuração necessária naquele objetivo. Evitar sugerir que uma única chave habilita todas as funções. |
| UX06 | Média | Mesmo no fluxo limpo de sete blocos, o Canvas apresenta barras de modo, conexão, Path, foco, fluxo e criação de blocos. A visão geral reduz bastante o texto das notas e exige focar/zoom para trabalhar. | Oferecer modo guiado com etapa atual, entradas e entrega em primeiro plano; manter o Canvas acessível como visão de organização. Melhorar o enquadramento e contextualizar o aviso de aplicação conforme o fluxo tenha agente ou seja manual. |
| UX07 | Alta para continuidade | O roadmap ainda deixa pendentes ficha durável do projeto, visão de memória e revisão consolidada das entregas. Há notas, fontes, resultados e sugestões pontuais, mas falta um ponto único para “onde paramos e o que falta?”. | Visão do projeto com objetivo, decisões, pendências, próxima ação, responsável e evidências. Começar com dados existentes e uma ficha revisável, antes de memória semântica global. |

Essas propostas seguem os critérios de visibilidade do estado, linguagem familiar, reconhecimento e redução de informações concorrentes das [heurísticas de Nielsen](https://www.nngroup.com/articles/ten-usability-heuristics/). São recomendações de design, não prova de que uma solução específica melhora o desempenho dos usuários.

## O que está bom

A Home oferece três entradas com explicação de entrega. A prévia deixa claro que o Canvas não foi alterado e permite voltar. Os fluxos distinguem etapas com agente de organização manual; notas modelo não contam automaticamente como trabalho concluído. O estado vazio de Agentes tem uma próxima ação simples. Os campos e ações da prévia couberam na menor largura suportada examinada.

Os testes técnicos e os 10/10 casos do supervisor respondem a perguntas de funcionamento e contrato. Não medem se uma pessoa nova consegue entender o produto, escolher o fluxo e chegar a uma entrega sem ajuda.

## Próximo ciclo sugerido

1. **Clareza imediata:** corrigir UX01, rótulos de UX03 e a etapa inicialmente selecionada. Conferir criação, revisão e decisão sem mudar capacidades de execução.
2. **Primeira entrega guiada:** levar uma ideia até um escopo utilizável, explicando papel da pessoa, análise e execução. Trazer a ajuda disponível para a pendência atual e contextualizar configuração/permissões.
3. **Retomar e verificar:** mostrar o que foi produzido, o que foi efetivamente verificado, o que precisa de aprovação e a próxima ação; preservar a diferença entre relato do agente e evidência.
4. **Validar com pessoas:** observar usuários novos criando um projeto, escolhendo um fluxo, pedindo ajuda, lendo uma entrega e retomando depois. Registrar conclusão sem ajuda, pontos de hesitação, caminhos errados e entendimento do resultado. Não foi feito nesta rodada.

Continuam pendentes, além desta avaliação: memória de projeto, revisão/diff por tarefa, retomada de agentes, qualificação do isolamento de escrita, performance nativa, acessibilidade com dispositivos reais e distribuição/atualização. Esses itens não devem ser todos tratados como bloqueadores do próximo teste de usabilidade; precisam de critérios próprios antes de uma versão pública.

Nesta rodada foi feito diagnóstico e registro. Não houve correção de código do produto nem alteração dos itens já concluídos no roadmap.

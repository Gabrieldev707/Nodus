# Usabilidade do Nodus — correções de primeiro uso em 10/11/2026

A retomada reproduziu UX01 e parte de UX03 da revisão de 05/11 no renderer real do Electron. O terceiro cartão abria `arch_new_system` com objetivo `REVIEW`; a revisão de engenharia mostrava o checklist final antes de iniciar; o primeiro clique em executar deixava zero etapas executadas e o botão dizia “Executar de novo”.

## Comportamento entregue

- `goalFor('arch_new_system')` retorna `BUILD`. Os caminhos de revisão e decisão continuam em `REVIEW`; a investigação de sistema existente continua em `INVESTIGATE`.
- O terceiro cartão oferece **Planejar arquitetura** / **Plan architecture**. O fluxo permanece sendo planejamento arquitetural de sete etapas manuais.
- A revisão de engenharia escolhe, nesta ordem: etapa selecionada explicitamente, etapa em andamento/aguardando aprovação/entrada, primeira pendente, última etapa se todas terminaram.
- Depois de iniciar, a ação se chama **Atualizar progresso** / **Refresh progress**, mantendo o comportamento de recomputar o estado existente. Ações de reset, aprovação, execução e qualificação permanecem com seus contratos anteriores.
- O cabeçalho do fluxo coloca a contagem em uma linha própria no CSS global. Assim a regra também vale ao recarregar diretamente no Canvas, sem passar pela Biblioteca.

## Verificação

| Verificação | Resultado |
| --- | --- |
| Vitest: Home, idiomas e contratos de engenharia | 15 testes passaram em 3 arquivos |
| ESLint: componentes alterados e teste da Home | Passou |
| TypeScript do renderer | Passou |
| Build do desktop e verificação de main/preload/renderer/CSP | Passou |
| Recompilação após o ajuste final de CSS | Passou |
| Electron: três cartões, intenção correta e prévia/aplicação | Passou |
| Electron: orientação inicial, seleção explícita de etapa e recarregamento | Passou |
| Prévia e fluxo em 960 × 640 | Página sem overflow; contagem sem corte |
| Qualificação ao aguardar a primeira entrada | 0 executadas, 0 registradas, 0 puladas |
| Erros JavaScript observados no roteiro final | Nenhum |

Evidências em `../evidence/usability-fixes-2026-11-10/`: `baseline.json`, `final.json`, `builder.png`, `resumed-960.png` e `validation.json`. A baseline registra os três problemas antes da alteração; o roteiro final verifica as correções com asserções.

## Escopo e continuidade

Projeto fictício **Agenda de clientes**, banco e perfil novos na pasta de trabalho da conversa. Pasta e cadastro preparados antes do percurso; seletor nativo não avaliado. Não houve chamada a modelo nem execução de agente. O recarregamento testado foi do renderer; esta rodada não qualifica restart de processo, DPI, trackpad, acessibilidade nativa ou facilidade com usuários novos. A ferramenta nativa não retornou a janela de teste, por isso a inspeção ocorreu pelo Playwright no renderer real do Electron.

UX01 está corrigido. UX02 recebeu somente a explicitação da ação do terceiro cartão; UX03 recebeu os rótulos e a seleção inicial. UX02–UX07 continuam abertos no conjunto: primeira entrega guiada, ajuda contextual, linguagem inicial, configuração por tarefa, modo guiado e memória/continuidade do projeto. A proposta **Próximo passo** continua sem implementação completa. Próxima rodada: conduzir a primeira entrega com ajuda visível na etapa atual, depois observar pessoas novas.

As alterações paralelas em Histórico/Uso foram preservadas e não integram esta entrega.

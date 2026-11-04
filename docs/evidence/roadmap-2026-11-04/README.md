# Validação da fila do ROADMAP — 04/11/2026

Instância usada: Electron na porta CDP 9446, perfil descartável `C:\dev\_review\ver-profile`.
Os projetos reais e a configuração global das CLIs não foram alterados. Nenhum login, push ou chamada de provedor foi feito nesta rodada de validação.

## Verificações

- `modals/`: configurações, notificações, perfil, aparência e Builder; Enter/Esc e retorno de foco.
- `project-removal/`: ocultar projeto e restaurá-lo preservando sessões.
- `diagram-engineering/`: mapa de imports, persistência e exportação Mermaid.
- `security/`: payload adversarial sintético, remoção de segredos, IPC inválido e aprovação restrita ao preview revisado.
- `restart/`: fechamento com Run shell e etapa em andamento; recuperação sem repetir execução.
- `backup/`: cópia pelo serviço de backup e restauração aplicada ao reabrir o Electron. Hashes semânticos das tabelas conferidos; dados anteriores preservados.
- `note-conflict/`: comparar versões, manter edição local ou carregar salva; Enter não escolhe por acidente.
- `canvas-trash/`: criar nota descartável, salvar, remover, restaurar conteúdo e foco, remover de novo, confirmar exclusão; Undo não recria o bloco. Testes de serviço também cobrem histórico, referências, projeto errado, transação e reinício.
- `project-cases/`: projetos sem Git e com Git alterado, caminhos com espaço/acentos e leitura/diff de `src/ação.js`; estados vazios e recuperação da busca da Biblioteca.
- `keyboard/`: aplicação do Builder, oito etapas do fluxo manual, Shell criado/renomeado/encerrado, Esc e foco visível. A etapa de agente foi pulada; Ctrl+M permite sair da captura de Tab do terminal.
- `language/`: inspetores e revisão de contexto em pt-BR; prévia da Nota antes ignorada agora abre. Somente `echo` local foi aprovado pelo teclado; Result concluído anuncia estado e fecha com Esc.
- `flow-help/`: orientação após aplicar o Path e explicação curta aberta por teclado.
- `performance/`: pan, zoom e arrasto reais com 50/100 e 200/400 blocos/conexões. **Não certifica FPS**: a janela nativa da instância não foi observável, apesar de o documento estar visível/focado. O JSON registra hash idêntico da evidência EV3 antes/depois e não conclui equivalência entre cargas diferentes.

Algumas pastas contêm `failure.png` de tentativas anteriores dos scripts; os registros `result.json` documentam o percurso que passou. A aprovação de execução e a recuperação foram repetidas com polling que aguarda o resultado assíncrono real do IPC.

## Regressão

- `regression/vitest-final.log`: `node node_modules/vitest/vitest.mjs run --maxWorkers=2 --reporter=default` — 207 arquivos aprovados, 3 ignorados; 1056 testes aprovados, 3 ignorados. Os ignorados exigem provedores reais.
- `regression/node-final.log`: `pnpm test:node` — 253/253.
- `regression/scoped-final.log`: após os últimos rótulos e correção do evento de Nota, 43/43 nos módulos afetados, incluindo migração de banco populado.
- `pnpm build`, `pnpm typecheck`, verificação adicional do renderer e `pnpm lint` passaram. O aviso existente de bundle acima de 500 kB continua aberto em P7.

As alterações preexistentes de Histórico/Uso da outra sessão foram preservadas e excluídas dos commits desta rodada. A suíte foi executada sobre o checkout compartilhado que as contém.

## Pendências sem aprovação fictícia

Permanecem abertos no ROADMAP os itens bloqueados pelo usuário, o episódio histórico de aprovação 27a, o confinamento real de `workspace-write` do Claude no Windows nativo, métricas de desempenho/30 minutos e a qualificação visual dos seletores e erros nativos. A documentação oficial do Claude informa que a sandbox de SO exige WSL2 no Windows: https://code.claude.com/docs/en/sandboxing.

P2–P9 continuam com seu estado próprio; a validação desta fila não certifica funcionalidades futuras, distribuição, dispositivos reais nem leitor de tela.

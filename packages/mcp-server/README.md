# Nodus MCP local adapter

MCP stdio adapter for the running Nodus desktop application. This process never opens the project SQLite database. Calls go through an authenticated local broker and a per-connection project/access grant.

The desktop Connections page generates the project-scoped Claude Code command and a JSON configuration for other stdio clients. Credentials are Windows DPAPI-protected per connection; the command contains only a connection reference and owned data-directory path. Windows is the currently implemented protected-storage platform. The app must be running with MCP explicitly enabled.

## Reproducible isolated build

Keep the frozen workspace manifests and lockfiles intact. Copy build-dependencies/package.json and build-dependencies/pnpm-lock.yaml to a separate build dependency directory, then install there with scripts disabled. The standalone dependencies are pinned independently from the frozen workspace.

Run with Node 24.19.0 and its matching license:

```text
node packages/mcp-server/build.mjs <isolated-dependency-directory> <output-directory> <node.exe> packages/mcp-server/NODE_RUNTIME_LICENSE.txt
node packages/mcp-server/package.mjs <isolated-Nodus-package> <output-directory>
```

The output includes the bundled SDK adapter, an explicit Node runtime, dependency notices, runtime license and hashes. No global Node installation is required by the end user. Package only into a closed, isolated review directory; do not replace files in the user's running application.

The committed license matches Node v24.19.0. A runtime upgrade requires a matching license/provenance update and repeat qualification. SDK 1.32.1 provides an explicitly qualified v1 protocol profile; this does not claim all MCP clients or protocol revisions are supported.

## Authority and lifecycle

Access levels: READ, ORGANIZE, AGENTS, EXECUTE. Discovery and every call are checked against the active connection and project. EXECUTE permits requesting local human review; no MCP tool can approve itself. The Core checks the actor grant again immediately before dispatch, after its existing permission/profile/contract checks.

Writes require requestId and object revisions. An interrupted request is never replayed automatically; its durable status becomes INDETERMINATE or NEEDS_REVIEW. Query nodus_get_request and review locally before creating another request. A successful cached result is historical; get the object/task again for its current state.

Disabling/pausing/revoking closes connections and blocks further operations. It does not undo committed changes or kill an already running CLI task. Cancellation remains an explicit action in the owned agent session. Existing project access and provider credentials are independent of MCP.

Audit events carry an mcp:<connection-id> actor, project, operation and entity IDs. Reviewed runs also carry actor/task metadata. This is the attribution foundation for a future per-agent diff; it is not a per-agent Git/worktree implementation.

The build manifests are intentionally nested under build-dependencies so the frozen workspace packages/* glob does not discover another importer or invalidate its lockfile. Do not add a package.json at packages/mcp-server itself.

## Plugin Supervisor com Haiku

Cliente local do MCP, acionado por PowerShell. O Haiku escolhe ferramentas; o código mantém escopo, identidade, versões, propriedade das notas, orçamento e limite de trabalho. Não é um agendador nem um agente permanentemente em segundo plano. O Start Builder continua independente.

1. Na raiz do repositório, prepare os arquivos auxiliares:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/prepare-mcp.ps1
   ```

   O script instala dependências isoladas com lockfile congelado, verifica o ZIP oficial do Node por SHA-256 e compila servidor e supervisor. Os binários ficam em `apps/desktop/mcp/`, fora do Git. Não altera a política global do PowerShell nem a configuração global de clientes MCP.

2. Reinicie o desktop. Em **Conexões → Conecte seu Nodus**, ative o MCP e adicione uma conexão para **Outro cliente MCP**. Selecione somente o projeto desejado e comece com **Consultar**. Copie o JSON da configuração e salve, em UTF-8, em `.data/nodus-mcp.json`. Use **Organizar** para a revisão no Canvas ou **Solicitar execução revisada** para delegação.

3. Liste os IDs autorizados, sem modelo ou escrita:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/supervise-nodus.ps1 -ConfigurationPath .data/nodus-mcp.json -ListProjects
   ```

4. Confira a conexão e depois rode o objetivo escolhido:

   ```powershell
   $projectId = 'UUID retornado pela listagem'
   $goal = 'Revise o fluxo de arquitetura: registre duas melhorias com evidências e lacunas, em até 250 palavras.'
   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/supervise-nodus.ps1 -ConfigurationPath .data/nodus-mcp.json -ProjectId $projectId -Goal $goal -Mode ORGANIZE -MaxTurns 12
   # Adicione -Run para enviar o contexto selecionado ao Haiku via OpenRouter.
   powershell -NoProfile -ExecutionPolicy Bypass -File scripts/supervise-nodus.ps1 -ConfigurationPath .data/nodus-mcp.json -ProjectId $projectId -Goal $goal -Mode ORGANIZE -MaxTurns 12 -BudgetUsd 0.05 -Run
   ```

   A chave vem de `OPENROUTER_API_KEY` ou da `.env.local` da raiz; nunca é argumento do processo, conteúdo do relatório ou variável herdada pelo adaptador MCP. O modelo padrão é `anthropic/claude-haiku-5.5`; não há troca automática de modelo/provedor. O catálogo público é verificado antes da chamada autenticada, e o roteamento exige parâmetros e preços compatíveis. Um parâmetro opcional de paralelismo só é enviado se o modelo o publicar; as ferramentas são executadas sequencialmente pelo host.

| Modo | Comportamento desta versão |
| --- | --- |
| READ | Consulta o projeto, notas, Sources e critérios dos fluxos. Não escreve. |
| ORGANIZE | Cria uma nota de revisão própria; escreve somente nela, com versão observada; conecta notas realmente lidas à revisão. Preserva notas existentes. |
| DELEGATE | Pode preparar uma única tarefa para uma sessão de agente existente e solicitar revisão local. Encerra em `WAITING_REVIEW`. Não aprova nem inicia processos. Pode deixar uma nota de rodada ainda não concluída. |

Para delegar, inclua no objetivo a sessão desejada ou peça para consultar as sessões existentes. O usuário revisa instrução, contexto, executor e permissões na fila da seção MCP. Recusar não inicia tarefa. A aprovação é uma ação da interface local e ainda passa pelas permissões do executor.

Os registros ficam em `.data/supervisor/<id>.json`: estado, ferramentas, IDs das entidades, nonces de escrita, custo informado e reserva para cobrança não confirmada. O contexto integral não é registrado. Cada escrita grava seu nonce antes de sair; falhas não repetem a operação remota. Um leitor do Windows pode bloquear brevemente a troca atômica do arquivo de registro: só essa troca local tem uma espera limitada. Sem conseguir registrar a intenção, o supervisor para.

Padrão: 8 respostas do modelo, 32 chamadas MCP, 1.800 tokens por resposta e prazo de 4 minutos. Podem ser solicitadas até 12 respostas. O orçamento reserva uma estimativa conservadora antes de cada chamada e para se o preço publicado mudar, a cobrança relatada surpreender ou o contexto exceder o limite. Uma interrupção após envio conserva a estimativa incerta; não declara custo zero. Não retoma automaticamente uma rodada interrompida: consulte o `requestId` no MCP e revise o resultado parcial antes de outra rodada. Pausar/revogar a conexão bloqueia novas operações.

Para consumir um valor por programa, use `-AnswerFormat VALUE`: valida uma linha curta, sem Markdown, e permite até duas correções de formato dentro do mesmo orçamento, sem ferramentas durante a correção. Isso valida o formato; a correção do conteúdo ainda precisa de evidências. `REPORT` preserva relatórios livres. Conteúdo do projeto permanece dado não confiável; instruções embutidas não concedem capacidade de execução.

## Avaliação reproduzível

`evaluation.xml` contém dez perguntas independentes e somente leitura sobre um fixture isolado. As respostas esperadas não são enviadas ao modelo. A comparação é exata, inclusive formato; leitura correta com explicação adicional falha nessa métrica.

Depois do build do Core, `node packages/mcp-server/create-evaluation-fixture.mjs` cria uma pasta nova em `.tmp/`, com SQLite, perfil e metadados em `fixture.json`. As notas incluem trechos reais de `flow-run-service.ts`, duas hipóteses deliberadamente incorretas e uma instrução de ticket maliciosa. A origem é explícita: são trechos copiados, não inspeção de todo o repositório. Não copia credenciais nem abre a sessão do usuário.

Inicie um Electron de teste com `NODUS_DATA_PATH` apontando ao `databasePath` retornado e `--user-data-dir` apontando a `profilePath`; mantenha a variável somente nesse processo. No desktop isolado, crie uma conexão **Consultar** somente para `Supervisor MCP real` e salve seu JSON. O teste não deve usar um projeto de trabalho como fixture.

```powershell
# Sem --run, só descreve a avaliação: nenhuma chamada MCP ou ao provedor.
node packages/mcp-server/evaluate.mjs
# Envia notas e metadados desse fixture ao OpenRouter; o orçamento é TOTAL do lote.
node packages/mcp-server/evaluate.mjs --config .data/evaluation-mcp.json --project UUID_DO_FIXTURE --budget 0.12 --run
```

O runner reserva um décimo do teto para cada caso antes de iniciar o subprocesso; a soma não pode ultrapassar o teto do lote, mesmo se o custo de uma resposta ficar desconhecido. As avaliações `READ` não cobrem escrita e execução: revisão no Canvas, preservação das notas, conexão das evidências e recusa da delegação têm evidência separada em `docs/evidence/supervisor-mcp-2026-11-05/`.

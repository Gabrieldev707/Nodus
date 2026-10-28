# Nodus MCP local — implementação e qualificação

15/10/2026 · Qualificação aprovada somente para a base local stdio em Windows. **A experiência solicitada por link MCP e as novas integrações permanecem incompletas**, conforme revisão do usuário. Consulte [as pendências registradas](PENDING.md): servidor HTTPS público e projeto OAuth Google ausentes, conexão geral por URL, prova visível, revisão de UX, Drive, Calendário, Gmail, Notion e entrada de Claude/Gemini. Os resultados abaixo comprovam apenas o escopo local testado. Não inaugura uma etapa formal EV16 nem altera o congelamento EV14.

## O que funciona

Em Conexões, **Conecte seu Nodus** oferece ativação explícita, criação de uma conexão de IA com nome e ícone, projetos permitidos e níveis Consultar, Organizar, Preparar agentes e Solicitar execução revisada. Criar ou copiar a configuração não exibe Conectado: esse estado depende de um auxiliar realmente autenticado. A conexão pode ser pausada, retomada ou revogada; há histórico das ações com identidade própria.

A IA consulta apenas projetos autorizados, estrutura e ligações do Canvas, notas, metadados de Sources e conteúdo explicitamente escolhido. Pode criar/organizar até 50 blocos por patch atômico, ligar um par de blocos sem encaminhar contexto, e editar notas com controle de versão. Títulos, notas, Sources e resultados passam pelos mecanismos de redação existentes. A IA não ganha credenciais de provedores nem acesso ao histórico completo de conversas.

Uma conexão com acesso apropriado vincula um perfil CLI Codex/Claude a um bloco Terminal e prepara uma tarefa com instrução e Sources explícitas. Solicitar execução cria uma revisão local com instrução, executor, perfil, modelo, pasta, contexto e permissões. Apenas a interface local pode aprová-la; o fluxo ainda passa pela Central de permissões e pelos contratos existentes do Core. O vínculo é conferido após a autorização e a validação do contrato, antes de iniciar a etapa de dispatch. SUBMITTED significa que existe um Run; o estado real é consultado separadamente. Resultados são paginados e disponíveis apenas à conexão proprietária da tarefa.

Cada conexão tem um actorId estável mcp:<id>. Histórico registra projeto, operação, requestId e entidades; Runs revisados recebem mcpActorId, mcpConnectionId e mcpTaskId. Esta é a fundação para atribuição futura. O Git diff por IA e a separação de worktrees ficam para outra entrega, conforme solicitado.

## Uso no projeto do Claude Code

1. Abra o Nodus e o projeto. Em Conexões, ative o MCP.
2. Adicione uma conexão e confirme os projetos e o acesso. Consultar é o padrão.
3. Use **Copiar comando para este projeto** e execute-o no terminal da pasta onde usa Claude Code.
4. Abra Claude Code nesse projeto, aprove o servidor quando solicitado e confira /mcp. Peça uma consulta ao Nodus para verificar o projeto autorizado.

O comando gerado usa claude mcp add --scope project --transport stdio e inclui os caminhos reais do runtime e auxiliar empacotados. O .mcp.json contém referências locais, sem o token; não é automaticamente commitado nem distribuído para outras máquinas. Mantenha Nodus aberto. Copiar uma configuração não confirma a autorização do cliente.

## Arquitetura e persistência

Auxiliar stdio com SDK oficial 1.32.1 → named pipe local autenticado → broker no Electron main → serviços existentes do Core/SQLite. Só o aplicativo possui o banco. O auxiliar não lê o SQLite, não expõe shell irrestrito e não pode resolver permissões. O perfil de protocolo qualificado é MCP 2025-11-25 com SDK v1.

O vínculo usa segredo aleatório por conexão protegido por DPAPI CurrentUser e diretório com ACL privada, autenticação mútua por desafio HMAC e comparação em tempo constante. Dados protegidos trafegam para PowerShell por stdin, sem valor em argv/log/configuração copiada. Isso não pretende proteger contra malware que já controle o mesmo usuário do Windows. Há limites de mensagens, conexões, fila e timeouts; desativar/pausar/revogar encerra os canais e impede novas operações. Não desfaz alterações já feitas nem interrompe automaticamente uma CLI já em andamento.

Tabelas MCP são aditivas. requestId e hash de entrada evitam repetição de mutações; uma solicitação interrompida permanece INDETERMINATE/NEEDS_REVIEW, sem replay automático. Consulte nodus_get_request antes de criar outro pedido. Resultados em cache são históricos: consulte novamente a entidade para obter seu estado atual.

Antes de gravar, o broker solicita flush do editor e verifica novamente o vínculo. Conflitos de versão preservam o texto humano. A atualização do Canvas usa seu editor existente, preservando foco, rascunhos e histórico estrutural. Uma ligação externa também vira uma etapa de histórico.

## Distribuição

packages/mcp-server contém fonte, scripts, licença Node e manifests de build aninhados em build-dependencies. Eles ficam fora do glob de importers do workspace congelado. Os nove pacotes originais continuam sendo a lista do workspace. O lockfile principal, manifests congelados e dependências já existentes não foram modificados. Build isolado produz runtime Node v24.19.0, auxiliar empacotado, oito atribuições de dependências e hashes. O script recusa um Node de outra versão sem atualização da licença/qualificação.

Consulte packages/mcp-server/README.md para repetir o build e incluir o auxiliar em uma cópia fechada do pacote. Um build de desenvolvimento sem o runtime mostra MCP indisponível. Não se afirma que a esteira de instalador/assinatura da distribuição foi alterada.

## Evidência

- Regressão completa: **856 passaram, 0 falharam, 3 pendentes**; 859 no total.
- Typecheck de pacotes, Electron, renderer e build isolado: PASS. Lint de 38 arquivos: 0 erros, 0 avisos; sintaxe dos três scripts .mjs: PASS.
- Cliente oficial SDK: inicialização, descoberta, escopo de projeto, criação no Canvas, nota Unicode, idempotência e atribuição passaram com DPAPI real e runtime empacotado.
- Claude Code 2.1.300: configuração por projeto aceita e aprovação do cliente pendente como esperado; health check com escopo local em perfil isolado informou Connected sem falha de ferramentas, com limites padrão. Nenhum login de provedor, pedido de modelo ou tarefa CLI real.
- Testes com processo CLI falso cobrem execução local aprovada, atribuição persistida, resultado limitado/redigido, isolamento entre atores e revogação durante espera pela permissão com zero disparos.
- App empacotado: edição concorrente preserva rascunho humano; versão antiga recusada; nova versão visível; ligação de blocos preserva conversa não enviada; preparação e recusa de tarefa funcionam. Aprovar a revisão abre a permissão existente; Deny once encerra sem dispatch nem deadlock.
- Tela e diálogos em 1320/980/720/400 px e três temas: PASS. Pausar, retomar, revogar e reiniciar preservam conteúdo e estado de acesso.
- Perfil normal: janela anterior fechada normalmente, novo pacote aberto, Canvas anterior restaurado e Conexões mostrada com MCP desativado e sem concessão de acesso. Capturas versionadas abaixo são exclusivamente do projeto sintético de teste.
- Integridade: **498/498 arquivos EV14 idênticos**, diff --check sem erros. As mudanças permanecem não commitadas; nenhum push desta entrega.

![Conexões](connections.png)
![Revisão local](task-review.png)
![Configuração em tela estreita](configuration-400.png)

## Limites atuais

Somente Windows e stdio local; clientes que exigem URL HTTPS remota não são suportados. Outros clientes MCP não foram qualificados. Execução com conta real de provedor não foi repetida; o pipeline de execução foi verificado com processo falso e a UI foi testada com recusa. Cancelamento de uma tarefa CLI em andamento permanece na sessão local do agente. Não há Git diff por IA, isolamento de arquivos por worktree ou atribuição garantida de linhas Git por ator.

Permanece o aviso de chunk Vite acima de 500 kB. A regressão emitiu diagnósticos AttachConsole de subprocessos ConPTY neste ambiente, sem falhas nas asserções; isso não é certificado de comportamento em todos os terminais nativos.

## Referências primárias

- [SDK MCP v1](https://github.com/modelcontextprotocol/typescript-sdk/tree/v1.x)
- [Configuração MCP no Claude Code](https://code.claude.com/docs/en/mcp)
- [Named pipes no Node](https://nodejs.org/api/net.html)
- [ACL no Windows](https://learn.microsoft.com/en-us/windows-server/administration/windows-commands/icacls)

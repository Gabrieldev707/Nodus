# Escape log — RC Dogfood 01

| ESCAPE_ID | WHY | EXPECTED / UNEXPECTED | HOW_RETURNED_TO_NODUS |
| --- | --- | --- | --- |
| E01 | Selecionar a pasta vazia BikeStore pelo seletor nativo aberto por Abrir pasta do projeto. | EXPECTED | Select folder fechou o seletor e criou projeto/sessão pelo fluxo normal. |
| E02 | Pesquisar referência pública Trek na janela isolada pertencente ao Nodus, com permissão para a origem exata. | EXPECTED | Ler página e Adicionar como fonte no Nodus; janela de pesquisa fechada normalmente durante retomada. |
| E03 | Diagnóstico bloqueado: após procurar Run, Ambiente, Handoffs e Notificações, foi necessário ler código e corrigir o acesso ao log, conforme política de blocker. | UNEXPECTED | Pacote isolado corrigido, mesmo perfil, mesmo Run; log consultado por Ambiente → Processos → Ver log. |

Não houve transferência de cookies, credenciais ou sessão do navegador pessoal. A implementação do site não foi feita em shell externo, API interna, SQLite ou Codex CLI direto. Validação da correção do Nodus é suporte da política de blocker, não validação da BikeStore.

| E04 | Terminal bloqueado em Canvas/Focus exigiu diagnóstico e correção mínima de ownership/tamanho/stream, sem implementação BikeStore externa. | UNEXPECTED | Pacote corrigido, mesmo perfil; PTY ao vivo revalidado e install/test/build/dev pela UI. |
| E05 | Após tentativas normais, consulta somente leitura ao código para descobrir atalho Enter/duplo clique e separar fricção do Canvas de restauração de foco pelo transporte. | UNEXPECTED | Atalho público Enter, Focus e Inspector usados; nenhuma injeção de estado. |
| E06 | Pedido humano explícito para reduzir modelo: metadados turn_context somente modelo/effort e configuração local .codex/config.toml. | EXPECTED | Execução fresca pelo Handoff/Codex do Nodus, Terra medium efetivamente verificado, sem mudar configuração global. |

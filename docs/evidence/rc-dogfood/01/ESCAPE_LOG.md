# Escape log — RC Dogfood 01

| ESCAPE_ID | WHY | EXPECTED / UNEXPECTED | HOW_RETURNED_TO_NODUS |
| --- | --- | --- | --- |
| E01 | Selecionar a pasta vazia BikeStore pelo seletor nativo aberto por Abrir pasta do projeto. | EXPECTED | Select folder fechou o seletor e criou projeto/sessão pelo fluxo normal. |
| E02 | Pesquisar referência pública Trek na janela isolada pertencente ao Nodus, com permissão para a origem exata. | EXPECTED | Ler página e Adicionar como fonte no Nodus; janela de pesquisa fechada normalmente durante retomada. |
| E03 | Diagnóstico bloqueado: após procurar Run, Ambiente, Handoffs e Notificações, foi necessário ler código e corrigir o acesso ao log, conforme política de blocker. | UNEXPECTED | Pacote isolado corrigido, mesmo perfil, mesmo Run; log consultado por Ambiente → Processos → Ver log. |

Não houve transferência de cookies, credenciais ou sessão do navegador pessoal. A implementação do site não foi feita em shell externo, API interna, SQLite ou Codex CLI direto. Validação da correção do Nodus é suporte da política de blocker, não validação da BikeStore.

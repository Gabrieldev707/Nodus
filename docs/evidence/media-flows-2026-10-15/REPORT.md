# Fluxos criativos — qualificação local

Data: 2026-10-15. Status: LOCAL_COMPOSITION_AND_PACKAGED_UI_PASS_MEDIA_GENERATION_UNAVAILABLE.

## Resultado

A biblioteca passou de 25 para 30 estruturas. Foram adicionados Criar imagem, Editar imagem, Editar foto, Criar vídeo e Criar campanha. Cada fluxo inclui briefing, arquivos de referência, agente(s) de preparação, revisão do arquivo real e lista de entrega. Os 25 fluxos anteriores continuam presentes. A biblioteca agora distingue organização/revisão, trabalho com agente e preparação de mídia.

| Fluxo | Blocos | Agentes para configurar | Composição/Canvas | Produção real |
|---|---:|---:|---|---|
| Create image | 6 | 1 | PASS | Geração/edição indisponível |
| Edit image | 6 | 1 | PASS | Geração/edição indisponível |
| Edit photo | 6 | 1 | PASS | Geração/edição indisponível |
| Create video | 6 | 1 | PASS | Geração/edição indisponível |
| Create campaign | 8 | 2 | PASS | Geração/edição indisponível |

## Limite central

Nodus ainda não possui adaptadores de geração de imagem, edição de foto/imagem ou geração de vídeo. Não foi produzida nem exportada mídia neste passe. Login do ChatGPT, conversa por API e CLI não são tratados como habilitação dessas capacidades. Os avisos aparecem no catálogo, na prévia, no Builder e no próprio agente do Canvas, inclusive depois de vincular uma CLI. Os blocos de agente servem para preparar prompts, instruções, roteiros, storyboard e textos usando o fluxo explícito existente; não houve inferência nesta validação. Campanha tem dois agentes de preparação e requisitos separados de imagem e vídeo.

Os blocos de revisão e entrega são checklists manuais; não validam automaticamente os bytes de uma imagem/vídeo e não exportam arquivos. Um roteiro, resposta textual ou nome de arquivo previsto não comprova uma mídia gerada. A próxima etapa para produção real é implementar um adaptador de geração/edição e o retorno de arquivos com revisão/exportação.

## Validação

- 72 testes passaram na rodada final de biblioteca, composição, Builder, títulos localizados, vinculação de agentes e persistência. A rodada final substitui as rodadas anteriores; testes repetidos não se somam.
- Composição, receitas, relações, aciclicidade e geometria das 30 estruturas foram verificadas. Cópias privadas conservam a avaliação a partir das receitas reais. Sugestões em português e inglês selecionam os novos fluxos sem modelo.
- SQLite real: prévia sem mutação, Apply idempotente, duplicação, salvar como Blueprint, vinculação de agentes sem despacho, restauração após fechar/reabrir o Core e integridade/foreign keys. Não foi criado processo ou Run de execução.
- Aplicativo empacotado em perfil sintético isolado: os cinco fluxos passaram pelo caminho Biblioteca → Prévia → Configurar → Prévia das alterações → Aplicar. Zero erros de renderer e zero chamadas a provedores. No pacote final, o Builder também selecionou corretamente investigação de bug com imagem, criação de imagem, edição de foto e campanha; selecionar um fluxo não disparou execução.
- Biblioteca em 1320/980/720/400 px, claro/grafite/preto e português/inglês. As capturas foram inspecionadas visualmente.
- Typecheck e build isolados de packages, Electron e renderer passaram. Lint dos 66 arquivos TS/TSX pendentes: zero erros/avisos; diff check passou. O aviso anterior de bundle grande permanece.
- 498 arquivos EV14 e 14 arquivos das integrações congeladas permanecem idênticos. MCP, Drive, Calendário, Gmail e Notion preservados.

Não foi repetida a suíte geral neste passe. O último passe de terminal registrou um timeout Sources na execução completa e 6/6 no reteste isolado; este relatório não declara a suíte geral totalmente verde.

## Entrega

Código no checkout real C:/Users/dluxa/Documents/Codex/Nodus. Pacote isolado em agent-foundation/media-package-v1/Nodus.exe no workspace de artefatos. O aplicativo aberto e o perfil humano não foram reiniciados nem alterados. Mudanças não commitadas; nenhum push.

Evidências locais completas: media-flows/final-tests.json, ui-v1/UI.local.json, ui-v1/FINAL_SMOKE.json, checks/BUILD.local.log. O perfil de teste e os logs brutos não são copiados para o repositório.
